/**
 * GUI MAIL CHO KTV / CTV / TRAM (2026-12-20, chu he thong: "them tinh nang gui mail cho nhan vien (tham khao app tinh luong)").
 * Chot: 2 loai mail (bao_cao_ky sau chot ky + nhac_dat_hang giua ky) · email keo tu app Linh kien (lk_danh_ba.email) · Gmail API ket noi rieng.
 * Khuon chep app tinh luong (routes/mail.ts): hop thu ket noi OAuth 1 lan (scope gmail.send), hang doi mail_hang_doi, cron moi phut,
 * MAIL_CHE_DO mac dinh "thu" (khong goi Gmail). Logic gui: lib/gmail.ts · mau: lib/mauMail.ts.
 */
import type { Hono, Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Env } from "../types";
import { kyHopLe, nowVN, khoangDoanhThu, khoangTienVe } from "../lib/ky";
import { encryptSecret } from "../lib/secretBox";
import { SCOPE_GMAIL, cheDoThat, xuLyHangDoi } from "../lib/gmail";
import { LOAI_MAIL, mauBaoCaoKy, mauNhacDatHang, mauThu, type NguoiMail, type ThongTinGui } from "../lib/mauMail";
import { b64Tep, dsTep, taoTep } from "../lib/mailDinhKem";
import { tinhKy, type KetQuaKy } from "../lib/tinh";
import { ghiThayDoi, type ThayDoi } from "../lib/theoDoi";

type C = Context<{ Bindings: Env }>;
type GhiNhatKy = (db: D1Database, x: { nguoi: string; hanh_dong: string; doi_tuong?: string | null; ky?: string | null; truoc?: unknown; sau?: unknown; ly_do?: string | null }) => Promise<void>;
const STATE = "muadt_gmail_state";
const LOAI_GUI = ["bao_cao_ky", "nhac_dat_hang"];
export const emailHopLe = (s: string) => /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(s);

const moiNhat = (ds: string[]) => ds.reduce<string | null>((m, x) => (!m || x > m ? x : m), null);

/** Danh sach nguoi nhan cua 1 ky + loai. chan != null -> khong duoc len lich (ky chua chot / da chot sai loai). */
async function nguoiNhan(env: Env, ky: string, loai: string): Promise<{ ds: NguoiMail[]; g: ThongTinGui; chan: string | null; kq: KetQuaKy }> {
  const db = env.DB;
  const [kq, dbRs, chotRs] = await Promise.all([
    tinhKy(db, ky, null),
    db.prepare("SELECT ma_ktv, email, ten FROM lk_danh_ba").all<{ ma_ktv: string; email: string | null; ten: string | null }>(),
    db.prepare("SELECT * FROM chot_ky_ktv WHERE ky = ?").bind(ky).all<any>(),
  ]);
  const daChot = kq.trang_thai === "da_chot";
  const chan = loai === "bao_cao_ky" && !daChot ? "Kỳ chưa chốt — báo cáo kỳ chỉ gửi sau khi chốt kỳ."
    : loai === "nhac_dat_hang" && daChot ? "Kỳ đã chốt — dùng loại \"Báo cáo kỳ\"." : null;
  const email = new Map(dbRs.results.map((x) => [x.ma_ktv.toLowerCase(), x]));
  const caTheo = new Map<string, typeof kq.ca>(), tvTheo = new Map<string, typeof kq.tien_ve>();
  for (const c of kq.ca) { const k = (c.id_ktv || "").toLowerCase(); caTheo.set(k, [...(caTheo.get(k) ?? []), c]); }
  for (const t of kq.tien_ve) if (t.id_ktv) { const k = t.id_ktv.toLowerCase(); tvTheo.set(k, [...(tvTheo.get(k) ?? []), t]); }
  const khoanTheo = new Map<string, typeof kq.khoan>();
  for (const x of kq.khoan) { const k = x.id_ktv.toLowerCase(); khoanTheo.set(k, [...(khoanTheo.get(k) ?? []), x]); }
  const chot = new Map(chotRs.results.map((x) => [String(x.id_ktv).toLowerCase(), x]));
  const ds: NguoiMail[] = [];
  for (const d of kq.ktv) {
    if (!d.id_ktv || d.id_ktv === "(không rõ KTV)" || !d.dang_hoat_dong) continue;
    const k = d.id_ktv.toLowerCase();
    // bao cao ky: so CHINH THUC = bang chot_ky_ktv (co thi dung, khong thi so tinh lai)
    const c = loai === "bao_cao_ky" ? chot.get(k) : null;
    const dong = c ? { du_kt: +c.du_kt || 0, so_ca: d.so_ca, dt_lk: +c.dt_lk || 0, can_mua_ca: +c.can_mua_ca || 0, dieu_chinh: +c.dieu_chinh || 0, tong_can_mua: +c.tong_can_mua || 0,
      tien_ve: +c.tien_ve || 0, cat_ma: +c.cat_ma || 0, da_mua: +c.da_mua || 0, tru_luong: +c.tru_luong || 0, no_chot: +c.no_chot || 0, can_dat: +c.can_dat || 0 } : d;
    // ca 2 loai: MOI KTV dang hoat dong co so lieu trong ky, ke ca da mua du (chu he thong 28/12/2026 "tong ds phai co du het") - gui cho ai la do pham vi luc bam gui
    if (!(dong.du_kt || dong.so_ca || dong.tong_can_mua || dong.da_mua || dong.tru_luong)) continue;
    const e = email.get(k);
    ds.push({ id_ktv: d.id_ktv, ten: d.ten ?? e?.ten ?? null, email: String(e?.email ?? "").trim(), dong, ca: caTheo.get(k) ?? [], tien_ve: tvTheo.get(k) ?? [], khoan: khoanTheo.get(k) ?? [] });
  }
  ds.sort((a, b) => b.dong.can_dat - a.dong.can_dat || a.id_ktv.localeCompare(b.id_ktv));
  const link = /^https:\/\//.test(env.LINHKIEN_API_BASE ?? "") ? env.LINHKIEN_API_BASE : undefined;
  return { ds, chan, kq, g: { ky, khoang_dt: khoangDoanhThu(ky), khoang_tv: khoangTienVe(ky), link, app: env.FRONTEND_URL,
    ca_den: moiNhat(kq.ca.map((x) => x.hoan_thanh.slice(0, 10))), tv_den: moiNhat(kq.tien_ve.map((x) => x.ngay_ht)) } };
}
/** Du lieu hay bi quen truoc khi gui mail (chu he thong 31/12/2026): ky chua co khoan tru luong nao / chua co khoan chinh doanh thu nao => man gui canh bao, KHONG chan.
 *  Chinh doanh thu = ca da sua DT trong app + khoan dieu chinh (Khoan tay, ke ca khoan app tu sinh) cua ky do. */
export function kiemTruocGui(kq: Pick<KetQuaKy, "ca" | "khoan">) {
  const tl = kq.khoan.filter((x) => x.loai === "tru_luong"), dc = kq.khoan.filter((x) => x.loai === "dieu_chinh");
  return { tru_luong: { so: tl.length, tien: tl.reduce((s, x) => s + x.so_tien, 0) }, dieu_chinh: { so: dc.length, tien: dc.reduce((s, x) => s + x.so_tien, 0) },
    sua_dt: kq.ca.filter((x) => x.sua_tt === "sua").length };
}
/** Pham vi gui (chu he thong 2026-12-20: "an gui co 4 lua chon"): tat ca · chi nguoi can dat > 0 · nguoi co phat sinh doanh thu / tien ve trong ky · nguoi dang tick */
export const PHAM_VI = ["tat_ca", "can_dat", "phat_sinh", "chon"] as const;
const phatSinh = (n: NguoiMail) => n.dong.so_ca > 0 || n.dong.tien_ve > 0 || n.dong.cat_ma > 0;
function trongPhamVi(n: NguoiMail, pv: string, chon: Set<string> | null) {
  if (pv === "can_dat") return n.dong.can_dat > 0;
  if (pv === "phat_sinh") return phatSinh(n);
  if (pv === "chon") return !!chon && chon.has(n.id_ktv.toLowerCase());
  return true;
}
/** Mail nhac gui duoc NHIEU LAN trong ky (so moi moi lan) -> mac dinh gui ca nguoi da nhan; bao cao ky chi 1 lan -> mac dinh bo qua nguoi da nhan (chu he thong 2026-12-28) */
/** Tien can dat cua thu DA GUI gan nhat (cung ky + loai) - de biet KTV nao doi so ke tu lan gui truoc */
async function canDatLanTruoc(db: D1Database, ky: string, loai: string) {
  const rs = await db.prepare("SELECT id_ktv, so_tien FROM mail_hang_doi WHERE ky = ? AND loai = ? AND trang_thai = 'da_gui' ORDER BY id").bind(ky, loai).all<{ id_ktv: string; so_tien: number | null }>();
  return new Map(rs.results.filter((x) => x.so_tien != null).map((x) => [String(x.id_ktv).toLowerCase(), Number(x.so_tien)]));
}
/** Chenh lech Can dat so voi thu da gui gan nhat; null = chua gui lan nao */
const lechCanDat = (truoc: Map<string, number>, n: NguoiMail) => { const t = truoc.get(n.id_ktv.toLowerCase()); return t === undefined ? null : Math.round(n.dong.can_dat - t) || 0; };
/** Tieu de / ly do cua luot gui: noi bo, 1 dong, toi da 200 ky tu */
const chuanTieuDe = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
const ghiTieuDe = (db: D1Database, dot: string, tieuDe: string, ai: string) => db.prepare(`INSERT INTO mail_dot (dot, tieu_de, sua_boi, sua_luc) VALUES (?, ?, ?, ?)
  ON CONFLICT(dot) DO UPDATE SET tieu_de = excluded.tieu_de, sua_boi = excluded.sua_boi, sua_luc = excluded.sua_luc`).bind(dot, tieuDe, ai, nowVN()).run();
const guiLaiMacDinh = (loai: string) => loai === "nhac_dat_hang";
const mau = (loai: string, g: ThongTinGui, n0: NguoiMail, kem = true, n: NguoiMail = kem ? { ...n0, tep: dsTep(g, n0) } : n0) => (loai === "bao_cao_ky" ? mauBaoCaoKy(g, n) : mauNhacDatHang(g, n));

const traTep = (ten: string, b: Uint8Array) => new Response(b, { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "Content-Disposition": `attachment; filename="${ten}"`, "Cache-Control": "no-store" } });

export function dangKyMail(r: Hono<{ Bindings: Env }>, ghiNhatKy: GhiNhatKy) {
  r.get("/gmail/trang-thai", async (c: C) => {
    const row = await c.env.DB.prepare("SELECT email, ket_noi_boi, ket_noi_luc FROM gmail_oauth WHERE id = 1").first();
    const lk = await c.env.DB.prepare("SELECT COUNT(*) AS n, SUM(CASE WHEN email IS NOT NULL AND email <> '' THEN 1 ELSE 0 END) AS co_email, MAX(cap_nhat_luc) AS luc FROM lk_danh_ba").first();
    return c.json({ ket_noi: row ?? null, che_do: cheDoThat(c.env) ? "that" : "thu", loai: LOAI_MAIL, danh_ba: lk });
  });
  /** Quan tri: chuyen sang Google chon hop thu gui (scope gmail.send - CHI gui) */
  r.get("/gmail/ket-noi", async (c: C) => {
    if (c.get("user").vai_tro !== "Admin") return c.json({ error: "KHONG_DU_QUYEN" }, 403);
    const state = crypto.randomUUID();
    setCookie(c, STATE, state, { httpOnly: true, secure: new URL(c.req.url).protocol === "https:", sameSite: "Lax", maxAge: 600, path: "/" });
    const p = new URLSearchParams({ client_id: c.env.GOOGLE_CLIENT_ID, redirect_uri: `${new URL(c.req.url).origin}/api/gmail/callback`, response_type: "code",
      scope: SCOPE_GMAIL, state, access_type: "offline", prompt: "consent select_account" });
    return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${p}`);
  });
  r.get("/gmail/callback", async (c: C) => {
    const u = c.get("user");
    if (u.vai_tro !== "Admin") return c.json({ error: "KHONG_DU_QUYEN" }, 403);
    const url = new URL(c.req.url), code = url.searchParams.get("code"), state = url.searchParams.get("state");
    const luu = getCookie(c, STATE); deleteCookie(c, STATE, { path: "/" });
    if (!code || !state || state !== luu) return c.redirect("/gui-mail?ket_noi=loi_state");
    const tok = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: c.env.GOOGLE_CLIENT_ID, client_secret: c.env.GOOGLE_CLIENT_SECRET, code, grant_type: "authorization_code",
        redirect_uri: `${url.origin}/api/gmail/callback` }) });
    if (!tok.ok) { console.error("gmail callback token", tok.status, (await tok.text()).slice(0, 300)); return c.redirect("/gui-mail?ket_noi=loi_token"); }
    const t = (await tok.json()) as { access_token: string; refresh_token?: string; scope?: string };
    if (!t.refresh_token) return c.redirect("/gui-mail?ket_noi=thieu_refresh");
    if (!String(t.scope ?? "").includes("gmail.send")) return c.redirect("/gui-mail?ket_noi=thieu_quyen_gui");
    const ui = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: `Bearer ${t.access_token}` } });
    const email = ui.ok ? ((await ui.json()) as { email: string }).email : null;
    if (!email) return c.redirect("/gui-mail?ket_noi=loi_email");
    await c.env.DB.prepare(`INSERT INTO gmail_oauth (id, email, refresh_token_enc, ket_noi_boi, ket_noi_luc) VALUES (1, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET email = excluded.email, refresh_token_enc = excluded.refresh_token_enc, ket_noi_boi = excluded.ket_noi_boi, ket_noi_luc = excluded.ket_noi_luc`)
      .bind(email, await encryptSecret(c.env, t.refresh_token), u.email, nowVN()).run();
    await ghiNhatKy(c.env.DB, { nguoi: u.email, hanh_dong: "Kết nối hộp thư gửi Gmail", doi_tuong: email });
    return c.redirect("/gui-mail?ket_noi=ok");
  });

  /** Danh sach nguoi nhan + trang thai mail da gui cung loai trong ky (GET - moi vai tro xem duoc) */
  r.get("/mail/nguoi-nhan", async (c: C) => {
    const ky = c.req.query("ky"), loai = c.req.query("loai") ?? "";
    if (!kyHopLe(ky) || !LOAI_GUI.includes(loai)) return c.json({ error: "THAM_SO_SAI" }, 400);
    const { ds, chan, kq } = await nguoiNhan(c.env, ky, loai);
    const truoc = await canDatLanTruoc(c.env.DB, ky, loai);
    let doi = new Map<string, ThayDoi>();
    try { doi = await ghiThayDoi(c.env.DB, kq); } catch (e) { console.error("theo doi thay doi", e); }   // hong phan nay van phai xem / gui mail duoc
    const gui = (await c.env.DB.prepare(`SELECT id, id_ktv, trang_thai, gui_luc FROM mail_hang_doi WHERE ky = ? AND loai = ? AND trang_thai <> 'huy' ORDER BY id`)
      .bind(ky, loai).all<{ id: number; id_ktv: string; trang_thai: string; gui_luc: string | null }>()).results;
    // trang_thai = thu MOI NHAT; so_lan_gui / gui_luc = cac thu da gui; dang_cho = con thu cho gui
    const gm = new Map<string, { id: number; trang_thai: string; gui_luc: string | null; so_lan_gui: number; dang_cho: boolean; ngay_gui: string[] }>();
    for (const x of gui) {
      const k = String(x.id_ktv).toLowerCase(), t = gm.get(k), da = x.trang_thai === "da_gui";
      gm.set(k, { id: x.id, trang_thai: x.trang_thai, gui_luc: (da ? x.gui_luc : null) ?? t?.gui_luc ?? null, so_lan_gui: (t?.so_lan_gui ?? 0) + (da ? 1 : 0), dang_cho: !!t?.dang_cho || x.trang_thai === "cho",
        ngay_gui: da && x.gui_luc ? [...new Set([...(t?.ngay_gui ?? []), x.gui_luc.slice(0, 10)])] : t?.ngay_gui ?? [] });
    }
    return c.json({ chan, kiem: kiemTruocGui(kq), che_do: cheDoThat(c.env) ? "that" : "thu", rows: ds.map((n) => ({ id_ktv: n.id_ktv, ten: n.ten, email: n.email || null, email_hop_le: emailHopLe(n.email),
      so_ca: n.dong.so_ca, phat_sinh: phatSinh(n), tong_can_mua: n.dong.tong_can_mua, da_mua: n.dong.da_mua, no_chot: n.dong.no_chot, can_dat: n.dong.can_dat, lech: lechCanDat(truoc, n), doi: doi.get(n.id_ktv) ?? null, mail: gm.get(n.id_ktv.toLowerCase()) ?? null })) });
  });
  /** Xem truoc file Excel se kem cho 1 nguoi: khong co ?tep = danh sach, co = tai file (tao tai cho, khong luu) */
  r.get("/mail/xem-dinh-kem", async (c: C) => {
    const ky = c.req.query("ky"), loai = c.req.query("loai") ?? "", id = (c.req.query("id") ?? "").toLowerCase(), tep = c.req.query("tep");
    if (!kyHopLe(ky) || !LOAI_GUI.includes(loai)) return c.json({ error: "THAM_SO_SAI" }, 400);
    const { ds, g } = await nguoiNhan(c.env, ky, loai), n = ds.find((x) => x.id_ktv.toLowerCase() === id);
    if (!n) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const co = dsTep(g, n).filter((x) => x.so_dong);
    if (!tep) return c.json({ rows: co });
    const t = co.find((x) => x.loai === tep);
    return t ? traTep(t.ten_file, await taoTep(g, n, t.loai)) : c.json({ error: "KHONG_TIM_THAY" }, 404);
  });
  /** Xem truoc mail cua 1 nguoi (HTML, hien trong iframe sandbox) */
  r.get("/mail/xem-mau", async (c: C) => {
    const ky = c.req.query("ky"), loai = c.req.query("loai") ?? "", id = (c.req.query("id") ?? "").toLowerCase();
    if (!kyHopLe(ky) || !LOAI_GUI.includes(loai)) return c.json({ error: "THAM_SO_SAI" }, 400);
    const { ds, g } = await nguoiNhan(c.env, ky, loai);
    const n = ds.find((x) => x.id_ktv.toLowerCase() === id) ?? ds[0];
    return n ? c.html(mau(loai, g, n).html) : c.json({ error: "KHONG_CO_NGUOI_NHAN" }, 404);
  });

  /** Len lich 1 dot: chot noi dung, xep hang doi. pham_vi (PHAM_VI; cu: co ids = "chon", khong = "tat_ca"). gui_lai=false -> bo qua nguoi da gui (thieu = guiLaiMacDinh);
   *  nguoi dang co mail CHO luon bo qua (tranh 2 thu cung luc). Tra ve so bo qua tung loai de man hinh bao ro */
  r.post("/mail/len-lich", async (c: C) => {
    const b = await c.req.json<{ ky: string; loai: string; pham_vi?: string; ids?: string[]; hen_gio?: string | null; gui_lai?: boolean; dinh_kem?: boolean; bo_khong_doi?: boolean; tieu_de_dot?: string }>();
    const pv = b.pham_vi ?? (Array.isArray(b.ids) && b.ids.length ? "chon" : "tat_ca");
    if (!kyHopLe(b.ky) || !LOAI_GUI.includes(b.loai) || !(PHAM_VI as readonly string[]).includes(pv)) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (pv === "chon" && !(Array.isArray(b.ids) && b.ids.length)) return c.json({ error: "CHUA_CHON_NGUOI" }, 400);
    const db = c.env.DB, u = c.get("user"), luc = nowVN();
    const { ds, g, chan } = await nguoiNhan(c.env, b.ky, b.loai);
    if (chan) return c.json({ error: "KHONG_DUOC_GUI", chi_tiet: chan }, 409);
    const hen = b.hen_gio && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(b.hen_gio) ? b.hen_gio.replace("T", " ").slice(0, 16) + ":00" : luc;
    if (hen.slice(0, 16) < luc.slice(0, 16)) return c.json({ error: "HEN_GIO_QUA_KHU" }, 400);
    const chon = Array.isArray(b.ids) && b.ids.length ? new Set(b.ids.map((x) => String(x).toLowerCase())) : null;
    const guiLai = b.gui_lai ?? guiLaiMacDinh(b.loai);
    const cu = (await db.prepare("SELECT DISTINCT id_ktv, trang_thai FROM mail_hang_doi WHERE ky = ? AND loai = ? AND trang_thai IN ('cho', 'da_gui')")
      .bind(b.ky, b.loai).all<{ id_ktv: string; trang_thai: string }>()).results;
    const tap = (tt: string) => new Set(cu.filter((x) => x.trang_thai === tt).map((x) => String(x.id_ktv).toLowerCase()));
    const dangCho = tap("cho"), daGui = tap("da_gui");
    const laCho = (x: NguoiMail) => dangCho.has(x.id_ktv.toLowerCase());
    const laBoQua = (x: NguoiMail) => !guiLai && !laCho(x) && daGui.has(x.id_ktv.toLowerCase());
    const truoc = b.bo_khong_doi ? await canDatLanTruoc(db, b.ky, b.loai) : new Map<string, number>();
    const laKhongDoi = (x: NguoiMail) => !!b.bo_khong_doi && !laCho(x) && !laBoQua(x) && lechCanDat(truoc, x) === 0;
    const trongPham = ds.filter((x) => trongPhamVi(x, pv, chon));
    const coEmail = trongPham.filter((x) => emailHopLe(x.email)), thieu = trongPham.length - coEmail.length;
    const boQua = coEmail.filter(laBoQua).length, choSan = coEmail.filter(laCho).length, khongDoi = coEmail.filter(laKhongDoi).length;
    const gui = coEmail.filter((x) => !laCho(x) && !laBoQua(x) && !laKhongDoi(x));
    if (!gui.length) return c.json({ error: "KHONG_CO_THU_NAO", chi_tiet: `${thieu} người thiếu email, ${boQua} người đã gửi, ${choSan} người đang có mail chờ, ${khongDoi} người không đổi số` }, 400);
    const dot = `${b.ky}-${b.loai}-${luc.replace(/\D/g, "").slice(0, 14)}-${crypto.randomUUID().slice(0, 4)}`;   // duoi ngau nhien: 2 dot cung giay khong gop chung
    const tieuDeDot = chuanTieuDe(b.tieu_de_dot);
    if (tieuDeDot) await ghiTieuDe(db, dot, tieuDeDot, u.email);
    const kem = b.dinh_kem !== false;
    let soTep = 0;
    // file kem + mail cua 1 nguoi nam CUNG 1 batch (1 giao dich) -> cron khong the gui mail khi file chua luu xong
    for (let i = 0; i < gui.length; i += 20) {
      const st: D1PreparedStatement[] = [];
      for (const x of gui.slice(i, i + 20)) {
        const m = mau(b.loai, g, x, kem), tep = kem ? dsTep(g, x).filter((t) => t.so_dong) : [];
        for (const t of tep) st.push(db.prepare("INSERT INTO mail_dinh_kem (dot, id_ktv, loai, ten_file, so_dong, noi_dung) VALUES (?,?,?,?,?,?)").bind(dot, x.id_ktv, t.loai, t.ten_file, t.so_dong, b64Tep(await taoTep(g, x, t.loai))));
        st.push(db.prepare(`INSERT INTO mail_hang_doi (dot, ky, loai, id_ktv, den, ten, tieu_de, html, so_tien, hen_gio, tao_boi, tao_luc, so_dinh_kem) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
          .bind(dot, b.ky, b.loai, x.id_ktv, x.email, x.ten, m.tieu_de, m.html, m.so_tien, hen, u.email, luc, tep.length));
        soTep += tep.length;
      }
      await db.batch(st);
    }
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: `Lên lịch gửi mail: ${LOAI_MAIL[b.loai]}`, ky: b.ky, doi_tuong: dot, ly_do: tieuDeDot || null,
      sau: { pham_vi: pv, so_thu: gui.length, so_file_kem: soTep, hen_gio: hen, gui_lai: guiLai, bo_qua_da_gui: boQua, bo_qua_dang_cho: choSan, bo_qua_khong_doi: khongDoi, thieu_email: thieu, che_do: cheDoThat(c.env) ? "that" : "thu",
        // ten nguoi KHONG gui theo ly do -> man "Bao cao gui" (dot truoc v0.017 chi co so dem)
        khong_gui: { khong_doi: coEmail.filter(laKhongDoi).map((x) => x.id_ktv), da_nhan: coEmail.filter(laBoQua).map((x) => x.id_ktv), dang_cho: coEmail.filter(laCho).map((x) => x.id_ktv), thieu_email: trongPham.filter((x) => !emailHopLe(x.email)).map((x) => x.id_ktv) } } });
    if (hen <= luc) c.executionCtx.waitUntil(xuLyHangDoi(c.env).catch((e) => console.error("xu ly hang doi", e)));
    return c.json({ ok: true, dot, so_thu: gui.length, hen_gio: hen, thieu_email: thieu, bo_qua_da_gui: boQua, bo_qua_dang_cho: choSan, bo_qua_khong_doi: khongDoi, che_do: cheDoThat(c.env) ? "that" : "thu" });
  });

  /** Gui thu 1 mail cho chinh nguoi dang dang nhap */
  r.post("/mail/gui-thu", async (c: C) => {
    const u = c.get("user"), db = c.env.DB, luc = nowVN(), m = mauThu(u.email);
    await db.prepare(`INSERT INTO mail_hang_doi (dot, ky, loai, id_ktv, den, ten, tieu_de, html, hen_gio, tao_boi, tao_luc) VALUES (?, '000000', 'thu', NULL, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(`thu-${luc.replace(/\D/g, "")}`, u.email, u.ten, m.tieu_de, m.html, luc, u.email, luc).run();
    return c.json({ ok: true, ...(await xuLyHangDoi(c.env, 5)), che_do: cheDoThat(c.env) ? "that" : "thu" });
  });

  /** Bao cao tung dot gui cua ky (chu he thong 2026-12-28): dem theo trang thai + ai khong duoc gui (doc tu nhat ky luc len lich). Khong tinh mail "Gui thu cho toi" */
  r.get("/mail/dot", async (c: C) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "THAM_SO_SAI" }, 400);
    const [dem, nk, td] = await c.env.DB.batch<any>([
      c.env.DB.prepare(`SELECT dot, loai, MIN(tao_luc) AS tao_luc, MIN(tao_boi) AS tao_boi, MIN(hen_gio) AS hen_gio, COUNT(*) AS so_thu,
          SUM(trang_thai = 'da_gui') AS da_gui, SUM(trang_thai = 'cho') AS cho, SUM(trang_thai = 'loi') AS loi, SUM(trang_thai = 'huy') AS huy,
          SUM(COALESCE(so_tien, 0)) AS tien, MIN(gui_luc) AS gui_tu, MAX(gui_luc) AS gui_den, MAX(CASE WHEN che_do = 'thu' THEN 1 ELSE 0 END) AS la_thu
        FROM mail_hang_doi WHERE ky = ? AND loai <> 'thu' GROUP BY dot, loai ORDER BY MIN(id) DESC`).bind(ky),
      c.env.DB.prepare("SELECT doi_tuong, sau FROM nhat_ky WHERE ky = ? AND hanh_dong LIKE 'Lên lịch gửi mail%'").bind(ky),
      c.env.DB.prepare("SELECT dot, tieu_de FROM mail_dot WHERE dot IN (SELECT dot FROM mail_hang_doi WHERE ky = ?)").bind(ky),
    ]);
    const tieuDe = new Map(td.results.map((x: any) => [x.dot, x.tieu_de]));
    const ten = new Map<string, any>();
    for (const x of nk.results) { try { ten.set(x.doi_tuong, JSON.parse(x.sau ?? "null")); } catch { /* nhat ky hong: bo qua, van hien so dem */ } }
    return c.json({ rows: dem.results.map((d: any) => { const s = ten.get(d.dot);
      return { ...d, tieu_de: tieuDe.get(d.dot) ?? null, pham_vi: s?.pham_vi ?? null, kg_da_nhan: s?.bo_qua_da_gui ?? 0, kg_dang_cho: s?.bo_qua_dang_cho ?? 0, kg_khong_doi: s?.bo_qua_khong_doi ?? 0, kg_thieu_email: s?.thieu_email ?? 0, khong_gui: s?.khong_gui ?? null }; }) });
  });
  /** Dat / sua tieu de 1 luot gui (ke ca luot cu); de trong = xoa tieu de. Ghi nhat ky */
  r.put("/mail/dot/:dot", async (c: C) => {
    const dot = c.req.param("dot") ?? "", db = c.env.DB, ai = c.get("user").email, moi = chuanTieuDe((await c.req.json<{ tieu_de?: string }>()).tieu_de);
    const d = await db.prepare("SELECT ky, (SELECT tieu_de FROM mail_dot WHERE dot = ?1) AS cu FROM mail_hang_doi WHERE dot = ?1 LIMIT 1").bind(dot).first<{ ky: string; cu: string | null }>();
    if (!d) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    if ((d.cu ?? "") === moi) return c.json({ ok: true, tieu_de: moi || null });
    if (moi) await ghiTieuDe(db, dot, moi, ai); else await db.prepare("DELETE FROM mail_dot WHERE dot = ?").bind(dot).run();
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Sửa tiêu đề lượt gửi mail", doi_tuong: dot, ky: d.ky, truoc: d.cu, sau: moi || null });
    return c.json({ ok: true, tieu_de: moi || null });
  });
  r.get("/mail", async (c: C) => {
    const ky = c.req.query("ky"), dot = c.req.query("dot");
    if (dot) return c.json({ rows: (await c.env.DB.prepare(`SELECT id, dot, ky, loai, id_ktv, den, ten, tieu_de, so_tien, hen_gio, trang_thai, so_lan, loi, gui_luc, che_do, tao_boi, tao_luc, so_dinh_kem
      FROM mail_hang_doi WHERE dot = ? ORDER BY id`).bind(dot).all()).results, loai: LOAI_MAIL });
    const rs = await c.env.DB.prepare(`SELECT id, dot, ky, loai, id_ktv, den, ten, tieu_de, so_tien, hen_gio, trang_thai, so_lan, loi, gui_luc, che_do, tao_boi, tao_luc, so_dinh_kem
      FROM mail_hang_doi ${ky && kyHopLe(ky) ? "WHERE ky = ? OR ky = '000000'" : ""} ORDER BY id DESC LIMIT 3000`).bind(...(ky && kyHopLe(ky) ? [ky] : [])).all();
    return c.json({ rows: rs.results, loai: LOAI_MAIL });
  });
  /** File da kem trong 1 mail: khong co ?tep = danh sach, co = tai dung file da gui */
  r.get("/mail/:id/dinh-kem", async (c: C) => {
    const tep = c.req.query("tep"), id = Number(c.req.param("id"));
    const tu = "FROM mail_dinh_kem d JOIN mail_hang_doi m ON m.dot = d.dot AND m.id_ktv = d.id_ktv WHERE m.id = ? AND m.so_dinh_kem > 0";
    if (!tep) return c.json({ rows: (await c.env.DB.prepare(`SELECT d.loai, d.ten_file, d.so_dong ${tu} ORDER BY d.loai`).bind(id).all()).results });
    const x = await c.env.DB.prepare(`SELECT d.ten_file, d.noi_dung ${tu} AND d.loai = ?`).bind(id, tep).first<{ ten_file: string; noi_dung: string }>();
    return x ? traTep(x.ten_file, Uint8Array.from(atob(x.noi_dung), (k) => k.charCodeAt(0))) : c.json({ error: "KHONG_TIM_THAY" }, 404);
  });
  r.get("/mail/:id/xem", async (c: C) => {
    const x = await c.env.DB.prepare("SELECT html FROM mail_hang_doi WHERE id = ?").bind(Number(c.req.param("id"))).first<{ html: string }>();
    return x ? c.html(x.html) : c.json({ error: "KHONG_TIM_THAY" }, 404);
  });
  r.post("/mail/xu-ly-ngay", async (c: C) => {
    const kq = await xuLyHangDoi(c.env, 50);
    if (kq.gui || kq.loi) await ghiNhatKy(c.env.DB, { nguoi: c.get("user").email, hanh_dong: "Gửi ngay mail đến hạn", sau: kq });   // TDH-059: moi thay doi deu log
    return c.json({ ok: true, ...kq });
  });
  r.post("/mail/gui-lai", async (c: C) => {
    const b = await c.req.json<{ ids: number[] }>();
    if (!b.ids?.length) return c.json({ error: "THAM_SO_SAI" }, 400);
    const rs = await c.env.DB.prepare("UPDATE mail_hang_doi SET trang_thai = 'cho', so_lan = 0, loi = NULL, hen_gio = ? WHERE id IN (SELECT value FROM json_each(?)) AND trang_thai IN ('loi', 'huy')")
      .bind(nowVN(), JSON.stringify(b.ids)).run();
    await ghiNhatKy(c.env.DB, { nguoi: c.get("user").email, hanh_dong: "Gửi lại mail lỗi / đã huỷ", sau: { so_thu: rs.meta.changes } });
    c.executionCtx.waitUntil(xuLyHangDoi(c.env).catch((e) => console.error("xu ly hang doi", e)));
    return c.json({ ok: true, so_thu: rs.meta.changes });
  });
  r.post("/mail/huy", async (c: C) => {
    const b = await c.req.json<{ ids: number[] }>();
    if (!b.ids?.length) return c.json({ error: "THAM_SO_SAI" }, 400);
    const rs = await c.env.DB.prepare("UPDATE mail_hang_doi SET trang_thai = 'huy' WHERE id IN (SELECT value FROM json_each(?)) AND trang_thai IN ('cho', 'loi')").bind(JSON.stringify(b.ids)).run();
    await ghiNhatKy(c.env.DB, { nguoi: c.get("user").email, hanh_dong: "Huỷ mail chờ gửi", sau: { so_thu: rs.meta.changes } });
    return c.json({ ok: true, so_thu: rs.meta.changes });
  });
}

import { Hono, type Context } from "hono";
import type { Env } from "../types";
import { verifySessionMiddleware, daDuyet } from "../middleware/session";
import { dangKyQuanTri } from "./quanTri";
import { tinhKy, docCauHinh } from "../lib/tinh";
import { cuoiTuan, homNayVN, khoangDoanhThu, kyCong, kyHopLe, kyTienVe, nowVN } from "../lib/ky";
import { chuanCa, chuanNgay, ghiCaKy, guiSuaDtDvbh, keoCaDvbh, type CaVao } from "../lib/dvbh";
import { docCaOdoo } from "../lib/odoo";
import { dangKyMail } from "./mail";
import { dangKyToi } from "./toi";
import { dangKyDrive } from "./drive";
import { dangKyHoSo } from "./hoSo";
import { dangKyCaHoaDon } from "./caHoaDon";
import { dangKyPhanHoi, kiemPaTienVe, ghiPaPhieu } from "./phanHoi";
import { dangKyDotDuyet, demEo } from "./dotDuyet";
import { theoDoiKyMo } from "../lib/theoDoi";
import { docCaTinh, EO_TT, lenhGhiEo, maSdt, suaDt } from "../lib/eoDt";

type C = Context<{ Bindings: Env }>;
const r = new Hono<{ Bindings: Env }>();
r.use("*", verifySessionMiddleware, daDuyet);
// Sau moi thao tac GHI thanh cong co the doi so cua KTV -> ghi nhan KTV nao doi, luc nao (cot "Cap nhat gan nhat" o man gui mail). Loi o day chi log.
r.use("*", async (c, next) => {
  await next();
  if (c.req.method === "GET" || c.res.status >= 400 || /^\/api\/(mail|gmail|tai-khoan|dot-duyet|ca-van-de\/gui-dvbh|ca-hoa-don\/xem-truoc)/.test(new URL(c.req.url).pathname)) return;
  try { await theoDoiKyMo(c.env.DB); } catch (e) { console.error("theo doi thay doi", e); }
});
dangKyQuanTri(r);

const nguoi = (c: C) => c.get("user").email;
const denHopLe = (s: string | undefined) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);
async function ghiNhatKy(db: D1Database, x: { nguoi: string; hanh_dong: string; doi_tuong?: string | null; ky?: string | null; truoc?: unknown; sau?: unknown; ly_do?: string | null;
  /** DU moi ca / phieu bi tac dong (doi_tuong chi ghi vai ma dau) -> lich su tung ca / phieu */ lien_quan?: { loai: "ca" | "phieu"; ma: string[] } }) {
  // vai_tro: vai trò người thao tác lúc ghi (TDH-059 — mọi thay đổi lưu người, vai trò, lúc, trước / sau, lý do)
  const nk = await db.prepare(`INSERT INTO nhat_ky (luc, nguoi, hanh_dong, doi_tuong, ky, truoc, sau, ly_do, vai_tro)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, (SELECT vai_tro FROM users WHERE email = ?)) RETURNING id`)
    .bind(nowVN(), x.nguoi, x.hanh_dong, x.doi_tuong ?? null, x.ky ?? null,
      x.truoc === undefined ? null : JSON.stringify(x.truoc), x.sau === undefined ? null : JSON.stringify(x.sau), x.ly_do ?? null, x.nguoi).first<{ id: number }>();
  const ma = [...new Set((x.lien_quan?.ma ?? []).filter(Boolean))];
  if (nk && ma.length) await db.prepare("INSERT OR IGNORE INTO nhat_ky_doi_tuong (nhat_ky_id, loai, ma) SELECT ?, ?, value FROM json_each(?)").bind(nk.id, x.lien_quan!.loai, JSON.stringify(ma)).run();
}

/**
 * Sua du lieu cua 1 ky (SRS 3 "Sua sau chot"): ky dang mo -> tu do; ky da chot -> chi khi ky ke tiep CHUA chot, bat buoc ly do (ghi nhat ky);
 * ky ke tiep da chot -> khoa (sai sot dieu chinh o ky dang mo).
 */
async function kiemTraSua(db: D1Database, ky: string, lyDo: unknown): Promise<{ ok: true; daChot: boolean } | { ok: false; loi: string }> {
  const [a, b] = await db.batch([
    db.prepare("SELECT trang_thai FROM ky WHERE ky = ?").bind(ky),
    db.prepare("SELECT trang_thai FROM ky WHERE ky = ?").bind(kyCong(ky, 1)),
  ]);
  const daChot = (a.results[0] as any)?.trang_thai === "da_chot";
  if (!daChot) return { ok: true, daChot: false };
  if ((b.results[0] as any)?.trang_thai === "da_chot") return { ok: false, loi: "KY_DA_KHOA" };
  if (!String(lyDo ?? "").trim()) return { ok: false, loi: "CAN_LY_DO_SUA_KY_DA_CHOT" };
  return { ok: true, daChot: true };
}

dangKyMail(r, ghiNhatKy);
dangKyToi(r, ghiNhatKy);
dangKyDrive(r, ghiNhatKy);
dangKyCaHoaDon(r, ghiNhatKy);   // Ca xuat hoa don nhap tay / Excel
dangKyHoSo(r);   // Ho so 1 KTV qua moi ky (chi doc)
dangKyDotDuyet(r, ghiNhatKy);   // Dot duyet sua DT (TDH-059 phan 12)
dangKyPhanHoi(r, ghiNhatKy);   // Phan hoi KTV - van phong + GS tham dinh (TDH-059)   // Google Drive luu anh phan anh (TDH-059)   // Cong KTV / GS (TDH-059)

// ---------- Ky ----------
r.get("/ky", async (c) => {
  const rs = await c.env.DB.prepare(
    `WITH k AS (SELECT ky FROM ky UNION SELECT DISTINCT ky FROM ca_dvbh UNION SELECT DISTINCT ky FROM tien_ve UNION SELECT DISTINCT ky FROM so_du_dau_ky
                UNION SELECT DISTINCT ky FROM khoan_khac)
     SELECT k.ky, COALESCE(t.trang_thai, 'mo') AS trang_thai, t.chot_luc, t.chot_boi,
            (SELECT COUNT(*) FROM ca_dvbh WHERE ky = k.ky) AS so_ca, (SELECT COUNT(*) FROM tien_ve WHERE ky = k.ky) AS so_phieu,
            (SELECT MAX(hoan_thanh) FROM ca_dvbh WHERE ky = k.ky) AS ca_moi_nhat, (SELECT MAX(ngay_ht) FROM tien_ve WHERE ky = k.ky) AS tv_moi_nhat
     FROM k LEFT JOIN ky t ON t.ky = k.ky ORDER BY k.ky DESC`).all();
  const ds = rs.results as any[];
  // mac dinh: ky cu nhat chua chot (co du lieu, <= ky cua hom nay); khong co -> ky doanh thu hom nay
  const homNay = homNayVN();
  const kyHomNay = homNay.slice(0, 4) + homNay.slice(5, 7);
  const mo = ds.filter((x) => x.trang_thai !== "da_chot" && x.ky <= kyCong(kyHomNay, 1)).map((x) => x.ky).sort();
  return c.json({ ds, mac_dinh: mo[0] ?? kyHomNay, hom_nay: homNay });
});

// ---------- Tong hop / chi tiet ----------
r.get("/tong-hop", async (c) => {
  const ky = c.req.query("ky");
  if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
  const den = denHopLe(c.req.query("den"));
  const kq = await tinhKy(c.env.DB, ky, den);
  const [chot, lan] = await c.env.DB.batch([
    c.env.DB.prepare("SELECT * FROM chot_ky_ktv WHERE ky = ?").bind(ky),
    c.env.DB.prepare("SELECT loai, MAX(luc) AS luc FROM lan_chay WHERE ky = ? OR ky IS NULL GROUP BY loai").bind(ky),
  ]);
  const demLoai: Record<string, { n: number; tien: number }> = {};
  for (const t of kq.tien_ve) { const d = (demLoai[t.loai] ??= { n: 0, tien: 0 }); d.n++; d.tien += t.so_tien; }
  const demCa: Record<string, number> = {};
  for (const x of kq.ca) demCa[x.ly_do || "Cần mua"] = (demCa[x.ly_do || "Cần mua"] ?? 0) + 1;
  return c.json({
    ky, den, trang_thai: kq.trang_thai, khoang_dt: kq.khoang_dt, khoang_tv: kq.khoang_tv, nguon_du_kt: kq.nguon_du_kt,
    ktv: kq.ktv, so_ca: kq.ca.length, dem_ca: demCa, dem_tien_ve: demLoai, chot: chot.results, lan_chay: lan.results, eo: await demEo(c.env.DB, ky),
  });
});

r.get("/ktv/:id", async (c) => {
  const ky = c.req.query("ky");
  if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
  const id = c.req.param("id");
  const kq = await tinhKy(c.env.DB, ky, denHopLe(c.req.query("den")));
  const info = await c.env.DB.prepare("SELECT * FROM ktv WHERE id_ktv = ?").bind(id).first();
  const ma = await c.env.DB.prepare("SELECT ma_kt FROM ma_ke_toan WHERE id_ktv = ?").bind(id).all<{ ma_kt: string }>();
  return c.json({
    info, ma_kt: ma.results.map((x) => x.ma_kt), dong: kq.ktv.find((x) => x.id_ktv === id) ?? null,
    ca: kq.ca.filter((x) => (x.id_ktv || "(không rõ KTV)") === id), tien_ve: kq.tien_ve.filter((x) => x.id_ktv === id),
    khoan: kq.khoan.filter((x) => x.id_ktv === id), trang_thai: kq.trang_thai,
  });
});

r.get("/ca", async (c) => {
  const ky = c.req.query("ky");
  if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
  const kq = await tinhKy(c.env.DB, ky, denHopLe(c.req.query("den")));
  return c.json({ ca: kq.ca, trang_thai: kq.trang_thai });
});

r.get("/tien-ve", async (c) => {
  const ky = c.req.query("ky");
  if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
  const kq = await tinhKy(c.env.DB, ky, denHopLe(c.req.query("den")));
  return c.json({ tien_ve: kq.tien_ve, khoan: kq.khoan, trang_thai: kq.trang_thai });
});

r.get("/theo-tuan", async (c) => {
  const ky = c.req.query("ky");
  if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
  const kq = await tinhKy(c.env.DB, ky, null);
  const tuan = new Map<string, { tuan: string; den: string; so_ca: number; dt_lk: number; can_mua: number; tien_ve: number; so_phieu: number }>();
  const lay = (t: string) => { let x = tuan.get(t); if (!x) { x = { tuan: t, den: cuoiTuan(t), so_ca: 0, dt_lk: 0, can_mua: 0, tien_ve: 0, so_phieu: 0 }; tuan.set(t, x); } return x; };
  for (const x of kq.ca) { const t = lay(x.tuan); t.so_ca++; t.dt_lk += x.dt_lk; t.can_mua += x.can_mua; }
  for (const x of kq.tien_ve) if (x.loai === "mua") { const t = lay(x.tuan); t.tien_ve += x.tinh; t.so_phieu++; }
  const ds = [...tuan.values()].sort((a, b) => a.tuan.localeCompare(b.tuan));
  const du = kq.ktv.reduce((s, x) => s + x.du_kt, 0);
  const dieuChinh = kq.ktv.reduce((s, x) => s + x.dieu_chinh - x.tru_luong - x.cat_ma, 0);
  let lkCan = 0, lkMua = 0;
  const out = ds.map((t) => { lkCan += t.can_mua; lkMua += t.tien_ve; return { ...t, lk_can_mua: lkCan, lk_tien_ve: lkMua }; });
  return c.json({ tuan: out, du_kt: du, khoan_rong: dieuChinh, khoang_dt: kq.khoang_dt, khoang_tv: kq.khoang_tv });
});

// ---------- Ca doanh thu co van de (chu he thong 2026-12-19) ----------
// Danh sach ca can soat DT: tien < 1.000d (hoac am) o DT SP / LK / DV, co DT san pham > 0, DT dich vu > 150.000d - xet tren so DVBH GOC.
// Moi ca: sua DT (dung so moi de tinh, giu qua dong bo) hoac xac nhan DT dung; DS da sua gui DVBH de sua ben goc.
// Sua / xac nhan chi khi ky cua ca CHUA chot (giong sua phieu thu).
// Chi xet KTV thuoc DS can mua (chu he thong 2026-12-19 "chi xu ly cac ID ktv thuoc danh sach can mua") = danh ba KTV co nhom thuoc cau hinh
// "nhom phai mua" (Tinh MN, Tinh MB, BH HCM, BH HN, CTV 24h). Ca DA sua DT van hien du KTV ngoai DS (so sua van dang dung khi tinh).
const NGUONG_DV = 150000;
async function dsKtvCanMua(db: D1Database): Promise<Set<string>> {
  const cfg = await docCauHinh(db);
  const nhom = new Set(cfg.nhom_phai_mua.map((x) => x.normalize("NFC").trim()));
  const rs = await db.prepare("SELECT id_ktv, nhom FROM ktv WHERE nhom IS NOT NULL").all<{ id_ktv: string; nhom: string }>();
  return new Set(rs.results.filter((x) => nhom.has(x.nhom.normalize("NFC").trim())).map((x) => x.id_ktv));
}
function vanDeCa(x: { goc_sp: number; goc_lk: number; goc_dv: number }): string[] {
  const nho = (v: number) => v < 0 || (v > 0 && v < 1000);
  const out: string[] = [];
  if (nho(x.goc_sp) || nho(x.goc_lk) || nho(x.goc_dv)) out.push("Tiền < 1.000đ");
  if (x.goc_sp > 0) out.push("Có DT sản phẩm");
  if (x.goc_dv > NGUONG_DV) out.push("DT dịch vụ > 150k");
  return out;
}
r.get("/ca-van-de", async (c) => {
  const ky = c.req.query("ky");
  if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
  const [kq, canMua, dnRs] = await Promise.all([tinhKy(c.env.DB, ky, null), dsKtvCanMua(c.env.DB),
    // tinh trang duyet EO cua tung ca da sua DT: dong moi nhat con y nghia (phan 13 - chi de canh bao, khong anh huong so tinh)
    c.env.DB.prepare(`SELECT d.id, d.id_ca, d.pa_id, d.goc_sp, d.goc_lk, d.goc_dv, d.ly_do_xu_ly, COALESCE(d.dot, (SELECT c.dot FROM de_nghi_dt c WHERE c.id_ca = d.id_ca AND c.trang_thai = 'cho' AND c.dot IS NOT NULL LIMIT 1)) AS dot, t.viec_eo AS ma_eo, ${EO_TT} AS tt
      FROM de_nghi_dt d LEFT JOIN dot_duyet t ON t.ma = d.dot WHERE d.ky = ? AND d.id IN (SELECT MAX(id) FROM de_nghi_dt WHERE loai = 'sua_dt' AND trang_thai <> 'huy' GROUP BY id_ca) AND d.trang_thai <> 'tra_ve'`).bind(ky).all<any>()]);
  const deNghi = new Map<string, any>(dnRs.results.map((d) => [d.id_ca, d]));
  const tatCa = kq.ca.map((x) => ({ x, vd: vanDeCa(x) }));
  const ds = tatCa.filter((o) => (o.vd.length && canMua.has(o.x.id_ktv)) || o.x.sua_tt || deNghi.has(o.x.id));
  const ngoaiDs = tatCa.filter((o) => o.vd.length && !o.x.sua_tt && !canMua.has(o.x.id_ktv)).length;
  const xl = new Map<string, any>();
  if (ds.length) {
    const rs = await c.env.DB.prepare("SELECT * FROM ca_sua_dt WHERE id_ca IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ds.map((o) => o.x.id))).all<any>();
    for (const r0 of rs.results) xl.set(r0.id_ca, r0);
  }
  const rows = ds.map(({ x, vd }) => {
    const s = xl.get(x.id) ?? null;
    // DVBH da sua ben goc = so DVBH hien tai trung so app da sua
    const dvbhDaSua = !!s && s.trang_thai === "sua" && x.goc_sp === (s.dt_sp ?? 0) && x.goc_lk === (s.dt_lk ?? 0) && x.goc_dv === (s.dt_dv ?? 0);
    return { ...x, van_de: vd, xu_ly: s, dvbh_da_sua: dvbhDaSua, eo: deNghi.get(x.id) ?? null };
  });
  return c.json({ rows, trang_thai: kq.trang_thai, nguong_dv: NGUONG_DV, so_ca_ngoai_ds: ngoaiDs });
});
r.post("/ca-van-de/xu-ly", async (c) => {
  const b = await c.req.json<{ ids: string[]; hanh_dong: "sua" | "dung" | "bo"; dt_sp?: unknown; dt_lk?: unknown; dt_dv?: unknown; ghi_chu?: string }>();
  if (!Array.isArray(b.ids) || !b.ids.length || b.ids.length > 2000 || !["sua", "dung", "bo"].includes(b.hanh_dong)) return c.json({ error: "DU_LIEU_SAI" }, 400);
  if (b.hanh_dong === "sua" && b.ids.length !== 1) return c.json({ error: "SUA_DT_TUNG_CA" }, 400);
  const so = (v: unknown) => { const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[.,\s]/g, "")); return Number.isFinite(n) && n >= 0 ? n : NaN; };
  const moi = { sp: so(b.dt_sp ?? 0), lk: so(b.dt_lk ?? 0), dv: so(b.dt_dv ?? 0) };
  if (b.hanh_dong === "sua" && [moi.sp, moi.lk, moi.dv].some((n) => Number.isNaN(n))) return c.json({ error: "SO_TIEN_SAI" }, 400);
  const db = c.env.DB;
  const ca = (await db.prepare(`SELECT c.id, c.id_ktv, c.dt_sp, c.dt_lk, c.dt_dv, COALESCE(d.chuyen_ky, c.ky) AS ky FROM ca_dvbh c LEFT JOIN ca_dieu_chinh d ON d.id_ca = c.id
    WHERE c.id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(b.ids)).all<any>()).results;
  if (!ca.length) return c.json({ error: "KHONG_TIM_THAY" }, 404);
  for (const k of new Set(ca.map((x) => x.ky as string))) if (!(await kyDangMo(db, k))) return c.json({ error: "KY_DA_CHOT_KHONG_SUA_DT", ky: k }, 409);
  if (b.hanh_dong !== "bo") {
    const canMua = await dsKtvCanMua(db);
    const ngoai = ca.filter((x) => !canMua.has(x.id_ktv)).map((x) => x.id as string);
    if (ngoai.length) return c.json({ error: "KTV_NGOAI_DS_CAN_MUA", ky: ngoai.slice(0, 5).join(", ") }, 400);
  }
  const ai = nguoi(c), luc = nowVN(), ghi = String(b.ghi_chu ?? "").trim() || null;
  const ids = ca.map((x) => x.id as string);
  // Sua DT co hieu luc NGAY; thay doi vao so theo doi duyet EO (lib/eoDt.ts) chi de nhac nho (chu he thong 30/12/2026)
  if (b.hanh_dong === "sua") {
    const x = await docCaTinh(db, ca[0].id);
    if (Number(x.dt_sp) === moi.sp && Number(x.dt_lk) === moi.lk && Number(x.dt_dv) === moi.dv) return c.json({ error: "DT_KHONG_DOI" }, 400);
    const k = await suaDt(db, { ca: x, moi, ghi_chu: ghi, nguoi: ai, vai_tro: c.get("user").vai_tro });
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Sửa DT ca", doi_tuong: [x.id, k.sdt].filter(Boolean).join(" · "), ky: x.ky, truoc: { dt_sp: k.truoc.sp, dt_lk: k.truoc.lk, dt_dv: k.truoc.dv },
      sau: { dt_sp: moi.sp, dt_lk: moi.lk, dt_dv: moi.dv, ghi_chu: ghi }, lien_quan: { loai: "ca", ma: [x.id] } });
    return c.json({ ok: true, so_ca: 1, sdt: k.sdt });
  }
  const truoc = (await db.prepare("SELECT * FROM ca_sua_dt WHERE id_ca IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).all<any>()).results;
  const daSua = new Map(truoc.filter((t) => t.trang_thai === "sua").map((t) => [t.id_ca as string, t]));
  const stmts: D1PreparedStatement[] = [];
  for (const x of ca) {
    // ca da sua ve lai so DVBH = 1 lan doi DT nua => cung vao so EO (hoac xoa khoi so neu chua gui)
    const s = daSua.get(x.id);
    if (s) stmts.push(...(await lenhGhiEo(db, { ca: x, truoc: { sp: Number(s.dt_sp) || 0, lk: Number(s.dt_lk) || 0, dv: Number(s.dt_dv) || 0 }, moi: { sp: Number(x.dt_sp) || 0, lk: Number(x.dt_lk) || 0, dv: Number(x.dt_dv) || 0 },
      ghi_chu: ghi ?? (b.hanh_dong === "dung" ? "Xác nhận số DVBH đúng" : "Bỏ sửa DT, về số DVBH"), nguoi: ai, vai_tro: c.get("user").vai_tro })));
    if (b.hanh_dong === "bo") { stmts.push(db.prepare("DELETE FROM ca_sua_dt WHERE id_ca = ?").bind(x.id)); continue; }
    stmts.push(db.prepare(`INSERT OR REPLACE INTO ca_sua_dt (id_ca, trang_thai, dt_sp, dt_lk, dt_dv, goc_sp, goc_lk, goc_dv, ghi_chu, nguoi, luc, gui_dvbh_luc, gui_dvbh_nguoi)
      VALUES (?, 'dung', NULL, NULL, NULL, ?, ?, ?, ?, ?, ?, NULL, NULL)`).bind(x.id,
      Number(x.dt_sp) || 0, Number(x.dt_lk) || 0, Number(x.dt_dv) || 0, ghi, ai, luc));
  }
  for (let i = 0; i < stmts.length; i += 100) await db.batch(stmts.slice(i, i + 100));
  await ghiNhatKy(db, { nguoi: ai, hanh_dong: b.hanh_dong === "dung" ? "Xác nhận DT ca đúng" : "Bỏ xử lý DT ca", doi_tuong: ids.slice(0, 5).join(", ") + (ids.length > 5 ? ` +${ids.length - 5}` : ""), ky: ca[0].ky, lien_quan: { loai: "ca", ma: ids },
    truoc: truoc.length ? truoc : undefined, sau: { so_ca: ids.length, ghi_chu: ghi, ve_so_dvbh: daSua.size || undefined } });
  return c.json({ ok: true, so_ca: ids.length, ve_so_dvbh: daSua.size });
});
r.post("/ca-van-de/gui-dvbh", async (c) => {
  const b = await c.req.json<{ ids: string[]; huy?: boolean }>();
  if (!Array.isArray(b.ids) || !b.ids.length || b.ids.length > 2000) return c.json({ error: "DU_LIEU_SAI" }, 400);
  const db = c.env.DB, ai = nguoi(c), luc = nowVN();
  const rs = await db.prepare(`UPDATE ca_sua_dt SET gui_dvbh_luc = ?, gui_dvbh_nguoi = ? WHERE trang_thai = 'sua' AND id_ca IN (SELECT value FROM json_each(?))`)
    .bind(b.huy ? null : luc, b.huy ? null : ai, JSON.stringify(b.ids)).run();
  const n = rs.meta.changes ?? 0;
  await ghiNhatKy(db, { nguoi: ai, hanh_dong: b.huy ? "Bỏ đánh dấu gửi DVBH (DS sửa DT)" : "Đánh dấu đã gửi DVBH (DS sửa DT)", doi_tuong: b.ids.slice(0, 5).join(", ") + (b.ids.length > 5 ? ` +${b.ids.length - 5}` : ""), sau: { so_ca: n }, lien_quan: { loai: "ca", ma: b.ids } });
  return c.json({ ok: true, so_ca: n });
});

// Gui DS sua DT thang sang DVBH qua API (2026-12-19). ids = ca da sua (trang_thai 'sua'); bo trong = moi ca da sua CHUA gui cua ky.
// DVBH ghi xong (hoac so DVBH da trung) -> danh dau da gui; lech_goc / khong tim thay / loi -> giu "chua gui", tra danh sach de xem.
r.post("/ca-van-de/gui-dvbh-api", async (c) => {
  const b = await c.req.json<{ ids?: string[]; ky?: string }>();
  const db = c.env.DB, ai = nguoi(c);
  let ds: any[];
  if (Array.isArray(b.ids) && b.ids.length) {
    if (b.ids.length > 2000) return c.json({ error: "DU_LIEU_SAI" }, 400);
    ds = (await db.prepare("SELECT * FROM ca_sua_dt WHERE trang_thai = 'sua' AND id_ca IN (SELECT value FROM json_each(?))").bind(JSON.stringify(b.ids)).all<any>()).results;
  } else {
    if (!kyHopLe(b.ky)) return c.json({ error: "KY_SAI" }, 400);
    ds = (await db.prepare(`SELECT s.* FROM ca_sua_dt s JOIN ca_dvbh c ON c.id = s.id_ca LEFT JOIN ca_dieu_chinh d ON d.id_ca = c.id
      WHERE s.trang_thai = 'sua' AND s.gui_dvbh_luc IS NULL AND COALESCE(d.chuyen_ky, c.ky) = ?`).bind(b.ky).all<any>()).results;
  }
  if (!ds.length) return c.json({ error: "KHONG_CO_CA_DA_SUA" }, 400);
  if (ds.length > 2000) return c.json({ error: "QUA_NHIEU_CA", so_ca: ds.length }, 400);
  let kq;
  try {
    kq = await guiSuaDtDvbh(c.env, ds.map((s) => ({ id: s.id_ca, dt_san_pham: s.dt_sp ?? 0, dt_linh_kien: s.dt_lk ?? 0, dt_dich_vu: s.dt_dv ?? 0,
      goc_san_pham: s.goc_sp ?? 0, goc_linh_kien: s.goc_lk ?? 0, goc_dich_vu: s.goc_dv ?? 0, ly_do: s.ghi_chu ? `Mua LK: ${s.ghi_chu}` : null, nguoi: s.nguoi })));
  } catch (e) {
    // Loi -> khong danh dau gi, ca giu "Da sua · chua gui" -> nguoi dung dung du phong Xuat DS sua (Excel) + Danh dau da gui.
    const m = String((e as Error).message);
    if (m === "CHUA_CO_KHOA_DVBH") return c.json({ error: m }, 503);
    if (m === "DVBH_HTTP_404") return c.json({ error: "DVBH_CHUA_CO_CONG_SUA_DT", chi_tiet: m }, 502);
    if (m === "DVBH_HTTP_401" || m === "DVBH_HTTP_403") return c.json({ error: "DVBH_TU_CHOI_KHOA", chi_tiet: m }, 502);
    return c.json({ error: "GUI_DVBH_LOI", chi_tiet: m }, 502);
  }
  const xong = [...kq.da_ghi, ...kq.khong_doi], luc = nowVN();
  if (xong.length) await db.prepare("UPDATE ca_sua_dt SET gui_dvbh_luc = ?, gui_dvbh_nguoi = ? WHERE id_ca IN (SELECT value FROM json_each(?))")
    .bind(luc, `${ai} (API)`, JSON.stringify(xong)).run();
  const tom = { da_ghi: kq.da_ghi.length, khong_doi: kq.khong_doi.length, khong_tim_thay: kq.khong_tim_thay.length, lech_goc: kq.lech_goc.length, loi: kq.loi.length };
  await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Gửi DS sửa DT sang DVBH (API)", doi_tuong: ds.slice(0, 5).map((s) => s.id_ca).join(", ") + (ds.length > 5 ? ` +${ds.length - 5}` : ""),
    ky: b.ky ?? null, sau: { ...tom, chua_xong: [...kq.khong_tim_thay, ...kq.lech_goc.map((x) => x.id), ...kq.loi.map((x) => x.id)].slice(0, 50) }, lien_quan: { loai: "ca", ma: ds.map((s) => s.id_ca) } });
  return c.json({ ok: true, ...tom, chi_tiet: kq });
});

// Thong tin co ban 1 ca tu API ca Odoo cua Giam doc (lib/odoo.ts, dem 30 phut). Moi vai tro da duyet xem duoc.
r.get("/ca-odoo/:ma", async (c) => {
  const ma = c.req.param("ma").replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z0-9._-]{3,40}$/.test(ma)) return c.json({ error: "MA_CA_SAI" }, 400);
  try {
    const ca = await docCaOdoo(c.env, ma, c.executionCtx);
    return c.json({ ca });
  } catch (e) {
    const m = String((e as Error).message);
    return c.json({ error: m.startsWith("ODOO_HTTP_") ? "ODOO_LOI" : m, chi_tiet: m }, m === "CHUA_CO_KHOA_ODOO" ? 503 : 502);
  }
});

// ---------- Dieu chinh ca ----------
r.put("/ca/dieu-chinh", async (c) => {
  const b = await c.req.json<{ ids: string[]; van_can_mua?: 0 | 1; chuyen_ky?: string | null; ghi_chu?: string; ly_do?: string }>();
  if (!Array.isArray(b.ids) || !b.ids.length || b.ids.length > 5000) return c.json({ error: "IDS_SAI" }, 400);
  if (b.chuyen_ky != null && b.chuyen_ky !== "" && !kyHopLe(b.chuyen_ky)) return c.json({ error: "KY_SAI" }, 400);
  const db = c.env.DB;
  const kyCa = await db.prepare("SELECT DISTINCT COALESCE(d.chuyen_ky, c.ky) AS ky FROM ca_dvbh c LEFT JOIN ca_dieu_chinh d ON d.id_ca = c.id WHERE c.id IN (SELECT value FROM json_each(?))")
    .bind(JSON.stringify(b.ids)).all<{ ky: string }>();
  const cacKy = new Set(kyCa.results.map((x) => x.ky));
  if (b.chuyen_ky) cacKy.add(b.chuyen_ky);
  for (const k of cacKy) { const kt = await kiemTraSua(db, k, b.ly_do); if (!kt.ok) return c.json({ error: kt.loi, ky: k }, 409); }
  const luc = nowVN(), ai = nguoi(c);
  const sets: string[] = [];
  if (b.van_can_mua !== undefined) sets.push(`van_can_mua = ${b.van_can_mua ? 1 : 0}`);
  if (b.chuyen_ky !== undefined) sets.push("chuyen_ky = excluded.chuyen_ky");
  if (b.ghi_chu !== undefined) sets.push("ghi_chu = excluded.ghi_chu");
  if (!sets.length) return c.json({ error: "KHONG_CO_THAY_DOI" }, 400);
  await db.prepare(
    `INSERT INTO ca_dieu_chinh (id_ca, van_can_mua, chuyen_ky, ghi_chu, sua_boi, sua_luc)
     SELECT value, ?, ?, ?, ?, ? FROM json_each(?) WHERE 1
     ON CONFLICT(id_ca) DO UPDATE SET ${sets.join(", ")}, sua_boi = excluded.sua_boi, sua_luc = excluded.sua_luc`)
    .bind(b.van_can_mua ? 1 : 0, b.chuyen_ky || null, b.ghi_chu ?? null, ai, luc, JSON.stringify(b.ids)).run();
  await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Điều chỉnh ca", doi_tuong: b.ids.slice(0, 20).join(", ") + (b.ids.length > 20 ? ` +${b.ids.length - 20}` : ""),
    ky: [...cacKy].join(","), sau: { van_can_mua: b.van_can_mua, chuyen_ky: b.chuyen_ky, ghi_chu: b.ghi_chu }, ly_do: b.ly_do, lien_quan: { loai: "ca", ma: b.ids } });
  return c.json({ ok: true, so_ca: b.ids.length });
});

// ---------- Dong bo DVBH ----------
r.post("/dong-bo-dvbh", async (c) => {
  const { ky, ly_do } = await c.req.json<{ ky: string; ly_do?: string }>();
  if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
  const kt = await kiemTraSua(c.env.DB, ky, ly_do);
  if (!kt.ok) return c.json({ error: kt.loi }, 409);
  const [tu, den] = khoangDoanhThu(ky);
  const homNay = homNayVN();
  let rows: CaVao[];
  try { rows = await keoCaDvbh(c.env, tu, den < homNay ? den : homNay); }
  catch (e) { return c.json({ error: "DONG_BO_LOI", chi_tiet: String((e as Error).message) }, 502); }
  const ds = rows.map(chuanCa).filter((x): x is NonNullable<typeof x> => !!x);
  const luc = nowVN();
  const kq = await ghiCaKy(c.env.DB, ky, ds, "api", luc);
  await c.env.DB.prepare("INSERT INTO lan_chay (loai, ky, luc, nguoi, so_dong, ket_qua) VALUES ('dong_bo_dvbh', ?, ?, ?, ?, ?)")
    .bind(ky, luc, nguoi(c), kq.ghi, JSON.stringify({ ...kq, nhan: rows.length, loi_dong: rows.length - ds.length })).run();
  if (kt.daChot) await ghiNhatKy(c.env.DB, { nguoi: nguoi(c), hanh_dong: "Đồng bộ DVBH kỳ đã chốt", ky, ly_do });
  await ghiNhatKy(c.env.DB, { nguoi: nguoi(c), hanh_dong: "Đồng bộ DVBH", ky, sau: { ...kq, nhan: rows.length }, ly_do: ly_do ?? null });
  return c.json({ ok: true, ...kq, nhan: rows.length });
});

/** Du phong: tai file Excel ca DVBH (trinh duyet doc file -> JSON). Cung cot nhu API. */
r.post("/import/dvbh", async (c) => {
  const b = await c.req.json<{ ky: string; rows: CaVao[]; ten_file?: string; ly_do?: string }>();
  if (!kyHopLe(b.ky) || !Array.isArray(b.rows)) return c.json({ error: "DU_LIEU_SAI" }, 400);
  const kt = await kiemTraSua(c.env.DB, b.ky, b.ly_do);
  if (!kt.ok) return c.json({ error: kt.loi }, 409);
  const ds = b.rows.map(chuanCa).filter((x): x is NonNullable<typeof x> => !!x);
  const luc = nowVN();
  const kq = await ghiCaKy(c.env.DB, b.ky, ds, "excel", luc);
  await c.env.DB.prepare("INSERT INTO lan_chay (loai, ky, luc, nguoi, ten_file, so_dong, ket_qua) VALUES ('import_dvbh_excel', ?, ?, ?, ?, ?, ?)")
    .bind(b.ky, luc, nguoi(c), b.ten_file ?? null, kq.ghi, JSON.stringify({ ...kq, nhan: b.rows.length, loi_dong: b.rows.length - ds.length })).run();
  if (kt.daChot) await ghiNhatKy(c.env.DB, { nguoi: nguoi(c), hanh_dong: "Import ca DVBH kỳ đã chốt", ky: b.ky, ly_do: b.ly_do });
  await ghiNhatKy(c.env.DB, { nguoi: nguoi(c), hanh_dong: "Import ca DVBH (file)", ky: b.ky, sau: { ...kq, nhan: b.rows.length }, ly_do: b.ly_do ?? null });
  return c.json({ ok: true, ...kq, nhan: b.rows.length });
});

// ---------- Import file MISA (So tien gui ngan hang) ----------
interface PhieuVao { ngay_ht: unknown; ngay_ct?: unknown; so_ct: string; dien_giai?: string; tk_doi_ung?: string; so_tien: unknown;
  ma_dt?: string; ten_dt?: string; ma_nv?: string; ten_nv?: string; muc?: string; ten_muc?: string }
r.post("/import/misa", async (c) => {
  const b = await c.req.json<{ rows: PhieuVao[]; ten_file?: string; ly_do?: string }>();
  if (!Array.isArray(b.rows) || !b.rows.length) return c.json({ error: "FILE_TRONG" }, 400);
  const lanSo = new Map<string, number>();
  const ds = b.rows.map((x) => {
    const ht = chuanNgay(x.ngay_ht)?.slice(0, 10);
    const so_ct = String(x.so_ct ?? "").trim();
    if (!ht || !so_ct) return null;
    const dong = (lanSo.get(so_ct) ?? 0) + 1; lanSo.set(so_ct, dong);
    const s = (v: unknown) => (v == null || String(v).trim() === "" ? null : String(v).trim());
    return { so_ct, dong, ky: kyTienVe(ht), ngay_ht: ht, ngay_ct: chuanNgay(x.ngay_ct)?.slice(0, 10) ?? null, dien_giai: s(x.dien_giai), tk_doi_ung: s(x.tk_doi_ung),
      so_tien: Number(String(x.so_tien ?? 0).replace(/,/g, "")) || 0, ma_dt: s(x.ma_dt), ten_dt: s(x.ten_dt), ma_nv: s(x.ma_nv), ten_nv: s(x.ten_nv),
      muc: s(x.muc), ten_muc: s(x.ten_muc) };
  }).filter((x): x is NonNullable<typeof x> => !!x);
  if (!ds.length) return c.json({ error: "KHONG_DOC_DUOC_DONG_NAO" }, 400);
  const cacKy = [...new Set(ds.map((x) => x.ky))];
  const kyDaChot: string[] = [];
  for (const k of cacKy) { const kt = await kiemTraSua(c.env.DB, k, b.ly_do); if (!kt.ok) return c.json({ error: kt.loi, ky: k }, 409); if (kt.daChot) kyDaChot.push(k); }
  const db = c.env.DB, luc = nowVN();
  const lan = await db.prepare("INSERT INTO lan_chay (loai, ky, luc, nguoi, ten_file, so_dong) VALUES ('import_misa', ?, ?, ?, ?, ?) RETURNING id")
    .bind(cacKy.join(","), luc, nguoi(c), b.ten_file ?? null, ds.length).first<{ id: number }>();
  // File la LUY KE tu ngay 1 cua thang -> moi thang co trong file: thay toan bo phieu cua thang den ngay lon nhat cua file
  // (khoa (so_ct, dong) vi 1 chung tu co the nhieu dong).
  const stmts: D1PreparedStatement[] = [];
  let truoc = 0, suaTay = 0;
  const phieuTay: any[] = [];   // phieu sua / them tay sap bi file ghi de - ghi vao lich su cua chinh phieu do
  for (const k of cacKy) {
    const max = ds.filter((x) => x.ky === k).reduce((m, x) => (x.ngay_ht > m ? x.ngay_ht : m), "");
    const dem = await db.prepare("SELECT COUNT(*) AS n, SUM(sua_boi IS NOT NULL) AS s FROM tien_ve WHERE ky = ? AND ngay_ht <= ?").bind(k, max).first<{ n: number; s: number | null }>();
    truoc += dem?.n ?? 0; suaTay += dem?.s ?? 0;
    if (dem?.s) phieuTay.push(...(await db.prepare("SELECT * FROM tien_ve WHERE ky = ? AND ngay_ht <= ? AND sua_boi IS NOT NULL").bind(k, max).all()).results);
    stmts.push(db.prepare("DELETE FROM tien_ve WHERE ky = ? AND ngay_ht <= ?").bind(k, max));
  }
  for (let i = 0; i < ds.length; i += 300) {
    stmts.push(db.prepare(
      `INSERT OR REPLACE INTO tien_ve (so_ct, dong, ky, ngay_ht, ngay_ct, dien_giai, tk_doi_ung, so_tien, ma_dt, ten_dt, ma_nv, ten_nv, muc, ten_muc, lan_import)
       SELECT json_extract(value,'$.so_ct'), json_extract(value,'$.dong'), json_extract(value,'$.ky'), json_extract(value,'$.ngay_ht'), json_extract(value,'$.ngay_ct'),
              json_extract(value,'$.dien_giai'), json_extract(value,'$.tk_doi_ung'), json_extract(value,'$.so_tien'), json_extract(value,'$.ma_dt'),
              json_extract(value,'$.ten_dt'), json_extract(value,'$.ma_nv'), json_extract(value,'$.ten_nv'), json_extract(value,'$.muc'),
              json_extract(value,'$.ten_muc'), ? FROM json_each(?)`).bind(lan?.id ?? null, JSON.stringify(ds.slice(i, i + 300))));
  }
  for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
  const xoa = Math.max(0, truoc - ds.length);
  // phieu sua / them tay trong app (cot sua_boi) bi file ghi de - file ke toan la goc
  const ketQua = { ky: cacKy, ghi: ds.length, truoc_day: truoc, xoa_phieu_khong_con: xoa, bo_qua: b.rows.length - ds.length, sua_tay_bi_ghi_de: suaTay };
  await db.prepare("UPDATE lan_chay SET ket_qua = ? WHERE id = ?").bind(JSON.stringify(ketQua), lan?.id).run();
  for (const k of kyDaChot) await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: "Import MISA kỳ đã chốt", ky: k, ly_do: b.ly_do });
  // TDH-059: moi lan import deu vao nhat ky (truoc day chi ghi lan_chay)
  await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: "Import file MISA", doi_tuong: b.ten_file ?? null, ky: [...cacKy].join(","), sau: ketQua, ly_do: b.ly_do ?? null });
  const theoKhoa = new Map(ds.map((x) => [`${x.so_ct}#${x.dong}`, x as Record<string, unknown>]));
  for (const p of phieuTay) {
    const khoa = `${p.so_ct}#${p.dong}`, moi = theoKhoa.get(khoa);
    await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: moi ? "File MISA ghi đè phiếu đã sửa tay" : "File MISA xoá phiếu thêm / sửa tay (không có trong file)", doi_tuong: khoa, ky: p.ky, truoc: p,
      sau: moi ? Object.fromEntries(COT_SUA_TV.filter((k) => String(p[k] ?? "") !== String(moi[k] ?? "")).map((k) => [k, { truoc: p[k], sau: moi[k] }])) : undefined, ly_do: b.ten_file ?? null });
  }
  return c.json({ ok: true, ...ketQua });
});

// ---------- Sua / them / xoa TUNG phieu thu (chu he thong 2026-12-18: "cho phep sua lai neu thang do chua chot") ----------
// CHI ky DANG MO (chua chot) - khac khoan tay (ky da chot van sua duoc kem ly do): phieu thu ky da chot phai dieu chinh bang khoan tay o ky dang mo.
// Khoa (so_ct, dong) khong doi khi sua; so_ct co "/" nen truyen trong body. Moi thao tac ghi nhat_ky (truoc / sau).
const COT_SUA_TV = ["ngay_ht", "ngay_ct", "dien_giai", "tk_doi_ung", "so_tien", "ma_dt", "ten_dt", "ma_nv", "ten_nv", "muc", "ten_muc"] as const;
async function kyDangMo(db: D1Database, ky: string) {
  return (await db.prepare("SELECT trang_thai FROM ky WHERE ky = ?").bind(ky).first<{ trang_thai: string }>())?.trang_thai !== "da_chot";
}
/** Sua / them / xoa phieu thu THEO PHAN ANH (TDH-059 phan 10): pa_id tuy chon - kiem truoc khi sua, ghi vao nhat ky phan anh sau khi sua */
async function paTheo(c: Context<{ Bindings: Env }>, paId: unknown) {
  if (paId == null || paId === "") return { pa: null as any };
  const k = await kiemPaTienVe(c.env.DB, paId);
  return "loi" in k ? { loi: c.json({ error: k.loi }, k.ma) } : { pa: k.pa };
}
const tienVN = (n: unknown) => Number(n ?? 0).toLocaleString("vi-VN");
function chuanPhieu(x: Record<string, unknown>) {
  const o: Record<string, string | number | null> = {};
  for (const k of COT_SUA_TV) {
    const v = x[k];
    if (k === "so_tien") o[k] = typeof v === "number" ? v : v == null || String(v).trim() === "" ? NaN : Number(String(v).replace(/[.,\s]/g, ""));
    else if (k === "ngay_ht" || k === "ngay_ct") o[k] = chuanNgay(v)?.slice(0, 10) ?? null;
    else o[k] = v == null || String(v).trim() === "" ? null : String(v).trim();
  }
  return o;
}
r.post("/tien-ve/sua", async (c) => {
  const b = await c.req.json<{ so_ct: string; dong: number; phieu: Record<string, unknown>; ly_do?: string; pa_id?: number }>();
  // TDH-059 (da chot 30/12): sua tien ve truc tiep, BAT BUOC ly do + log (moi vai tro duoc sua: Quan tri, Nhap lieu, Ke toan)
  const lyDo = String(b.ly_do ?? "").trim();
  if (!lyDo) return c.json({ error: "CAN_LY_DO_SUA_TIEN_VE" }, 400);
  const db = c.env.DB;
  const cu = await db.prepare("SELECT * FROM tien_ve WHERE so_ct = ? AND dong = ?").bind(String(b.so_ct ?? ""), Number(b.dong)).first<any>();
  if (!cu) return c.json({ error: "KHONG_TIM_THAY" }, 404);
  const moi = chuanPhieu(b.phieu ?? {});
  if (!moi.ngay_ht) return c.json({ error: "THIEU_NGAY_HT" }, 400);
  if (!Number.isFinite(moi.so_tien as number)) return c.json({ error: "SO_TIEN_SAI" }, 400);
  const kyMoi = kyTienVe(moi.ngay_ht as string);
  for (const k of new Set([cu.ky, kyMoi])) if (!(await kyDangMo(db, k))) return c.json({ error: "KY_DA_CHOT_KHONG_SUA_PHIEU", ky: k }, 409);
  const t = await paTheo(c, b.pa_id);
  if ("loi" in t) return t.loi;
  const ai = nguoi(c), luc = nowVN();
  await db.prepare(`UPDATE tien_ve SET ky = ?, ${COT_SUA_TV.map((k) => `${k} = ?`).join(", ")}, sua_boi = ?, sua_luc = ? WHERE so_ct = ? AND dong = ?`)
    .bind(kyMoi, ...COT_SUA_TV.map((k) => moi[k]), ai, luc, cu.so_ct, cu.dong).run();
  const doi = Object.fromEntries(COT_SUA_TV.filter((k) => String(cu[k] ?? "") !== String(moi[k] ?? "")).map((k) => [k, { truoc: cu[k], sau: moi[k] }]));
  await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Sửa phiếu thu", doi_tuong: `${cu.so_ct}#${cu.dong}${t.pa ? ` · PA-${t.pa.id}` : ""}`, ky: kyMoi, truoc: cu, sau: doi, ly_do: lyDo });
  if (t.pa) await ghiPaPhieu(db, t.pa, ai, c.get("user").vai_tro, `Sửa phiếu thu ${cu.so_ct}#${cu.dong}`,
    `${Object.entries(doi).map(([k, v]) => k === "so_tien" ? `số tiền ${tienVN(v.truoc)} → ${tienVN(v.sau)}` : `${k}: ${v.truoc ?? ""} → ${v.sau ?? ""}`).join("; ") || "không đổi"} — ${lyDo}`);
  return c.json({ ok: true, ky: kyMoi, doi: Object.keys(doi) });
});
r.post("/tien-ve/them", async (c) => {
  const b = await c.req.json<{ so_ct: string; phieu: Record<string, unknown>; ly_do?: string; pa_id?: number }>();
  const so_ct = String(b.so_ct ?? "").trim();
  if (!so_ct) return c.json({ error: "THIEU_SO_CT" }, 400);
  const lyDo = String(b.ly_do ?? "").trim();
  if (!lyDo) return c.json({ error: "CAN_LY_DO_SUA_TIEN_VE" }, 400);
  const moi = chuanPhieu(b.phieu ?? {});
  if (!moi.ngay_ht) return c.json({ error: "THIEU_NGAY_HT" }, 400);
  if (!Number.isFinite(moi.so_tien as number) || !moi.so_tien) return c.json({ error: "SO_TIEN_SAI" }, 400);
  const db = c.env.DB, ky = kyTienVe(moi.ngay_ht as string);
  if (!(await kyDangMo(db, ky))) return c.json({ error: "KY_DA_CHOT_KHONG_SUA_PHIEU", ky }, 409);
  const t = await paTheo(c, b.pa_id);
  if ("loi" in t) return t.loi;
  const dong = ((await db.prepare("SELECT MAX(dong) AS m FROM tien_ve WHERE so_ct = ?").bind(so_ct).first<{ m: number | null }>())?.m ?? 0) + 1;
  const ai = nguoi(c), luc = nowVN();
  await db.prepare(`INSERT INTO tien_ve (so_ct, dong, ky, ${COT_SUA_TV.join(", ")}, sua_boi, sua_luc, them_tay) VALUES (?, ?, ?, ${COT_SUA_TV.map(() => "?").join(", ")}, ?, ?, 1)`)
    .bind(so_ct, dong, ky, ...COT_SUA_TV.map((k) => moi[k]), ai, luc).run();
  await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Thêm phiếu thu tay", doi_tuong: `${so_ct}#${dong}${t.pa ? ` · PA-${t.pa.id}` : ""}`, ky, sau: moi, ly_do: lyDo });
  if (t.pa) await ghiPaPhieu(db, t.pa, ai, c.get("user").vai_tro, `Thêm phiếu thu ${so_ct}#${dong}`, `${tienVN(moi.so_tien)} · NV ${moi.ma_nv ?? ""} — ${lyDo}`);
  return c.json({ ok: true, ky, dong });
});
r.post("/tien-ve/xoa", async (c) => {
  const b = await c.req.json<{ so_ct: string; dong: number; ly_do?: string; pa_id?: number }>();
  const db = c.env.DB;
  const cu = await db.prepare("SELECT * FROM tien_ve WHERE so_ct = ? AND dong = ?").bind(String(b.so_ct ?? ""), Number(b.dong)).first<any>();
  if (!cu) return c.json({ error: "KHONG_TIM_THAY" }, 404);
  if (!(await kyDangMo(db, cu.ky))) return c.json({ error: "KY_DA_CHOT_KHONG_SUA_PHIEU", ky: cu.ky }, 409);
  if (!String(b.ly_do ?? "").trim()) return c.json({ error: "CAN_LY_DO_XOA" }, 400);
  const t = await paTheo(c, b.pa_id);
  if ("loi" in t) return t.loi;
  await db.prepare("DELETE FROM tien_ve WHERE so_ct = ? AND dong = ?").bind(cu.so_ct, cu.dong).run();
  await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: "Xoá phiếu thu", doi_tuong: `${cu.so_ct}#${cu.dong}${t.pa ? ` · PA-${t.pa.id}` : ""}`, ky: cu.ky, truoc: cu, ly_do: b.ly_do });
  if (t.pa) await ghiPaPhieu(db, t.pa, nguoi(c), c.get("user").vai_tro, `Xoá phiếu thu ${cu.so_ct}#${cu.dong}`, `${tienVN(cu.so_tien)} · NV ${cu.ma_nv ?? ""} — ${b.ly_do}`);
  return c.json({ ok: true });
});

// ---------- Khoan tay: tru luong / cat ma / dieu chinh ----------
const LOAI_KHOAN = ["tru_luong", "cat_ma", "dieu_chinh"] as const;
const TEN_KHOAN: Record<string, string> = { tru_luong: "Trừ lương", cat_ma: "Tiền cắt mã", dieu_chinh: "Điều chỉnh" };
/** "1.500.000" / "1,500,000" / "1500000 đ" -> 1500000 (truoc 29/12/2026 dang co dau cham bi bo qua im lang); khong doc duoc -> NaN */
function docTien(v: unknown): number {
  if (typeof v === "number") return v;
  const s = String(v ?? "").replace(/[\sđ₫]/gi, "");
  if (!s) return NaN;
  return /^-?\d{1,3}([.,]\d{3})+$/.test(s) ? Number(s.replace(/[.,]/g, "")) : Number(s.replace(/,/g, ""));
}
/** ID KTV dung chu hoa / thuong nhu trong danh muc; khong co -> null */
async function mapIdKtv(db: D1Database) {
  const rs = await db.prepare("SELECT id_ktv FROM ktv UNION SELECT id_ktv FROM ma_ke_toan").all<{ id_ktv: string }>();
  return new Map(rs.results.map((x) => [x.id_ktv.toLowerCase(), x.id_ktv]));
}
/** Danh sach khoan tay: 1 ky hoac moi ky (khong co ?ky) */
r.get("/khoan", async (c) => {
  const ky = c.req.query("ky");
  if (ky && !kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
  const rs = await c.env.DB.prepare(`SELECT x.id, x.loai, x.ky, x.id_ktv, x.so_tien, x.ngay, x.ghi_chu, x.tao_boi, x.tao_luc, k.ten, k.nhom,
      CASE WHEN t.trang_thai = 'da_chot' THEN 1 ELSE 0 END AS da_chot
    FROM khoan_khac x LEFT JOIN ktv k ON k.id_ktv = x.id_ktv LEFT JOIN ky t ON t.ky = x.ky ${ky ? "WHERE x.ky = ?" : ""} ORDER BY x.ky DESC, x.id DESC`).bind(...(ky ? [ky] : [])).all();
  return c.json({ rows: rs.results });
});
interface KhoanVao { ky: string; loai: string; id_ktv: string; so_tien: unknown; ngay?: string | null; ghi_chu?: string | null; ly_do?: string; xac_nhan_trung?: boolean }
/** Kiem + chuan hoa 1 khoan nhap tay; boId = khoan dang sua (khong tinh trung voi chinh no) */
async function kiemKhoan(db: D1Database, b: KhoanVao, boId: number | null) {
  if (!LOAI_KHOAN.includes(b.loai as any) || !kyHopLe(b.ky)) return { loi: "DU_LIEU_SAI" };
  const so_tien = docTien(b.so_tien);
  if (!Number.isFinite(so_tien) || !so_tien || (b.loai !== "dieu_chinh" && so_tien < 0)) return { loi: "SO_TIEN_SAI" };
  const id_ktv = (await mapIdKtv(db)).get(String(b.id_ktv ?? "").trim().toLowerCase());
  if (!id_ktv) return { loi: "KHONG_CO_KTV" };
  if (!b.xac_nhan_trung) {
    const cu = await db.prepare("SELECT so_tien, ghi_chu FROM khoan_khac WHERE ky = ? AND loai = ? AND id_ktv = ? AND id <> ? ORDER BY id").bind(b.ky, b.loai, id_ktv, boId ?? 0).all<{ so_tien: number; ghi_chu: string | null }>();
    if (cu.results.length) return { loi: "KHOAN_TRUNG", chi_tiet: `${id_ktv} đã có ${cu.results.length} khoản ${TEN_KHOAN[b.loai].toLowerCase()} trong kỳ: ${cu.results.map((x) => Math.round(x.so_tien).toLocaleString("vi-VN")).join(", ")} đ.` };
  }
  return { o: { loai: b.loai, id_ktv, so_tien, ngay: chuanNgay(b.ngay)?.slice(0, 10) ?? null, ghi_chu: String(b.ghi_chu ?? "").trim() || null } };
}
r.post("/khoan", async (c) => {
  const b = await c.req.json<KhoanVao>(), db = c.env.DB;
  const k = await kiemKhoan(db, b, null);
  if (!k.o) return c.json({ error: k.loi, chi_tiet: k.chi_tiet }, k.loi === "KHOAN_TRUNG" ? 409 : 400);
  const kt = await kiemTraSua(db, b.ky, b.ly_do);
  if (!kt.ok) return c.json({ error: kt.loi }, 409);
  const x = await db.prepare("INSERT INTO khoan_khac (loai, ky, id_ktv, so_tien, ngay, ghi_chu, tao_boi, tao_luc) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id")
    .bind(k.o.loai, b.ky, k.o.id_ktv, k.o.so_tien, k.o.ngay, k.o.ghi_chu, nguoi(c), nowVN()).first<{ id: number }>();
  await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: "Thêm khoản tay", doi_tuong: k.o.id_ktv, ky: b.ky, sau: { id: x?.id, ...k.o }, ly_do: b.ly_do });
  return c.json({ ok: true, id: x?.id });
});
r.put("/khoan/:id", async (c) => {
  const b = await c.req.json<KhoanVao>(), db = c.env.DB;
  const cu = await db.prepare("SELECT * FROM khoan_khac WHERE id = ?").bind(+c.req.param("id")).first<any>();
  if (!cu) return c.json({ error: "KHONG_TIM_THAY" }, 404);
  // chi do trung khi doi loai / doi nguoi (sua so tien cua khoan san co khong phai la them trung)
  const doiKhoa = b.loai !== cu.loai || String(b.id_ktv ?? "").toLowerCase() !== String(cu.id_ktv).toLowerCase();
  const k = await kiemKhoan(db, { ...b, ky: cu.ky, xac_nhan_trung: b.xac_nhan_trung || !doiKhoa }, cu.id);
  if (!k.o) return c.json({ error: k.loi, chi_tiet: k.chi_tiet }, k.loi === "KHOAN_TRUNG" ? 409 : 400);
  const kt = await kiemTraSua(db, cu.ky, b.ly_do);
  if (!kt.ok) return c.json({ error: kt.loi }, 409);
  await db.prepare("UPDATE khoan_khac SET loai = ?, id_ktv = ?, so_tien = ?, ngay = ?, ghi_chu = ? WHERE id = ?").bind(k.o.loai, k.o.id_ktv, k.o.so_tien, k.o.ngay, k.o.ghi_chu, cu.id).run();
  await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: "Sửa khoản tay", doi_tuong: k.o.id_ktv, ky: cu.ky, truoc: cu, sau: k.o, ly_do: b.ly_do });
  return c.json({ ok: true });
});
/** Xoa nhieu khoan: 1 ky khong duoc sua -> khong xoa khoan nao */
r.post("/khoan/xoa", async (c) => {
  const b = await c.req.json<{ ids: number[]; ly_do?: string }>(), db = c.env.DB;
  if (!Array.isArray(b.ids) || !b.ids.length) return c.json({ error: "IDS_SAI" }, 400);
  const ds = (await db.prepare("SELECT * FROM khoan_khac WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(b.ids)).all<any>()).results;
  if (!ds.length) return c.json({ error: "KHONG_TIM_THAY" }, 404);
  const cacKy = [...new Set(ds.map((x) => x.ky as string))];
  for (const ky of cacKy) { const kt = await kiemTraSua(db, ky, b.ly_do); if (!kt.ok) return c.json({ error: kt.loi, ky }, 409); }
  await db.prepare("DELETE FROM khoan_khac WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ds.map((x) => x.id))).run();
  for (const ky of cacKy) { const x = ds.filter((d) => d.ky === ky); await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: "Xoá khoản tay", doi_tuong: x.length === 1 ? x[0].id_ktv : `${x.length} khoản`, ky, truoc: x, ly_do: b.ly_do }); }
  return c.json({ ok: true, xoa: ds.length });
});
r.post("/import/khoan", async (c) => {
  const b = await c.req.json<{ loai: string; ky: string; rows: { id_ktv: string; so_tien: unknown; ghi_chu?: string; ngay?: string }[]; thay_the?: boolean; ten_file?: string; ly_do?: string }>();
  if (!LOAI_KHOAN.includes(b.loai as any) || !kyHopLe(b.ky) || !Array.isArray(b.rows)) return c.json({ error: "DU_LIEU_SAI" }, 400);
  const kt = await kiemTraSua(c.env.DB, b.ky, b.ly_do);
  if (!kt.ok) return c.json({ error: kt.loi }, 409);
  const db = c.env.DB, luc = nowVN(), ai = nguoi(c);
  const ktvCo = await mapIdKtv(db);
  const doc = b.rows.map((x, i) => { const id = String(x.id_ktv ?? "").trim(); return { dong: i + 1, goc: x.so_tien, id_ktv: ktvCo.get(id.toLowerCase()) ?? id, so_tien: docTien(x.so_tien), ghi_chu: x.ghi_chu ?? null, ngay: chuanNgay(x.ngay)?.slice(0, 10) ?? null }; });
  const ds = doc.filter((x) => x.id_ktv && Number.isFinite(x.so_tien) && x.so_tien !== 0);
  // dong bi bo qua phai bao ra; file khong co dong hop le nao -> dung (khong xoa khoan cu khi chon "Thay toan bo")
  const boQua = doc.filter((x) => !ds.includes(x)).map((x) => `dòng dữ liệu ${x.dong} (${x.id_ktv || "thiếu ID KTV"}: ${x.goc ?? "trống"})`);
  if (!ds.length) return c.json({ error: "KHONG_CO_DONG_HOP_LE", chi_tiet: boQua.slice(0, 5).join("; ") }, 400);
  const la = ds.filter((x) => !ktvCo.has(x.id_ktv.toLowerCase())).map((x) => x.id_ktv);
  const lan = await db.prepare(`INSERT INTO lan_chay (loai, ky, luc, nguoi, ten_file, so_dong, ket_qua) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`)
    .bind(`import_${b.loai}`, b.ky, luc, ai, b.ten_file ?? null, ds.length, JSON.stringify({ ghi: ds.length, id_la: la.slice(0, 50), thay_the: !!b.thay_the })).first<{ id: number }>();
  const stmts: D1PreparedStatement[] = [];
  if (b.thay_the) stmts.push(db.prepare("DELETE FROM khoan_khac WHERE ky = ? AND loai = ?").bind(b.ky, b.loai));
  for (const x of ds) stmts.push(db.prepare("INSERT INTO khoan_khac (loai, ky, id_ktv, so_tien, ngay, ghi_chu, lan_import, tao_boi, tao_luc) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(b.loai, b.ky, x.id_ktv, x.so_tien, x.ngay, x.ghi_chu, lan?.id ?? null, ai, luc));
  for (let i = 0; i < stmts.length; i += 100) await db.batch(stmts.slice(i, i + 100));
  if (kt.daChot) await ghiNhatKy(db, { nguoi: ai, hanh_dong: `Import ${b.loai} kỳ đã chốt`, ky: b.ky, sau: { so_dong: ds.length }, ly_do: b.ly_do });
  return c.json({ ok: true, ghi: ds.length, id_la: la, bo_qua: boQua });
});

r.delete("/khoan/:id", async (c) => {
  const db = c.env.DB;
  const k = await db.prepare("SELECT * FROM khoan_khac WHERE id = ?").bind(+c.req.param("id")).first<any>();
  if (!k) return c.json({ error: "KHONG_TIM_THAY" }, 404);
  const lyDo = c.req.query("ly_do");
  const kt = await kiemTraSua(db, k.ky, lyDo);
  if (!kt.ok) return c.json({ error: kt.loi }, 409);
  await db.prepare("DELETE FROM khoan_khac WHERE id = ?").bind(k.id).run();
  await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: "Xoá khoản tay", doi_tuong: k.id_ktv, ky: k.ky, truoc: k, ly_do: lyDo });
  return c.json({ ok: true });
});

// ---------- Danh muc ----------
const BANG: Record<string, { ten: string; khoa: string[]; cot: string[] }> = {
  ktv: { ten: "ktv", khoa: ["id_ktv"], cot: ["id_ktv", "ten", "nhom", "tinh", "truong_nhom", "da_nghi", "ghi_chu"] },
  "ma-ke-toan": { ten: "ma_ke_toan", khoa: ["ma_kt"], cot: ["ma_kt", "id_ktv", "ten_ke_toan", "nhom"] },
  "cong-ty-nop-thay": { ten: "cong_ty_nop_thay", khoa: ["ma_doi_tuong", "ma_nv"], cot: ["ma_doi_tuong", "ma_nv", "ten_doi_tuong", "ghi_chu"] },
  "vung-khong-can-mua": { ten: "vung_khong_can_mua", khoa: ["ghep"], cot: ["ghep", "tinh", "huyen", "mien", "ghi_chu"] },
};
r.get("/danh-muc/:bang", async (c) => {
  const d = BANG[c.req.param("bang")];
  if (!d) return c.json({ error: "BANG_SAI" }, 404);
  const rs = await c.env.DB.prepare(`SELECT ${d.cot.join(", ")} FROM ${d.ten} ORDER BY ${d.khoa.join(", ")}`).all();
  return c.json({ rows: rs.results });
});
r.post("/danh-muc/:bang", async (c) => {
  const d = BANG[c.req.param("bang")];
  if (!d) return c.json({ error: "BANG_SAI" }, 404);
  const b = await c.req.json<{ rows: Record<string, unknown>[]; cu?: Record<string, unknown> }>();
  const rows = (b.rows ?? []).map((x) => {
    const o: Record<string, unknown> = {};
    for (const k of d.cot) { const v = x[k]; o[k] = v == null || String(v).trim() === "" ? null : k === "da_nghi" ? (v === true || v === 1 || v === "1" ? 1 : 0) : String(v).trim(); }
    if (d.ten === "vung_khong_can_mua" && !o.ghep && o.tinh) o.ghep = `${o.tinh} ${o.huyen ?? "All"}`;
    if (d.ten === "ma_ke_toan" && o.ma_kt) o.ma_kt = String(o.ma_kt).toUpperCase();
    return o;
  }).filter((o) => d.khoa.every((k) => o[k]));
  if (!rows.length) return c.json({ error: "THIEU_KHOA" }, 400);
  const db = c.env.DB, ai = nguoi(c);
  const stmts: D1PreparedStatement[] = [];
  if (b.cu && d.khoa.some((k) => b.cu![k] !== rows[0][k])) stmts.push(db.prepare(`DELETE FROM ${d.ten} WHERE ${d.khoa.map((k) => `${k} = ?`).join(" AND ")}`).bind(...d.khoa.map((k) => b.cu![k])));
  for (const o of rows) stmts.push(db.prepare(`INSERT OR REPLACE INTO ${d.ten} (${d.cot.join(", ")}) VALUES (${d.cot.map(() => "?").join(", ")})`).bind(...d.cot.map((k) => o[k] ?? null)));
  for (let i = 0; i < stmts.length; i += 100) await db.batch(stmts.slice(i, i + 100));
  await ghiNhatKy(db, { nguoi: ai, hanh_dong: `Sửa danh mục ${d.ten}`, doi_tuong: rows.slice(0, 5).map((o) => d.khoa.map((k) => o[k]).join("|")).join(", ") + (rows.length > 5 ? ` +${rows.length - 5}` : ""),
    truoc: b.cu, sau: rows.length === 1 ? rows[0] : { so_dong: rows.length } });
  return c.json({ ok: true, ghi: rows.length });
});
r.post("/danh-muc/:bang/xoa", async (c) => {
  const d = BANG[c.req.param("bang")];
  if (!d) return c.json({ error: "BANG_SAI" }, 404);
  const b = await c.req.json<{ rows: Record<string, unknown>[] }>();
  const db = c.env.DB;
  for (const o of b.rows ?? []) await db.prepare(`DELETE FROM ${d.ten} WHERE ${d.khoa.map((k) => `${k} = ?`).join(" AND ")}`).bind(...d.khoa.map((k) => o[k] ?? null)).run();
  await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: `Xoá danh mục ${d.ten}`, truoc: b.rows });
  return c.json({ ok: true });
});

r.get("/cau-hinh", async (c) => c.json(await docCauHinh(c.env.DB)));
r.put("/cau-hinh", async (c) => {
  const b = await c.req.json<Record<string, unknown>>();
  const cu = await docCauHinh(c.env.DB);
  const ok = ["ty_le_tinh", "ty_le_hn_hcm", "tinh_khong_mua", "nhom_phai_mua"];
  for (const k of ok) if (b[k] !== undefined) {
    const v = Array.isArray(b[k]) ? JSON.stringify(b[k]) : String(Number(b[k]));
    await c.env.DB.prepare("INSERT OR REPLACE INTO cau_hinh (khoa, gia_tri) VALUES (?, ?)").bind(k, v).run();
  }
  await ghiNhatKy(c.env.DB, { nguoi: nguoi(c), hanh_dong: "Sửa cấu hình", truoc: cu, sau: b });
  return c.json({ ok: true });
});

// So du dau ky nhap tay (ky dau tien dung app)
r.post("/so-du-dau-ky", async (c) => {
  const b = await c.req.json<{ ky: string; rows: { id_ktv: string; so_tien: unknown; ghi_chu?: string }[] }>();
  if (!kyHopLe(b.ky)) return c.json({ error: "KY_SAI" }, 400);
  const kt = await kiemTraSua(c.env.DB, b.ky, "nhap so du");
  if (!kt.ok) return c.json({ error: kt.loi }, 409);
  const db = c.env.DB;
  const stmts = [db.prepare("DELETE FROM so_du_dau_ky WHERE ky = ?").bind(b.ky),
    ...b.rows.filter((x) => x.id_ktv).map((x) => db.prepare("INSERT OR REPLACE INTO so_du_dau_ky (ky, id_ktv, so_tien, ghi_chu) VALUES (?, ?, ?, ?)")
      .bind(b.ky, String(x.id_ktv).trim(), Number(x.so_tien) || 0, x.ghi_chu ?? null))];
  for (let i = 0; i < stmts.length; i += 100) await db.batch(stmts.slice(i, i + 100));
  await ghiNhatKy(db, { nguoi: nguoi(c), hanh_dong: "Nhập số dư đầu kỳ", ky: b.ky, sau: { so_dong: b.rows.length } });
  return c.json({ ok: true, ghi: b.rows.length });
});

// ---------- Chot ky ----------
r.post("/chot-ky", async (c) => {
  const b = await c.req.json<{ ky: string; ly_do?: string }>();
  if (!kyHopLe(b.ky)) return c.json({ error: "KY_SAI" }, 400);
  const db = c.env.DB;
  const truoc = await db.prepare("SELECT trang_thai FROM ky WHERE ky = ?").bind(kyCong(b.ky, -1)).first<{ trang_thai: string }>();
  const coDuTruoc = await db.prepare("SELECT 1 FROM so_du_dau_ky WHERE ky = ? LIMIT 1").bind(b.ky).first();
  if (!coDuTruoc && truoc?.trang_thai !== "da_chot") return c.json({ error: "KY_TRUOC_CHUA_CHOT" }, 409);
  const kt = await kiemTraSua(db, b.ky, b.ly_do);
  if (!kt.ok) return c.json({ error: kt.loi }, 409);
  // TDH-059 phan 12b: chot lai ky da co khoan dieu chinh (tu phan anh, ghi o ky sau) => sai lech do bi tinh 2 lan. Muon chot lai: xoa khoan do o Khoan tay truoc
  if (kt.daChot) {
    const kh = (await db.prepare("SELECT DISTINCT d.id FROM khoan_khac k JOIN de_nghi_dt d ON d.id = k.de_nghi_id WHERE d.ky = ? LIMIT 10").bind(b.ky).all<{ id: number }>()).results;
    // ca hoa don cua ky nay da tru bang khoan o ky sau: chot lai co the tinh lai ca do => tru 2 lan
    const hd = (await db.prepare("SELECT h.id_ca FROM ca_hoa_don h JOIN khoan_khac k ON k.ca_hoa_don = h.id_ca WHERE h.cach = 'khoan' AND h.ky = ? LIMIT 10").bind(b.ky).all<{ id_ca: string }>()).results;
    if (hd.length) return c.json({ error: "KY_CO_KHOAN_DIEU_CHINH", chi_tiet: `Ca xuất hoá đơn: ${hd.map((x) => x.id_ca).join(", ")}` }, 409);
    if (kh.length) return c.json({ error: "KY_CO_KHOAN_DIEU_CHINH", chi_tiet: kh.map((x) => maSdt(x.id)).join(", ") }, 409);
  }
  const kq = await tinhKy(db, b.ky, null);
  const luc = nowVN(), ai = nguoi(c);
  const cu = kt.daChot ? (await db.prepare("SELECT SUM(no_chot) AS no, SUM(can_dat) AS dat FROM chot_ky_ktv WHERE ky = ?").bind(b.ky).first()) : null;
  const stmts: D1PreparedStatement[] = [db.prepare("DELETE FROM chot_ky_ktv WHERE ky = ?").bind(b.ky)];
  for (const d of kq.ktv) stmts.push(db.prepare(
    `INSERT INTO chot_ky_ktv (ky, id_ktv, du_kt, dt_lk, can_mua_ca, dieu_chinh, tong_can_mua, tien_ve, cat_ma, da_mua, tru_luong, no_chot, can_dat, dang_hoat_dong)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(b.ky, d.id_ktv, d.du_kt, d.dt_lk, d.can_mua_ca, d.dieu_chinh, d.tong_can_mua, d.tien_ve,
      d.cat_ma, d.da_mua, d.tru_luong, d.no_chot, d.can_dat, d.dang_hoat_dong ? 1 : 0));
  stmts.push(db.prepare("INSERT INTO ky (ky, trang_thai, chot_luc, chot_boi) VALUES (?, 'da_chot', ?, ?) ON CONFLICT(ky) DO UPDATE SET trang_thai = 'da_chot', chot_luc = excluded.chot_luc, chot_boi = excluded.chot_boi")
    .bind(b.ky, luc, ai));
  for (let i = 0; i < stmts.length; i += 100) await db.batch(stmts.slice(i, i + 100));
  const tong = { no_chot: kq.ktv.reduce((s, x) => s + x.no_chot, 0), can_dat: kq.ktv.reduce((s, x) => s + x.can_dat, 0), so_ktv: kq.ktv.length };
  await ghiNhatKy(db, { nguoi: ai, hanh_dong: kt.daChot ? "Chốt lại kỳ" : "Chốt kỳ", ky: b.ky, truoc: cu, sau: tong, ly_do: b.ly_do });
  return c.json({ ok: true, ...tong });
});

/** Nhat ky: loc O MAY CHU (nguoi / vai tro / hanh dong chon nhieu noi "|", tu - den ngay, q = ma ca / so phieu / PA- / KTV / ly do). Tra toi da NK_TOI_DA dong moi nhat + tong so khop */
const NK_TOI_DA = 1000;
r.get("/nhat-ky", async (c) => {
  const dk: string[] = [], gt: unknown[] = [];
  const nhieu = (ten: string, cot: string) => { const v = (c.req.query(ten) ?? "").split("|").filter(Boolean); if (v.length) { dk.push(`${cot} IN (SELECT value FROM json_each(?))`); gt.push(JSON.stringify(v)); } };
  nhieu("nguoi", "n.nguoi"); nhieu("vai_tro", "COALESCE(n.vai_tro, '-')"); nhieu("hanh_dong", "n.hanh_dong");
  const tu = denHopLe(c.req.query("tu")), den = denHopLe(c.req.query("den")), q = (c.req.query("q") ?? "").trim();
  if (tu) { dk.push("n.luc >= ?"); gt.push(tu); }
  if (den) { dk.push("n.luc <= ?"); gt.push(`${den} 23:59:59`); }
  if (q) { const l = `%${q.replace(/[!%_]/g, (m) => "!" + m)}%`;
    dk.push("(n.doi_tuong LIKE ? ESCAPE '!' OR n.ly_do LIKE ? ESCAPE '!' OR n.id IN (SELECT nhat_ky_id FROM nhat_ky_doi_tuong WHERE ma LIKE ? ESCAPE '!'))"); gt.push(l, l, l); }
  const w = dk.length ? `WHERE ${dk.join(" AND ")}` : "";
  const [rs, t] = await c.env.DB.batch<any>([
    c.env.DB.prepare(`SELECT n.*, (SELECT COUNT(*) FROM nhat_ky_doi_tuong d WHERE d.nhat_ky_id = n.id) AS so_lien_quan FROM nhat_ky n ${w} ORDER BY n.id DESC LIMIT ${NK_TOI_DA}`).bind(...gt),
    c.env.DB.prepare(`SELECT COUNT(*) AS n FROM nhat_ky n ${w}`).bind(...gt),
  ]);
  return c.json({ rows: rs.results, tong: t.results[0]?.n ?? 0, toi_da: NK_TOI_DA });
});
/** Gia tri de chon trong bo loc nhat ky + so dong */
r.get("/nhat-ky/gia-tri", async (c) => {
  const [a, b, d] = await c.env.DB.batch<any>(["nguoi", "COALESCE(vai_tro, '-')", "hanh_dong"].map((k) => c.env.DB.prepare(`SELECT ${k} AS v, COUNT(*) AS n FROM nhat_ky GROUP BY 1 ORDER BY 2 DESC`)));
  return c.json({ nguoi: a.results, vai_tro: b.results, hanh_dong: d.results });
});
/** Lich su cua 1 ca (ma ca) / 1 phieu thu (so_ct#dong): bang lien quan + dong cu chi co doi_tuong ("A, B +3", "A · SDT-1 · PA-2") */
r.get("/lich-su", async (c) => {
  const loai = c.req.query("loai") ?? "", ma = (c.req.query("ma") ?? "").trim();
  if (!["ca", "phieu"].includes(loai) || !ma) return c.json({ error: "THAM_SO_SAI" }, 400);
  const rs = await c.env.DB.prepare(`SELECT id, luc, nguoi, vai_tro, hanh_dong, doi_tuong, truoc, sau, ly_do FROM nhat_ky
      WHERE id IN (SELECT nhat_ky_id FROM nhat_ky_doi_tuong WHERE loai = ?1 AND ma = ?2)
        OR instr(', ' || replace(replace(COALESCE(doi_tuong, ''), ' · ', ', '), ' +', ', +') || ', ', ', ' || ?2 || ', ') > 0
      ORDER BY id DESC LIMIT 200`).bind(loai, ma).all();
  return c.json({ rows: rs.results });
});
r.get("/lan-chay", async (c) => {
  const rs = await c.env.DB.prepare("SELECT * FROM lan_chay ORDER BY id DESC LIMIT 500").all();
  return c.json({ rows: rs.results });
});

// Tim nhanh toan he thong: KTV, ma ke toan, ma ca, so chung tu
r.get("/tim-nhanh", async (c) => {
  const q = (c.req.query("q") ?? "").trim();
  if (q.length < 2) return c.json({ nhom: [] });
  const like = `%${q.replace(/[!%_]/g, (m) => "!" + m)}%`;
  const [k, m, ca, tv] = await c.env.DB.batch([
    c.env.DB.prepare("SELECT id_ktv, ten, nhom FROM ktv WHERE id_ktv LIKE ? ESCAPE '!' OR ten LIKE ? ESCAPE '!' LIMIT 6").bind(like, like),
    c.env.DB.prepare("SELECT ma_kt, id_ktv, ten_ke_toan FROM ma_ke_toan WHERE ma_kt LIKE ? ESCAPE '!' OR ten_ke_toan LIKE ? ESCAPE '!' LIMIT 6").bind(like, like),
    c.env.DB.prepare("SELECT id, ky, id_ktv, hoan_thanh FROM ca_dvbh WHERE id LIKE ? ESCAPE '!' ORDER BY hoan_thanh DESC LIMIT 6").bind(like),
    c.env.DB.prepare("SELECT so_ct, ky, ma_nv, ten_nv, so_tien FROM tien_ve WHERE so_ct LIKE ? ESCAPE '!' OR ten_nv LIKE ? ESCAPE '!' ORDER BY ngay_ht DESC LIMIT 6").bind(like, like),
  ]);
  return c.json({ nhom: [
    { l: "KTV", ds: k.results }, { l: "Mã kế toán", ds: m.results }, { l: "Ca DVBH", ds: ca.results }, { l: "Phiếu thu", ds: tv.results },
  ] });
});

export default r;

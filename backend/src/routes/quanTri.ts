/**
 * Tai khoan (phan quyen) + Nhac nho du lieu khai bao chua du (2026-12-14).
 * Dang ky vao router /api (da co verifySession + daDuyet kiem quyen theo duong dan - xem middleware/session.ts).
 */
import type { Context, Hono } from "hono";
import type { Env } from "../types";
import { VAI_TRO } from "../middleware/session";
import { nowVN, kyHopLe } from "../lib/ky";
import { tinhKy } from "../lib/tinh";

type C = Context<{ Bindings: Env }>;
const nguoi = (c: C) => c.get("user").email;
async function ghiNhatKy(db: D1Database, nguoi: string, hanh_dong: string, doi_tuong: string | null, truoc: unknown, sau: unknown, ly_do?: string | null) {
  await db.prepare(`INSERT INTO nhat_ky (luc, nguoi, hanh_dong, doi_tuong, truoc, sau, ly_do, vai_tro)
    VALUES (?, ?, ?, ?, ?, ?, ?, (SELECT vai_tro FROM users WHERE email = ?))`)
    .bind(nowVN(), nguoi, hanh_dong, doi_tuong, truoc === undefined ? null : JSON.stringify(truoc), sau === undefined ? null : JSON.stringify(sau), ly_do ?? null, nguoi).run();
}
const TRANG_THAI = ["Cho duyet", "Da duyet", "Khoa"];
const mangChuoi = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.map((x) => String(x ?? "").trim()).filter(Boolean))] : []);
const docMang = (s: string | null | undefined): string[] => { try { const a = JSON.parse(s ?? "[]"); return Array.isArray(a) ? a.map(String) : []; } catch { return []; } };
/**
 * Pham vi theo vai tro (TDH-059 phan 2): KTV can >= 1 ma KTV co trong danh ba Linh kien; GS can >= 1 khu vuc co trong danh ba (gan tay du phong -
 * tu dong theo Gmail GS cua app Linh kien khi app do tra them). Vai khac => xoa ca 2. Tra { id_ktv, khu_vuc_gs } (JSON) hoac { loi }.
 */
async function phamViVaiTro(db: D1Database, vai: string | null, idKtv: string[], khuVuc: string[]) {
  if (vai === "KTV") {
    if (!idKtv.length) return { loi: "CAN_MA_KTV" };
    const co = (await db.prepare("SELECT ma_ktv FROM lk_danh_ba WHERE ma_ktv IN (SELECT value FROM json_each(?))").bind(JSON.stringify(idKtv)).all<{ ma_ktv: string }>()).results.map((x) => x.ma_ktv);
    const thieu = idKtv.filter((x) => !co.includes(x));
    if (thieu.length) return { loi: "MA_KTV_KHONG_CO", chi_tiet: thieu.join(", ") };
    return { id_ktv: JSON.stringify(idKtv), khu_vuc_gs: null };
  }
  if (vai === "GS") {
    if (!khuVuc.length) return { loi: "CAN_KHU_VUC" };
    const co = (await db.prepare("SELECT DISTINCT khu_vuc_ma FROM lk_danh_ba WHERE khu_vuc_ma IN (SELECT value FROM json_each(?))").bind(JSON.stringify(khuVuc)).all<{ khu_vuc_ma: string }>()).results.map((x) => x.khu_vuc_ma);
    const thieu = khuVuc.filter((x) => !co.includes(x));
    if (thieu.length) return { loi: "KHU_VUC_KHONG_CO", chi_tiet: thieu.join(", ") };
    return { id_ktv: null, khu_vuc_gs: JSON.stringify(khuVuc) };
  }
  return { id_ktv: null, khu_vuc_gs: null };
}

export function dangKyQuanTri(r: Hono<{ Bindings: Env }>) {
  // ---------- Tai khoan ----------
  r.get("/tai-khoan", async (c) => {
    const rs = await c.env.DB.prepare(
      `SELECT u.email, u.ten, u.vai_tro, u.trang_thai_duyet, u.tao_luc, u.duyet_boi, u.duyet_luc, u.id_ktv, u.khu_vuc_gs, u.gan_tu_dong,
              (SELECT MAX(luc) FROM login_log l WHERE l.email = u.email) AS dang_nhap_cuoi,
              (SELECT COUNT(*) FROM login_log l WHERE l.email = u.email) AS so_lan
       FROM users u ORDER BY CASE u.trang_thai_duyet WHEN 'Cho duyet' THEN 0 WHEN 'Da duyet' THEN 1 ELSE 2 END, u.email`).all();
    // KTV dang lam ben app Linh kien ma CHUA co tai khoan (chua dang nhap lan nao, hoac chua co Gmail) -> man Quan ly tai khoan thay du ca nguoi chua vao
    const [chua, dbLuc] = await c.env.DB.batch<any>([
      c.env.DB.prepare(`SELECT ma_ktv, ten, khu_vuc_ma, NULLIF(LOWER(TRIM(COALESCE(l.email, ''))), '') AS email FROM lk_danh_ba l
        WHERE dang_lam = 1 AND NOT EXISTS (SELECT 1 FROM users u WHERE LOWER(u.email) = LOWER(l.email)) ORDER BY ma_ktv`),
      c.env.DB.prepare("SELECT luc, nguoi, so_dong FROM lan_chay WHERE loai = 'dong_bo_linh_kien' ORDER BY id DESC LIMIT 1"),
    ]);
    return c.json({ rows: rs.results, vai_tro: VAI_TRO, chua_vao: chua.results, dong_bo: dbLuc.results[0] ?? null });
  });
  /** Lich su dang nhap: ?email= 1 tai khoan, bo trong = tat ca. Moi nhat truoc, toi da 1.000 dong */
  r.get("/tai-khoan/dang-nhap", async (c) => {
    const email = (c.req.query("email") ?? "").trim().toLowerCase();
    const db = c.env.DB, w = email ? "WHERE LOWER(l.email) = ?" : "", gt = email ? [email] : [];
    const [rs, t] = await db.batch<any>([
      db.prepare(`SELECT l.id, l.email, l.luc, l.ip, l.user_agent, u.ten, u.vai_tro, u.id_ktv FROM login_log l LEFT JOIN users u ON u.email = l.email ${w} ORDER BY l.id DESC LIMIT 1000`).bind(...gt),
      db.prepare(`SELECT COUNT(*) AS n FROM login_log l ${w}`).bind(...gt),
    ]);
    return c.json({ rows: rs.results, tong: t.results[0]?.n ?? 0 });
  });
  /** Danh ba de gan tay: ma KTV (ma, ten, khu vuc, email, dang lam) + danh sach khu vuc (so KTV dang lam) - TDH-059 phan 2 */
  r.get("/tai-khoan/danh-ba", async (c) => {
    const [ktv, kv] = await c.env.DB.batch([
      c.env.DB.prepare("SELECT ma_ktv, ten, khu_vuc_ma, khu_vuc_ten, email, dang_lam FROM lk_danh_ba ORDER BY ma_ktv"),
      c.env.DB.prepare(`SELECT khu_vuc_ma, MAX(khu_vuc_ten) AS khu_vuc_ten, SUM(dang_lam) AS so_ktv FROM lk_danh_ba
        WHERE khu_vuc_ma IS NOT NULL AND khu_vuc_ma <> '' GROUP BY khu_vuc_ma ORDER BY khu_vuc_ma`),
    ]);
    return c.json({ ktv: ktv.results, khu_vuc: kv.results });
  });

  r.post("/tai-khoan", async (c) => {
    const b = await c.req.json<{ email: string; ten?: string; vai_tro: string; id_ktv?: string[]; khu_vuc_gs?: string[] }>();
    const email = String(b.email ?? "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return c.json({ error: "EMAIL_SAI" }, 400);
    if (!VAI_TRO.includes(b.vai_tro as any)) return c.json({ error: "VAI_TRO_SAI" }, 400);
    const co = await c.env.DB.prepare("SELECT 1 FROM users WHERE email = ?").bind(email).first();
    if (co) return c.json({ error: "DA_CO_TAI_KHOAN" }, 409);
    const pv = await phamViVaiTro(c.env.DB, b.vai_tro, mangChuoi(b.id_ktv), mangChuoi(b.khu_vuc_gs));
    if ("loi" in pv) return c.json({ error: pv.loi, chi_tiet: (pv as any).chi_tiet }, 400);
    await c.env.DB.prepare("INSERT INTO users (email, ten, vai_tro, trang_thai_duyet, duyet_boi, duyet_luc, id_ktv, khu_vuc_gs) VALUES (?, ?, ?, 'Da duyet', ?, ?, ?, ?)")
      .bind(email, b.ten?.trim() || null, b.vai_tro, nguoi(c), nowVN(), pv.id_ktv, pv.khu_vuc_gs).run();
    await ghiNhatKy(c.env.DB, nguoi(c), "Thêm tài khoản", email, undefined, { vai_tro: b.vai_tro, id_ktv: docMang(pv.id_ktv), khu_vuc_gs: docMang(pv.khu_vuc_gs) });
    return c.json({ ok: true });
  });

  r.put("/tai-khoan/:email", async (c) => {
    const email = decodeURIComponent(c.req.param("email")).toLowerCase();
    const b = await c.req.json<{ vai_tro?: string | null; trang_thai_duyet?: string; ten?: string; id_ktv?: string[]; khu_vuc_gs?: string[] }>();
    const db = c.env.DB;
    const cu = await db.prepare("SELECT email, ten, vai_tro, trang_thai_duyet, id_ktv, khu_vuc_gs FROM users WHERE LOWER(email) = ?").bind(email).first<any>();
    if (!cu) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const moi = { ten: b.ten !== undefined ? (b.ten.trim() || null) : cu.ten, vai_tro: b.vai_tro !== undefined ? b.vai_tro : cu.vai_tro,
      trang_thai_duyet: b.trang_thai_duyet ?? cu.trang_thai_duyet };
    if (moi.vai_tro !== null && !VAI_TRO.includes(moi.vai_tro)) return c.json({ error: "VAI_TRO_SAI" }, 400);
    if (!TRANG_THAI.includes(moi.trang_thai_duyet)) return c.json({ error: "TRANG_THAI_SAI" }, 400);
    if (moi.trang_thai_duyet === "Da duyet" && !moi.vai_tro) return c.json({ error: "CAN_CHON_VAI_TRO" }, 400);
    // khong tu ha quyen / khoa chinh minh, khong de he thong mat Admin cuoi cung
    const laAdminDangDung = cu.vai_tro === "Admin" && cu.trang_thai_duyet === "Da duyet";
    const conAdmin = moi.vai_tro === "Admin" && moi.trang_thai_duyet === "Da duyet";
    if (laAdminDangDung && !conAdmin) {
      if (cu.email.toLowerCase() === nguoi(c).toLowerCase()) return c.json({ error: "KHONG_TU_HA_QUYEN" }, 409);
      const n = await db.prepare("SELECT COUNT(*) AS n FROM users WHERE vai_tro = 'Admin' AND trang_thai_duyet = 'Da duyet'").first<{ n: number }>();
      if ((n?.n ?? 0) <= 1) return c.json({ error: "CAN_IT_NHAT_1_ADMIN" }, 409);
    }
    // pham vi: khong gui => giu cu (neu van cung vai tro)
    const pv = await phamViVaiTro(db, moi.vai_tro, b.id_ktv !== undefined ? mangChuoi(b.id_ktv) : moi.vai_tro === cu.vai_tro ? docMang(cu.id_ktv) : [],
      b.khu_vuc_gs !== undefined ? mangChuoi(b.khu_vuc_gs) : moi.vai_tro === cu.vai_tro ? docMang(cu.khu_vuc_gs) : []);
    if ("loi" in pv && moi.trang_thai_duyet === "Da duyet") return c.json({ error: pv.loi, chi_tiet: (pv as any).chi_tiet }, 400);
    const idKtv = "loi" in pv ? cu.id_ktv : pv.id_ktv, khuVuc = "loi" in pv ? cu.khu_vuc_gs : pv.khu_vuc_gs;
    const doiDuyet = moi.trang_thai_duyet !== cu.trang_thai_duyet || moi.vai_tro !== cu.vai_tro;
    // Quan tri sua tay => bo co tu gan (lan dong bo sau khong ghi de)
    await db.prepare(`UPDATE users SET ten = ?, vai_tro = ?, trang_thai_duyet = ?, id_ktv = ?, khu_vuc_gs = ?, gan_tu_dong = 0${doiDuyet ? ", duyet_boi = ?, duyet_luc = ?" : ""} WHERE email = ?`)
      .bind(...[moi.ten, moi.vai_tro, moi.trang_thai_duyet, idKtv, khuVuc, ...(doiDuyet ? [nguoi(c), nowVN()] : []), cu.email]).run();
    await ghiNhatKy(db, nguoi(c), "Phân quyền tài khoản", cu.email,
      { vai_tro: cu.vai_tro, trang_thai_duyet: cu.trang_thai_duyet, id_ktv: docMang(cu.id_ktv), khu_vuc_gs: docMang(cu.khu_vuc_gs) },
      { vai_tro: moi.vai_tro, trang_thai_duyet: moi.trang_thai_duyet, id_ktv: docMang(idKtv), khu_vuc_gs: docMang(khuVuc) });
    return c.json({ ok: true });
  });

  // ---------- Nhac nho du lieu chua khai bao du ----------
  r.get("/nhac-nho", async (c) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const db = c.env.DB;
    const kq = await tinhKy(db, ky, null);
    const [ktvRs, maRs, lkRs, lkLuc, choDuyet, boQuaRs] = await db.batch([
      db.prepare("SELECT id_ktv, ten, nhom, da_nghi FROM ktv"),
      db.prepare("SELECT ma_kt, id_ktv, nhom FROM ma_ke_toan"),
      db.prepare("SELECT * FROM lk_danh_ba"),
      db.prepare("SELECT MAX(cap_nhat_luc) AS luc, COUNT(*) AS n FROM lk_danh_ba"),
      db.prepare("SELECT COUNT(*) AS n FROM users WHERE trang_thai_duyet = 'Cho duyet'"),
      db.prepare("SELECT id, ten, ly_do, nguoi, luc FROM nhac_nho_bo_qua ORDER BY luc DESC"),
    ]);
    const ktv = new Map((ktvRs.results as any[]).map((k) => [k.id_ktv, k]));
    const maTheoId = new Map<string, string[]>();
    for (const m of maRs.results as any[]) maTheoId.set(m.id_ktv, [...(maTheoId.get(m.id_ktv) ?? []), m.ma_kt]);
    const maCo = new Set((maRs.results as any[]).map((m) => String(m.ma_kt).toUpperCase()));
    const lk = new Map((lkRs.results as any[]).map((x) => [x.ma_ktv, x]));
    const lkTheoMisa = new Map((lkRs.results as any[]).filter((x) => x.ma_misa).map((x) => [String(x.ma_misa).toUpperCase(), x]));

    // gom ca theo KTV trong ky
    const caKtv = new Map<string, { so_ca: number; dt_lk: number; can_mua: number; ten: string | null }>();
    let caKhongKtv = 0;
    for (const x of kq.ca) {
      if (!x.id_ktv) { caKhongKtv++; continue; }
      const d = caKtv.get(x.id_ktv) ?? { so_ca: 0, dt_lk: 0, can_mua: 0, ten: x.ktv };
      d.so_ca++; d.dt_lk += x.dt_lk; d.can_mua += x.can_mua; caKtv.set(x.id_ktv, d);
    }
    const goiY = (id: string) => { const l = lk.get(id); return l ? { ma_misa: l.ma_misa, ten_lk: l.ten, khu_vuc_ma: l.khu_vuc_ma, dang_lam_lk: l.dang_lam } : null; };
    const viec: { loai: string; muc_do: "cao" | "vua" | "thap"; id: string; ten: string | null; chi_tiet: string; so_tien: number; goi_y: any }[] = [];
    for (const [id, d] of caKtv) {
      const k = ktv.get(id);
      // 1 KTV = 1 dong (chu he thong 2026-12-14 "bi trung canh bao"): KTV moi thi gop luon viec thieu ma MISA vao cung dong.
      if (!k) viec.push({ loai: maTheoId.has(id) ? "KTV mới (chưa có trong danh mục)" : "KTV mới · chưa có mã MISA", muc_do: "cao", id, ten: d.ten,
        chi_tiet: `${d.so_ca} ca trong kỳ · chưa có trong danh mục${maTheoId.has(id) ? "" : ", tiền về sẽ không được tính"}`, so_tien: d.can_mua, goi_y: goiY(id) });
      else if (!maTheoId.has(id)) viec.push({ loai: "Chưa có mã MISA (mã kế toán)", muc_do: d.can_mua > 0 ? "cao" : "vua", id, ten: k?.ten ?? d.ten,
        chi_tiet: `${d.so_ca} ca · tiền về của KTV này sẽ không được tính`, so_tien: d.can_mua, goi_y: goiY(id) });
      else if (!k.nhom) viec.push({ loai: "KTV chưa có nhóm", muc_do: "vua", id, ten: k.ten, chi_tiet: "Nhóm quyết định tiền về có được tính", so_tien: d.can_mua, goi_y: goiY(id) });
    }
    // phieu mua LK nhung ma NV chua co trong bang ma ke toan
    const phieu = new Map<string, { n: number; tien: number; ten: string | null }>();
    for (const t of kq.tien_ve) if (t.loai === "chua_ma" && t.ma_nv) {
      const d = phieu.get(t.ma_nv) ?? { n: 0, tien: 0, ten: t.ten_nv }; d.n++; d.tien += t.so_tien; phieu.set(t.ma_nv, d);
    }
    for (const [ma, d] of phieu) {
      const l = lkTheoMisa.get(ma.toUpperCase());
      viec.push({ loai: "Phiếu mua LK — mã NV chưa gán KTV", muc_do: "cao", id: ma, ten: d.ten, chi_tiet: `${d.n} phiếu chưa được tính là đã mua`, so_tien: d.tien,
        goi_y: l ? { id_ktv: l.ma_ktv, ten_lk: l.ten, khu_vuc_ma: l.khu_vuc_ma } : null });
    }
    // KTV ben Linh kien co ma MISA ma app chua co (KTV moi duoc cap ma) - chi KTV dang lam
    for (const l of lkRs.results as any[]) {
      if (!l.ma_misa || !l.dang_lam || maCo.has(String(l.ma_misa).toUpperCase())) continue;
      if (viec.some((v) => v.id === l.ma_ktv)) continue;
      viec.push({ loai: "Mã MISA mới bên app Linh kiện", muc_do: "thap", id: l.ma_ktv, ten: l.ten, chi_tiet: `Linh kiện: ${l.ma_misa} · ${l.khu_vuc_ma ?? ""}`, so_tien: 0,
        goi_y: { ma_misa: l.ma_misa, ten_lk: l.ten, khu_vuc_ma: l.khu_vuc_ma, dang_lam_lk: l.dang_lam } });
    }
    // KTV dang nghi ben Linh kien nhung app van de dang hoat dong
    for (const l of lkRs.results as any[]) {
      const k = ktv.get(l.ma_ktv);
      if (k && !k.da_nghi && l.dang_lam === 0) viec.push({ loai: "Linh kiện báo đã nghỉ / khoá", muc_do: "thap", id: l.ma_ktv, ten: k.ten,
        chi_tiet: "App đang để Đang hoạt động — KTV nghỉ không tính Cần đặt hàng", so_tien: 0, goi_y: null });
    }
    if (caKhongKtv) viec.push({ loai: "Ca không rõ KTV", muc_do: "vua", id: "(không rõ KTV)", ten: null, chi_tiet: `${caKhongKtv} ca`, so_tien: 0, goi_y: null });
    // ID da "Bo qua" (khong thuoc DVBH) - an khoi danh sach, tra rieng kem so ca / so tien ky nay de xem lai / khoi phuc.
    const boQua = (boQuaRs.results as any[]).map((x) => ({ ...x, so_ca: caKtv.get(x.id)?.so_ca ?? 0, so_tien: caKtv.get(x.id)?.can_mua ?? 0 }));
    const idBoQua = new Set(boQua.map((x) => x.id));
    const lkL = lkLuc.results[0] as any;
    return c.json({ viec: viec.filter((v) => !idBoQua.has(v.id)), bo_qua: boQua, lk_cap_nhat: lkL?.luc ?? null, lk_so_ktv: lkL?.n ?? 0, cho_duyet: (choDuyet.results[0] as any)?.n ?? 0 });
  });

  /** Keo danh ba KTV tu app Linh kien (Service Binding LINHKIEN_SERVICE, khoa LINHKIEN_API_KEY). */
  r.post("/nhac-nho/dong-bo-linh-kien", async (c) => {
    if (!c.env.LINHKIEN_API_KEY) return c.json({ error: "CHUA_CO_KHOA_LINH_KIEN" }, 409);
    const url = `${c.env.LINHKIEN_API_BASE}/api/partner/v1/danh-ba-kho`;
    let j: { ktv: any[] };
    try {
      const res = await c.env.LINHKIEN_SERVICE.fetch(url, { headers: { "X-API-Key": c.env.LINHKIEN_API_KEY } });
      if (!res.ok) return c.json({ error: "LINH_KIEN_LOI", chi_tiet: `HTTP ${res.status}` }, 502);
      j = await res.json();
    } catch (e) { return c.json({ error: "LINH_KIEN_LOI", chi_tiet: String((e as Error).message) }, 502); }
    const ds = (j.ktv ?? []).filter((x) => x?.ma_ktv).map((x) => ({ ma_ktv: String(x.ma_ktv).trim(), ma_misa: x.ma_misa ? String(x.ma_misa).trim() : null,
      ten: x.ten ?? null, vai_tro_ktv: x.vai_tro_ktv ?? null, khu_vuc_ma: x.khu_vuc_ma ?? null, khu_vuc_ten: x.khu_vuc_ten ?? null, dang_lam: x.dang_lam ? 1 : 0,
      email: x.email ? String(x.email).trim().toLowerCase() : null }));
    const db = c.env.DB, luc = nowVN();
    // Danh ba quyet dinh KTV nao vao duoc app: tra ve rong / mat qua nua Gmail => coi la loi ben kia, GIU danh ba cu (khong khoa oan ca loat KTV)
    const cu = (await db.prepare("SELECT ma_ktv, LOWER(email) AS email, dang_lam FROM lk_danh_ba").all<{ ma_ktv: string; email: string | null; dang_lam: number }>()).results;
    const coEmail = ds.filter((x) => x.email).length, cuEmail = cu.filter((x) => x.email).length;
    if (!ds.length || (cuEmail > 20 && coEmail < cuEmail / 2)) return c.json({ error: "DANH_BA_BAT_THUONG", chi_tiet: `${ds.length} KTV, ${coEmail} có Gmail (đang có ${cu.length} KTV, ${cuEmail} có Gmail)` }, 409);
    const stmts: D1PreparedStatement[] = [db.prepare("DELETE FROM lk_danh_ba")];
    for (let i = 0; i < ds.length; i += 400) stmts.push(db.prepare(
      `INSERT OR REPLACE INTO lk_danh_ba (ma_ktv, ma_misa, ten, vai_tro_ktv, khu_vuc_ma, khu_vuc_ten, dang_lam, email, cap_nhat_luc)
       SELECT json_extract(value,'$.ma_ktv'), json_extract(value,'$.ma_misa'), json_extract(value,'$.ten'), json_extract(value,'$.vai_tro_ktv'),
              json_extract(value,'$.khu_vuc_ma'), json_extract(value,'$.khu_vuc_ten'), json_extract(value,'$.dang_lam'), json_extract(value,'$.email'), ? FROM json_each(?)`).bind(luc, JSON.stringify(ds.slice(i, i + 400))));
    // Tai khoan KTV TU GAN: cap nhat lai ma KTV theo Gmail moi trong danh ba (them ma, doi Gmail). Tai khoan Quan tri gan tay (gan_tu_dong = 0) giu nguyen
    const maTheoEmail = new Map<string, string[]>();
    for (const x of ds) if (x.email && x.dang_lam) maTheoEmail.set(x.email, [...(maTheoEmail.get(x.email) ?? []), x.ma_ktv]);
    const tk = (await db.prepare("SELECT email, id_ktv FROM users WHERE vai_tro = 'KTV' AND gan_tu_dong = 1").all<{ email: string; id_ktv: string | null }>()).results;
    const doi = tk.map((u) => ({ email: u.email, truoc: docMang(u.id_ktv).sort(), sau: [...new Set(maTheoEmail.get(u.email.toLowerCase()) ?? [])].sort() })).filter((x) => x.truoc.join("|") !== x.sau.join("|"));
    if (doi.length) stmts.push(
      db.prepare("UPDATE users SET id_ktv = (SELECT json_extract(value, '$.sau') FROM json_each(?1) WHERE json_extract(value, '$.email') = users.email) WHERE gan_tu_dong = 1 AND email IN (SELECT json_extract(value, '$.email') FROM json_each(?1))").bind(JSON.stringify(doi)),
      db.prepare(`INSERT INTO nhat_ky (luc, nguoi, hanh_dong, doi_tuong, truoc, sau, ly_do, vai_tro)
        SELECT ?1, ?2, 'Cập nhật mã KTV theo danh bạ', json_extract(value, '$.email'), json_object('id_ktv', json_extract(value, '$.truoc')), json_object('id_ktv', json_extract(value, '$.sau')), 'Đồng bộ danh bạ Linh kiện',
          (SELECT vai_tro FROM users WHERE email = ?2) FROM json_each(?3)`).bind(luc, nguoi(c), JSON.stringify(doi)));
    await db.batch(stmts);
    const cuMa = new Set(cu.map((x) => x.ma_ktv)), moiMa = new Set(ds.map((x) => x.ma_ktv));
    const kq = { so_ktv: ds.length, co_email: coEmail, them: ds.filter((x) => !cuMa.has(x.ma_ktv)).length, bot: cu.filter((x) => !moiMa.has(x.ma_ktv)).length, tai_khoan_doi_ma: doi.length };
    await db.prepare("INSERT INTO lan_chay (loai, luc, nguoi, so_dong, ket_qua) VALUES ('dong_bo_linh_kien', ?, ?, ?, ?)")
      .bind(luc, nguoi(c), ds.length, JSON.stringify({ co_ma_misa: ds.filter((x) => x.ma_misa).length, ...kq })).run();
    await ghiNhatKy(db, nguoi(c), "Đồng bộ danh bạ Linh kiện", null, undefined, kq);
    return c.json({ ok: true, ...kq });
  });

  /** Ap dung goi y: them / sua KTV + ma ke toan theo du lieu Admin xac nhan tren man Nhac nho. */
  /** Bo qua ID khong thuoc DVBH: chi an khoi Nhac nho (khong doi cach tinh). Bat buoc ly do, ghi nhat ky. */
  r.post("/nhac-nho/bo-qua", async (c) => {
    const b = await c.req.json<{ rows: { id: string; ten?: string | null }[]; ly_do: string }>();
    const ly_do = String(b.ly_do ?? "").trim();
    if (!ly_do) return c.json({ error: "CAN_LY_DO" }, 400);
    const rows = (b.rows ?? []).map((x) => ({ id: String(x.id ?? "").trim(), ten: x.ten?.trim() || null })).filter((x) => x.id && x.id !== "(không rõ KTV)");
    if (!rows.length) return c.json({ error: "KHONG_CO_DONG" }, 400);
    const luc = nowVN();
    await c.env.DB.prepare(`INSERT OR REPLACE INTO nhac_nho_bo_qua (id, ten, ly_do, nguoi, luc)
      SELECT json_extract(value,'$.id'), json_extract(value,'$.ten'), ?, ?, ? FROM json_each(?)`).bind(ly_do, nguoi(c), luc, JSON.stringify(rows)).run();
    await ghiNhatKy(c.env.DB, nguoi(c), "Bỏ qua nhắc nhở (ID không thuộc DVBH)", rows.slice(0, 10).map((x) => x.id).join(", "), undefined, rows, ly_do);
    return c.json({ ok: true, ghi: rows.length });
  });

  r.post("/nhac-nho/bo-qua/khoi-phuc", async (c) => {
    const b = await c.req.json<{ ids: string[] }>();
    const ids = (b.ids ?? []).map((x) => String(x ?? "").trim()).filter(Boolean);
    if (!ids.length) return c.json({ error: "KHONG_CO_DONG" }, 400);
    const db = c.env.DB;
    const cu = await db.prepare("SELECT * FROM nhac_nho_bo_qua WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).all();
    await db.prepare("DELETE FROM nhac_nho_bo_qua WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).run();
    await ghiNhatKy(db, nguoi(c), "Khôi phục nhắc nhở (bỏ 'Bỏ qua')", ids.slice(0, 10).join(", "), cu.results, undefined);
    return c.json({ ok: true, xoa: cu.results.length });
  });

  r.post("/nhac-nho/ap-dung", async (c) => {
    const b = await c.req.json<{ rows: { id_ktv: string; ma_kt?: string | null; ten?: string | null; nhom?: string | null }[] }>();
    const rows = (b.rows ?? []).map((x) => ({ id_ktv: String(x.id_ktv ?? "").trim(), ma_kt: x.ma_kt ? String(x.ma_kt).trim().toUpperCase() : null,
      ten: x.ten?.trim() || null, nhom: x.nhom?.trim() || null })).filter((x) => x.id_ktv);
    if (!rows.length) return c.json({ error: "KHONG_CO_DONG" }, 400);
    const db = c.env.DB;
    const stmts: D1PreparedStatement[] = [];
    for (const x of rows) {
      stmts.push(db.prepare(`INSERT INTO ktv (id_ktv, ten, nhom, cap_nhat_luc) VALUES (?, ?, ?, ?)
        ON CONFLICT(id_ktv) DO UPDATE SET ten = COALESCE(ktv.ten, excluded.ten), nhom = COALESCE(excluded.nhom, ktv.nhom), cap_nhat_luc = excluded.cap_nhat_luc`)
        .bind(x.id_ktv, x.ten, x.nhom, nowVN()));
      if (x.ma_kt) stmts.push(db.prepare("INSERT OR REPLACE INTO ma_ke_toan (ma_kt, id_ktv, ten_ke_toan, nhom) VALUES (?, ?, ?, ?)").bind(x.ma_kt, x.id_ktv, x.ten, x.nhom));
    }
    await db.batch(stmts);
    await ghiNhatKy(db, nguoi(c), "Áp dụng nhắc nhở (thêm KTV / mã MISA)", rows.slice(0, 10).map((x) => x.id_ktv).join(", "), undefined, rows);
    return c.json({ ok: true, ghi: rows.length });
  });
}

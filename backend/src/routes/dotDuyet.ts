/**
 * DUYET EO DOANH THU (3TNV-2601401 · TDH-059 phan 13 - chu he thong 30/12/2026, thay luong "cho duyet moi doi so" cua phan 12):
 * - Sua DT da co hieu luc ngay (lib/eoDt.ts). Man nay CHI theo doi viec xin duyet EO, KHONG doi so tinh, KHONG can khoa EO.
 * - Quan tri: xem tong cac thay doi DT chua gui EO => "Chot dot gui EO" (DD-<yymm>-<nn>) => tu trinh tren EO => duyet xong dien MA EO.
 * - Dot dang cho ma ca bi sua tiep: ca hien "can duyet lai"; Quan tri MO LAI dot de cap nhat, hoac cho EO nay xong roi chot dot moi.
 * - EO khong duyet 1 so dong: danh dau, so van giu, canh bao toi khi sua lai.
 * Moi thao tac: Quan tri (middleware CAN_QUAN_TRI ^/dot-duyet), ghi nhat ky + du ma ca.
 */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { nowVN } from "../lib/ky";
import { tinhKy } from "../lib/tinh";
import { EO_CON, EO_TT, guiDvbhKyChot, maSdt } from "../lib/eoDt";

type C = Context<{ Bindings: Env }>;
type GhiNhatKy = (db: D1Database, x: { nguoi: string; hanh_dong: string; doi_tuong?: string | null; ky?: string | null; truoc?: unknown; sau?: unknown; ly_do?: string | null; lien_quan?: { loai: "ca" | "phieu"; ma: string[] } }) => Promise<void>;
/** Dot co tong |tien phai mua doi| tren muc nay thi nhac "tren 20 trieu" de trinh dung cap tren EO */
export const NGUONG_GD = 20_000_000;

const COT = `d.*, t.viec_eo AS ma_eo, ${EO_TT} AS tt, c.hoan_thanh, c.tinh, b.ten AS ten_ktv, p.noi_dung AS pa_noi_dung,
  (SELECT x.dot FROM de_nghi_dt x WHERE x.id_ca = d.id_ca AND d.id_ca <> '' AND x.loai = d.loai AND x.id <> d.id AND x.trang_thai = 'cho' AND x.dot IS NOT NULL LIMIT 1) AS dot_khac,
  (SELECT x.id FROM de_nghi_dt x WHERE x.id_ca = d.id_ca AND d.id_ca <> '' AND x.loai = d.loai AND x.id > d.id AND x.trang_thai = 'cho' AND x.dot IS NULL LIMIT 1) AS sua_tiep`;
const TU = `FROM de_nghi_dt d LEFT JOIN dot_duyet t ON t.ma = d.dot LEFT JOIN ca_dvbh c ON c.id = d.id_ca LEFT JOIN lk_danh_ba b ON LOWER(b.ma_ktv) = LOWER(d.id_ktv) LEFT JOIN phan_anh p ON p.id = d.pa_id`;
const doc = async (db: D1Database, dk: string, ...gt: unknown[]) => (await db.prepare(`SELECT ${COT} ${TU} WHERE ${EO_CON} AND ${dk} ORDER BY d.id`).bind(...gt).all<any>()).results;

/** Tien phai mua doi = ty le x (DT LK moi - DT LK moc); ca khong phai mua (B2B, vung khong mua, co HD...) = 0; khoan dieu chinh = so khoan */
async function tinhDoi(db: D1Database, ds: any[]) {
  const ca = new Map<string, { ty_le: number; ly_do: string }>();
  for (const ky of new Set(ds.filter((d) => d.loai !== "khoan").map((d) => d.ky as string))) for (const x of (await tinhKy(db, ky, null)).ca) ca.set(x.id, x);
  for (const d of ds) { const x = ca.get(d.id_ca); d.tien_doi = d.loai === "khoan" ? Number(d.khoan_so) || 0 : x && !x.ly_do ? Math.round(x.ty_le * (Number(d.dt_lk) - Number(d.goc_lk || 0))) : 0; }
  return ds;
}
function tong(ds: any[]) {
  let tang = 0, giam = 0;
  for (const d of ds) for (const n of [Number(d.tien_doi) || 0, d.khoan_ktv_dung ? -(Number(d.tien_doi) || 0) : 0]) if (n > 0) tang += n; else giam += n;
  return { so_phieu: ds.length, tien_tang: tang, tien_giam: giam, can_gd: tang - giam > NGUONG_GD ? 1 : 0 };
}
const lienQuan = (ds: any[]) => ({ loai: "ca" as const, ma: ds.map((d) => d.id_ca as string) });
const docDot = (db: D1Database, id: unknown) => db.prepare("SELECT * FROM dot_duyet WHERE id = ?").bind(Number(id)).first<any>();
const soNguyen = (x: unknown) => (Array.isArray(x) ? [...new Set(x.map(Number).filter(Number.isInteger))] : []);

/** So dem cho canh bao: ca / khoan doanh thu chua duoc EO duyet */
export async function demEo(db: D1Database, ky?: string) {
  const x = await db.prepare(`SELECT SUM(d.trang_thai = 'cho' AND d.dot IS NULL) AS chua_gui, SUM(d.trang_thai = 'cho' AND d.dot IS NOT NULL) AS cho_eo, SUM(d.trang_thai = 'tu_choi') AS khong_duyet
    FROM de_nghi_dt d WHERE ${EO_CON} AND d.trang_thai IN ('cho', 'tu_choi') ${ky ? "AND d.ky = ?" : ""}`).bind(...(ky ? [ky] : [])).first<any>();
  return { chua_gui: Number(x?.chua_gui) || 0, cho_eo: Number(x?.cho_eo) || 0, khong_duyet: Number(x?.khong_duyet) || 0 };
}

export function dangKyDotDuyet(r: Hono<{ Bindings: Env }>, ghiNhatKy: GhiNhatKy) {
  r.get("/dot-duyet/dem", async (c) => c.json(await demEo(c.env.DB)));
  /** Tong quan: cac thay doi chua gui + EO khong duyet can sua lai + danh sach dot */
  r.get("/dot-duyet", async (c) => {
    const db = c.env.DB;
    const cho = await tinhDoi(db, await doc(db, "((d.trang_thai = 'cho' AND d.dot IS NULL) OR d.trang_thai = 'tu_choi')"));
    const dot = (await db.prepare("SELECT * FROM dot_duyet ORDER BY id DESC LIMIT 300").all<any>()).results;
    const dvbh = await db.prepare(`SELECT COUNT(*) AS n FROM de_nghi_dt d WHERE d.loai = 'khoan' AND ${EO_CON} AND d.gui_dvbh_luc IS NULL AND d.id_ca <> '' AND d.trang_thai IN ('cho', 'da_duyet')`).first<{ n: number }>();
    return c.json({ cho, dot, dem: await demEo(db), nguong_gd: NGUONG_GD, chua_gui_dvbh: dvbh?.n ?? 0 });
  });
  /** Chi tiet 1 dot. Dot dang mo lai: kem cac thay doi chua gui de them vao */
  r.get("/dot-duyet/:id{[0-9]+}", async (c) => {
    const db = c.env.DB, dot = await docDot(db, c.req.param("id"));
    if (!dot) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const rows = await doc(db, "d.dot = ? AND d.trang_thai <> 'huy'", dot.ma);
    const them = dot.mo ? await doc(db, "d.trang_thai = 'cho' AND d.dot IS NULL") : [];
    if (dot.mo) await tinhDoi(db, [...rows, ...them]);
    return c.json({ dot, rows, them });
  });

  /** Dong duoc dua vao dot: con 'cho', chua o dot nao (hoac dang o chinh dot nay), va so truoc cua ca KHONG con cho EO o dot khac */
  async function kiemDong(db: D1Database, ids: number[], ma: string | null) {
    const ds = await doc(db, `d.trang_thai = 'cho' AND d.id IN (SELECT value FROM json_each(?)) AND (d.dot IS NULL OR d.dot = ?)`, JSON.stringify(ids), ma ?? "");
    const ket = ds.find((d) => d.dot_khac && d.dot_khac !== ma);
    if (ket) return { loi: "CA_DANG_CHO_EO", chi_tiet: `ca ${ket.id_ca} đang ở ${ket.dot_khac}` };
    if (!ds.length || ds.length !== ids.length) return { loi: "DANH_SACH_DA_DOI" };
    return { ds: await tinhDoi(db, ds) };
  }
  const lenhGan = (db: D1Database, ds: any[], ma: string) => ds.map((d) => db.prepare("UPDATE de_nghi_dt SET dot = ?, tien_doi = ? WHERE id = ? AND trang_thai = 'cho'").bind(ma, d.tien_doi, d.id));

  /** CHOT DOT gui EO: ids = cac dong tick */
  r.post("/dot-duyet/chot", async (c) => {
    const b = await c.req.json<{ ids?: unknown; ghi_chu?: string }>(), db = c.env.DB, ai = c.get("user").email, luc = nowVN(), ids = soNguyen(b.ids);
    if (!ids.length) return c.json({ error: "CHUA_CHON_DONG" }, 400);
    const k = await kiemDong(db, ids, null);
    if (!k.ds) return c.json({ error: k.loi, chi_tiet: k.chi_tiet }, 409);
    const yymm = luc.slice(2, 4) + luc.slice(5, 7), t = tong(k.ds);
    const so = ((await db.prepare("SELECT COUNT(*) AS n FROM dot_duyet WHERE ma LIKE ?").bind(`ĐD-${yymm}-%`).first<{ n: number }>())?.n ?? 0) + 1, ma = `ĐD-${yymm}-${String(so).padStart(2, "0")}`;
    await db.batch([
      db.prepare("INSERT INTO dot_duyet (ma, so_phieu, tien_tang, tien_giam, can_gd, nguoi_gom, gom_luc, ghi_chu) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(ma, t.so_phieu, t.tien_tang, t.tien_giam, t.can_gd, ai, luc, String(b.ghi_chu ?? "").trim().slice(0, 300) || null),
      ...lenhGan(db, k.ds, ma),
    ]);
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Chốt đợt gửi EO", doi_tuong: ma, sau: { ...t, sdt: k.ds.map((d) => maSdt(d.id)) }, ly_do: b.ghi_chu || null, lien_quan: lienQuan(k.ds) });
    return c.json({ ok: true, ma, ...t });
  });

  /** MO LAI dot dang cho EO: ca da sua tiep thi gop ve so moi nhat (moc = so truoc dot nay) */
  r.post("/dot-duyet/:id{[0-9]+}/mo-lai", async (c) => {
    const db = c.env.DB, ai = c.get("user").email, dot = await docDot(db, c.req.param("id")), luc = nowVN();
    if (!dot) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    if (dot.trang_thai !== "cho" || dot.mo) return c.json({ error: "DOT_KHONG_CHO_EO" }, 409);
    const rows = await doc(db, "d.dot = ? AND d.trang_thai = 'cho'", dot.ma), st: D1PreparedStatement[] = [db.prepare("UPDATE dot_duyet SET mo = 1 WHERE id = ?").bind(dot.id)];
    let gop = 0;
    for (const d of rows) {
      const m = d.sua_tiep ? await db.prepare("SELECT * FROM de_nghi_dt WHERE id = ?").bind(d.sua_tiep).first<any>() : null;
      if (!m) continue;
      gop++;
      st.push(db.prepare("UPDATE de_nghi_dt SET trang_thai = 'huy', nguoi_xu_ly = ?, xu_ly_luc = ?, ly_do_xu_ly = ? WHERE id = ?").bind(ai, luc, `Mở lại ${dot.ma}: gộp vào ${maSdt(m.id)}`, d.id));
      if (m.dt_sp === d.goc_sp && m.dt_lk === d.goc_lk && m.dt_dv === d.goc_dv) st.push(db.prepare("UPDATE de_nghi_dt SET trang_thai = 'huy', nguoi_xu_ly = ?, xu_ly_luc = ?, ly_do_xu_ly = 'Đã trả về số trước khi sửa' WHERE id = ?").bind(ai, luc, m.id));
      else st.push(db.prepare("UPDATE de_nghi_dt SET goc_sp = ?, goc_lk = ?, goc_dv = ?, dot = ?, pa_id = COALESCE(pa_id, ?) WHERE id = ?").bind(d.goc_sp, d.goc_lk, d.goc_dv, dot.ma, d.pa_id, m.id));
    }
    await db.batch(st);
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Mở lại đợt gửi EO", doi_tuong: dot.ma, sau: { so_ca_cap_nhat: gop }, lien_quan: lienQuan(rows) });
    return c.json({ ok: true, ma: dot.ma, cap_nhat: gop });
  });
  /** CHOT LAI dot dang mo: ids = toan bo dong cua dot sau cap nhat; dong cu bo tick => ve "chua gui" */
  r.post("/dot-duyet/:id{[0-9]+}/chot-lai", async (c) => {
    const b = await c.req.json<{ ids?: unknown }>(), db = c.env.DB, ai = c.get("user").email, dot = await docDot(db, c.req.param("id")), ids = soNguyen(b.ids);
    if (!dot) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    if (!dot.mo) return c.json({ error: "DOT_CHUA_MO_LAI" }, 409);
    if (!ids.length) return c.json({ error: "CHUA_CHON_DONG" }, 400);
    const k = await kiemDong(db, ids, dot.ma);
    if (!k.ds) return c.json({ error: k.loi, chi_tiet: k.chi_tiet }, 409);
    const t = tong(k.ds);
    await db.batch([
      db.prepare("UPDATE de_nghi_dt SET dot = NULL, tien_doi = NULL WHERE dot = ? AND trang_thai = 'cho' AND id NOT IN (SELECT value FROM json_each(?))").bind(dot.ma, JSON.stringify(ids)),
      ...lenhGan(db, k.ds, dot.ma),
      db.prepare("UPDATE dot_duyet SET mo = 0, so_phieu = ?, tien_tang = ?, tien_giam = ?, can_gd = ?, nguoi_gom = ?, gom_luc = ? WHERE id = ?").bind(t.so_phieu, t.tien_tang, t.tien_giam, t.can_gd, ai, nowVN(), dot.id),
    ]);
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Chốt lại đợt gửi EO", doi_tuong: dot.ma, truoc: { so_phieu: dot.so_phieu, tien_tang: dot.tien_tang, tien_giam: dot.tien_giam }, sau: { ...t, sdt: k.ds.map((d) => maSdt(d.id)) }, lien_quan: lienQuan(k.ds) });
    return c.json({ ok: true, ma: dot.ma, ...t });
  });
  /** HUY dot dang mo (khong gui nua): cac dong ve "chua gui" */
  r.post("/dot-duyet/:id{[0-9]+}/huy", async (c) => {
    const db = c.env.DB, ai = c.get("user").email, dot = await docDot(db, c.req.param("id"));
    if (!dot) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    if (!dot.mo) return c.json({ error: "DOT_CHUA_MO_LAI" }, 409);
    const rows = await doc(db, "d.dot = ? AND d.trang_thai = 'cho'", dot.ma);
    await db.batch([db.prepare("UPDATE de_nghi_dt SET dot = NULL, tien_doi = NULL WHERE dot = ? AND trang_thai = 'cho'").bind(dot.ma), db.prepare("UPDATE dot_duyet SET mo = 0, huy = 1, trang_thai = 'xong' WHERE id = ?").bind(dot.id)]);
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Huỷ đợt gửi EO", doi_tuong: dot.ma, sau: { so_phieu: rows.length }, lien_quan: lienQuan(rows) });
    return c.json({ ok: true, so: rows.length });
  });
  /** DIEN MA EO sau khi duoc duyet => dot xong. khong_duyet = dong EO khong dong y (bat buoc ly do): so dang tinh GIU NGUYEN, canh bao sua lai */
  r.post("/dot-duyet/:id{[0-9]+}/ma-eo", async (c) => {
    const b = await c.req.json<{ ma_eo?: string; khong_duyet?: unknown; ly_do?: string }>(), db = c.env.DB, ai = c.get("user").email, luc = nowVN();
    const dot = await docDot(db, c.req.param("id")), ma = String(b.ma_eo ?? "").trim().slice(0, 80), kd = new Set(soNguyen(b.khong_duyet)), lyDo = String(b.ly_do ?? "").trim();
    if (!dot) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    if (!ma) return c.json({ error: "CAN_MA_EO" }, 400);
    if (dot.huy) return c.json({ error: "DOT_KHONG_CHO_EO" }, 409);
    if (dot.mo) return c.json({ error: "DOT_DANG_MO" }, 409);
    const trung = await db.prepare("SELECT ma FROM dot_duyet WHERE LOWER(viec_eo) = LOWER(?) AND id <> ?").bind(ma, dot.id).first<{ ma: string }>();
    if (trung) return c.json({ error: "MA_EO_TRUNG", chi_tiet: trung.ma }, 409);
    if (dot.trang_thai === "xong") {   // sua lai ma EO go nham
      if (dot.viec_eo === ma) return c.json({ ok: true });
      await db.prepare("UPDATE dot_duyet SET viec_eo = ? WHERE id = ?").bind(ma, dot.id).run();
      await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Sửa mã EO của đợt", doi_tuong: dot.ma, truoc: { ma_eo: dot.viec_eo }, sau: { ma_eo: ma } });
      return c.json({ ok: true });
    }
    const rows = await doc(db, "d.dot = ? AND d.trang_thai = 'cho'", dot.ma), khong = rows.filter((d) => kd.has(d.id)), duyet = rows.filter((d) => !kd.has(d.id));
    if (khong.length && !lyDo) return c.json({ error: "CAN_LY_DO" }, 400);
    const st = duyet.map((d) => db.prepare("UPDATE de_nghi_dt SET trang_thai = 'da_duyet', nguoi_xu_ly = ?, xu_ly_luc = ? WHERE id = ? AND trang_thai = 'cho'").bind(ai, luc, d.id));
    for (const d of khong) {
      // da sua tiep trong luc cho => dong moi tinh lai tu so truoc dot nay, khong can canh bao rieng dong cu
      st.push(db.prepare("UPDATE de_nghi_dt SET trang_thai = ?, nguoi_xu_ly = ?, xu_ly_luc = ?, ly_do_xu_ly = ? WHERE id = ? AND trang_thai = 'cho'").bind(d.sua_tiep ? "tra_ve" : "tu_choi", ai, luc, lyDo, d.id));
      if (d.sua_tiep) st.push(db.prepare("UPDATE de_nghi_dt SET goc_sp = ?1, goc_lk = ?2, goc_dv = ?3, trang_thai = CASE WHEN dt_sp = ?1 AND dt_lk = ?2 AND dt_dv = ?3 THEN 'huy' ELSE trang_thai END WHERE id = ?4").bind(d.goc_sp, d.goc_lk, d.goc_dv, d.sua_tiep));
    }
    st.push(db.prepare("UPDATE dot_duyet SET trang_thai = 'xong', viec_eo = ?, nguoi_duyet = ?, duyet_luc = ?, ket_qua = ? WHERE id = ?").bind(ma, ai, luc, JSON.stringify({ duyet: duyet.map((d) => maSdt(d.id)), khong_duyet: khong.map((d) => maSdt(d.id)), ly_do: lyDo || undefined }), dot.id));
    await db.batch(st);
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "EO đã duyệt đợt doanh thu", doi_tuong: `${dot.ma} · ${ma}`, sau: { ma_eo: ma, duyet: duyet.map((d) => maSdt(d.id)), khong_duyet: khong.map((d) => maSdt(d.id)) }, ly_do: lyDo || null, lien_quan: lienQuan(rows) });
    return c.json({ ok: true, duyet: duyet.length, khong_duyet: khong.length });
  });
  /** Gui lai DVBH cac ca cua ky DA CHOT (sua bang khoan dieu chinh) con loi luc xac nhan phan anh */
  r.post("/dot-duyet/gui-dvbh", async (c) => {
    const u = c.get("user"), kq = await guiDvbhKyChot(c.env, u.email);
    if (!kq.so_ca) return c.json({ error: "KHONG_CON_CA_CHUA_GHI" }, 400);
    await ghiNhatKy(c.env.DB, { nguoi: u.email, hanh_dong: "Gửi DVBH ca kỳ đã chốt", sau: { so_ca: kq.so_ca, da_ghi: kq.da_ghi, chua_ghi: kq.chua_ghi, loi: kq.loi }, lien_quan: { loai: "ca", ma: kq.ca } });
    return c.json({ ok: true, dvbh: kq });
  });
}

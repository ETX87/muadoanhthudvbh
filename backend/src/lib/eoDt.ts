/**
 * SUA DOANH THU + SO THEO DOI DUYET EO (3TNV-2601401 · TDH-059 phan 13, chu he thong 30/12/2026).
 * "trong khi cho duyet thi doanh thu duoc sua van tinh binh thuong, chi la hien nhac nho doanh thu chua duyet EO" => ghi ca_sua_dt NGAY;
 * bang de_nghi_dt (SDT-n) chi ghi nhan thay doi can xin EO, KHONG tham gia tinh tien. Moi ca toi da 1 dong MO (chua gui / dot dang mo lai);
 * sua tiep khi so cu dang cho EO => them dong moi (goc = so da gui), dong cu giu nguyen trong dot.
 */
import type { Env } from "../types";
import { guiSuaDtDvbh } from "./dvbh";
import { nowVN } from "./ky";

export const maSdt = (id: number) => `SDT-${id}`;
export interface SoDt { sp: number; lk: number; dv: number }
const bang = (a: SoDt, b: SoDt) => a.sp === b.sp && a.lk === b.lk && a.dv === b.dv;
const goc = (d: any): SoDt => ({ sp: Number(d.goc_sp) || 0, lk: Number(d.goc_lk) || 0, dv: Number(d.goc_dv) || 0 });
const moiCua = (d: any): SoDt => ({ sp: Number(d.dt_sp) || 0, lk: Number(d.dt_lk) || 0, dv: Number(d.dt_dv) || 0 });

/** Ca + so dang tinh (da sua trong app thi lay so sua) + so DVBH + ky thuc (chuyen ky) */
export async function docCaTinh(db: D1Database, idCa: string) {
  return db.prepare(`SELECT c.id, c.id_ktv, COALESCE(d.chuyen_ky, c.ky) AS ky, c.dt_sp AS dvbh_sp, c.dt_lk AS dvbh_lk, c.dt_dv AS dvbh_dv, s.trang_thai AS sua_tt,
      CASE WHEN s.trang_thai = 'sua' THEN s.dt_sp ELSE c.dt_sp END AS dt_sp, CASE WHEN s.trang_thai = 'sua' THEN s.dt_lk ELSE c.dt_lk END AS dt_lk,
      CASE WHEN s.trang_thai = 'sua' THEN s.dt_dv ELSE c.dt_dv END AS dt_dv
    FROM ca_dvbh c LEFT JOIN ca_dieu_chinh d ON d.id_ca = c.id LEFT JOIN ca_sua_dt s ON s.id_ca = c.id WHERE c.id = ?`).bind(idCa).first<any>();
}

/** Lenh ghi nhan 1 ca doi so tu `truoc` -> `moi` vao so EO (chay CUNG batch voi lenh doi so). [] = khong doi gi. */
export async function lenhGhiEo(db: D1Database, x: { ca: { id: string; ky: string; id_ktv: string | null }; truoc: SoDt; moi: SoDt; ghi_chu: string | null; nguoi: string; vai_tro: string | null; pa_id?: number | null }): Promise<D1PreparedStatement[]> {
  if (bang(x.truoc, x.moi)) return [];
  const luc = nowVN();
  const ds = (await db.prepare(`SELECT d.*, t.mo FROM de_nghi_dt d LEFT JOIN dot_duyet t ON t.ma = d.dot WHERE d.id_ca = ? AND d.loai = 'sua_dt' AND d.trang_thai IN ('cho', 'tu_choi') ORDER BY d.id DESC`).bind(x.ca.id).all<any>()).results;
  const mo = ds.find((d) => d.trang_thai === "cho" && (!d.dot || d.mo)), kd = ds[0]?.trang_thai === "tu_choi" ? ds[0] : null;
  // moc so sanh = so cua lan EO duyet / gui gan nhat
  const moc = mo ? goc(mo) : kd ? goc(kd) : x.truoc;
  const st: D1PreparedStatement[] = [];
  if (mo) st.push(db.prepare("UPDATE de_nghi_dt SET trang_thai = 'huy', nguoi_xu_ly = ?, xu_ly_luc = ?, ly_do_xu_ly = ? WHERE id = ? AND trang_thai = 'cho'").bind(x.nguoi, luc, bang(moc, x.moi) ? "Đã trả về số trước khi sửa" : "Sửa tiếp, thay bằng dòng mới", mo.id));
  if (kd) st.push(db.prepare("UPDATE de_nghi_dt SET trang_thai = 'tra_ve' WHERE id = ? AND trang_thai = 'tu_choi'").bind(kd.id));
  if (!bang(moc, x.moi)) st.push(db.prepare(`INSERT INTO de_nghi_dt (id_ca, ky, id_ktv, pa_id, dt_sp, dt_lk, dt_dv, goc_sp, goc_lk, goc_dv, ghi_chu, nguoi, vai_tro, luc, dot)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(x.ca.id, x.ca.ky, x.ca.id_ktv ?? null, x.pa_id ?? mo?.pa_id ?? null, x.moi.sp, x.moi.lk, x.moi.dv, moc.sp, moc.lk, moc.dv, x.ghi_chu, x.nguoi, x.vai_tro, luc, mo?.dot ?? null));
  return st;
}

/** SUA DT 1 ca: so moi co hieu luc ngay + ghi so EO. ca = docCaTinh(). Noi goi kiem ky dang mo. */
export async function suaDt(db: D1Database, x: { ca: any; moi: SoDt; ghi_chu: string | null; nguoi: string; vai_tro: string | null; pa_id?: number | null }) {
  const truoc: SoDt = { sp: Number(x.ca.dt_sp) || 0, lk: Number(x.ca.dt_lk) || 0, dv: Number(x.ca.dt_dv) || 0 };
  const eo = await lenhGhiEo(db, { ...x, truoc });
  await db.batch([
    db.prepare(`INSERT OR REPLACE INTO ca_sua_dt (id_ca, trang_thai, dt_sp, dt_lk, dt_dv, goc_sp, goc_lk, goc_dv, ghi_chu, nguoi, luc, gui_dvbh_luc, gui_dvbh_nguoi)
      VALUES (?, 'sua', ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)`).bind(x.ca.id, x.moi.sp, x.moi.lk, x.moi.dv, Number(x.ca.dvbh_sp) || 0, Number(x.ca.dvbh_lk) || 0, Number(x.ca.dvbh_dv) || 0, x.ghi_chu, x.nguoi, nowVN()),
    ...eo,
  ]);
  const id = (await db.prepare("SELECT id FROM de_nghi_dt WHERE id_ca = ? AND loai = 'sua_dt' AND trang_thai = 'cho' ORDER BY id DESC LIMIT 1").bind(x.ca.id).first<{ id: number }>())?.id ?? null;
  return { truoc, sdt: id ? maSdt(id) : null };
}

/** Khoan dieu chinh da bi xoa o Khoan tay => dong EO cua no het y nghia */
export const EO_CON = "d.can_eo = 1 AND (d.loai <> 'khoan' OR EXISTS (SELECT 1 FROM khoan_khac k WHERE k.de_nghi_id = d.id))";
/** Tinh trang EO: chua_gui · can_duyet_lai (sua tiep khi so cu dang cho EO) · dot_mo · cho_eo · da_duyet · khong_duyet */
export const EO_TT = `CASE WHEN d.trang_thai = 'da_duyet' THEN 'da_duyet' WHEN d.trang_thai = 'tu_choi' THEN 'khong_duyet' WHEN d.dot IS NOT NULL THEN CASE WHEN t.mo = 1 THEN 'dot_mo' ELSE 'cho_eo' END
  WHEN d.id_ca <> '' AND EXISTS (SELECT 1 FROM de_nghi_dt c WHERE c.id_ca = d.id_ca AND c.loai = d.loai AND c.trang_thai = 'cho' AND c.dot IS NOT NULL) THEN 'can_duyet_lai' ELSE 'chua_gui' END`;

/** Ca cua ky DA CHOT (sua bang khoan dieu chinh, khong ghi ca_sua_dt) van bao DT dung sang DVBH. Bo trong ids = moi dong chua gui. Khong nem loi. */
export async function guiDvbhKyChot(env: Env, nguoi: string, ids?: number[]): Promise<{ so_ca: number; da_ghi?: number; chua_ghi?: number; loi?: string; ca: string[] }> {
  const db = env.DB;
  const ds = (await db.prepare(`SELECT d.*, c.dt_sp AS dvbh_sp, c.dt_lk AS dvbh_lk, c.dt_dv AS dvbh_dv FROM de_nghi_dt d JOIN ca_dvbh c ON c.id = d.id_ca
    WHERE d.loai = 'khoan' AND ${EO_CON} AND d.gui_dvbh_luc IS NULL AND d.trang_thai IN ('cho', 'da_duyet') ${ids ? "AND d.id IN (SELECT value FROM json_each(?))" : ""}`).bind(...(ids ? [JSON.stringify(ids)] : [])).all<any>()).results;
  if (!ds.length) return { so_ca: 0, ca: [] };
  const ca = ds.map((d) => d.id_ca as string);
  try {
    const kq = await guiSuaDtDvbh(env, ds.map((d) => ({ id: d.id_ca, dt_san_pham: d.dt_sp, dt_linh_kien: d.dt_lk, dt_dich_vu: d.dt_dv, goc_san_pham: d.dvbh_sp ?? 0, goc_linh_kien: d.dvbh_lk ?? 0, goc_dich_vu: d.dvbh_dv ?? 0,
      ly_do: `Mua LK: ${maSdt(d.id)}${d.ghi_chu ? ` · ${d.ghi_chu}` : ""}`.slice(0, 500), nguoi: d.nguoi ?? nguoi })));
    const xong = [...kq.da_ghi, ...kq.khong_doi];
    if (xong.length) await db.prepare("UPDATE de_nghi_dt SET gui_dvbh_luc = ? WHERE loai = 'khoan' AND id IN (SELECT value FROM json_each(?)) AND id_ca IN (SELECT value FROM json_each(?))").bind(nowVN(), JSON.stringify(ds.map((d) => d.id)), JSON.stringify(xong)).run();
    return { so_ca: ds.length, da_ghi: xong.length, chua_ghi: ds.length - xong.length, ca };
  } catch (e) { return { so_ca: ds.length, loi: String((e as Error).message), ca }; }
}

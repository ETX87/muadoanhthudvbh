/**
 * DE NGHI SUA DT CHO DUYET (3TNV-2601401 · TDH-059 phan 11, BRD cong-ktv ban 12 "Sua DT chi co hieu luc sau khi dot duoc duyet").
 * Nguon: van phong sua o man Ca DT co van de (pa_id NULL) hoac phan anh "Sai doanh thu" tham dinh dung (pa_id). Chua doi so tinh (ca_sua_dt) —
 * dot duyet (phan 12) moi ghi ca_sua_dt 'sua' + gui DVBH. Moi ca toi da 1 de nghi 'cho': de nghi moi thay de nghi cu (cu -> 'huy').
 */
import { nowVN } from "./ky";

export const maSdt = (id: number) => `SDT-${id}`;

/** Ca + so dang tinh (da sua trong app thi lay so sua) + ky thuc (chuyen ky) */
export async function docCaTinh(db: D1Database, idCa: string) {
  return db.prepare(`SELECT c.id, c.id_ktv, COALESCE(d.chuyen_ky, c.ky) AS ky,
      CASE WHEN s.trang_thai = 'sua' THEN s.dt_sp ELSE c.dt_sp END AS dt_sp, CASE WHEN s.trang_thai = 'sua' THEN s.dt_lk ELSE c.dt_lk END AS dt_lk,
      CASE WHEN s.trang_thai = 'sua' THEN s.dt_dv ELSE c.dt_dv END AS dt_dv
    FROM ca_dvbh c LEFT JOIN ca_dieu_chinh d ON d.id_ca = c.id LEFT JOIN ca_sua_dt s ON s.id_ca = c.id WHERE c.id = ?`).bind(idCa).first<any>();
}

/** Tao de nghi (huy de nghi 'cho' cu cua ca). Tra id. Kiem ky dang mo do noi goi. */
export async function taoDeNghiDt(db: D1Database, x: { ca: any; dt_sp: number; dt_lk: number; dt_dv: number; ghi_chu: string | null;
  nguoi: string; vai_tro: string | null; pa_id?: number | null }): Promise<{ id: number; thay: number[] }> {
  const luc = nowVN();
  const cuRs = (await db.prepare("SELECT id, pa_id FROM de_nghi_dt WHERE id_ca = ? AND trang_thai = 'cho'").bind(x.ca.id).all<{ id: number; pa_id: number | null }>()).results;
  const cu = cuRs.map((r) => r.id);
  // van phong lap lai de nghi tren ca dang co de nghi tu phan anh => giu lien ket phan anh (khong de PA "cho duyet" mo coi)
  const paId = x.pa_id ?? cuRs.find((r) => r.pa_id != null)?.pa_id ?? null;
  const [, ins] = await db.batch([
    db.prepare("UPDATE de_nghi_dt SET trang_thai = 'huy', nguoi_xu_ly = ?, xu_ly_luc = ?, ly_do_xu_ly = 'Thay bằng đề nghị mới' WHERE id_ca = ? AND trang_thai = 'cho'")
      .bind(x.nguoi, luc, x.ca.id),
    db.prepare(`INSERT INTO de_nghi_dt (id_ca, ky, id_ktv, pa_id, dt_sp, dt_lk, dt_dv, goc_sp, goc_lk, goc_dv, ghi_chu, nguoi, vai_tro, luc)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(x.ca.id, x.ca.ky, x.ca.id_ktv ?? null, paId, x.dt_sp, x.dt_lk, x.dt_dv,
      Number(x.ca.dt_sp) || 0, Number(x.ca.dt_lk) || 0, Number(x.ca.dt_dv) || 0, x.ghi_chu, x.nguoi, x.vai_tro, luc),
  ]);
  return { id: Number(ins.meta.last_row_id), thay: cu };
}

/** Huy de nghi dang cho theo dieu kien (van phong bo xu ly / phan anh bi tu choi / dong). Tra so dong. */
export async function huyDeNghiDt(db: D1Database, where: { ca_ids?: string[]; chi_van_phong?: boolean; pa_id?: number }, nguoi: string, lyDo: string) {
  const luc = nowVN();
  const rs = where.pa_id != null
    ? await db.prepare("UPDATE de_nghi_dt SET trang_thai = 'huy', nguoi_xu_ly = ?, xu_ly_luc = ?, ly_do_xu_ly = ? WHERE pa_id = ? AND trang_thai = 'cho'")
        .bind(nguoi, luc, lyDo, where.pa_id).run()
    : await db.prepare(`UPDATE de_nghi_dt SET trang_thai = 'huy', nguoi_xu_ly = ?, xu_ly_luc = ?, ly_do_xu_ly = ? WHERE trang_thai = 'cho'
        AND id_ca IN (SELECT value FROM json_each(?)) ${where.chi_van_phong ? "AND pa_id IS NULL" : ""}`).bind(nguoi, luc, lyDo, JSON.stringify(where.ca_ids ?? [])).run();
  return rs.meta.changes ?? 0;
}

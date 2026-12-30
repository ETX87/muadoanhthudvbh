/**
 * KHOAN DIEU CHINH tu phan anh cua ky DA CHOT (3TNV-2601401 · TDH-059 phan 12b, BRD cong-ktv ban 12 bang "Xu ly theo loai phan anh").
 * Khoan cong vao "can mua" cua ky dang mo: DUONG = phai mua them, AM = giam. Cho duyet trong dot nhu de nghi sua DT.
 *   sai_dt                              = ty le x (DT LK dung - DT LK da tinh)
 *   b2b / co_hoa_don / khong_phai_ca_toi = - tien phai mua cua ca
 *   tien_ve_thieu = - so tien thieu · tien_ve_thua = + tien phieu da tinh · tien_ve_sai = tien da tinh - tien dung
 *   sai_tru_luong = tru luong da nhap - tru luong dung
 * KTV dung (khong_phai_ca_toi, tien_ve_thua — neu xac dinh duoc) nhan khoan nguoc dau.
 */
import { kyCong, nowVN } from "./ky";
import { tinhKy } from "./tinh";
import { docCaTinh } from "./deNghiDt";

export const LOAI_CO_KHOAN = ["sai_dt", "b2b", "co_hoa_don", "khong_phai_ca_toi", "tien_ve_thieu", "tien_ve_thua", "tien_ve_sai", "sai_tru_luong"];
export const LOAI_CO_KTV_DUNG = ["khong_phai_ca_toi", "tien_ve_thua"];

export async function kyDaChot(db: D1Database, ky: string) {
  return (await db.prepare("SELECT trang_thai FROM ky WHERE ky = ?").bind(ky).first<{ trang_thai: string }>())?.trang_thai === "da_chot";
}
/** Ky dang mo gan nhat sau 1 ky da chot */
export async function kyMoSau(db: D1Database, ky: string) {
  const chot = new Set((await db.prepare("SELECT ky FROM ky WHERE trang_thai = 'da_chot'").all<{ ky: string }>()).results.map((x) => x.ky));
  let k = kyCong(ky, 1);
  while (chot.has(k)) k = kyCong(k, 1);
  return k;
}
/** ID KTV dung chu hoa / thuong nhu danh muc (tinhKy so khop chinh xac); khong co => null */
export async function chuanIdKtv(db: D1Database, id: unknown) {
  const s = String(id ?? "").trim().toLowerCase();
  if (!s) return null;
  return (await db.prepare("SELECT id_ktv FROM (SELECT id_ktv FROM ktv UNION SELECT id_ktv FROM ma_ke_toan) WHERE LOWER(id_ktv) = ? LIMIT 1").bind(s).first<{ id_ktv: string }>())?.id_ktv ?? null;
}

type Kq = { loi: string; ma: 400 | 404 | 409; chi_tiet?: string } | { id: number; so: number };
/** Tinh so + tao de nghi khoan cho 1 phan anh. so = so KTV bao gop so tham dinh. */
export async function taoDeNghiKhoan(db: D1Database, pa: any, so: Record<string, unknown>, ghiChu: string, u: { email: string; vai_tro: string | null }): Promise<Kq> {
  const idKtv = await chuanIdKtv(db, pa.id_ktv);
  if (!idKtv) return { loi: "KHONG_CO_KTV", ma: 400, chi_tiet: pa.id_ktv };
  // cung ca / phieu / khoan tru luong da co khoan (da duyet con hieu luc, hoac dang cho o phan anh khac) => chan, tranh dieu chinh 2 lan
  const nhom = pa.id_ca ? "p.id_ca = ?1" : pa.so_ct ? "p.so_ct = ?1 AND p.dong = ?2" : pa.loai === "sai_tru_luong" ? "p.loai = 'sai_tru_luong' AND p.ky = ?1 AND LOWER(p.id_ktv) = LOWER(?2)" : "";
  if (nhom) {
    const bind = pa.id_ca ? [pa.id_ca] : pa.so_ct ? [pa.so_ct, pa.dong ?? 1] : [pa.ky, pa.id_ktv];
    const cu = await db.prepare(`SELECT d.id FROM de_nghi_dt d JOIN phan_anh p ON p.id = d.pa_id WHERE ${nhom} AND d.khoan_so IS NOT NULL
      AND ((d.trang_thai = 'cho' AND d.pa_id <> ${Number(pa.id)}) OR (d.trang_thai = 'da_duyet' AND EXISTS (SELECT 1 FROM khoan_khac k WHERE k.de_nghi_id = d.id))) LIMIT 1`).bind(...bind).first<{ id: number }>();
    if (cu) return { loi: "DA_CO_KHOAN_DIEU_CHINH", ma: 409, chi_tiet: `SDT-${cu.id}` };
  }
  const kq = await tinhKy(db, pa.ky, null);
  const tien = (k: string) => { const v = so[k]; const n = v == null || v === "" ? NaN : Number(v); return Number.isFinite(n) && n >= 0 ? n : NaN; };
  let khoan = 0, dt = { sp: 0, lk: 0, dv: 0 }, goc = { sp: 0, lk: 0, dv: 0 };
  if (pa.id_ca) {
    const ca = await docCaTinh(db, pa.id_ca), t = kq.ca.find((x) => x.id === pa.id_ca);
    if (!ca || !t) return { loi: "KHONG_TIM_THAY_CA", ma: 404 };
    goc = { sp: Number(ca.dt_sp) || 0, lk: Number(ca.dt_lk) || 0, dv: Number(ca.dt_dv) || 0 };
    dt = { ...goc };
    if (pa.loai === "sai_dt") {
      dt = { sp: so.dt_sp == null ? goc.sp : tien("dt_sp"), lk: so.dt_lk == null ? goc.lk : tien("dt_lk"), dv: so.dt_dv == null ? goc.dv : tien("dt_dv") };
      if ([dt.sp, dt.lk, dt.dv].some(Number.isNaN)) return { loi: "SO_TIEN_SAI", ma: 400 };
      khoan = t.ly_do ? 0 : t.ty_le * (dt.lk - t.dt_lk);
    } else khoan = -t.can_mua;
  } else if (pa.loai === "sai_tru_luong") {
    const dung = tien("tru_luong");
    if (Number.isNaN(dung)) return { loi: "CAN_SO_DE_NGHI", ma: 400 };
    khoan = (kq.ktv.find((k) => k.id_ktv === idKtv)?.tru_luong ?? 0) - dung;
  } else {
    const phieu = pa.so_ct ? kq.tien_ve.find((x) => x.so_ct === pa.so_ct && x.dong === (pa.dong ?? 1)) : null;
    if (pa.so_ct && !phieu) return { loi: "KHONG_TIM_THAY_PHIEU", ma: 404 };
    const daTinh = phieu?.tinh ?? 0;   // phieu khong duoc tinh da mua => 0
    if (pa.loai === "tien_ve_thua") khoan = daTinh;
    else {
      const dung = tien("so_tien");
      if (Number.isNaN(dung)) return { loi: "CAN_SO_DE_NGHI", ma: 400 };
      khoan = daTinh - dung;
    }
  }
  khoan = Math.round(khoan);
  if (!khoan) return { loi: "KHOAN_BANG_0", ma: 400 };
  let ktvDung: string | null = null;
  if (LOAI_CO_KTV_DUNG.includes(pa.loai) && String(so.id_ktv_dung ?? "").trim()) {
    ktvDung = await chuanIdKtv(db, so.id_ktv_dung);
    if (!ktvDung || ktvDung === idKtv) return { loi: "KTV_DUNG_SAI", ma: 400, chi_tiet: String(so.id_ktv_dung) };
  }
  const luc = nowVN();
  const [, ins] = await db.batch([
    db.prepare("UPDATE de_nghi_dt SET trang_thai = 'huy', nguoi_xu_ly = ?, xu_ly_luc = ?, ly_do_xu_ly = 'Thay bằng đề nghị mới' WHERE pa_id = ? AND trang_thai = 'cho'").bind(u.email, luc, pa.id),
    db.prepare(`INSERT INTO de_nghi_dt (loai, id_ca, ky, id_ktv, pa_id, dt_sp, dt_lk, dt_dv, goc_sp, goc_lk, goc_dv, khoan_so, khoan_ktv_dung, ghi_chu, nguoi, vai_tro, luc)
      VALUES ('khoan', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(pa.id_ca ?? "", pa.ky, idKtv, pa.id, dt.sp, dt.lk, dt.dv, goc.sp, goc.lk, goc.dv, khoan, ktvDung, ghiChu, u.email, u.vai_tro, luc),
  ]);
  return { id: Number(ins.meta.last_row_id), so: khoan };
}

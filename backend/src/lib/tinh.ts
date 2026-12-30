/**
 * TINH TOAN TIEN MUA LINH KIEN - nguon dinh nghia DUY NHAT (SRS muc 4.2, 5, 6; TONG_HOP_LOGIC.md).
 * Moi man (Tong hop, Chi tiet KTV, Ca DVBH, Tien ve, Theo tuan, Chot ky) deu goi tinhKy() - khong tinh lai o noi khac.
 */
import { dauTuan, khoangDoanhThu, khoangTienVe, kyCong } from "./ky";

export interface CauHinh { ty_le_tinh: number; ty_le_hn_hcm: number; tinh_khong_mua: string[]; nhom_phai_mua: string[] }

export async function docCauHinh(db: D1Database): Promise<CauHinh> {
  const rs = await db.prepare("SELECT khoa, gia_tri FROM cau_hinh").all<{ khoa: string; gia_tri: string }>();
  const m = new Map(rs.results.map((r) => [r.khoa, r.gia_tri]));
  const js = (k: string, mac: string[]) => { try { return JSON.parse(m.get(k) ?? "") as string[]; } catch { return mac; } };
  return {
    ty_le_tinh: Number(m.get("ty_le_tinh") ?? 0.555),
    ty_le_hn_hcm: Number(m.get("ty_le_hn_hcm") ?? 0.9),
    tinh_khong_mua: js("tinh_khong_mua", ["Hà Nội", "Hồ Chí Minh", "Bình Dương", "Đồng Nai"]),
    nhom_phai_mua: js("nhom_phai_mua", ["Tỉnh MN", "Tỉnh MB", "BH HCM", "BH HN", "CTV 24h"]),
  };
}

// Chuan hoa ten tinh / huyen GIONG cong thuc cot CN / CO file Excel cu (de khop danh sach "DS KHONG CAN MUA").
const nfc = (s: unknown) => String(s ?? "").normalize("NFC").trim();
export const tinhFix = (s: unknown) => nfc(s).replace(/Thành phố /g, "").replace(/Tỉnh /g, "").trim();
export const huyenFix = (s: unknown) =>
  nfc(s).replace(/Thị xã /g, "").replace(/Thị Xã /g, "").replace(/Xã\/Phường /g, "").replace(/Huyện /g, "")
    .replace(/Thành phố /g, "").replace(/Xã/g, "").replace(/Quận /g, "").trim();
/**
 * Khoa SO SANH ten tinh / huyen (khong dung de hien thi): chu thuong + dau thanh ve 1 vi tri.
 * DVBH ghi "Hoà Bình" (dau tren a, kieu cu), danh muc ghi "Hòa Bình" (dau tren o) -> 2 chuoi Unicode khac nhau, truoc day khong khop vung
 * "Hòa Bình All" (doi soat T11 2026-12-19: 4 ca binhanhb.mb / linhnn.mb bi tinh can mua). Tach to hop (NFD), dau thanh (huyen, sac, hoi, nga, nang)
 * dung ngay sau o / u ma ke tiep la a / e / y thi doi ra sau nguyen am thu 2: oà = òa, uý = úy, oè = òe. Ap dung cho CA 2 ve nen khong lam lech ten khac.
 */
export const khoaSoTen = (s: unknown) =>
  String(s ?? "").trim().toLowerCase().normalize("NFD").replace(/([ou])([\u0300\u0301\u0303\u0309\u0323])([aey])/g, "$1$3$2").normalize("NFC");
/** "(doctv.mn2) KTV Quang Nam - ..." -> "doctv.mn2"; khong co ngoac -> giu nguyen */
export const idTuTen = (s: unknown) => { const t = nfc(s); const m = t.match(/^\(([^)]+)\)/); return m ? m[1].trim() : t; };

export type LyDoKhong = "Bỏ qua (không thuộc DVBH)" | "B2B" | "Tỉnh không mua" | "Vùng không cần mua" | "Có hóa đơn" | "";
export interface CaTinh {
  id: string; ky: string; ky_goc: string; id_ktv: string; ktv: string | null; khu_vuc: string | null; tinh: string | null; huyen: string | null;
  tiep_nhan: string | null; hoan_thanh: string; dt_sp: number; dt_lk: number; dt_dv: number;
  la_b2b: number; xuat_hd: number; mo_ta_loi: string | null; nhom_yeu_cau: string | null; loai_yeu_cau: string | null; van_can_mua: number; chuyen_ky: string | null; ghi_chu: string | null;
  ly_do: LyDoKhong; ty_le: number; can_mua: number; tuan: string;
  /** so DVBH goc (truoc khi sua DT trong app) + trang thai xu ly o man "Ca doanh thu co van de" */
  goc_sp: number; goc_lk: number; goc_dv: number; sua_tt: "sua" | "dung" | null;
}
export type LoaiTienVe = "mua" | "hoa_don" | "khong_nv" | "chua_ma" | "ngoai_nhom" | "bo_qua";
export interface TienVeTinh {
  so_ct: string; dong: number; ky: string; ngay_ht: string; dien_giai: string | null; so_tien: number;
  ma_dt: string | null; ten_dt: string | null; ma_nv: string | null; ten_nv: string | null; ten_muc: string | null;
  loai: LoaiTienVe; id_ktv: string | null; nhom: string | null; tinh: number; tuan: string;
  ngay_ct: string | null; tk_doi_ung: string | null; muc: string | null; sua_boi: string | null; sua_luc: string | null; them_tay: number;
}
export interface KhoanKhac { id: number; loai: "tru_luong" | "cat_ma" | "dieu_chinh"; ky: string; id_ktv: string; so_tien: number; ngay: string | null; ghi_chu: string | null; tao_boi: string | null; tao_luc: string | null }
export interface DongKtv {
  id_ktv: string; ten: string | null; nhom: string | null; tinh: string | null; truong_nhom: string | null; dang_hoat_dong: boolean;
  du_kt: number; so_ca: number; dt_lk: number; can_mua_ca: number; dieu_chinh: number; tong_can_mua: number;
  tien_ve: number; cat_ma: number; da_mua: number; tru_luong: number; no_chot: number; can_dat: number;
}
export interface KetQuaKy {
  ky: string; den: string | null; trang_thai: string; khoang_dt: [string, string]; khoang_tv: [string, string];
  nguon_du_kt: "nhap_tay" | "chot_ky_truoc" | "khong_co";
  ca: CaTinh[]; tien_ve: TienVeTinh[]; khoan: KhoanKhac[]; ktv: DongKtv[];
}

/** Phan loai 1 phieu thu theo logic sheet "A3. DATA TIEN VE" + nhom phai mua (SRS 4.2). */
export function phanLoaiTienVe(
  r: { ma_dt: string | null; ten_dt: string | null; ma_nv: string | null; ten_nv: string | null },
  maKt: Map<string, { id_ktv: string; nhom: string | null }>, nopThay: Set<string>, nhomPhaiMua: Set<string>,
): { loai: LoaiTienVe; id_ktv: string | null; nhom: string | null } {
  const H = nfc(r.ma_dt), I = nfc(r.ten_dt), J = nfc(r.ma_nv), K = nfc(r.ten_nv);
  if (!J) return { loai: "khong_nv", id_ktv: null, nhom: null };
  const mua = J === H || (I !== "" && I === K) || nopThay.has(`${H}|${J}`);
  const m = maKt.get(J.toUpperCase());
  if (!mua) return { loai: "hoa_don", id_ktv: m?.id_ktv ?? null, nhom: m?.nhom ?? null };
  if (!m) return { loai: "chua_ma", id_ktv: null, nhom: null };
  if (!nhomPhaiMua.has(m.nhom ?? "")) return { loai: "ngoai_nhom", id_ktv: m.id_ktv, nhom: m.nhom };
  return { loai: "mua", id_ktv: m.id_ktv, nhom: m.nhom };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Tinh 1 ky, cong don tu dau ky den het ngay `den` (null = ca ky). */
export async function tinhKy(db: D1Database, ky: string, den: string | null = null): Promise<KetQuaKy> {
  const cfg = await docCauHinh(db);
  const khoangDt = khoangDoanhThu(ky), khoangTv = khoangTienVe(ky);
  const denDt = den && den < khoangDt[1] ? den : khoangDt[1];
  const denTv = den && den < khoangTv[1] ? den : khoangTv[1];
  const truoc = kyCong(ky, -1);
  const [caRs, vungRs, tvRs, maRs, ntRs, khRs, ktvRs, kyRs, sdRs, chotRs, bqRs] = await db.batch([
    db.prepare(`SELECT c.*, d.van_can_mua, d.chuyen_ky, d.ghi_chu, s.trang_thai AS sua_tt, s.dt_sp AS sua_sp, s.dt_lk AS sua_lk, s.dt_dv AS sua_dv, h.id_ca AS hd_app
                FROM ca_dvbh c LEFT JOIN ca_dieu_chinh d ON d.id_ca = c.id LEFT JOIN ca_sua_dt s ON s.id_ca = c.id
                  LEFT JOIN ca_hoa_don h ON h.id_ca = c.id AND h.cach = 'danh_dau'
                WHERE COALESCE(d.chuyen_ky, c.ky) = ? AND substr(c.hoan_thanh, 1, 10) <= ?`).bind(ky, den && den < khoangDt[1] ? den : "9999-12-31"),
    db.prepare("SELECT ghep FROM vung_khong_can_mua"),
    db.prepare("SELECT * FROM tien_ve WHERE ky = ? AND ngay_ht <= ? ORDER BY ngay_ht, so_ct, dong").bind(ky, denTv),
    db.prepare("SELECT ma_kt, id_ktv, nhom FROM ma_ke_toan"),
    db.prepare("SELECT ma_doi_tuong, ma_nv FROM cong_ty_nop_thay"),
    db.prepare("SELECT * FROM khoan_khac WHERE ky = ? ORDER BY id").bind(ky),
    db.prepare("SELECT * FROM ktv"),
    db.prepare("SELECT trang_thai FROM ky WHERE ky = ?").bind(ky),
    db.prepare("SELECT id_ktv, so_tien FROM so_du_dau_ky WHERE ky = ?").bind(ky),
    db.prepare("SELECT id_ktv, no_chot FROM chot_ky_ktv WHERE ky = ?").bind(truoc),
    db.prepare("SELECT id FROM nhac_nho_bo_qua"),
  ]);
  const trang_thai: string = (kyRs.results[0] as any)?.trang_thai ?? "mo";
  // Danh sach "Bo qua" (man Nhac nho): ky CHUA CHOT -> ca / phieu mua LK cua ID nay KHONG tinh (chu he thong 2026-12-19 "Neu trong ds bo qua thi ky
  // dang tinh se khong tinh"). Ky da chot giu nguyen cach tinh luc chot (xem lai / chot lai khong doi so).
  const boQua = new Set(trang_thai === "da_chot" ? [] : (bqRs.results as { id: string }[]).map((x) => nfc(x.id).toLowerCase()));
  const laBoQua = (id: unknown) => !!id && boQua.has(nfc(id).toLowerCase());
  // so khong phan biet hoa / thuong (giong VLOOKUP Excel: "Lai châu All" khop "Lai Châu")
  const vung = new Set((vungRs.results as { ghep: string }[]).map((x) => khoaSoTen(x.ghep)));
  const tinhKhong = new Set(cfg.tinh_khong_mua.map(khoaSoTen));
  const hnHcm = new Set(["Hà Nội", "Hồ Chí Minh"].map(khoaSoTen));

  const ca: CaTinh[] = (caRs.results as any[]).map((c) => {
    const tf = khoaSoTen(tinhFix(c.tinh)), hf = khoaSoTen(huyenFix(c.huyen));
    let ly_do: LyDoKhong = "";
    if (laBoQua(c.id_ktv)) ly_do = "Bỏ qua (không thuộc DVBH)";
    else if (c.la_b2b && !c.van_can_mua) ly_do = "B2B";
    else if (tinhKhong.has(tf)) ly_do = "Tỉnh không mua";
    else if (vung.has(khoaSoTen(`${tf} All`)) || vung.has(khoaSoTen(`${tf} ${hf}`))) ly_do = "Vùng không cần mua";
    else if (c.xuat_hd || c.hd_app) ly_do = "Có hóa đơn";
    const ty_le = hnHcm.has(tf) ? cfg.ty_le_hn_hcm : cfg.ty_le_tinh;
    // DT da sua trong app (ca_sua_dt 'sua') thay so DVBH - giong sheet "FIX DT" Excel cu, giu qua cac lan dong bo
    const sua = c.sua_tt === "sua";
    const goc_sp = Number(c.dt_sp) || 0, goc_lk = Number(c.dt_lk) || 0, goc_dv = Number(c.dt_dv) || 0;
    const dt_lk = sua ? Number(c.sua_lk) || 0 : goc_lk;
    return {
      id: c.id, ky, ky_goc: c.ky, id_ktv: c.id_ktv ?? "", ktv: c.ktv, khu_vuc: c.khu_vuc, tinh: c.tinh, huyen: c.huyen,
      tiep_nhan: c.tiep_nhan, hoan_thanh: c.hoan_thanh, dt_sp: sua ? Number(c.sua_sp) || 0 : goc_sp, dt_lk, dt_dv: sua ? Number(c.sua_dv) || 0 : goc_dv,
      goc_sp, goc_lk, goc_dv, sua_tt: c.sua_tt ?? null,
      la_b2b: c.la_b2b, xuat_hd: c.xuat_hd || c.hd_app ? 1 : 0, mo_ta_loi: c.mo_ta_loi ?? null, nhom_yeu_cau: c.nhom_yeu_cau ?? null, loai_yeu_cau: c.loai_yeu_cau ?? null, van_can_mua: c.van_can_mua ?? 0, chuyen_ky: c.chuyen_ky ?? null, ghi_chu: c.ghi_chu ?? null,
      ly_do, ty_le, can_mua: ly_do ? 0 : r2(ty_le * dt_lk), tuan: dauTuan(c.hoan_thanh),
    };
  });

  const maKt = new Map((maRs.results as { ma_kt: string; id_ktv: string; nhom: string | null }[]).map((x) => [nfc(x.ma_kt).toUpperCase(), x]));
  const nopThay = new Set((ntRs.results as { ma_doi_tuong: string; ma_nv: string }[]).map((x) => `${nfc(x.ma_doi_tuong)}|${nfc(x.ma_nv)}`));
  const nhomPM = new Set(cfg.nhom_phai_mua.map(nfc));
  const tien_ve: TienVeTinh[] = (tvRs.results as any[]).map((t) => {
    const p0 = phanLoaiTienVe(t, maKt, nopThay, nhomPM);
    // phieu mua LK cua ID trong danh sach Bo qua (theo ID KTV hoac ma NV) -> khong tinh da mua o ky chua chot
    const p = (p0.loai === "mua" || p0.loai === "chua_ma" || p0.loai === "ngoai_nhom") && (laBoQua(p0.id_ktv) || laBoQua(t.ma_nv))
      ? { ...p0, loai: "bo_qua" as LoaiTienVe } : p0;
    return { so_ct: t.so_ct, dong: t.dong, ky: t.ky, ngay_ht: t.ngay_ht, dien_giai: t.dien_giai, so_tien: Number(t.so_tien) || 0, ma_dt: t.ma_dt, ten_dt: t.ten_dt,
      ma_nv: t.ma_nv, ten_nv: t.ten_nv, ten_muc: t.ten_muc, ...p, tinh: p.loai === "mua" ? Number(t.so_tien) || 0 : 0, tuan: dauTuan(t.ngay_ht),
      ngay_ct: t.ngay_ct ?? null, tk_doi_ung: t.tk_doi_ung ?? null, muc: t.muc ?? null, sua_boi: t.sua_boi ?? null, sua_luc: t.sua_luc ?? null, them_tay: t.them_tay ?? 0 };
  });
  const khoan = (khRs.results as KhoanKhac[]).filter((k) => !den || !k.ngay || k.ngay <= den);

  // so du dau ky (chu he thong 2026-12-19 "thang sau se lay theo so chot cua ky truoc (mac dinh)"): no chot ky truoc da chot > nhap tay
  // (nhap tay chi dung cho ky dau tien / khi ky truoc chua chot trong app) > 0
  const sdMap = new Map<string, number>();
  let nguon_du_kt: KetQuaKy["nguon_du_kt"] = "khong_co";
  if (chotRs.results.length) { nguon_du_kt = "chot_ky_truoc"; for (const x of chotRs.results as any[]) sdMap.set(x.id_ktv, Number(x.no_chot) || 0); }
  else if (sdRs.results.length) { nguon_du_kt = "nhap_tay"; for (const x of sdRs.results as any[]) sdMap.set(x.id_ktv, Number(x.so_tien) || 0); }

  const ktvInfo = new Map((ktvRs.results as any[]).map((k) => [k.id_ktv, k]));
  const dong = new Map<string, DongKtv>();
  const lay = (id: string, tenGoi?: string | null) => {
    let d = dong.get(id);
    if (!d) {
      const k = ktvInfo.get(id);
      d = { id_ktv: id, ten: k?.ten ?? tenGoi ?? null, nhom: k?.nhom ?? null, tinh: k?.tinh ?? null, truong_nhom: k?.truong_nhom ?? null,
        dang_hoat_dong: !k?.da_nghi, du_kt: 0, so_ca: 0, dt_lk: 0, can_mua_ca: 0, dieu_chinh: 0, tong_can_mua: 0,
        tien_ve: 0, cat_ma: 0, da_mua: 0, tru_luong: 0, no_chot: 0, can_dat: 0 };
      dong.set(id, d);
    }
    return d;
  };
  for (const [id, v] of sdMap) lay(id).du_kt = v;
  for (const c of ca) { const d = lay(c.id_ktv || "(không rõ KTV)", c.ktv); d.so_ca++; d.dt_lk += c.dt_lk; d.can_mua_ca += c.can_mua; }
  for (const t of tien_ve) if (t.loai === "mua" && t.id_ktv) lay(t.id_ktv, t.ten_nv).tien_ve += t.tinh;
  for (const k of khoan) {
    const d = lay(k.id_ktv);
    if (k.loai === "tru_luong") d.tru_luong += k.so_tien; else if (k.loai === "cat_ma") d.cat_ma += k.so_tien; else d.dieu_chinh += k.so_tien;
  }
  for (const d of dong.values()) {
    d.can_mua_ca = r2(d.can_mua_ca);
    d.tong_can_mua = r2(d.can_mua_ca + d.dieu_chinh);
    d.da_mua = r2(d.tien_ve + d.cat_ma);
    d.no_chot = r2(d.tong_can_mua + d.du_kt - d.da_mua - d.tru_luong);
    d.can_dat = d.dang_hoat_dong && d.no_chot > 0 ? d.no_chot : 0;
  }
  const ktv = [...dong.values()].filter((d) => d.du_kt || d.so_ca || d.tong_can_mua || d.da_mua || d.tru_luong)
    .sort((a, b) => b.can_dat - a.can_dat || b.no_chot - a.no_chot);
  return { ky, den, trang_thai, khoang_dt: [khoangDt[0], denDt], khoang_tv: [khoangTv[0], denTv],
    nguon_du_kt, ca, tien_ve, khoan, ktv };
}

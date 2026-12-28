/**
 * 2 FILE EXCEL DINH KEM MAIL cua 1 KTV (chu he thong 28/12/2026): ca CRM phat sinh doanh thu + tien ve trong thang.
 * So lay tu ket qua tinhKy (NguoiMail) - khong tinh lai. KHONG dua noi dung chuyen khoan (dien giai), doi tuong, ghi chu noi bo vao file (co SDT / so TK nguoi khac).
 */
import type { NguoiMail, ThongTinGui } from "./mauMail";
import { taoXlsx, type O, type SheetX } from "./xlsxNho";

export type LoaiTep = "ca" | "tien";
export interface TepKem { loai: LoaiTep; nhan: string; ten_file: string; so_dong: number }
const thang = (ky: string) => `${ky.slice(4)}/${ky.slice(0, 4)}`;
const ngay = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
const LOAI_TV: Record<string, string> = { mua: "Mua linh kiện", hoa_don: "Xuất hoá đơn (không tính)", ngoai_nhom: "Ngoài nhóm phải mua (không tính)", bo_qua: "Bỏ qua (không tính)" };
const LOAI_KH = { cat_ma: "Tiền cắt mã", tru_luong: "Trừ lương", dieu_chinh: "Điều chỉnh cần mua" };

const caDT = (n: NguoiMail) => n.ca.filter((c) => c.dt_sp || c.dt_lk || c.dt_dv).sort((a, b) => a.hoan_thanh.localeCompare(b.hoan_thanh));
/** Danh sach file se kem (bo file trong) - dung cho ca noi dung mail lan luc tao file */
export function dsTep(g: ThongTinGui, n: NguoiMail): TepKem[] {
  const id = n.id_ktv.replace(/[^A-Za-z0-9._-]/g, "_"), ca = caDT(n).length, tv = n.tien_ve.length + n.khoan.length;
  return [
    { loai: "ca" as const, nhan: "Danh sách ca CRM phát sinh doanh thu", ten_file: `ca-CRM-${id}-${g.ky}.xlsx`, so_dong: ca },
    { loai: "tien" as const, nhan: "Danh sách tiền về trong tháng", ten_file: `tien-ve-${id}-${g.ky}.xlsx`, so_dong: tv },
  ];
}
export function taoTep(g: ThongTinGui, n: NguoiMail, loai: LoaiTep): Promise<Uint8Array> {
  const ten = (n.ten ?? "").replace(/^\([^)]*\)\s*/, "").trim() || n.id_ktv, ai = `${ten} (${n.id_ktv})`;
  if (loai === "ca") return taoXlsx({
    ten: "Ca CRM", tieuDe: `Ca CRM phát sinh doanh thu — Kỳ ${thang(g.ky)}`,
    moTa: [`${ai}  ·  Ca hoàn thành ${ngay(g.khoang_dt[0])} → ${ngay(g.khoang_dt[1])}`, "Phải mua = DT linh kiện × Tỷ lệ  ·  Dòng xám = ca không phải mua (xem cột Kết quả)"],
    cot: [{ l: "Mã ca", w: 18, dam: true }, { l: "Hoàn thành", w: 14, t: "ngay" }, { l: "Tỉnh", w: 22 }, { l: "Huyện", w: 24 }, { l: "DT sản phẩm", w: 16, t: "tien", cong: true }, { l: "DT linh kiện", w: 16, t: "tien", cong: true },
      { l: "DT dịch vụ", w: 16, t: "tien", cong: true }, { l: "Tỷ lệ", w: 10, t: "pt" }, { l: "PHẢI MUA", w: 17, t: "tien", cong: true, dam: true }, { l: "Kết quả", w: 28, t: "giua" }],
    dong: caDT(n).map((c): O[] => [c.id, c.hoan_thanh, c.tinh, c.huyen, c.dt_sp, c.dt_lk, c.dt_dv, c.ty_le, c.can_mua, c.ly_do || (c.dt_lk ? "Cần mua" : "Không có DT linh kiện")]),
    xam: (o) => o[9] !== "Cần mua",
  } satisfies SheetX);
  const dong: O[][] = [
    ...[...n.tien_ve].sort((a, b) => a.ngay_ht.localeCompare(b.ngay_ht)).map((t): O[] => [t.so_ct, t.ngay_ht, LOAI_TV[t.loai] ?? t.loai, t.so_tien, t.tinh]),
    ...n.khoan.map((k): O[] => [LOAI_KH[k.loai], k.ngay, LOAI_KH[k.loai], k.so_tien, k.loai === "cat_ma" ? k.so_tien : 0]),
  ];
  return taoXlsx({
    ten: "Tiền về", tieuDe: `Tiền về trong tháng — Kỳ ${thang(g.ky)}`,
    moTa: [`${ai}  ·  Tiền về ${ngay(g.khoang_tv[0])} → ${ngay(g.khoang_tv[1])} (theo ngày kế toán ghi nhận)`, "Tính vào đã mua = phiếu mua linh kiện + tiền cắt mã  ·  Dòng xám = không tính vào Đã mua"],
    cot: [{ l: "Số chứng từ", w: 24, dam: true }, { l: "Ngày hạch toán", w: 17, t: "ngay" }, { l: "Phân loại", w: 36 }, { l: "Số tiền", w: 20, t: "tien", cong: true }, { l: "TÍNH VÀO ĐÃ MUA", w: 22, t: "tien", cong: true, dam: true }],
    dong, xam: (o) => !o[4],
  } satisfies SheetX);
}
export const b64Tep = (b: Uint8Array) => { let t = ""; for (let i = 0; i < b.length; i += 0x8000) t += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(t); };

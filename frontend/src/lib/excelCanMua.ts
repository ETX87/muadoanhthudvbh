/**
 * FILE EXCEL "DANH SACH CAN MUA" co dinh dang (chu he thong 28/12/2026: "tao cho toi giao dien excel dep khi tai ve, kem 2 sheet, chi tiet ca CRM
 * phat sinh dt + tien ve chi tiet"). 3 sheet: Can mua (1 dong / KTV) · Chi tiet ca CRM (ca co doanh thu) · Chi tiet tien ve (phieu thu + khoan tay).
 * So lay tu API /tong-hop, /ca, /tien-ve (cung tinhKy) - KHONG tinh lai o day. exceljs chi tai khi bam nut (import dong).
 */
import type { Worksheet } from "exceljs";
import { api } from "../api/client";
import type { DongKtv } from "../pages/TongHop";
import type { DongEo, DotEo } from "../pages/DotDuyet";
import { kyCong, kyNhan, ngayDu, thamSo } from "./ky";

interface Ca { id: string; id_ktv: string; hoan_thanh: string; tinh: string | null; huyen: string | null; loai_yeu_cau: string | null; mo_ta_loi: string | null;
  dt_sp: number; dt_lk: number; dt_dv: number; ty_le: number; can_mua: number; ly_do: string; ky_goc: string; ky: string; ghi_chu: string | null }
interface Phieu { so_ct: string; dong: number; ngay_ht: string; so_tien: number; loai: string; id_ktv: string | null; tinh: number; ma_nv: string | null; ma_dt: string | null; ten_dt: string | null; ten_muc: string | null; dien_giai: string | null }
interface Khoan { id: number; loai: "tru_luong" | "cat_ma" | "dieu_chinh"; id_ktv: string; so_tien: number; ngay: string | null; ghi_chu: string | null }
type O = string | number | Date | null;
interface Cot { l: string; w: number; t?: "tien" | "so" | "pt" | "ngay" | "no" | "giua" | "dai"; cong?: boolean; dam?: boolean }

const XANH = "FF0071E3", XANH_NHAT = "FFE8F1FC", MUC = "FF1D1D1F", XAM = "FF6E6E73", KE = "FFE3E3E8";
const FONT = "Segoe UI";
const DINH_DANG = { tien: '#,##0;-#,##0;"–"', no: '[Red]#,##0;[Color10]-#,##0;"–"', so: "#,##0", pt: "0.0%", ngay: "dd/mm/yyyy" } as const;
const nen = (argb: string) => ({ type: "pattern" as const, pattern: "solid" as const, fgColor: { argb } });
const ngayX = (s?: string | null) => (s && /^\d{4}-\d{2}-\d{2}/.test(s) ? new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))) : null);
const tenGon = (s: string | null) => (s ?? "").replace(/^\([^)]*\)\s*/, "");
const chuCot = (i: number): string => (i > 26 ? chuCot(Math.floor((i - 1) / 26)) : "") + String.fromCharCode(65 + ((i - 1) % 26));

/** Khung 1 sheet: dong 1 tieu de · 2-3 mo ta · 4 dong cong (SUBTOTAL: loc thi tong doi theo) · 5 tieu de cot · 6+ du lieu */
function dungSheet(ws: Worksheet, tieuDe: string, moTa: [string, string], cot: Cot[], dong: O[][], nhan?: (o: O[], i: number) => string | null) {
  const n = cot.length, cuoi = 5 + dong.length;
  ws.columns = cot.map((c) => ({ width: c.w }));
  [[tieuDe, 16, true, MUC, 30], [moTa[0], 10, false, XAM, 17], [moTa[1], 10, false, XAM, 17]].forEach(([chu, co, dam, mau, cao], i) => {
    const r = ws.getRow(i + 1); r.height = cao as number;
    const o = r.getCell(1); o.value = chu as string; o.font = { name: FONT, size: co as number, bold: dam as boolean, color: { argb: mau as string } }; o.alignment = { vertical: "middle" };
  });
  const cong = ws.getRow(4), dau = ws.getRow(5); cong.height = 24; dau.height = 34;
  cot.forEach((c, i) => {
    const phai = c.t === "tien" || c.t === "no" || c.t === "so" || c.t === "pt";
    const o = cong.getCell(i + 1), L = chuCot(i + 1);
    // dem dong bang DINH DANG so (khong dung ham TEXT: chuoi "#,##0" hieu khac nhau theo cai dat vung cua Excel)
    if (i === 0) { o.value = { formula: `SUBTOTAL(103,A6:A${Math.max(6, cuoi)})`, result: dong.length }; o.numFmt = '"Cộng "#,##0" dòng"'; }
    else if (c.cong) o.value = { formula: `SUBTOTAL(109,${L}6:${L}${Math.max(6, cuoi)})`, result: dong.reduce((s, x) => s + (Number(x[i]) || 0), 0) };
    o.font = { name: FONT, size: 11, bold: true, color: { argb: MUC } }; o.fill = nen(XANH_NHAT);
    o.alignment = { vertical: "middle", horizontal: phai ? "right" : "left" };
    if (c.t && c.t in DINH_DANG && c.cong) o.numFmt = DINH_DANG[c.t as keyof typeof DINH_DANG];
    const h = dau.getCell(i + 1);
    h.value = c.l; h.font = { name: FONT, size: 10, bold: true, color: { argb: "FFFFFFFF" } }; h.fill = nen(XANH);
    h.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    h.border = { right: { style: "thin", color: { argb: "FF4A9BEA" } } };
  });
  dong.forEach((x, j) => {
    const r = ws.getRow(6 + j); r.height = 18;
    const mau = nhan?.(x, j) ?? null;
    cot.forEach((c, i) => {
      const o = r.getCell(i + 1); o.value = x[i] === "" ? null : (c.t === "tien" || c.t === "no") && Math.abs(Number(x[i])) < 0.5 ? 0 : x[i];   // so le do lam tron -> 0 (khong hien "-0")
      o.font = { name: FONT, size: 10, bold: !!c.dam, color: { argb: MUC } };
      o.border = { bottom: { style: "thin", color: { argb: KE } } };
      o.alignment = c.t === "dai" ? { vertical: "top", horizontal: "left", wrapText: true }   // xuong dong + cao dong co dinh = cat gon, khong tran ra ngoai bang
        : { vertical: "middle", horizontal: c.t === "ngay" || c.t === "giua" ? "center" : c.t ? "right" : "left" };
      if (c.t && c.t in DINH_DANG) o.numFmt = DINH_DANG[c.t as keyof typeof DINH_DANG];
      if (mau) o.fill = nen(mau);
    });
  });
  ws.autoFilter = { from: { row: 5, column: 1 }, to: { row: Math.max(5, cuoi), column: n } };
  ws.pageSetup = { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: "5:5", margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.5, header: 0.2, footer: 0.2 } };
  ws.headerFooter = { oddFooter: "&L&8Mua doanh thu DVBH&R&8Trang &P / &N" };
}

const LOAI_TV: Record<string, string> = { mua: "Mua linh kiện", hoa_don: "Xuất hoá đơn (không tính)", ngoai_nhom: "Ngoài nhóm phải mua (không tính)", bo_qua: "Bỏ qua (không tính)" };
const LOAI_KH: Record<string, string> = { cat_ma: "Tiền cắt mã", tru_luong: "Trừ lương", dieu_chinh: "Điều chỉnh cần mua" };

/** ids = cac KTV dang hien trong bang (dung cac dong dang loc). Tra so dong tung sheet */
export async function taiExcelCanMua(ky: string, den: string, ids: string[]) {
  const ts = thamSo(ky, den);
  const [ExcelJS, th, rCa, rTv] = await Promise.all([
    import("exceljs/dist/exceljs.min.js").then((m: any) => m.default ?? m) as Promise<typeof import("exceljs")>,
    api.get<{ ktv: DongKtv[]; khoang_dt: [string, string]; khoang_tv: [string, string]; trang_thai: string }>(`/tong-hop?${ts}`),
    api.get<{ ca: Ca[] }>(`/ca?${ts}`), api.get<{ tien_ve: Phieu[]; khoan: Khoan[] }>(`/tien-ve?${ts}`),
  ]);
  const thuTu = new Map(ids.map((x, i) => [x.toLowerCase(), i]));
  const co = (id: string | null) => thuTu.has((id || "(không rõ KTV)").toLowerCase());
  const vt = (id: string | null) => thuTu.get((id || "(không rõ KTV)").toLowerCase()) ?? 0;
  const ktv = th.ktv.filter((x) => co(x.id_ktv)).sort((a, b) => vt(a.id_ktv) - vt(b.id_ktv));
  const ten = new Map(ktv.map((x) => [x.id_ktv.toLowerCase(), tenGon(x.ten)]));
  const layTen = (id: string | null) => ten.get((id || "(không rõ KTV)").toLowerCase()) ?? "";
  const ca = rCa.ca.filter((x) => co(x.id_ktv) && (x.dt_sp || x.dt_lk || x.dt_dv)).sort((a, b) => vt(a.id_ktv) - vt(b.id_ktv) || a.hoan_thanh.localeCompare(b.hoan_thanh));
  const tv = [
    ...rTv.tien_ve.filter((x) => x.id_ktv && co(x.id_ktv)).map((x) => ({ id: x.id_ktv!, ngay: x.ngay_ht, d: [x.so_ct, x.id_ktv, layTen(x.id_ktv), ngayX(x.ngay_ht), LOAI_TV[x.loai] ?? x.loai, x.so_tien, x.tinh, x.ma_nv, x.ten_dt, x.ten_muc, x.dien_giai] as O[] })),
    ...rTv.khoan.filter((x) => co(x.id_ktv)).map((x) => ({ id: x.id_ktv, ngay: x.ngay ?? "9999", d: [`Khoản tay #${x.id}`, x.id_ktv, layTen(x.id_ktv), ngayX(x.ngay), LOAI_KH[x.loai] ?? x.loai, x.so_tien, x.loai === "cat_ma" ? x.so_tien : 0, null, null, null, x.ghi_chu] as O[] })),
  ].sort((a, b) => vt(a.id) - vt(b.id) || a.ngay.localeCompare(b.ngay)).map((x) => x.d);

  const wb = new ExcelJS.Workbook(); wb.creator = "Mua doanh thu DVBH"; wb.created = new Date();
  const moSheet = (t: string, mau: string, coDinh: number) => wb.addWorksheet(t, { properties: { tabColor: { argb: mau } }, views: [{ state: "frozen", xSplit: coDinh, ySplit: 5, showGridLines: false, zoomScale: 100 }] });
  const kyTruoc = kyNhan(kyCong(ky, -1)).replace("Kỳ ", "");
  const khoang = `Ca CRM hoàn thành ${ngayDu(th.khoang_dt[0])} → ${ngayDu(th.khoang_dt[1])}  ·  Tiền về ${ngayDu(th.khoang_tv[0])} → ${ngayDu(th.khoang_tv[1])}`;
  const luc = new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
  const tt = `${th.trang_thai === "da_chot" ? "Kỳ đã chốt" : "Số tạm tính, kỳ chưa chốt"}  ·  Xuất lúc ${luc}`;

  dungSheet(moSheet("Cần mua", XANH, 2), `Danh sách cần mua linh kiện — ${kyNhan(ky)}`, [khoang, `${tt}  ·  Nợ chốt kỳ = Còn thiếu kỳ trước + Tổng cần mua − Đã mua − Trừ lương (số âm = mua dư)`], [
    { l: "ID KTV", w: 20, dam: true }, { l: "Tên KTV / CTV / Trạm", w: 40 }, { l: "Nhóm", w: 12, t: "giua" }, { l: "Tỉnh", w: 16 }, { l: "Quản lý khu vực", w: 26 },
    { l: `Còn thiếu kỳ ${kyTruoc}`, w: 16, t: "no", cong: true }, { l: "Số ca", w: 9, t: "so", cong: true }, { l: "DT linh kiện", w: 16, t: "tien", cong: true }, { l: "Cần mua theo ca", w: 16, t: "tien", cong: true },
    { l: "Điều chỉnh", w: 14, t: "tien", cong: true }, { l: "Tổng cần mua", w: 16, t: "tien", cong: true, dam: true }, { l: "Tiền về kế toán", w: 16, t: "tien", cong: true }, { l: "Tiền cắt mã", w: 14, t: "tien", cong: true },
    { l: "Đã mua", w: 16, t: "tien", cong: true, dam: true }, { l: "Trừ lương", w: 14, t: "tien", cong: true }, { l: "Nợ chốt kỳ", w: 16, t: "no", cong: true, dam: true }, { l: "CẦN ĐẶT HÀNG", w: 18, t: "no", cong: true, dam: true }, { l: "Trạng thái", w: 16, t: "giua" },
  ], ktv.map((x) => [x.id_ktv, tenGon(x.ten), x.nhom, x.tinh, tenGon(x.truong_nhom), x.du_kt, x.so_ca, x.dt_lk, x.can_mua_ca, x.dieu_chinh, x.tong_can_mua, x.tien_ve, x.cat_ma, x.da_mua, x.tru_luong, x.no_chot, x.can_dat,
    !x.dang_hoat_dong ? "Đã nghỉ" : x.can_dat > 0 ? "Cần đặt" : "Đã mua đủ"]), (x) => (x[17] === "Cần đặt" ? "FFFFF6E8" : null));

  dungSheet(moSheet("Chi tiết ca CRM", "FFFF9500", 2), `Chi tiết ca CRM phát sinh doanh thu — ${kyNhan(ky)}`, [khoang, `${tt}  ·  Chỉ gồm ca có doanh thu khác 0. Phải mua = DT linh kiện × Tỷ lệ; dòng xám = ca không phải mua (xem cột Kết quả)`], [
    { l: "Mã ca", w: 17, dam: true }, { l: "ID KTV", w: 20 }, { l: "Tên KTV / CTV / Trạm", w: 36 }, { l: "Hoàn thành", w: 13, t: "ngay" }, { l: "Tỉnh", w: 18 }, { l: "Huyện", w: 20 }, { l: "Loại yêu cầu", w: 20 }, { l: "Mô tả lỗi", w: 36, t: "dai" },
    { l: "DT sản phẩm", w: 14, t: "tien", cong: true }, { l: "DT linh kiện", w: 14, t: "tien", cong: true }, { l: "DT dịch vụ", w: 14, t: "tien", cong: true }, { l: "Tỷ lệ", w: 9, t: "pt" }, { l: "PHẢI MUA", w: 15, t: "tien", cong: true, dam: true },
    { l: "Kết quả", w: 24, t: "giua" }, { l: "Ghi chú", w: 28, t: "dai" },
  ], ca.map((x) => [x.id, x.id_ktv, layTen(x.id_ktv), ngayX(x.hoan_thanh), x.tinh, x.huyen, x.loai_yeu_cau, x.mo_ta_loi, x.dt_sp, x.dt_lk, x.dt_dv, x.ty_le, x.can_mua, x.ly_do || (x.dt_lk ? "Cần mua" : "Không có DT linh kiện"),
    [x.ky_goc !== x.ky ? `Chuyển từ ${kyNhan(x.ky_goc)}` : "", x.ghi_chu ?? ""].filter(Boolean).join(" · ")]), (x) => (x[13] === "Cần mua" ? null : "FFF5F5F7"));

  dungSheet(moSheet("Chi tiết tiền về", "FF2FB350", 2), `Chi tiết tiền về — ${kyNhan(ky)}`, [khoang, `${tt}  ·  Tính vào đã mua = phiếu mua linh kiện + tiền cắt mã; dòng xám = không tính vào Đã mua`], [
    { l: "Số chứng từ", w: 21, dam: true }, { l: "ID KTV", w: 20 }, { l: "Tên KTV / CTV / Trạm", w: 36 }, { l: "Ngày hạch toán", w: 14, t: "ngay" }, { l: "Phân loại", w: 32 }, { l: "Số tiền", w: 16, t: "tien", cong: true },
    { l: "TÍNH VÀO ĐÃ MUA", w: 17, t: "tien", cong: true, dam: true }, { l: "Mã NV kế toán", w: 15, t: "giua" }, { l: "Đối tượng", w: 38 }, { l: "Mục thu", w: 24 }, { l: "Diễn giải / ghi chú", w: 60, t: "dai" },
  ], tv, (x) => (x[6] ? null : "FFF5F5F7"));

  const url = URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const a = document.createElement("a"); a.href = url; a.download = `can-mua-linh-kien-${ky}${den ? `-den-${den}` : ""}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  return { ktv: ktv.length, ca: ca.length, tien_ve: tv.length };
}

/** Excel 1 dot gui EO: danh sach ca sua doanh thu de dinh kem khi trinh duyet (phan 13) */
export async function taiExcelEo(d: DotEo, ds: DongEo[]) {
  const ExcelJS = (await import("exceljs/dist/exceljs.min.js").then((m: any) => m.default ?? m)) as typeof import("exceljs");
  const wb = new ExcelJS.Workbook(); wb.creator = "Mua doanh thu DVBH"; wb.created = new Date();
  const ws = wb.addWorksheet("Doanh thu sửa", { properties: { tabColor: { argb: XANH } }, views: [{ state: "frozen", xSplit: 2, ySplit: 5, showGridLines: false }] });
  dungSheet(ws, `Đề nghị duyệt sửa doanh thu — ${d.ma}`, [`${ds.length} ca  ·  Người lập ${d.nguoi_gom}  ·  Chốt lúc ${ngayDu(d.gom_luc)} ${d.gom_luc.slice(11, 16)}${d.viec_eo ? `  ·  Mã EO ${d.viec_eo}` : ""}`,
    "Tiền phải mua đổi = tỷ lệ × (DT linh kiện mới − cũ); ca không phải mua linh kiện = 0. Số đỏ = phải mua thêm, số xanh = giảm"], [
    { l: "STT", w: 12, t: "so" }, { l: "Mã ca", w: 18, dam: true }, { l: "ID KTV", w: 20 }, { l: "Tên KTV", w: 34 }, { l: "Kỳ", w: 13, t: "giua" }, { l: "Hoàn thành", w: 13, t: "ngay" }, { l: "Tỉnh", w: 18 },
    { l: "DT linh kiện cũ", w: 15, t: "tien", cong: true }, { l: "DT linh kiện mới", w: 15, t: "tien", cong: true, dam: true }, { l: "DT sản phẩm cũ", w: 14, t: "tien", cong: true }, { l: "DT sản phẩm mới", w: 14, t: "tien", cong: true },
    { l: "DT dịch vụ cũ", w: 14, t: "tien", cong: true }, { l: "DT dịch vụ mới", w: 14, t: "tien", cong: true }, { l: "TIỀN PHẢI MUA ĐỔI", w: 18, t: "no", cong: true, dam: true }, { l: "Lý do sửa", w: 48, t: "dai" }, { l: "Nguồn", w: 16, t: "giua" }, { l: "Người sửa", w: 28 },
  ], ds.map((x, i) => [i + 1, x.id_ca, x.id_ktv, tenGon(x.ten_ktv), kyNhan(x.ky).replace("Kỳ ", ""), ngayX(x.hoan_thanh), x.tinh, x.goc_lk, x.dt_lk, x.goc_sp, x.dt_sp, x.goc_dv, x.dt_dv, Number(x.tien_doi) || 0, x.ghi_chu, x.pa_id ? `Phản ánh PA-${x.pa_id}` : "Văn phòng", x.nguoi]));
  const url = URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const a = document.createElement("a"); a.href = url; a.download = `duyet-EO-doanh-thu-${d.ma.replace("Đ", "D")}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}

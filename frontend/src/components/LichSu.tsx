import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { TEN_VAI_TRO } from "../lib/quyen";
import { TEN_LOAI_PA } from "./PhanAnh";

/** NHAT KY / LICH SU SUA dung chung (3TNV-2601401 · TDH-059 phan 15): doc truoc / sau (JSON) thanh cau de hieu + khoi "Lich su sua" cua 1 ca / phieu thu. */
export interface DongNk { id: number; luc: string; nguoi: string | null; vai_tro: string | null; hanh_dong: string; doi_tuong: string | null; ky?: string | null; truoc: string | null; sau: string | null; ly_do: string | null; so_lien_quan?: number }
const TEN: Record<string, string> = { ngay_ht: "Ngày hạch toán", ngay_ct: "Ngày chứng từ", dien_giai: "Diễn giải", tk_doi_ung: "TK đối ứng", so_tien: "Số tiền", ma_dt: "Mã đối tượng", ten_dt: "Tên đối tượng", ma_nv: "Mã NV",
  ten_nv: "Tên NV", muc: "Mục thu/chi", ten_muc: "Tên mục", dt_sp: "DT sản phẩm", dt_lk: "DT linh kiện", dt_dv: "DT dịch vụ", ghi_chu: "Ghi chú", vai_tro: "Vai trò", trang_thai_duyet: "Trạng thái", trang_thai: "Trạng thái",
  id_ktv: "KTV", khu_vuc_gs: "Khu vực GS", ten: "Tên", loai: "Loại", ngay: "Ngày", van_can_mua: "Vẫn cần mua", chuyen_ky: "Chuyển kỳ", so_ca: "Số ca", so_thu: "Số mail", so_phieu: "Số đề nghị", pham_vi: "Phạm vi", khoan: "Khoản điều chỉnh",
  thay_de_nghi: "Thay đề nghị", duyet: "Duyệt", tra_ve: "Trả về", tu_choi: "Từ chối", ly_do_tra_ve: "Lý do trả về", ma: "Mã", so_ct: "Số chứng từ", ky: "Kỳ", ghi: "Đã ghi", hen_gio: "Hẹn gửi", so_file_kem: "File kèm", so_dung: "Số KTV báo", so_de_nghi: "Số đề nghị", gui_thay: "Gửi thay KTV", so_anh: "Số ảnh", truoc_day: "Số phiếu trước đó",
  xoa_phieu_khong_con: "Xoá phiếu không còn trong file", bo_qua: "Bỏ qua", sua_tay_bi_ghi_de: "Phiếu sửa tay bị ghi đè", dvbh: "Ghi DVBH", da_ghi: "Đã ghi", khong_doi: "Không đổi", chua_ghi: "Chưa ghi", loi: "Lỗi",
  khong_tim_thay: "Không tìm thấy", lech_goc: "Lệch số gốc", chua_xong: "Chưa xong", bo_qua_da_gui: "Bỏ người đã nhận", bo_qua_dang_cho: "Bỏ người đang chờ", bo_qua_khong_doi: "Bỏ người không đổi", thieu_email: "Thiếu email",
  gui_lai: "Gửi lại người đã nhận", khong_gui: "Không gửi", che_do: "Chế độ", huy_de_nghi: "Huỷ đề nghị", bo_qua_da_sua: "Bỏ ca đã sửa", kq: "Kết quả", ma_eo: "Mã EO", sdt: "Các thay đổi", tien_tang: "Phải mua tăng", tien_giam: "Phải mua giảm", can_gd: "Trên 20 triệu", so_ca_cap_nhat: "Ca cập nhật số mới", khong_duyet: "EO không duyệt", ve_so_dvbh: "Ca về số DVBH", ktv_dung: "KTV đúng" };
const BO = new Set(["id", "dong", "lan_import", "sua_boi", "sua_luc", "them_tay", "tao_boi", "tao_luc", "de_nghi_id"]);
const P: Record<string, string> = { P1: "Mới", P2: "Đang thẩm định", P3: "Chờ văn phòng xử lý", P4: "Đã xử lý", P5: "Từ chối" };
const TIEN = /^(so_tien|dt_|tien_|khoan|goc_)/;
function doc(s: string | null): unknown { if (s == null) return undefined; try { return JSON.parse(s); } catch { return s; } }
const laDoiTuong = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
function gt(k: string, v: unknown): string {
  if (v == null || v === "") return "(trống)";
  if (typeof v === "boolean") return v ? "có" : "không";
  if (k === "vai_tro") return TEN_VAI_TRO[String(v)] ?? String(v);
  if (k === "loai" && TEN_LOAI_PA[String(v)]) return TEN_LOAI_PA[String(v)];
  if (k === "trang_thai" && P[String(v)]) return P[String(v)];
  if (typeof v === "number") return TIEN.test(k) ? Math.round(v).toLocaleString("vi-VN") : v.toLocaleString("vi-VN");
  if (Array.isArray(v)) return v.length ? (v.every((x) => typeof x !== "object") ? v.join(", ") : `${v.length} mục`) : "(trống)";
  if (typeof v === "object") return Object.entries(v as object).filter(([, x]) => x != null).map(([a, x]) => `${TEN[a] ?? a} ${gt(a, x)}`).join(", ");
  return String(v);
}
/** Tung thay doi: [ten, truoc, sau]; truoc undefined = chi co gia tri ghi nhan (khong phai doi A -> B) */
export function cacThayDoi(r: Pick<DongNk, "truoc" | "sau">): [string, string | undefined, string | undefined][] {
  const a = doc(r.truoc), b = doc(r.sau);
  if (laDoiTuong(b)) {
    const ra: [string, string | undefined, string | undefined][] = [];
    for (const [k, v] of Object.entries(b)) {
      if (v === undefined || v === null && !(laDoiTuong(a) && a[k] != null) || BO.has(k)) continue;
      if (laDoiTuong(v) && "truoc" in v && "sau" in v) ra.push([TEN[k] ?? k, gt(k, v.truoc), gt(k, v.sau)]);
      else if (laDoiTuong(a) && k in a) { if (JSON.stringify(a[k]) !== JSON.stringify(v)) ra.push([TEN[k] ?? k, gt(k, a[k]), gt(k, v)]); }
      else ra.push([TEN[k] ?? k, undefined, gt(k, v)]);
    }
    return ra;
  }
  if (b === undefined && laDoiTuong(a)) return Object.entries(a).filter(([k, v]) => !BO.has(k) && v != null && v !== "").map(([k, v]) => [TEN[k] ?? k, gt(k, v), undefined]);
  if (a === undefined && b === undefined) return [];
  return [["Giá trị", a === undefined ? undefined : gt("", a), b === undefined || b === null ? undefined : gt("", b)]];
}
export const cauThayDoi = (r: Pick<DongNk, "truoc" | "sau">) => cacThayDoi(r).map(([t, a, b]) => (a !== undefined && b !== undefined ? `${t}: ${a} → ${b}` : `${t}: ${b ?? a}`)).join(" · ");
export const gioNk = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)} ${s.slice(11, 16)}`;
export const nhanVaiTro = (v: string | null | undefined) => (!v || v === "-" ? "Chưa ghi" : TEN_VAI_TRO[v] ?? v);

/** 1 dong lich su: gio · hanh dong · nguoi (vai tro) + thay doi + ly do */
export function DongLichSu({ r, nhieu }: { r: DongNk; /** hanh dong hang loat: ghi chu so chung ca lo */ nhieu?: boolean }) {
  const td = cauThayDoi(r);
  return (
    <div style={{ padding: "7px 0", borderBottom: "1px solid #f0f0f3" }}>
      <div><span className="muted tnum">{gioNk(r.luc)}</span> · <b>{r.hanh_dong}</b> · {r.nguoi ?? ""}{r.vai_tro ? ` (${nhanVaiTro(r.vai_tro)})` : ""}</div>
      {td && <div style={{ overflowWrap: "anywhere" }}>{td}</div>}
      {r.ly_do && <div className="muted" style={{ overflowWrap: "anywhere" }}>Lý do: {r.ly_do}</div>}
      {nhieu && <div className="muted">Đối tượng: {r.doi_tuong}</div>}
    </div>
  );
}

/** Nut xo "Lich su sua" cua 1 ca / 1 phieu thu (so_ct#dong) - chi tai khi mo. Vai van phong (may chu chan GS / KTV) */
export function KhoiLichSu({ loai, ma, moSan }: { loai: "ca" | "phieu"; ma: string; moSan?: boolean }) {
  const [mo, setMo] = useState(!!moSan);
  const q = useQuery({ queryKey: ["lich-su", loai, ma], queryFn: () => api.get<{ rows: DongNk[] }>(`/lich-su?loai=${loai}&ma=${encodeURIComponent(ma)}`), enabled: mo });
  return (
    <div style={{ marginTop: 10 }}>
      <button type="button" className="lnk" aria-expanded={mo} onClick={() => setMo(!mo)}>{mo ? "▴ Thu gọn lịch sử sửa" : "▾ Lịch sử sửa"}{q.data ? ` (${q.data.rows.length})` : ""}</button>
      {mo && <div className="ghichu" style={{ marginTop: 4 }}>
        {q.isLoading && "Đang tải…"}{q.isError && loiVN(q.error)}
        {q.data?.rows.map((r) => <DongLichSu key={r.id} r={r} nhieu={!!r.doi_tuong && r.doi_tuong.split(" · ")[0] !== ma} />)}
        {q.data && !q.data.rows.length && `Chưa có ai sửa ${loai === "ca" ? "ca" : "phiếu"} này trong app — số theo ${loai === "ca" ? "DVBH" : "file kế toán MISA"}.`}
      </div>}
    </div>
  );
}

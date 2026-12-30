import { Link } from "react-router-dom";

/** CANH BAO DUYET EO DOANH THU (3TNV-2601401 · TDH-059 phan 13): chi de nhac nho - so da sua van tinh binh thuong. Khop EO_TT o backend lib/eoDt.ts */
export type EoTt = "chua_gui" | "can_duyet_lai" | "dot_mo" | "cho_eo" | "da_duyet" | "khong_duyet";
export interface EoCa { id: number; pa_id: number | null; tt: EoTt; dot: string | null; ma_eo: string | null; goc_sp: number; goc_lk: number; goc_dv: number; ly_do_xu_ly: string | null }
export const EO_NHAN: Record<EoTt, [string, string]> = {
  chua_gui: ["Chưa duyệt EO", "b-warn"], can_duyet_lai: ["Cần duyệt lại EO", "b-err"], dot_mo: ["Đợt EO đang mở", "b-warn"], cho_eo: ["Đang chờ EO", "b-info"], da_duyet: ["EO đã duyệt", "b-ok"], khong_duyet: ["EO không duyệt", "b-err"],
};
export const eoTip = (e: Pick<EoCa, "tt" | "dot" | "ma_eo" | "ly_do_xu_ly">) => ({
  chua_gui: "Doanh thu đã sửa và đang tính, chưa nằm trong đợt gửi EO nào", can_duyet_lai: `Đã sửa tiếp sau khi gửi ${e.dot ?? ""}: mở lại đợt đó để cập nhật, hoặc chờ EO xong rồi gửi đợt mới`,
  dot_mo: `Trong ${e.dot ?? ""}, đợt đang mở lại để cập nhật`, cho_eo: `Trong ${e.dot ?? ""}, đang chờ EO duyệt`, da_duyet: `${e.dot ?? ""}${e.ma_eo ? ` · mã EO ${e.ma_eo}` : ""}`,
  khong_duyet: `${e.ly_do_xu_ly ? `Lý do: ${e.ly_do_xu_ly}` : (e.dot ?? "")} — cần sửa lại doanh thu` }[e.tt]);
export const NhanEo = ({ e }: { e: Pick<EoCa, "tt" | "dot" | "ma_eo" | "ly_do_xu_ly"> }) => <span className={`badge ${EO_NHAN[e.tt][1]}`} title={eoTip(e)}>{EO_NHAN[e.tt][0]}</span>;

export interface DemEo { chua_gui: number; cho_eo: number; khong_duyet: number }
/** Dong nhac: so thay doi doanh thu chua duoc EO duyet; khong co thi khong hien */
export function NhacEo({ d }: { d?: DemEo }) {
  if (!d || !(d.chua_gui + d.cho_eo + d.khong_duyet)) return null;
  const ds = [d.chua_gui && `${d.chua_gui} chưa gửi EO`, d.cho_eo && `${d.cho_eo} đang chờ EO`, d.khong_duyet && `${d.khong_duyet} EO không duyệt`].filter(Boolean).join(" · ");
  return <Link className="lnk" style={{ color: d.khong_duyet ? "var(--coral-600)" : "var(--amber-700, #9c4f00)" }} to="/dot-duyet" title="Số đã sửa vẫn tính bình thường, đây chỉ là nhắc duyệt">⚠ Doanh thu đã sửa chưa duyệt EO: {ds} — xem</Link>;
}

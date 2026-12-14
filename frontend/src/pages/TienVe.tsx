import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { thamSo, tien, useKy } from "../lib/ky";

interface Phieu { so_ct: string; dong: number; ngay_ht: string; dien_giai: string | null; so_tien: number; ma_dt: string | null; ten_dt: string | null; ma_nv: string | null;
  ten_nv: string | null; ten_muc: string | null; loai: string; id_ktv: string | null; nhom: string | null; tinh: number; tuan: string }
interface Khoan { id: number; loai: string; id_ktv: string; so_tien: number; ngay: string | null; ghi_chu: string | null; tao_boi: string | null; tao_luc: string | null }

export const LOAI_TV: Record<string, string> = { mua: "✓ Mua linh kiện (tính)", hoa_don: "Xuất hoá đơn", khong_nv: "Không có mã NV", chua_ma: "⚠ Mua LK — chưa có mã KT",
  ngoai_nhom: "Mua LK — ngoài nhóm phải mua" };
const LOAI_KHOAN: Record<string, string> = { tru_luong: "Trừ lương", cat_ma: "Tiền cắt mã (= đã mua)", dieu_chinh: "Điều chỉnh cần mua" };

export default function TienVe() {
  const { ky, den, daChot } = useKy();
  const { nhap, quanTri } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const nav = useNavigate();
  const q = useQuery({ queryKey: ["tien-ve", ky, den], queryFn: () => api.get<{ tien_ve: Phieu[]; khoan: Khoan[] }>(`/tien-ve?${thamSo(ky!, den)}`), enabled: !!ky });
  useThanhTren({ tieuDe: "Tiền về (kế toán) & khoản tay" }, []);
  const cot: CotBang<Phieu>[] = [
    { k: "so_ct", l: "Số CT", t: "text", m: "title" },
    { k: "ngay_ht", l: "Ngày HT", t: "date" },
    { k: "so_tien", l: "Số tiền", t: "num", al: "r", m: "amt", r: (r) => tien(r.so_tien) },
    { k: "loai", l: "Phân loại", t: "set", m: "badge", v: (r) => LOAI_TV[r.loai] ?? r.loai,
      r: (r) => <span className={`badge ${r.loai === "mua" ? "b-ok" : r.loai === "chua_ma" ? "b-warn" : ""}`}>{LOAI_TV[r.loai] ?? r.loai}</span> },
    { k: "id_ktv", l: "ID KTV", t: "text", m: "sub" },
    { k: "nhom", l: "Nhóm", t: "set" },
    { k: "ma_nv", l: "Mã NV", t: "text" },
    { k: "ten_nv", l: "Tên NV", t: "text" },
    { k: "ma_dt", l: "Mã đối tượng", t: "text" },
    { k: "ten_dt", l: "Tên đối tượng", t: "text", r: (r) => <span className="o-gon" title={r.ten_dt ?? ""}>{r.ten_dt}</span> },
    { k: "ten_muc", l: "Mục thu/chi", t: "set" },
    { k: "dien_giai", l: "Diễn giải", t: "text", r: (r) => <span className="o-gon" title={r.dien_giai ?? ""}>{r.dien_giai}</span> },
    { k: "tuan", l: "Tuần (từ thứ 6)", t: "date" },
  ];
  const xoa = async (k: Khoan) => {
    const lyDo = daChot ? prompt("Kỳ đã chốt — nhập lý do xoá:") ?? "" : "";
    if (!daChot && !confirm(`Xoá khoản ${LOAI_KHOAN[k.loai]} ${tien(k.so_tien)} của ${k.id_ktv}?`)) return;
    try { await api.del(`/khoan/${k.id}${lyDo ? `?ly_do=${encodeURIComponent(lyDo)}` : ""}`); toast("Đã xoá"); qc.invalidateQueries(); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <div className="gd-p">
      <BangDemo id="tien-ve" cot={cot} dong={q.data?.tien_ve ?? []} tieuDe="Phiếu thu" khoa={(r) => `${r.so_ct}#${r.dong}`} soDongTrang={[20, 50, 100, 200]}
        anMacDinh={["ma_dt", "ten_muc", "tuan", "nhom"]} tenFile={`tien-ve-${ky}`}
        chanCot={(rs) => ({ so_tien: tien(rs.reduce((s, x) => s + x.so_tien, 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Chưa có phiếu — import file Sổ tiền gửi ngân hàng ở màn Nhập liệu"} />
      <div style={{ height: 16 }} />
      <BangDemo id="khoan-tay" lenTren={false} tieuDe="Khoản tay trong kỳ" dong={q.data?.khoan ?? []} khoa={(r) => r.id} max={1000} tenFile={`khoan-tay-${ky}`}
        cot={[{ k: "loai", l: "Loại", t: "set", v: (r) => LOAI_KHOAN[r.loai] ?? r.loai }, { k: "id_ktv", l: "ID KTV", t: "text" },
          { k: "so_tien", l: "Số tiền", t: "num", al: "r", r: (r) => tien(r.so_tien) }, { k: "ghi_chu", l: "Ghi chú", t: "text" },
          { k: "tao_boi", l: "Người nhập", t: "set" }, { k: "tao_luc", l: "Lúc", t: "date" },
          { k: "x", l: "", r: (r) => !nhap ? null : <button className="lnk" onClick={(e) => { e.stopPropagation(); xoa(r); }}>Xoá</button> }]} />
      {nhap && <ThanhViec buoc="Tiền về" vaiTro={<VaiTroToi />} moTa="Phiếu ⚠ chưa có mã KT: thêm mã ở Danh mục › Mã kế toán; công ty nộp thay: Danh mục › Công ty nộp thay"
        chinh={{ label: "Import file MISA", onClick: () => nav(`/nhap?${thamSo(ky ?? "", den)}`) }}
        phu={!quanTri ? [] : [{ label: "Thêm mã kế toán", onClick: () => nav(`/danh-muc/ma-ke-toan?${thamSo(ky ?? "", den)}`) },
          { label: "Công ty nộp thay", onClick: () => nav(`/danh-muc/cong-ty-nop-thay?${thamSo(ky ?? "", den)}`) }]} />}
    </div>
  );
}

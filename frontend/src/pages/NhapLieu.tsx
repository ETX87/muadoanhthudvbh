import { Link } from "react-router-dom";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { docFile, MAP_DVBH, MAP_KHOAN, MAP_MISA, taiMau } from "../lib/docExcel";
import { kyNhan, ngayDu, useKy } from "../lib/ky";

interface LanChay { id: number; loai: string; ky: string | null; luc: string; nguoi: string | null; ten_file: string | null; so_dong: number | null; ket_qua: string | null }
const TEN_LOAI: Record<string, string> = { dong_bo_dvbh: "Đồng bộ DVBH", import_dvbh_excel: "Import ca DVBH (Excel)", import_misa: "Import MISA",
  import_tru_luong: "Import trừ lương", import_cat_ma: "Import tiền cắt mã", import_dieu_chinh: "Import điều chỉnh" };

export default function NhapLieu() {
  const { ky, daChot, row } = useKy();
  const qc = useQueryClient();
  const toast = useToast();
  const [dang, setDang] = useState<string | null>(null);
  const [kq, setKq] = useState<string>("");
  const [lyDo, setLyDo] = useState("");
  const [loaiKhoan, setLoaiKhoan] = useState("tru_luong");
  const [thayThe, setThayThe] = useState(true);
  const lan = useQuery({ queryKey: ["lan-chay"], queryFn: () => api.get<{ rows: LanChay[] }>("/lan-chay") });
  useThanhTren({ tieuDe: "Đồng bộ & Import" }, []);
  const { nhap, suaTienVe } = useQuyen();   // Ke toan: chi import MISA (TDH-059)
  const xong = (s: string) => { setKq(s); toast(s.split("\n")[0]); qc.invalidateQueries(); };
  const chay = async (ten: string, f: () => Promise<string>) => {
    setDang(ten); setKq("");
    try { xong(await f()); } catch (e) { setKq(`Lỗi: ${loiVN(e)}`); toast(loiVN(e)); } finally { setDang(null); }
  };
  const ld = lyDo || undefined;

  const dongBo = () => chay("dvbh", async () => {
    const r = await api.post<any>("/dong-bo-dvbh", { ky, ly_do: ld });
    return `Đồng bộ DVBH ${kyNhan(ky!)}: nhận ${r.nhan} ca, ghi ${r.ghi} ca của kỳ.`;
  });
  const importMisa = (f: File) => chay("misa", async () => {
    const rows = await docFile(f, MAP_MISA, ["Số chứng từ", "Ngày hạch toán", "Mã nhân viên"]);
    const r = await api.post<any>("/import/misa", { rows, ten_file: f.name, ly_do: ld });
    return `Import ${f.name}: ${r.ghi} phiếu (kỳ ${r.ky.join(", ")}), xoá ${r.xoa_phieu_khong_con} phiếu không còn trong file, bỏ qua ${r.bo_qua} dòng.` +
      (r.sua_tay_bi_ghi_de ? ` ⚠ ${r.sua_tay_bi_ghi_de} phiếu đã sửa / thêm tay trong app bị file ghi đè (file kế toán là gốc).` : "");
  });
  const importDvbh = (f: File) => chay("dvbh-x", async () => {
    const rows = await docFile(f, MAP_DVBH, ["Thời gian hoàn thành", "DT linh kiện"]);
    const r = await api.post<any>("/import/dvbh", { ky, rows, ten_file: f.name, ly_do: ld });
    return `Import ca DVBH ${f.name}: đọc ${r.nhan} dòng, ghi ${r.ghi} ca thuộc ${kyNhan(ky!)}, ${r.bo_qua_khac_ky} ca khác kỳ bỏ qua.`;
  });
  const importKhoan = (f: File) => chay("khoan", async () => {
    const rows = await docFile(f, MAP_KHOAN, ["ID KTV", "Số tiền"]);
    const r = await api.post<any>("/import/khoan", { loai: loaiKhoan, ky, rows, thay_the: thayThe, ten_file: f.name, ly_do: ld });
    return `Import ${f.name}: ghi ${r.ghi} dòng vào ${kyNhan(ky!)}.` + (r.id_la?.length ? `\n⚠ ID KTV chưa có trong danh mục: ${r.id_la.join(", ")}` : "") +
      (r.bo_qua?.length ? `\n⚠ KHÔNG ghi ${r.bo_qua.length} dòng (thiếu ID hoặc số tiền không đọc được): ${r.bo_qua.slice(0, 20).join("; ")}` : "");
  });
  const oFile = (ten: string, fn: (f: File) => void) => (
    <input type="file" accept=".xlsx,.xls,.xlsm" disabled={!!dang || !ky} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) fn(f); }} />
  );

  if (!nhap && !suaTienVe) return <div className="gd-p"><div className="empty">Vai trò Chỉ xem không được đồng bộ / import. Liên hệ Quản trị nếu cần.</div></div>;
  return (
    <div className="gd-p">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,420px),1fr))", gap: 14 }}>
        {nhap && <div className="card" style={{ padding: 16 }}>
          <div className="sec">1. Đồng bộ DVBH — {ky ? kyNhan(ky) : "—"}</div>
          <p className="ghichu">Kéo ca hoàn thành từ 26 tháng trước đến hôm nay (tối đa 25 tháng này) từ app DVBH: mã ca, KTV, tỉnh, huyện, ngày tiếp nhận / hoàn thành,
            doanh thu (đã gồm số sửa DT), nhóm B2B, cờ xuất hoá đơn, mô tả lỗi, nhóm / loại yêu cầu. Ghi đè ca của kỳ; điều chỉnh tay (vẫn cần mua, chuyển kỳ) giữ nguyên.</p>
          <button className="btn pri" disabled={!!dang || !ky} onClick={dongBo}>{dang === "dvbh" ? "Đang đồng bộ…" : "Đồng bộ DVBH"}</button>
          <details style={{ marginTop: 10 }}><summary className="ghichu">Dự phòng: tải file Excel ca DVBH</summary>
            <p className="ghichu" style={{ color: "var(--coral-600, #d70015)" }}><b>File phải có ĐỦ mọi ca của kỳ</b> — app thay toàn bộ ca của kỳ bằng file này. Chỉ có danh sách ca xuất hoá đơn thì dùng <Link className="lnk" to="/ca-hoa-don">Ca xuất hoá đơn</Link>.</p>
            <p className="ghichu">Cột: ID, KTV, Khu vực, Tỉnh, Quận/Huyện, Thời gian tiếp nhận, Thời gian hoàn thành, DT sản phẩm, DT linh kiện, DT dịch vụ, Nhóm ca, Xuất hóa đơn, Mô tả lỗi, Nhóm yêu cầu, Loại yêu cầu.</p>
            {oFile("dvbh", importDvbh)} <button className="lnk" onClick={() => taiMau("mau_ca_dvbh.xlsx", Object.keys(MAP_DVBH).filter((k) => !["Mã yêu cầu", "Kỹ thuật viên", "Quận/ huyện", "Thời gian CSKH tiếp nhận", "Mô tả tình trạng lỗi của sản phẩm"].includes(k)))}>Tải file mẫu</button>
          </details>
        </div>}
        <div className="card" style={{ padding: 16 }}>
          <div className="sec">2. File kế toán — Sổ tiền gửi ngân hàng (MISA)</div>
          <p className="ghichu">Tải nguyên file MISA (luỹ kế từ ngày 1 của tháng). App tự tìm dòng tiêu đề, ghi đè theo Số chứng từ; phiếu không còn trong file
            (đến ngày cuối của file) bị xoá. Kỳ tiền về = tháng của ngày hạch toán.</p>
          {oFile("misa", importMisa)} {dang === "misa" && <span className="muted">Đang import…</span>}
        </div>
        {nhap && <div className="card" style={{ padding: 16 }}>
          <div className="sec">3. Khoản tay — {ky ? kyNhan(ky) : "—"}</div>
          <div className="form-luoi" style={{ marginBottom: 8 }}>
            <label>Loại<select value={loaiKhoan} onChange={(e) => setLoaiKhoan(e.target.value)}>
              <option value="tru_luong">Trừ lương (giảm nợ)</option><option value="cat_ma">Tiền cắt mã (= đã mua)</option><option value="dieu_chinh">Điều chỉnh cần mua (+/−, đã nhân tỷ lệ)</option>
            </select></label>
            <label>Cách ghi<select value={thayThe ? "1" : "0"} onChange={(e) => setThayThe(e.target.value === "1")}>
              <option value="1">Thay toàn bộ khoản loại này của kỳ</option><option value="0">Thêm vào</option></select></label>
          </div>
          {oFile("khoan", importKhoan)} <button className="lnk" onClick={() => taiMau("mau_khoan_tay.xlsx", Object.keys(MAP_KHOAN), [["doctv.mn2", 1500000, "Ví dụ", ""]])}>Tải file mẫu</button>
          {" · "}<Link className="lnk" to={`/khoan-tay?ky=${ky ?? ""}`}>Xem, thêm, sửa từng khoản ›</Link>
        </div>}
        {daChot && <div className="card" style={{ padding: 16, borderLeft: "4px solid var(--amber-500)" }}>
          <div className="sec">Kỳ đã chốt ({row?.chot_luc})</div>
          <p className="ghichu">Mọi thao tác trên kỳ đã chốt cần lý do và được ghi nhật ký. Chỉ làm được khi kỳ kế tiếp chưa chốt. Sau khi sửa, vào Chốt kỳ bấm "Chốt lại".</p>
          <div className="form-luoi"><label>Lý do sửa<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label></div>
        </div>}
      </div>
      {kq && <div className="kq" style={{ marginTop: 14 }}>{kq}</div>}
      <div style={{ height: 16 }} />
      <BangDemo id="lan-chay" dong={lan.data?.rows ?? []} tieuDe="Lịch sử đồng bộ / import" khoa={(r) => r.id} soDongTrang={[20, 50]}
        cot={[{ k: "luc", l: "Lúc", t: "date", r: (r) => `${ngayDu(r.luc)} ${r.luc.slice(11, 16)}` }, { k: "loai", l: "Loại", t: "set", v: (r) => TEN_LOAI[r.loai] ?? r.loai },
          { k: "ky", l: "Kỳ", t: "set" }, { k: "ten_file", l: "File", t: "text" }, { k: "so_dong", l: "Số dòng", t: "num", al: "r" }, { k: "nguoi", l: "Người", t: "set" },
          { k: "ket_qua", l: "Kết quả", t: "text", r: (r) => <span className="o-gon" title={r.ket_qua ?? ""}>{r.ket_qua}</span> }]} />
      {nhap ? <ThanhViec buoc="Nhập liệu thứ 6" vaiTro={<VaiTroToi />} moTa="1 · Đồng bộ DVBH → 2 · Import file MISA → xem Tổng hợp (chọn ngày = hết thứ 5)"
        chinh={{ label: dang === "dvbh" ? "Đang đồng bộ…" : "Đồng bộ DVBH", onClick: dongBo, tat: !!dang || !ky }} />
        : <ThanhViec buoc="Kế toán" vaiTro={<VaiTroToi />} moTa="Import file MISA (mục 2) → sửa từng phiếu ở màn Tiền về (bắt buộc lý do, có nhật ký)" />}
    </div>
  );
}

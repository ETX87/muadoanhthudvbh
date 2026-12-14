import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { docFile, taiMau } from "../lib/docExcel";
import { useQuyen, VaiTroToi } from "../lib/quyen";

interface DinhNghia { ten: string; khoa: string[]; cot: { k: string; l: string; t?: "text" | "set" | "num"; chon?: string[] }[]; ghi: string }
const BANG: Record<string, DinhNghia> = {
  ktv: { ten: "KTV / CTV / Trạm", khoa: ["id_ktv"], ghi: "ID = ID trên DVBH (vd doctv.mn2). Đã nghỉ = không tính 'Cần đặt hàng'. Nhóm quyết định tiền về có được tính không.",
    cot: [{ k: "id_ktv", l: "ID KTV" }, { k: "ten", l: "Tên" }, { k: "nhom", l: "Nhóm", t: "set" }, { k: "tinh", l: "Tỉnh", t: "set" }, { k: "truong_nhom", l: "Quản lý KV", t: "set" },
      { k: "da_nghi", l: "Đã nghỉ (1/0)", t: "set", chon: ["0", "1"] }, { k: "ghi_chu", l: "Ghi chú" }] },
  "ma-ke-toan": { ten: "Mã kế toán", khoa: ["ma_kt"], ghi: "Mã nhân viên trên file MISA (KTV0489, CTV0045, TRAM0043…) → ID KTV. Nhóm phải thuộc nhóm phải mua thì tiền về mới được tính.",
    cot: [{ k: "ma_kt", l: "Mã KT (Mã NV MISA)" }, { k: "id_ktv", l: "ID KTV" }, { k: "ten_ke_toan", l: "Tên theo kế toán" }, { k: "nhom", l: "Nhóm", t: "set" }] },
  "cong-ty-nop-thay": { ten: "Công ty nộp thay", khoa: ["ma_doi_tuong", "ma_nv"], ghi: "Công ty của KTV chuyển tiền mua linh kiện: phiếu có Mã đối tượng + Mã NV khớp 1 dòng ở đây được tính là 'Mua linh kiện'.",
    cot: [{ k: "ma_doi_tuong", l: "Mã đối tượng (MST công ty)" }, { k: "ma_nv", l: "Mã NV (KTV)" }, { k: "ten_doi_tuong", l: "Tên công ty" }, { k: "ghi_chu", l: "Ghi chú" }] },
  "vung-khong-can-mua": { ten: "Vùng không cần mua", khoa: ["ghep"], ghi: "Ghép = 'Tỉnh All' (cả tỉnh) hoặc 'Tỉnh Huyện' — bỏ chữ 'Tỉnh / Thành phố / Huyện / Quận / Thị xã'. So không phân biệt hoa thường.",
    cot: [{ k: "ghep", l: "Ghép" }, { k: "tinh", l: "Tỉnh", t: "set" }, { k: "huyen", l: "Huyện" }, { k: "mien", l: "Miền", t: "set" }, { k: "ghi_chu", l: "Ghi chú" }] },
};

export default function DanhMuc() {
  const { bang = "ktv" } = useParams();
  if (bang === "cau-hinh") return <CauHinh />;
  return <BangDanhMuc key={bang} bang={bang} />;
}

function BangDanhMuc({ bang }: { bang: string }) {
  const d = BANG[bang] ?? BANG.ktv;
  const qc = useQueryClient();
  const toast = useToast();
  const [sua, setSua] = useState<null | { cu?: Record<string, any>; gt: Record<string, any> }>(null);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const { quanTri } = useQuyen();
  const q = useQuery({ queryKey: ["dm", bang], queryFn: () => api.get<{ rows: Record<string, any>[] }>(`/danh-muc/${bang}`) });
  useThanhTren({ tieuDe: d.ten }, [bang]);
  const k = (r: Record<string, any>) => d.khoa.map((x) => r[x]).join("|");
  const cot: CotBang<Record<string, any>>[] = d.cot.map((c, i) => ({ k: c.k, l: c.l, t: c.t ?? "text", m: i === 0 ? "title" : i === 1 ? "sub" : undefined,
    v: (r) => (r[c.k] == null ? "" : String(r[c.k])) }));
  const luu = async () => {
    try { await api.post(`/danh-muc/${bang}`, { rows: [sua!.gt], cu: sua!.cu }); toast("Đã lưu"); setSua(null); qc.invalidateQueries(); } catch (e) { toast(loiVN(e)); }
  };
  const xoa = async () => {
    const rows = (q.data?.rows ?? []).filter((r) => chon.has(k(r)));
    if (!confirm(`Xoá ${rows.length} dòng khỏi ${d.ten}?`)) return;
    try { await api.post(`/danh-muc/${bang}/xoa`, { rows }); toast("Đã xoá"); setChon(new Set()); qc.invalidateQueries(); } catch (e) { toast(loiVN(e)); }
  };
  const importFile = async (f: File) => {
    try {
      const rows = await docFile(f, Object.fromEntries(d.cot.map((c) => [c.l, c.k])), [d.cot[0].l]);
      const r = await api.post<any>(`/danh-muc/${bang}`, { rows });
      toast(`Đã ghi ${r.ghi} dòng`); qc.invalidateQueries();
    } catch (e) { toast(loiVN(e)); }
  };
  return (
    <div className="gd-p">
      <p className="ghichu" style={{ margin: "0 2px 10px" }}>{d.ghi}</p>
      <BangDemo id={`dm-${bang}`} cot={cot} dong={q.data?.rows ?? []} tieuDe={d.ten} khoa={k} chon={quanTri ? chon : undefined} onChon={quanTri ? setChon : undefined} soDongTrang={[20, 50, 100, 500]}
        bam={quanTri ? (r) => setSua({ cu: r, gt: { ...r } }) : undefined} tenFile={`danh-muc-${bang}`} trong={q.isLoading ? "Đang tải…" : "Chưa có dòng nào"} />
      {quanTri && <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size}` : d.ten} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />} moTa="Bấm 1 dòng để sửa · Import Excel cùng tiêu đề cột để thêm / ghi đè hàng loạt"
        chinh={{ label: "+ Thêm", onClick: () => setSua({ gt: {} }) }}
        phu={[...(chon.size ? [{ label: "Xoá đã chọn", onClick: xoa, nguyHiem: true }] : []),
          { label: "Import Excel…", onClick: () => { const i = document.createElement("input"); i.type = "file"; i.accept = ".xlsx,.xls"; i.onchange = () => i.files?.[0] && importFile(i.files[0]); i.click(); } },
          { label: "Tải file mẫu", onClick: () => taiMau(`mau-${bang}.xlsx`, d.cot.map((c) => c.l)) }]} />}
      {sua && <TamTruot tieuDe={sua.cu ? `Sửa — ${k(sua.cu)}` : `Thêm — ${d.ten}`} onClose={() => setSua(null)} nutOk="Lưu" onOk={luu}>
        <div className="form-luoi">{d.cot.map((c) => <label key={c.k}>{c.l}
          {c.chon ? <select value={String(sua.gt[c.k] ?? "0")} onChange={(e) => setSua({ ...sua, gt: { ...sua.gt, [c.k]: e.target.value } })}>{c.chon.map((x) => <option key={x}>{x}</option>)}</select>
            : <input value={sua.gt[c.k] ?? ""} onChange={(e) => setSua({ ...sua, gt: { ...sua.gt, [c.k]: e.target.value } })} />}</label>)}</div>
        <p className="ghichu">Mọi thay đổi danh mục ghi nhật ký và áp dụng cho các kỳ chưa chốt (kỳ đã chốt giữ số đã chốt tới khi "Chốt lại").</p>
      </TamTruot>}
    </div>
  );
}

function CauHinh() {
  const qc = useQueryClient();
  const toast = useToast();
  useThanhTren({ tieuDe: "Tỷ lệ & cấu hình" }, []);
  const { quanTri } = useQuyen();
  const q = useQuery({ queryKey: ["cau-hinh"], queryFn: () => api.get<{ ty_le_tinh: number; ty_le_hn_hcm: number; tinh_khong_mua: string[]; nhom_phai_mua: string[] }>("/cau-hinh") });
  const [gt, setGt] = useState<Record<string, string>>({});
  useEffect(() => { if (q.data) setGt({ ty_le_tinh: String(q.data.ty_le_tinh * 100), ty_le_hn_hcm: String(q.data.ty_le_hn_hcm * 100),
    tinh_khong_mua: q.data.tinh_khong_mua.join(", "), nhom_phai_mua: q.data.nhom_phai_mua.join(", ") }); }, [q.data]);
  const luu = async () => {
    try {
      await api.put("/cau-hinh", { ty_le_tinh: Number(gt.ty_le_tinh) / 100, ty_le_hn_hcm: Number(gt.ty_le_hn_hcm) / 100,
        tinh_khong_mua: gt.tinh_khong_mua.split(",").map((x) => x.trim()).filter(Boolean), nhom_phai_mua: gt.nhom_phai_mua.split(",").map((x) => x.trim()).filter(Boolean) });
      toast("Đã lưu cấu hình"); qc.invalidateQueries();
    } catch (e) { toast(loiVN(e)); }
  };
  const o = (k: string, l: string) => <label>{l}<input value={gt[k] ?? ""} onChange={(e) => setGt({ ...gt, [k]: e.target.value })} /></label>;
  return (
    <div className="gd-p">
      <div className="card" style={{ padding: 16 }}>
        <div className="form-luoi">{o("ty_le_tinh", "Tỷ lệ phải mua — tỉnh (%)")}{o("ty_le_hn_hcm", "Tỷ lệ HN / HCM (%)")}</div>
        <div className="form-luoi" style={{ marginTop: 10 }}>{o("tinh_khong_mua", "Tỉnh không phải mua (cách nhau dấu phẩy)")}{o("nhom_phai_mua", "Nhóm KTV tính tiền về (dấu phẩy)")}</div>
        <p className="ghichu">Đổi cấu hình áp dụng cho kỳ chưa chốt; kỳ đã chốt giữ số đã chốt. Mọi lần lưu ghi nhật ký.</p>
      </div>
      {quanTri && <ThanhViec buoc="Cấu hình" vaiTro={<VaiTroToi />} moTa="Tỷ lệ 55,5% tỉnh · 90% HN/HCM (hiện HN/HCM không phải mua)" chinh={{ label: "Lưu cấu hình", onClick: luu }} />}
    </div>
  );
}

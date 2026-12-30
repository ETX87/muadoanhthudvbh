import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { KhoiLichSu } from "../components/LichSu";
import { ThanhViec } from "../components/ThanhViec";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { kyNhan, thamSo, tien, useKy } from "../lib/ky";

export interface Phieu { so_ct: string; dong: number; ngay_ht: string; dien_giai: string | null; so_tien: number; ma_dt: string | null; ten_dt: string | null; ma_nv: string | null;
  ten_nv: string | null; ten_muc: string | null; loai: string; id_ktv: string | null; nhom: string | null; tinh: number; tuan: string;
  ngay_ct: string | null; tk_doi_ung: string | null; muc: string | null; sua_boi: string | null; sua_luc: string | null; them_tay: number }
interface Khoan { id: number; loai: string; id_ktv: string; so_tien: number; ngay: string | null; ghi_chu: string | null; tao_boi: string | null; tao_luc: string | null }

export const LOAI_TV: Record<string, string> = { mua: "✓ Mua linh kiện (tính)", hoa_don: "Xuất hoá đơn", khong_nv: "Không có mã NV", chua_ma: "⚠ Mua LK — chưa có mã KT",
  ngoai_nhom: "Mua LK — ngoài nhóm phải mua", bo_qua: "Mua LK — ID bỏ qua (không tính)" };
const LOAI_KHOAN: Record<string, string> = { tru_luong: "Trừ lương", cat_ma: "Tiền cắt mã (= đã mua)", dieu_chinh: "Điều chỉnh cần mua" };

export default function TienVe() {
  const { ky, den, daChot } = useKy();
  const { nhap, quanTri, suaTienVe } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const nav = useNavigate();
  const q = useQuery({ queryKey: ["tien-ve", ky, den], queryFn: () => api.get<{ tien_ve: Phieu[]; khoan: Khoan[] }>(`/tien-ve?${thamSo(ky!, den)}`), enabled: !!ky });
  useThanhTren({ tieuDe: "Tiền về (kế toán) & khoản tay" }, []);
  // sua tung phieu: chi ky DANG MO (chua chot) + vai tro Nhap lieu / Quan tri (chu he thong 2026-12-18) + Ke toan (TDH-059, bat buoc ly do)
  const duocSua = suaTienVe && !daChot;
  const [tam, setTam] = useState<Phieu | "moi" | null>(null);
  const [xem, setXem] = useState<Phieu | null>(null);   // ky da chot / vai chi xem: xem phieu + lich su, khong sua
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
    { k: "sua_boi", l: "Sửa tay", t: "set", v: (r) => (r.them_tay ? "Thêm tay" : r.sua_boi ? "Đã sửa tay" : "Theo file"),
      r: (r) => (r.sua_boi ? <span className="badge b-warn" title={`${r.sua_boi} · ${r.sua_luc ?? ""}`}>{r.them_tay ? "＋ Thêm tay" : "✎ Đã sửa"}</span> : null) },
  ];
  const xoa = async (k: Khoan) => {
    const lyDo = daChot ? prompt("Kỳ đã chốt — nhập lý do xoá:") ?? "" : "";
    if (!daChot && !confirm(`Xoá khoản ${LOAI_KHOAN[k.loai]} ${tien(k.so_tien)} của ${k.id_ktv}?`)) return;
    try { await api.del(`/khoan/${k.id}${lyDo ? `?ly_do=${encodeURIComponent(lyDo)}` : ""}`); toast("Đã xoá"); qc.invalidateQueries(); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <div className="gd-p">
      <BangDemo id="tien-ve" cot={cot} dong={q.data?.tien_ve ?? []} tieuDe="Phiếu thu" khoa={(r) => `${r.so_ct}#${r.dong}`} soDongTrang={[20, 50, 100, 200]}
        anMacDinh={["ma_dt", "ten_muc", "tuan", "nhom"]} tenFile={`tien-ve-${ky}`} bam={(r) => (duocSua ? setTam(r) : setXem(r))}
        chanCot={(rs) => ({ so_tien: tien(rs.reduce((s, x) => s + x.so_tien, 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Chưa có phiếu — import file Sổ tiền gửi ngân hàng ở màn Nhập liệu"} />
      <div style={{ height: 16 }} />
      <BangDemo id="khoan-tay" lenTren={false} tieuDe="Khoản tay trong kỳ" dong={q.data?.khoan ?? []} khoa={(r) => r.id} max={1000} tenFile={`khoan-tay-${ky}`}
        cot={[{ k: "loai", l: "Loại", t: "set", v: (r) => LOAI_KHOAN[r.loai] ?? r.loai }, { k: "id_ktv", l: "ID KTV", t: "text" },
          { k: "so_tien", l: "Số tiền", t: "num", al: "r", r: (r) => tien(r.so_tien) }, { k: "ghi_chu", l: "Ghi chú", t: "text" },
          { k: "tao_boi", l: "Người nhập", t: "set" }, { k: "tao_luc", l: "Lúc", t: "date" },
          { k: "x", l: "", r: (r) => !nhap ? null : <button className="lnk" onClick={(e) => { e.stopPropagation(); xoa(r); }}>Xoá</button> }]} />
      {suaTienVe && <ThanhViec buoc="Tiền về" vaiTro={<VaiTroToi />} moTa={`${duocSua ? "Bấm 1 phiếu để sửa / xoá (kỳ đang mở). " : daChot ? "Kỳ đã chốt — không sửa phiếu, điều chỉnh bằng khoản tay ở kỳ đang mở. " : ""}Phiếu ⚠ chưa có mã KT: thêm mã ở Danh mục › Mã kế toán; công ty nộp thay: Danh mục › Công ty nộp thay`}
        chinh={{ label: "Import file MISA", onClick: () => nav(`/nhap?${thamSo(ky ?? "", den)}`) }}
        phu={[...(nhap ? [{ label: "Quản lý khoản tay", onClick: () => nav(`/khoan-tay?ky=${ky ?? ""}`) }] : []), ...(duocSua ? [{ label: "＋ Thêm phiếu thu", onClick: () => setTam("moi") }] : []), ...(!quanTri ? [] : [{ label: "Thêm mã kế toán", onClick: () => nav(`/danh-muc/ma-ke-toan?${thamSo(ky ?? "", den)}`) },
          { label: "Công ty nộp thay", onClick: () => nav(`/danh-muc/cong-ty-nop-thay?${thamSo(ky ?? "", den)}`) }])]} />}
      {xem && <TamTruot tieuDe={`Phiếu thu ${xem.so_ct}${xem.dong > 1 ? ` · dòng ${xem.dong}` : ""}`} onClose={() => setXem(null)}>
        <div style={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "6px 14px", fontSize: 14, overflowWrap: "anywhere" }}>
          <span className="muted">Ngày hạch toán</span><span>{xem.ngay_ht.split("-").reverse().join("/")}</span>
          <span className="muted">Số tiền</span><b>{tien(xem.so_tien)}</b>
          <span className="muted">Phân loại</span><span>{LOAI_TV[xem.loai] ?? xem.loai}</span>
          <span className="muted">KTV · Mã NV</span><span>{xem.id_ktv ?? "—"} · {xem.ma_nv ?? "—"}</span>
          <span className="muted">Đối tượng</span><span>{[xem.ma_dt, xem.ten_dt].filter(Boolean).join(" · ") || "—"}</span>
          <span className="muted">Diễn giải</span><span>{xem.dien_giai ?? "—"}</span>
        </div>
        <KhoiLichSu loai="phieu" ma={`${xem.so_ct}#${xem.dong}`} />
      </TamTruot>}
      {tam && ky && <TamSuaPhieu p={tam === "moi" ? null : tam} ky={ky} onClose={() => setTam(null)} />}
    </div>
  );
}

/** Tam sua / them 1 phieu thu - chi mo khi ky dang mo. Khoa (so_ct, dong) khong doi; doi ngay HT sang thang khac = chuyen ky (ky do cung phai dang mo). */
const O_PHIEU: { k: keyof Phieu; l: string; kieu?: "date" | "tien"; rong?: boolean; goiY?: string }[] = [
  { k: "ngay_ht", l: "Ngày hạch toán", kieu: "date" }, { k: "ngay_ct", l: "Ngày chứng từ", kieu: "date" },
  { k: "so_tien", l: "Số tiền", kieu: "tien" }, { k: "tk_doi_ung", l: "TK đối ứng" },
  { k: "ma_dt", l: "Mã đối tượng" }, { k: "ten_dt", l: "Tên đối tượng" },
  { k: "ma_nv", l: "Mã nhân viên", goiY: "Mã kế toán — quyết định KTV + phân loại" }, { k: "ten_nv", l: "Tên nhân viên" },
  { k: "muc", l: "Mục thu/chi" }, { k: "ten_muc", l: "Tên mục thu/chi" },
  { k: "dien_giai", l: "Diễn giải", rong: true },
];
/** paId / mau / lyDoDau / onLuu: mo tu chi tiet phan anh tien ve (TDH-059 phan 10) - sua / them / xoa ghi kem so phan anh vao nhat ky */
export function TamSuaPhieu({ p, ky, onClose, paId, mau, lyDoDau, onLuu }: { p: Phieu | null; ky: string; onClose: () => void; paId?: number;
  mau?: Partial<Record<keyof Phieu, string | number>>; lyDoDau?: string; onLuu?: (moTa: string) => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [soCt, setSoCt] = useState("");
  const [f, setF] = useState<Record<string, string>>(() => Object.fromEntries(O_PHIEU.map((o) => {
    const v = p?.[o.k] ?? mau?.[o.k];
    return [o.k, v == null || v === "" ? (o.kieu === "date" && !p ? `${ky.slice(0, 4)}-${ky.slice(4)}-01` : "") : o.kieu === "tien" ? Number(v).toLocaleString("vi-VN") : String(v).slice(0, o.kieu === "date" ? 10 : undefined)];
  })));
  const [dang, setDang] = useState(false);
  const [lyDo, setLyDo] = useState(lyDoDau ?? "");
  const doiTien = (s: string) => { const d = s.replace(/[^\d-]/g, ""); return d === "" || d === "-" ? d : Number(d).toLocaleString("vi-VN"); };
  const phieu = () => ({ ...f, so_tien: Number(f.so_tien.replace(/[^\d-]/g, "")) });
  const kyMoi = f.ngay_ht ? f.ngay_ht.slice(0, 4) + f.ngay_ht.slice(5, 7) : ky;
  const luu = async () => {
    if (!p && !soCt.trim()) return toast("Nhập số chứng từ");
    if (!f.ngay_ht) return toast("Nhập ngày hạch toán");
    if (!/^-?\d+$/.test(f.so_tien.replace(/[^\d-]/g, ""))) return toast("Số tiền không hợp lệ");
    if (!lyDo.trim()) return toast("Nhập lý do sửa / thêm phiếu (bắt buộc, ghi nhật ký)");
    setDang(true);
    try {
      if (p) { const r = await api.post<{ doi: string[] }>("/tien-ve/sua", { so_ct: p.so_ct, dong: p.dong, phieu: phieu(), ly_do: lyDo.trim(), pa_id: paId }); toast(r.doi.length ? `Đã lưu (${r.doi.length} ô thay đổi)` : "Không có gì thay đổi");
        onLuu?.(`Kế toán đã sửa phiếu thu ${p.so_ct}${r.doi.includes("so_tien") ? ` (số tiền ${tien(p.so_tien)} → ${f.so_tien})` : ""}${r.doi.includes("ma_nv") ? ` (mã NV → ${f.ma_nv})` : ""}.`); }
      else { await api.post("/tien-ve/them", { so_ct: soCt.trim(), phieu: phieu(), ly_do: lyDo.trim(), pa_id: paId }); toast("Đã thêm phiếu"); onLuu?.(`Kế toán đã thêm phiếu thu ${soCt.trim()} số tiền ${f.so_tien}.`); }
      qc.invalidateQueries(); onClose();
    } catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  const xoa = async () => {
    if (!p) return;
    const lyDo = prompt(`Xoá phiếu ${p.so_ct} (${tien(p.so_tien)})? Nhập lý do xoá:`);
    if (!lyDo?.trim()) return;
    try { await api.post("/tien-ve/xoa", { so_ct: p.so_ct, dong: p.dong, ly_do: lyDo, pa_id: paId }); toast("Đã xoá phiếu"); onLuu?.(`Kế toán đã xoá phiếu thu ${p.so_ct} (${tien(p.so_tien)}) — không phải tiền mua của KTV.`); qc.invalidateQueries(); onClose(); } catch (e) { toast(loiVN(e)); }
  };
  return (
    <TamTruot tieuDe={p ? `Sửa phiếu thu ${p.so_ct}${p.dong > 1 ? ` · dòng ${p.dong}` : ""}` : "Thêm phiếu thu tay"} onClose={onClose}
      nutOk={dang ? "Đang lưu…" : "Lưu"} onOk={dang ? undefined : luu}
      chan={p ? <button className="btn" style={{ color: "var(--red, #ff3b30)" }} onClick={xoa}>Xoá phiếu</button> : undefined}>
      {paId && <p className="ghichu">Theo phản ánh <b>PA-{paId}</b> — lưu xong ghi vào nhật ký phản ánh; sau đó trả lời KTV &amp; đóng.</p>}
      {p?.loai && <p className="ghichu">Phân loại hiện tại: <b>{LOAI_TV[p.loai] ?? p.loai}</b>{p.id_ktv ? ` · KTV ${p.id_ktv}` : ""}
        {p.sua_boi ? ` · đã sửa tay bởi ${p.sua_boi} lúc ${p.sua_luc ?? ""}` : ""}</p>}
      <div className="form-luoi">
        {!p && <label>Số chứng từ<input value={soCt} onChange={(e) => setSoCt(e.target.value)} placeholder="Vd: NTTK129711/26BN" autoFocus /></label>}
        {O_PHIEU.map((o) => (
          <label key={o.k} style={o.rong ? { gridColumn: "1 / -1" } : undefined}>{o.l}
            {o.rong ? <textarea value={f[o.k]} onChange={(e) => setF({ ...f, [o.k]: e.target.value })} />
              : <input type={o.kieu === "date" ? "date" : "text"} inputMode={o.kieu === "tien" ? "numeric" : undefined} value={f[o.k]} title={o.goiY}
                style={o.kieu === "tien" ? { textAlign: "right" } : undefined}
                onChange={(e) => setF({ ...f, [o.k]: o.kieu === "tien" ? doiTien(e.target.value) : e.target.value })} />}
          </label>))}
        <label style={{ gridColumn: "1 / -1" }}>Lý do {p ? "sửa" : "thêm"} (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)}
          placeholder="Vd: KTV báo thiếu phiếu chuyển khoản 15/12 — đã đối chiếu sao kê" /></label>
      </div>
      {kyMoi !== ky && <p className="ghichu" style={{ color: "var(--cam, #ff9500)" }}>⚠ Ngày hạch toán thuộc {kyNhan(kyMoi)} — phiếu sẽ chuyển sang kỳ đó (kỳ đó phải chưa chốt).</p>}
      <p className="ghichu">Phân loại (mua LK / hoá đơn / chưa có mã…) tự tính lại theo Mã NV, Mã / Tên đối tượng. Mỗi lần lưu ghi nhật ký.
        Import lại file MISA của tháng này sẽ <b>ghi đè</b> phiếu đã sửa tay (file kế toán là gốc) — nên sửa cả bên MISA.</p>
      {p && !paId && <KhoiLichSu loai="phieu" ma={`${p.so_ct}#${p.dong}`} />}
    </TamTruot>
  );
}

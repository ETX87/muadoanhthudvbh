import { Fragment, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { LuongMoc, type MocLuong } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { TEN_LOAI_PA, TT_PA } from "../components/PhanAnh";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { kyNhan, ngayDu, tien, useKy } from "../lib/ky";

/**
 * PHAN HOI KTV — man van phong (3TNV-2601401 · TDH-059 phan 9): bang moi phan anh cua ky (loc / sap xep kieu Excel), qua han to do,
 * tick nhieu => Tiep nhan; bam 1 dong => luong ngang + Xem chi tiet + thao tac (tham dinh dung / sai, tra loi & dong, tu choi — Quan tri).
 */
export interface PaRow { id: number; ky: string; id_ktv: string; ten_ktv: string | null; khu_vuc_ma: string | null; loai: string; id_ca: string | null; so_ct: string | null;
  dong: number | null; so_dung: string | null; noi_dung: string; trang_thai: string; nguoi_gui: string; gui_thay: number; gui_luc: string; han_tra_loi: string | null;
  tra_loi: string | null; ly_do_tu_choi: string | null; nguoi_xu_ly: string | null; xu_ly_luc: string | null; anh: string | null }
const gio = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 16)}` : "");
const mang = (s: string | null) => { try { const a = JSON.parse(s ?? "[]"); return Array.isArray(a) ? (a as string[]) : []; } catch { return []; } };
const obj = (s: string | null): Record<string, unknown> => { try { return JSON.parse(s ?? "{}") ?? {}; } catch { return {}; } };
const NHAN_SO: Record<string, string> = { dt_lk: "DT LK đúng", so_tien: "Số tiền", tru_luong: "Trừ lương đúng", ngay: "Ngày chuyển" };
const quaHan = (r: PaRow, now: string) => ["P1", "P2", "P3"].includes(r.trang_thai) && !!r.han_tra_loi && r.han_tra_loi < now;

export function luongPa(r: PaRow): MocLuong[] {
  const i = r.trang_thai === "P3" ? 2 : r.trang_thai === "P4" || r.trang_thai === "P5" ? 4 : 1;
  const ten = ["Gửi", "Thẩm định", "Duyệt", r.trang_thai === "P5" ? "Từ chối" : "Trả lời"];
  return ten.map((l, j) => ({ k: `B${j + 1}`, l, tt: j < i ? "done" : j === i ? "cur" : "",
    ngay: j === 0 ? gio(r.gui_luc) : j === 3 && r.xu_ly_luc ? gio(r.xu_ly_luc) : j === i && r.han_tra_loi ? ngayDu(r.han_tra_loi) : undefined,
    tip: j === 0 ? `Gửi ${gio(r.gui_luc)} · ${r.nguoi_gui}${r.gui_thay ? " (GS gửi thay)" : ""}` : j === i && r.han_tra_loi ? `Hạn trả lời ${ngayDu(r.han_tra_loi)}` : undefined }));
}

export default function PhanHoiKtv() {
  const { ky } = useKy();
  const { nhap, quanTri } = useQuyen();
  const toast = useToast();
  const qc = useQueryClient();
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [mo, setMo] = useState<PaRow | null>(null);
  const q = useQuery({ queryKey: ["phan-hoi", ky], queryFn: () => api.get<{ rows: PaRow[]; bay_gio: string }>(`/phan-hoi?ky=${ky}`), enabled: !!ky });
  const rows = q.data?.rows ?? [], now = q.data?.bay_gio ?? "";
  const soMoi = rows.filter((r) => r.trang_thai === "P1").length, soQh = rows.filter((r) => quaHan(r, now)).length;
  useThanhTren({ tieuDe: "Phản hồi KTV", phu: soQh ? `${soQh} quá hạn` : soMoi ? `${soMoi} mới` : undefined }, [soQh, soMoi]);
  const lamMoi = () => { qc.invalidateQueries({ queryKey: ["phan-hoi"] }); qc.invalidateQueries({ queryKey: ["phan-hoi-dem"] }); };
  const tiepNhan = async () => {
    try { const r = await api.post<{ so: number }>("/phan-hoi/tiep-nhan", { ids: [...chon] }); toast(`Đã tiếp nhận ${r.so} phản ánh`); setChon(new Set()); lamMoi(); }
    catch (e) { toast(loiVN(e)); }
  };
  const cot: CotBang<PaRow>[] = [
    { k: "id", l: "Mã", t: "text", m: "title", v: (r) => `PA-${r.id}` },
    { k: "trang_thai", l: "Trạng thái", t: "set", m: "badge", v: (r) => (quaHan(r, now) ? "Quá hạn" : TT_PA[r.trang_thai]?.[0] ?? r.trang_thai),
      r: (r) => quaHan(r, now) ? <span className="badge b-err">Quá hạn · {TT_PA[r.trang_thai]?.[0]}</span> : <span className={`badge ${TT_PA[r.trang_thai]?.[1] ?? ""}`}>{TT_PA[r.trang_thai]?.[0] ?? r.trang_thai}</span> },
    { k: "gui_luc", l: "Gửi lúc", t: "date", v: (r) => r.gui_luc.slice(0, 10), r: (r) => gio(r.gui_luc) },
    { k: "id_ktv", l: "KTV", t: "text", m: "sub", v: (r) => `${r.id_ktv}${r.ten_ktv ? ` · ${r.ten_ktv}` : ""}` },
    { k: "khu_vuc_ma", l: "Khu vực", t: "set", v: (r) => r.khu_vuc_ma ?? "" },
    { k: "loai", l: "Loại", t: "set", v: (r) => TEN_LOAI_PA[r.loai] ?? r.loai },
    { k: "doi_tuong", l: "Ca / phiếu", t: "text", v: (r) => r.id_ca ?? r.so_ct ?? "Chung" },
    { k: "so_dung", l: "Số KTV báo", t: "text", al: "r", v: (r) => Object.values(obj(r.so_dung)).map(String).join(" · "),
      r: (r) => Object.values(obj(r.so_dung)).map((v) => (typeof v === "number" ? tien(v) : String(v))).join(" · ") },
    { k: "han_tra_loi", l: "Hạn", t: "date", v: (r) => r.han_tra_loi?.slice(0, 10) ?? "", r: (r) => (r.han_tra_loi ? ngayDu(r.han_tra_loi) : "") },
    { k: "noi_dung", l: "Nội dung", t: "text", r: (r) => <span className="o-gon" title={r.noi_dung}>{r.noi_dung}</span> },
    { k: "nguoi_xu_ly", l: "Người xử lý", t: "set", v: (r) => r.nguoi_xu_ly ?? "" },
    { k: "anh", l: "Ảnh", t: "num", al: "r", v: (r) => mang(r.anh).length },
  ];
  return (
    <div className="gd-p">
      <BangDemo id="phan-hoi" cot={cot} dong={rows} tieuDe="Phản hồi KTV" khoa={(r) => r.id} soDongTrang={[20, 50, 100, 200]} tenFile={`phan-hoi-ktv-${ky}`}
        chon={nhap ? chon : undefined} onChon={nhap ? setChon : undefined} bam={(r) => setMo(r)} anMacDinh={["nguoi_xu_ly", "anh", "khu_vuc_ma"]}
        trong={q.isLoading ? "Đang tải…" : `Chưa có phản ánh nào trong ${ky ? kyNhan(ky) : "kỳ này"}`} />
      <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size}` : "Phản hồi KTV"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={`${soMoi} mới · ${soQh} quá hạn (hạn trả lời 2 ngày làm việc) — bấm 1 dòng để thẩm định / trả lời`}
        chinh={nhap && chon.size ? { label: `Tiếp nhận đã tick (${chon.size})`, onClick: tiepNhan } : null}
        phu={chon.size ? [{ label: "Bỏ chọn", onClick: () => setChon(new Set()) }] : []} />
      {mo && <ChiTietPa id={mo.id} hang={mo} nhap={nhap} quanTri={quanTri} onClose={() => setMo(null)} onXong={() => { setMo(null); lamMoi(); }} />}
    </div>
  );
}

function ChiTietPa({ id, hang, nhap, quanTri, onClose, onXong }: { id: number; hang: PaRow; nhap: boolean; quanTri: boolean; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [ct, setCt] = useState(false);
  const [ghi, setGhi] = useState("");
  const [soDn, setSoDn] = useState("");
  const q = useQuery({ queryKey: ["phan-hoi-ct", id], queryFn: () => api.get<{ phan_anh: PaRow; log: any[]; ca: any; phieu: any }>(`/phan-hoi/${id}`) });
  const r = q.data?.phan_anh ?? hang, ca = q.data?.ca, phieu = q.data?.phieu;
  const mo = ["P1", "P2"].includes(r.trang_thai), conMo = ["P1", "P2", "P3"].includes(r.trang_thai);
  const lam = async (duong: string, body: unknown, ok: string) => { try { await api.post(duong, body); toast(ok); onXong(); } catch (e) { toast(loiVN(e)); } };
  const keySo = r.loai === "sai_dt" ? "dt_lk" : r.loai === "sai_tru_luong" ? "tru_luong" : "so_tien";
  return (
    <TamTruot tieuDe={`PA-${r.id} · ${TEN_LOAI_PA[r.loai] ?? r.loai} · ${r.id_ktv}`} onClose={onClose} rong={720}
      ft={<div style={{ display: "flex", gap: 8, flexWrap: "wrap", width: "100%" }}>
        <button className="btn" onClick={onClose}>Đóng</button>
        {quanTri && conMo && <button className="btn" style={{ color: "var(--coral-600, #d70015)" }} onClick={() => ghi.trim() ? lam(`/phan-hoi/${r.id}/tu-choi`, { ly_do: ghi }, "Đã từ chối") : toast("Ghi lý do từ chối vào ô Ghi chú / trả lời")}>Từ chối…</button>}
        <span style={{ flex: 1 }} />
        {nhap && mo && <button className="btn" onClick={() => ghi.trim() ? lam(`/phan-hoi/${r.id}/tham-dinh`, { ket_luan: "sai", ghi_chu: ghi }, "Đã ghi: không đúng → từ chối") : toast("Ghi nhận xét thẩm định")}>Thẩm định: không đúng</button>}
        {nhap && mo && <button className="btn" onClick={() => ghi.trim() ? lam(`/phan-hoi/${r.id}/tham-dinh`, { ket_luan: "dung", ghi_chu: ghi, so_de_nghi: soDn ? { [keySo]: Number(soDn.replace(/[^\d]/g, "")) } : undefined }, "Đã thẩm định đúng → chờ duyệt") : toast("Ghi nhận xét thẩm định")}>Thẩm định: đúng</button>}
        {nhap && conMo && <button className="btn pri" onClick={() => ghi.trim() ? lam(`/phan-hoi/${r.id}/tra-loi`, { tra_loi: ghi }, "Đã trả lời KTV & đóng") : toast("Ghi câu trả lời")}>Trả lời KTV &amp; đóng</button>}
      </div>}>
      <LuongMoc ds={luongPa(r)} />
      <div style={{ display: "flex", alignItems: "center", margin: "6px 0 10px" }}>
        <span className={`badge ${TT_PA[r.trang_thai]?.[1] ?? ""}`}>{TT_PA[r.trang_thai]?.[0] ?? r.trang_thai}</span><span style={{ flex: 1 }} />
        <button className="lnk" onClick={() => setCt(!ct)}>{ct ? "▴ Thu gọn" : "▾ Xem chi tiết"}</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "6px 14px", fontSize: 14 }}>
        <span className="muted">KTV</span><span>{r.id_ktv}{r.ten_ktv ? ` · ${r.ten_ktv}` : ""} · {kyNhan(r.ky)}{r.gui_thay ? " · GS gửi thay" : ""}</span>
        {ca && <><span className="muted">Ca {ca.id}</span><span>{ngayDu(ca.hoan_thanh)} · {ca.tinh ?? ""} · DT SP / LK / DV {tien(ca.dt_sp)} / <b>{tien(ca.dt_lk)}</b> / {tien(ca.dt_dv)}
          {ca.la_b2b ? " · B2B" : ""}{ca.xuat_hd ? " · có HĐ" : ""}{ca.sua_tt === "sua" ? ` · đã sửa DT LK ${tien(ca.sua_lk)}` : ""}</span></>}
        {phieu && <><span className="muted">Phiếu {phieu.so_ct}</span><span>{ngayDu(phieu.ngay_ht)} · <b>{tien(phieu.so_tien)}</b> · NV {phieu.ma_nv ?? ""} {phieu.ten_nv ?? ""} · {phieu.dien_giai ?? ""}</span></>}
        {Object.entries(obj(r.so_dung)).map(([k, v]) => <Fragment key={k}><span className="muted">{NHAN_SO[k] ?? k} (KTV báo)</span><b>{typeof v === "number" ? tien(v) : String(v)}</b></Fragment>)}
        <span className="muted">Nội dung</span><span style={{ whiteSpace: "pre-wrap" }}>{r.noi_dung}</span>
        {(r.tra_loi || r.ly_do_tu_choi) && <><span className="muted">Đã trả lời</span><b>{r.tra_loi ?? r.ly_do_tu_choi}</b></>}
      </div>
      {!!mang(r.anh).length && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        {mang(r.anh).map((u, i) => <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt={`Ảnh ${i + 1}`} referrerPolicy="no-referrer" style={{ width: 84, height: 84, objectFit: "cover", borderRadius: 10, background: "#f5f5f7" }} /></a>)}</div>}
      {nhap && conMo && <div className="form-luoi" style={{ marginTop: 12 }}>
        {mo && ["sai_dt", "tien_ve_sai", "tien_ve_thieu", "sai_tru_luong"].includes(r.loai) && <label>Số đề nghị sau thẩm định (để trống = theo số KTV báo)
          <input inputMode="numeric" style={{ textAlign: "right" }} value={soDn} onChange={(e) => { const d = e.target.value.replace(/[^\d]/g, ""); setSoDn(d ? Number(d).toLocaleString("vi-VN") : ""); }} /></label>}
        <label style={{ gridColumn: "1 / -1" }}>Ghi chú thẩm định / câu trả lời KTV / lý do từ chối<textarea value={ghi} onChange={(e) => setGhi(e.target.value)}
          placeholder="Vd: Đúng theo phiếu sửa chữa — đề nghị DT LK 1.200.000" /></label>
      </div>}
      {r.trang_thai === "P3" && <p className="ghichu">Đã thẩm định đúng — chờ <b>đợt duyệt</b> của Quản trị (gom đợt trình duyệt: bản tới). Sửa DT / khoản điều chỉnh chỉ có hiệu lực sau khi duyệt.</p>}
      {ct && <div className="ghichu" style={{ marginTop: 12 }}><b>Nhật ký</b>
        {(q.data?.log ?? []).map((l, i) => <div key={i}>{gio(l.luc)} · {l.hanh_dong} · {l.nguoi}{l.vai_tro ? ` (${l.vai_tro})` : ""}{l.ghi_chu ? ` — ${l.ghi_chu}` : ""}</div>)}
      </div>}
    </TamTruot>
  );
}

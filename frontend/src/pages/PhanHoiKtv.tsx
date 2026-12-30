import { Fragment, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { LuongMoc, type MocLuong } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { nhanVaiTro } from "../components/LichSu";
import { ThanhViec } from "../components/ThanhViec";
import { TEN_LOAI_PA, TT_PA } from "../components/PhanAnh";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { kyNhan, ngayDu, tien, useKy } from "../lib/ky";
import { TamSuaPhieu, type Phieu } from "./TienVe";

/**
 * PHAN HOI KTV — man van phong (3TNV-2601401 · TDH-059 phan 9): bang moi phan anh cua ky (loc / sap xep kieu Excel), qua han to do,
 * tick nhieu => Tiep nhan; bam 1 dong => luong ngang + Xem chi tiet + thao tac (tham dinh dung / sai, tra loi & dong, tu choi — Quan tri).
 * Phan 10: phan anh TIEN VE (sai / thua / thieu) — Ke toan (+ Nhap lieu, Quan tri) sua / them / xoa phieu thu ngay trong chi tiet (ghi so PA), roi tra loi & dong.
 */
export interface PaRow { id: number; ky: string; id_ktv: string; ten_ktv: string | null; khu_vuc_ma: string | null; loai: string; id_ca: string | null; so_ct: string | null;
  dong: number | null; so_dung: string | null; noi_dung: string; trang_thai: string; nguoi_gui: string; gui_thay: number; gui_luc: string; han_tra_loi: string | null;
  tra_loi: string | null; ly_do_tu_choi: string | null; nguoi_xu_ly: string | null; xu_ly_luc: string | null; anh: string | null }
const gio = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 16)}` : "");
const mang = (s: string | null) => { try { const a = JSON.parse(s ?? "[]"); return Array.isArray(a) ? (a as string[]) : []; } catch { return []; } };
const obj = (s: string | null): Record<string, unknown> => { try { return JSON.parse(s ?? "{}") ?? {}; } catch { return {}; } };
const NHAN_SO: Record<string, string> = { dt_lk: "DT LK đúng", so_tien: "Số tiền", tru_luong: "Trừ lương đúng", ngay: "Ngày chuyển" };
const PA_TIEN_VE = ["tien_ve_sai", "tien_ve_thua", "tien_ve_thieu"];
const quaHan = (r: PaRow, now: string) => ["P1", "P2", "P3"].includes(r.trang_thai) && !!r.han_tra_loi && r.han_tra_loi < now;

export function luongPa(r: PaRow): MocLuong[] {
  const i = r.trang_thai === "P3" ? 2 : r.trang_thai === "P4" || r.trang_thai === "P5" ? 4 : 1;
  const ten = ["Gửi", "Thẩm định", "Áp dụng", r.trang_thai === "P5" ? "Từ chối" : "Trả lời"];
  return ten.map((l, j) => ({ k: `B${j + 1}`, l, tt: j < i ? "done" : j === i ? "cur" : "",
    ngay: j === 0 ? gio(r.gui_luc) : j === 3 && r.xu_ly_luc ? gio(r.xu_ly_luc) : j === i && r.han_tra_loi ? ngayDu(r.han_tra_loi) : undefined,
    tip: j === 0 ? `Gửi ${gio(r.gui_luc)} · ${r.nguoi_gui}${r.gui_thay ? " (GS gửi thay)" : ""}` : j === i && r.han_tra_loi ? `Hạn trả lời ${ngayDu(r.han_tra_loi)}` : undefined }));
}

export default function PhanHoiKtv() {
  const { ky } = useKy();
  const { me, nhap, quanTri } = useQuyen();
  const keToan = me?.vai_tro === "Ke toan", tick = nhap || keToan;   // Ke toan tiep nhan duoc (may chu bo qua PA khong phai tien ve)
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
        chon={tick ? chon : undefined} onChon={tick ? setChon : undefined} bam={(r) => setMo(r)} anMacDinh={["nguoi_xu_ly", "anh", "khu_vuc_ma"]}
        trong={q.isLoading ? "Đang tải…" : `Chưa có phản ánh nào trong ${ky ? kyNhan(ky) : "kỳ này"}`} />
      <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size}` : "Phản hồi KTV"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={`${soMoi} mới · ${soQh} quá hạn (hạn trả lời 2 ngày làm việc) — bấm 1 dòng để thẩm định / trả lời`}
        chinh={tick && chon.size ? { label: `Tiếp nhận đã tick (${chon.size})`, onClick: tiepNhan } : null}
        phu={chon.size ? [{ label: "Bỏ chọn", onClick: () => setChon(new Set()) }] : []} />
      {mo && <ChiTietPa id={mo.id} hang={mo} nhap={nhap || (keToan && PA_TIEN_VE.includes(mo.loai))} quanTri={quanTri} onClose={() => setMo(null)} onXong={() => { setMo(null); lamMoi(); }} />}
    </div>
  );
}

function ChiTietPa({ id, hang, nhap, quanTri, onClose, onXong }: { id: number; hang: PaRow; nhap: boolean; quanTri: boolean; onClose: () => void; onXong: () => void }) {
  const toast = useToast();
  const [ct, setCt] = useState(false);
  const [ghi, setGhi] = useState("");
  const [soDn, setSoDn] = useState("");
  const qc = useQueryClient();
  const { suaTienVe } = useQuyen();
  const [tamPhieu, setTamPhieu] = useState<"sua" | "them" | null>(null);
  const q = useQuery({ queryKey: ["phan-hoi-ct", id], queryFn: () => api.get<{ phan_anh: PaRow; log: any[]; ca: any; phieu: Phieu | null; ma_kt: { ma_kt: string; ten: string | null } | null; de_nghi: any[]; ky_da_chot: boolean }>(`/phan-hoi/${id}`) });
  // Sai DT (phan 11): tham dinh dung = DE NGHI sua DT 3 so (SP / LK / DV) cho duyet - dien san so dang tinh, LK = so KTV bao
  const [dt, setDt] = useState<{ sp: string; lk: string; dv: string } | null>(null);
  const r = q.data?.phan_anh ?? hang, ca = q.data?.ca, phieu = q.data?.phieu;
  const mo = ["P1", "P2"].includes(r.trang_thai), conMo = ["P1", "P2", "P3"].includes(r.trang_thai);
  const lam = async (duong: string, body: unknown, ok: string) => { try { await api.post(duong, body); toast(ok); onXong(); } catch (e) { toast(loiVN(e)); } };
  const laTv = PA_TIEN_VE.includes(r.loai), sdg = obj(r.so_dung);
  const f0 = (n: unknown) => (n == null || n === "" ? "" : Number(n).toLocaleString("vi-VN"));
  const caSo = ca ? { sp: ca.sua_tt === "sua" ? ca.sua_sp : ca.dt_sp, lk: ca.sua_tt === "sua" ? ca.sua_lk : ca.dt_lk, dv: ca.sua_tt === "sua" ? ca.sua_dv : ca.dt_dv } : null;
  const dtF = dt ?? (caSo ? { sp: f0(caSo.sp), lk: f0(sdg.dt_lk ?? caSo.lk), dv: f0(caSo.dv) } : null);
  // Ky da chot (phan 12b): tham dinh dung = khoan dieu chinh o ky dang mo; ca / phieu cua nguoi khac thi co the ghi KTV dung (nhan khoan nguoc dau)
  const kyChot = !!q.data?.ky_da_chot, lamKhoan = kyChot && !["khac", "khac_ca"].includes(r.loai), coKtvDung = lamKhoan && ["khong_phai_ca_toi", "tien_ve_thua"].includes(r.loai);
  // van phong xac nhan dung la DOI SO NGAY (phan 13); GS xac nhan dung truoc do => P3 van ap dung duoc
  const apDung = r.loai === "sai_dt" || lamKhoan, nhapSo = mo || (r.trang_thai === "P3" && apDung);
  const [ktvDung, setKtvDung] = useState("");
  const soN = (x: string) => Number(x.replace(/[^\d]/g, "") || 0);
  const daLuuPhieu = (moTa: string) => { setGhi((g) => g.trim() ? g : moTa); qc.invalidateQueries({ queryKey: ["phan-hoi-ct", id] }); qc.invalidateQueries({ queryKey: ["phan-hoi"] }); };
  const keySo = r.loai === "sai_dt" ? "dt_lk" : r.loai === "sai_tru_luong" ? "tru_luong" : "so_tien";
  return (
    <TamTruot tieuDe={`PA-${r.id} · ${TEN_LOAI_PA[r.loai] ?? r.loai} · ${r.id_ktv}`} onClose={onClose} rong={720}
      ft={<div style={{ display: "flex", gap: 8, flexWrap: "wrap", width: "100%" }}>
        <button className="btn" onClick={onClose}>Đóng</button>
        {quanTri && conMo && <button className="btn" style={{ color: "var(--coral-600, #d70015)" }} onClick={() => ghi.trim() ? lam(`/phan-hoi/${r.id}/tu-choi`, { ly_do: ghi }, "Đã từ chối") : toast("Ghi lý do từ chối vào ô Ghi chú / trả lời")}>Từ chối…</button>}
        <span style={{ flex: 1 }} />
        {nhap && mo && <button className="btn" onClick={() => ghi.trim() ? lam(`/phan-hoi/${r.id}/tham-dinh`, { ket_luan: "sai", ghi_chu: ghi }, "Đã ghi: không đúng → từ chối") : toast("Ghi nhận xét thẩm định")}>Thẩm định: không đúng</button>}
        {nhap && (mo || (r.trang_thai === "P3" && apDung)) && <button className={`btn${apDung ? " pri" : ""}`} onClick={() => ghi.trim() ? lam(`/phan-hoi/${r.id}/tham-dinh`, { ket_luan: "dung", ghi_chu: ghi, so_de_nghi: r.loai === "sai_dt" && dtF ? { dt_sp: soN(dtF.sp), dt_lk: soN(dtF.lk), dt_dv: soN(dtF.dv) } : coKtvDung && ktvDung.trim() ? { id_ktv_dung: ktvDung.trim() } : soDn ? { [keySo]: Number(soDn.replace(/[^\d]/g, "")) } : undefined }, apDung ? (lamKhoan ? "Đã ghi khoản điều chỉnh, trả lời KTV" : "Đã sửa doanh thu, trả lời KTV") : "Đã ghi: đúng") : toast("Ghi nhận xét thẩm định")}>{apDung ? (lamKhoan ? "Đúng ⇒ ghi khoản điều chỉnh" : "Đúng ⇒ sửa doanh thu ngay") : "Thẩm định: đúng"}</button>}
        {nhap && conMo && <button className={`btn${apDung ? "" : " pri"}`} onClick={() => ghi.trim() ? lam(`/phan-hoi/${r.id}/tra-loi`, { tra_loi: ghi }, "Đã trả lời KTV & đóng") : toast("Ghi câu trả lời")}>Trả lời KTV &amp; đóng</button>}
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
        {Object.entries(obj(r.so_dung)).map(([k, v]) => <Fragment key={k}><span className="muted">{NHAN_SO[k] ?? k} (KTV báo)</span><b>{typeof v === "number" ? tien(v) : /^\d{4}-\d{2}-\d{2}/.test(String(v)) ? ngayDu(String(v)) : String(v)}</b></Fragment>)}
        <span className="muted">Nội dung</span><span style={{ whiteSpace: "pre-wrap" }}>{r.noi_dung}</span>
        {(r.tra_loi || r.ly_do_tu_choi) && <><span className="muted">Đã trả lời</span><b>{r.tra_loi ?? r.ly_do_tu_choi}</b></>}
      </div>
      {!!mang(r.anh).length && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        {mang(r.anh).map((u, i) => <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt={`Ảnh ${i + 1}`} referrerPolicy="no-referrer" style={{ width: 84, height: 84, objectFit: "cover", borderRadius: 10, background: "#f5f5f7" }} /></a>)}</div>}
      {nhap && conMo && <div className="form-luoi" style={{ marginTop: 12 }}>
        {nhapSo && r.loai === "sai_dt" && dtF && (["sp", "lk", "dv"] as const).map((k) => <label key={k}>{{ sp: "DT sản phẩm", lk: "DT linh kiện", dv: "DT dịch vụ" }[k]} đúng
          <span className="muted"> · đang tính {tien(Number(caSo?.[k] ?? 0))}</span>
          <input inputMode="numeric" style={{ textAlign: "right" }} value={dtF[k]} onChange={(e) => { const d = e.target.value.replace(/[^\d]/g, ""); setDt({ ...dtF, [k]: d ? Number(d).toLocaleString("vi-VN") : "" }); }} /></label>)}
        {nhapSo && ["tien_ve_sai", "tien_ve_thieu", "sai_tru_luong"].includes(r.loai) && <label>Số đề nghị sau thẩm định (để trống = theo số KTV báo)
          <input inputMode="numeric" style={{ textAlign: "right" }} value={soDn} onChange={(e) => { const d = e.target.value.replace(/[^\d]/g, ""); setSoDn(d ? Number(d).toLocaleString("vi-VN") : ""); }} /></label>}
        {nhapSo && coKtvDung && <label>Mã KTV đúng (nếu biết — nhận khoản ngược dấu)
          <input value={ktvDung} onChange={(e) => setKtvDung(e.target.value)} placeholder="Vd: toannv.mb" /></label>}
        {mo && lamKhoan && <p className="ghichu" style={{ gridColumn: "1 / -1", margin: 0, color: "var(--cam, #ff9500)" }}>{kyNhan(r.ky)} đã chốt — xác nhận đúng sẽ ghi ngay <b>khoản điều chỉnh</b> vào kỳ đang mở (app tự tính số), số kỳ cũ giữ nguyên.</p>}
        <label style={{ gridColumn: "1 / -1" }}>Ghi chú thẩm định / câu trả lời KTV / lý do từ chối<textarea value={ghi} onChange={(e) => setGhi(e.target.value)}
          placeholder="Vd: Đúng theo phiếu sửa chữa — DT LK 1.200.000" /></label>
      </div>}
      {laTv && conMo && suaTienVe && <div className="the-phu" style={{ marginTop: 12, padding: 12, borderRadius: 14, background: "#f5f5f7" }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <b style={{ fontSize: 14 }}>Xử lý tiền về (Kế toán)</b><span style={{ flex: 1 }} />
          {phieu && <button className="btn" onClick={() => setTamPhieu("sua")}>{r.loai === "tien_ve_thua" ? "Sửa / xoá phiếu này" : "Sửa phiếu thu này"}</button>}
          {r.loai !== "tien_ve_thua" && <button className="btn" onClick={() => setTamPhieu("them")}>+ Thêm phiếu thu</button>}
        </div>
        <p className="ghichu" style={{ margin: "6px 0 0" }}>
          {r.loai === "tien_ve_thieu" ? "Đối chiếu sao kê / MISA; có tiền thật thì thêm phiếu thu (đã điền sẵn số tiền, ngày, mã NV của KTV)."
            : r.loai === "tien_ve_thua" ? "Phiếu không phải tiền mua của KTV: sửa mã NV sang đúng người, hoặc xoá phiếu."
            : "Sửa số tiền / mã NV cho đúng."} Kỳ đã chốt thì không sửa được phiếu — bấm “Đúng ⇒ ghi khoản điều chỉnh” (ghi vào kỳ đang mở).
          Sửa xong nhớ sửa cả trên MISA (import lại sẽ ghi đè).</p>
      </div>}
      {tamPhieu && <TamSuaPhieu p={tamPhieu === "sua" ? phieu ?? null : null} ky={(tamPhieu === "sua" ? phieu?.ngay_ht?.slice(0, 7).replace("-", "") : String(sdg.ngay ?? "").slice(0, 7).replace("-", "")) || r.ky}
        paId={r.id} onClose={() => setTamPhieu(null)} onLuu={daLuuPhieu} lyDoDau={`PA-${r.id} · ${TEN_LOAI_PA[r.loai] ?? r.loai} · ${r.id_ktv}`}
        mau={tamPhieu === "them" ? { so_tien: typeof sdg.so_tien === "number" ? sdg.so_tien : "", ngay_ht: String(sdg.ngay ?? ""), ngay_ct: String(sdg.ngay ?? ""), ma_nv: q.data?.ma_kt?.ma_kt ?? "",
          ten_nv: q.data?.ma_kt?.ten ?? "", dien_giai: `KTV ${r.id_ktv} báo thiếu (PA-${r.id}): ${r.noi_dung}`.slice(0, 250) } : undefined} />}
      {!!q.data?.de_nghi?.length && <div className="ghichu" style={{ marginTop: 10 }}>{q.data.de_nghi.map((d) => <div key={d.id}>
        <b>SDT-{d.id}</b> · {!d.can_eo ? "✓ Đã ghi" : ({ cho: d.dot ? `Đã ghi · chờ EO (${d.dot})` : "Đã ghi · chưa duyệt EO", da_duyet: `✓ EO đã duyệt${d.dot ? ` (${d.dot})` : ""}`, tra_ve: "EO không duyệt, đã sửa lại", tu_choi: "✕ EO không duyệt", huy: "Đã thay bằng số khác" } as Record<string, string>)[d.trang_thai] ?? d.trang_thai}
        {d.loai === "khoan" || d.khoan_ky ? <> · khoản điều chỉnh <b>{Number(d.khoan_so) > 0 ? "+" : "−"}{tien(Math.abs(Number(d.khoan_so)))}</b>{d.khoan_ky ? ` vào ${kyNhan(d.khoan_ky)}` : ""}{d.khoan_ktv_dung ? ` · ${d.khoan_ktv_dung} nhận ngược dấu` : ""}</> : null}
        {d.id_ca ? <> · ca {d.id_ca}: SP {tien(d.goc_sp)} → {tien(d.dt_sp)} · LK {tien(d.goc_lk)} → <b>{tien(d.dt_lk)}</b> · DV {tien(d.goc_dv)} → {tien(d.dt_dv)}</> : null} · {d.nguoi}{d.ly_do_xu_ly ? ` — ${d.ly_do_xu_ly}` : ""}</div>)}</div>}
      {r.trang_thai === "P3" && <p className="ghichu">{apDung ? <>Đã được xác nhận <b>đúng</b>, chưa đổi số. Văn phòng kiểm số rồi bấm nút “Đúng ⇒ …” để áp dụng.</> : <>Đã thẩm định đúng — xử lý xong thì trả lời KTV &amp; đóng.</>}</p>}
      {ct && <div className="ghichu" style={{ marginTop: 12 }}><b>Nhật ký</b>
        {(q.data?.log ?? []).map((l, i) => <div key={i}>{gio(l.luc)} · {l.hanh_dong} · {l.nguoi}{l.vai_tro ? ` (${nhanVaiTro(l.vai_tro)})` : ""}{l.ghi_chu ? ` — ${l.ghi_chu}` : ""}</div>)}
      </div>}
    </TamTruot>
  );
}

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiLoi, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { LuongMoc, type MocLuong } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { kyNhan, ngayDu, tien } from "../lib/ky";

/**
 * DOT DUYET SUA DT (3TNV-2601401 · TDH-059 phan 12a, BRD cong-ktv ban 12 buoc 5): Nhap lieu gom moi de nghi SDT dang cho => 1 to trinh DD-…;
 * Quan tri mo to trinh: bang cac dong mac dinh tick, bo tick dong chua dong y => "Duyet N dong" (dong bo tick = tra ve, bat buoc ly do), "Tu choi dong da tick".
 * Phan 12b: phan anh cua ky DA CHOT = khoan dieu chinh o ky dang mo; dot tu gom 16:00 thu Sau + ngay 25; nut Gui lai DVBH khi loi.
 * Duyet xong app moi tinh so moi + gui DVBH + tra loi KTV (phan anh P4).
 */
interface Dot { id: number; ma: string; trang_thai: string; so_phieu: number; tien_tang: number; tien_giam: number; can_gd: number; nguoi_gom: string; gom_luc: string;
  cach_gom: string; han_duyet: string | null; nguoi_duyet: string | null; duyet_luc: string | null; ket_qua: string | null; viec_eo: string | null; con_cho: number }
interface Dong { id: number; loai: string; khoan_so: number | null; khoan_ktv_dung: string | null; khoan_ky: string | null; gui_dvbh_luc: string | null; id_ca: string; ky: string; id_ktv: string | null; ten_ktv: string | null; pa_id: number | null; pa_noi_dung: string | null; dt_sp: number; dt_lk: number;
  dt_dv: number; goc_sp: number; goc_lk: number; goc_dv: number; tien_doi: number | null; ghi_chu: string | null; nguoi: string; luc: string; trang_thai: string;
  ly_do_xu_ly: string | null; hoan_thanh: string | null; tinh: string | null }
const gio = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 16)}` : "");
const TT_DONG: Record<string, [string, string]> = { cho: ["Chờ duyệt", "b-warn"], da_duyet: ["Đã duyệt", "b-ok"], tra_ve: ["Trả về", "b-info"], tu_choi: ["Từ chối", "b-err"], huy: ["Đã huỷ", ""] };
const doiTxt = (n: number | null | undefined) => (n == null ? "" : n > 0 ? `+${tien(n)}` : n < 0 ? `−${tien(-n)}` : "0");

export default function DotDuyet() {
  const { nhap } = useQuyen();
  const toast = useToast();
  const qc = useQueryClient();
  const [mo, setMo] = useState<Dot | null>(null);
  const q = useQuery({ queryKey: ["dot-duyet"], queryFn: () => api.get<{ cho_gom: { n: number; tu_pa: number | null }; rows: Dot[]; nguong_gd: number; bay_gio: string }>("/dot-duyet") });
  const rows = q.data?.rows ?? [], cho = q.data?.cho_gom?.n ?? 0, dangCho = rows.filter((r) => r.trang_thai === "cho").length;
  useThanhTren({ tieuDe: "Đợt duyệt sửa DT", phu: dangCho ? `${dangCho} đợt chờ duyệt` : undefined }, [dangCho]);
  const lamMoi = () => { qc.invalidateQueries({ queryKey: ["dot-duyet"] }); qc.invalidateQueries({ queryKey: ["ca-van-de"] }); qc.invalidateQueries({ queryKey: ["phan-hoi"] }); };
  const gom = async () => {
    try { const r = await api.post<{ ma: string; so_phieu: number; can_gd: boolean }>("/dot-duyet/gom", {}); toast(`Đã gom ${r.ma} · ${r.so_phieu} đề nghị${r.can_gd ? " · vượt 20 triệu: cần Giám đốc" : ""}`); lamMoi(); }
    catch (e) { toast(loiVN(e)); }
  };
  const cot: CotBang<Dot>[] = [
    { k: "ma", l: "Mã đợt", t: "text", m: "title" },
    { k: "trang_thai", l: "Trạng thái", t: "set", m: "badge", v: (r) => (r.trang_thai === "cho" ? "Chờ duyệt" : "Đã xử lý"),
      r: (r) => <span className={`badge ${r.trang_thai === "cho" ? "b-warn" : "b-ok"}`}>{r.trang_thai === "cho" ? `Chờ duyệt · ${r.con_cho}` : "Đã xử lý"}</span> },
    { k: "so_phieu", l: "Số đề nghị", t: "num", al: "r" },
    { k: "tien_tang", l: "Phải mua tăng", t: "num", al: "r", r: (r) => doiTxt(r.tien_tang) },
    { k: "tien_giam", l: "Phải mua giảm", t: "num", al: "r", r: (r) => doiTxt(r.tien_giam) },
    { k: "can_gd", l: "Giám đốc", t: "set", v: (r) => (r.can_gd ? "Cần GĐ duyệt" : "Không"), r: (r) => (r.can_gd ? <span className="badge b-err">&gt; 20 triệu · cần GĐ</span> : "") },
    { k: "gom_luc", l: "Gom lúc", t: "date", v: (r) => r.gom_luc.slice(0, 10), r: (r) => `${gio(r.gom_luc)} · ${r.cach_gom === "lich" ? "tự gom" : r.nguoi_gom}` },
    { k: "han_duyet", l: "Hạn duyệt", t: "date", v: (r) => r.han_duyet?.slice(0, 10) ?? "", r: (r) => (r.han_duyet ? ngayDu(r.han_duyet) : "") },
    { k: "nguoi_duyet", l: "Người duyệt", t: "set", v: (r) => r.nguoi_duyet ?? "", r: (r) => (r.nguoi_duyet ? `${r.nguoi_duyet} · ${gio(r.duyet_luc)}` : "") },
  ];
  return (
    <div className="gd-p">
      <BangDemo id="dot-duyet" cot={cot} dong={rows} tieuDe="Đợt duyệt sửa DT" khoa={(r) => r.id} bam={(r) => setMo(r)} soDongTrang={[20, 50, 100]} tenFile="dot-duyet-sua-dt"
        trong={q.isLoading ? "Đang tải…" : "Chưa có đợt nào"} />
      <ThanhViec buoc="Đợt duyệt sửa DT" buocXanh={cho > 0} vaiTro={<VaiTroToi />}
        moTa={`${cho} đề nghị sửa DT chờ gom (${q.data?.cho_gom?.tu_pa ?? 0} từ phản ánh KTV) — gom thành 1 tờ trình, Quản trị duyệt 1 lần; đợt > 20 triệu cần thêm Giám đốc · tự gom 16:00 thứ Sáu và ngày 25`}
        chinh={nhap && cho ? { label: `Gom đợt trình duyệt (${cho})`, onClick: gom } : null} phu={[]} />
      {mo && <ToTrinh id={mo.id} onClose={() => setMo(null)} onXong={() => { lamMoi(); }} />}
    </div>
  );
}

function ToTrinh({ id, onClose, onXong }: { id: number; onClose: () => void; onXong: () => void }) {
  const { quanTri } = useQuyen();
  const toast = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["dot-duyet-ct", id], queryFn: () => api.get<{ dot: Dot; rows: Dong[] }>(`/dot-duyet/${id}`) });
  const dot = q.data?.dot, rows = q.data?.rows ?? [];
  const choIds = rows.filter((r) => r.trang_thai === "cho").map((r) => r.id);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  useEffect(() => { setChon(new Set(choIds)); }, [choIds.join(",")]);   // mac dinh tick tat ca dong dang cho
  const [lyDo, setLyDo] = useState("");
  const [ct, setCt] = useState(false);
  const [dang, setDang] = useState(false);
  const kq = (() => { try { return JSON.parse(dot?.ket_qua ?? "null"); } catch { return null; } })();
  const xong = async () => { await qc.invalidateQueries({ queryKey: ["dot-duyet-ct", id] }); onXong(); };
  const tick = choIds.filter((x) => chon.has(x)), boTick = choIds.length - tick.length;
  const duyet = async () => {
    if (boTick && !lyDo.trim()) return toast(`Ghi lý do trả về cho ${boTick} dòng bỏ tick`);
    setDang(true);
    try {
      const r = await api.post<{ duyet: string[]; tra_ve: string[]; loi: string[]; khoan: unknown[]; dvbh: any }>(`/dot-duyet/${id}/duyet`, { ids: tick, ly_do_tra_ve: lyDo });
      toast(`Đã duyệt ${r.duyet.length} · trả về ${r.tra_ve.length}` + (r.khoan.length ? ` · ${r.khoan.length} khoản điều chỉnh` : "") + (r.loi.length ? ` · ${r.loi.join("; ")}` : "") + (r.dvbh?.loi ? ` · DVBH CHƯA ghi (${loiVN(new ApiLoi(0, r.dvbh.loi))}) — bấm Gửi lại DVBH`
        : r.dvbh?.so_ca ? ` · DVBH đã ghi ${(r.dvbh.da_ghi ?? 0) + (r.dvbh.khong_doi ?? 0)} / ${r.dvbh.so_ca}` : ""));
      await xong();
    } catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  const tuChoi = async () => {
    if (!tick.length) return toast("Tick dòng cần từ chối");
    if (!lyDo.trim()) return toast("Ghi lý do từ chối");
    try { const r = await api.post<{ so: number }>(`/dot-duyet/${id}/tu-choi`, { ids: tick, ly_do: lyDo }); toast(`Đã từ chối ${r.so} dòng`); setLyDo(""); await xong(); }
    catch (e) { toast(loiVN(e)); }
  };
  const guiLai = async () => {
    setDang(true);
    try { const { dvbh: d } = await api.post<{ dvbh: any }>(`/dot-duyet/${id}/gui-dvbh`, {});
      toast(d.loi ? `DVBH CHƯA ghi (${loiVN(new ApiLoi(0, d.loi))})` : `DVBH đã ghi ${(d.da_ghi ?? 0) + (d.khong_doi ?? 0)} / ${d.so_ca}`); await xong(); }
    catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  const chuaGui = rows.filter((r) => r.trang_thai === "da_duyet" && r.id_ca && !r.gui_dvbh_luc && (r.dt_sp !== r.goc_sp || r.dt_lk !== r.goc_lk || r.dt_dv !== r.goc_dv)).length;
  const daDuyet = !!dot?.duyet_luc, hetCho = !choIds.length;
  const luong: MocLuong[] = dot ? [
    { k: "Gom đợt", l: `${dot.so_phieu} đề nghị`, tt: "done", ngay: gio(dot.gom_luc), tip: `${dot.cach_gom === "lich" ? "Tự gom" : dot.nguoi_gom} · ${gio(dot.gom_luc)}` },
    { k: "Duyệt đợt", l: "Quản trị", tt: hetCho ? "done" : "cur", ngay: daDuyet ? gio(dot.duyet_luc) : dot.han_duyet ? ngayDu(dot.han_duyet) : undefined,
      tip: daDuyet ? `${dot.nguoi_duyet} · ${gio(dot.duyet_luc)}` : `Hạn ${dot.han_duyet ? ngayDu(dot.han_duyet) : ""}` },
    { k: "Ghi DVBH", l: kq?.dvbh?.loi ? "Lỗi — gửi lại" : "Gửi DS sửa DT", tt: !daDuyet ? "" : kq?.dvbh?.loi || kq?.dvbh?.chua_ghi ? "cur" : "done",
      tip: kq?.dvbh ? JSON.stringify(kq.dvbh) : "Chưa duyệt" },
    { k: "Trả lời KTV", l: "Phản ánh tự đóng", tt: hetCho ? "done" : "", tip: "Dòng từ phản ánh: duyệt ⇒ KTV thấy Đã xử lý; trả về ⇒ thẩm định lại; từ chối ⇒ KTV thấy lý do" },
  ] : [];
  const cot: CotBang<Dong>[] = [
    { k: "id", l: "Mã", t: "text", m: "title", v: (r) => `SDT-${r.id}` },
    { k: "trang_thai", l: "Trạng thái", t: "set", m: "badge", v: (r) => TT_DONG[r.trang_thai]?.[0] ?? r.trang_thai,
      r: (r) => <span className={`badge ${TT_DONG[r.trang_thai]?.[1] ?? ""}`} title={r.ly_do_xu_ly ?? ""}>{TT_DONG[r.trang_thai]?.[0] ?? r.trang_thai}</span> },
    { k: "loai", l: "Loại", t: "set", v: (r) => (r.loai === "khoan" || r.khoan_ky ? "Khoản điều chỉnh" : "Sửa DT"),
      r: (r) => (r.loai === "khoan" || r.khoan_ky ? <span title={`Ca / phiếu thuộc ${kyNhan(r.ky)} đã chốt`}>Khoản điều chỉnh{r.khoan_ky ? ` · ${kyNhan(r.khoan_ky)}` : ""}</span> : "Sửa DT") },
    { k: "id_ca", l: "Ca", t: "text", v: (r) => r.id_ca || "—" },
    { k: "id_ktv", l: "KTV", t: "text", m: "sub", v: (r) => `${r.id_ktv ?? ""}${r.ten_ktv ? ` · ${r.ten_ktv}` : ""}` },
    { k: "nguon", l: "Nguồn", t: "set", v: (r) => (r.pa_id ? `PA-${r.pa_id}` : "Văn phòng"), r: (r) => (r.pa_id ? <span title={r.pa_noi_dung ?? ""}>PA-{r.pa_id}</span> : "Văn phòng") },
    { k: "dt_lk", l: "DT LK cũ → mới", t: "num", al: "r", m: "amt", r: (r) => (r.dt_lk === r.goc_lk ? (r.id_ca ? `${tien(r.goc_lk)} (giữ)` : "—") : <>{tien(r.goc_lk)} → <b>{tien(r.dt_lk)}</b></>) },
    { k: "sp_dv", l: "SP / DV mới", t: "text", al: "r", v: (r) => `${r.dt_sp} / ${r.dt_dv}`,
      r: (r) => (r.dt_sp !== r.goc_sp || r.dt_dv !== r.goc_dv ? `${tien(r.goc_sp)} → ${tien(r.dt_sp)} / ${tien(r.goc_dv)} → ${tien(r.dt_dv)}` : "không đổi") },
    { k: "tien_doi", l: "Phải mua đổi", t: "num", al: "r", r: (r) => <>{doiTxt(r.tien_doi)}{r.khoan_ktv_dung ? <small className="muted"> · {r.khoan_ktv_dung} {doiTxt(-(r.khoan_so ?? 0))}</small> : null}</> },
    { k: "ghi_chu", l: "Kết luận / ghi chú", t: "text", r: (r) => <span className="o-gon" title={r.ghi_chu ?? ""}>{r.ghi_chu ?? ""}</span> },
    { k: "nguoi", l: "Người đề nghị", t: "set", v: (r) => r.nguoi },
  ];
  return (
    <TamTruot tieuDe={dot ? `Tờ trình ${dot.ma} · ${dot.so_phieu} đề nghị` : "Tờ trình"} onClose={onClose} rong={980}
      ft={<div style={{ display: "flex", gap: 8, flexWrap: "wrap", width: "100%" }}>
        <button className="btn" onClick={onClose}>Đóng</button><span style={{ flex: 1 }} />
        {quanTri && !!chuaGui && <button className="btn" disabled={dang} onClick={guiLai}>Gửi lại DVBH ({chuaGui})</button>}
        {quanTri && !hetCho && <button className="btn" style={{ color: "var(--coral-600, #d70015)" }} onClick={tuChoi}>Từ chối dòng đã tick ({tick.length})</button>}
        {quanTri && !hetCho && <button className="btn pri" disabled={dang} onClick={duyet}>{dang ? "Đang duyệt…" : `Duyệt ${tick.length} dòng ⇒ ghi DVBH${boTick ? ` · trả về ${boTick}` : ""}`}</button>}
      </div>}>
      {dot && <>
        <LuongMoc ds={luong} />
        <div style={{ display: "flex", gap: 10, alignItems: "center", margin: "6px 0 10px", flexWrap: "wrap" }}>
          <span className="badge b-ok">Phải mua tăng {doiTxt(dot.tien_tang)}</span><span className="badge b-info">Phải mua giảm {doiTxt(dot.tien_giam)}</span>
          {!!dot.can_gd && <span className="badge b-err">Tổng đổi &gt; 20 triệu ⇒ cần thêm Giám đốc duyệt (việc EO)</span>}
          <span style={{ flex: 1 }} /><button className="lnk" onClick={() => setCt(!ct)}>{ct ? "▴ Thu gọn" : "▾ Xem chi tiết"}</button>
        </div>
        {ct && <div className="ghichu" style={{ marginBottom: 10 }}>
          <div>Gom: {dot.cach_gom === "lich" ? "tự gom theo lịch" : dot.nguoi_gom} · {gio(dot.gom_luc)} · hạn duyệt {dot.han_duyet ? ngayDu(dot.han_duyet) : ""}</div>
          {kq && <div>Kết quả: duyệt {kq.duyet?.join(", ") || "—"} · trả về {kq.tra_ve?.join(", ") || "—"}{kq.ly_do_tra_ve ? ` (${kq.ly_do_tra_ve})` : ""}
            · DVBH {kq.dvbh?.loi ? `lỗi ${kq.dvbh.loi}` : `ghi ${(kq.dvbh?.da_ghi ?? 0) + (kq.dvbh?.khong_doi ?? 0)} / ${kq.dvbh?.so_ca ?? 0}`}</div>}
          <div>Việc EO: {dot.viec_eo ?? "chưa nối (phần 13)"}</div>
        </div>}
        <BangDemo id="to-trinh" cot={cot} dong={rows} tieuDe="Các đề nghị" khoa={(r) => r.id} lenTren={false}
          chon={quanTri && !hetCho ? chon : undefined} onChon={quanTri && !hetCho ? (s) => setChon(new Set([...s].filter((x) => choIds.includes(Number(x))))) : undefined}
          chanCot={(rs) => ({ tien_doi: doiTxt(rs.reduce((s, x) => s + (x.tien_doi ?? 0), 0)) })} trong={q.isLoading ? "Đang tải…" : "Không có dòng"} />
        {quanTri && !hetCho && <label className="form-luoi" style={{ display: "block", marginTop: 10 }}>Lý do trả về (dòng bỏ tick) / lý do từ chối (dòng tick)
          <textarea value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="Vd: PA-15 thiếu ảnh phiếu sửa chữa" style={{ width: "100%" }} /></label>}
        <p className="ghichu">Duyệt: app mới tính theo số mới (ghi vào DT đã sửa của ca) và gửi DVBH ngay; phản ánh tự đóng, KTV thấy kết quả. Dòng bỏ tick = trả về
          (phản ánh về thẩm định lại, đề nghị văn phòng về hàng chờ đợt sau). Ca / phiếu thuộc kỳ đã chốt: không đổi số kỳ cũ, ghi <b>khoản điều chỉnh</b> vào kỳ đang mở (xem ở Khoản tay).</p>
      </>}
    </TamTruot>
  );
}

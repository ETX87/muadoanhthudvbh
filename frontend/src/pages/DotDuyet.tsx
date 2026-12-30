import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiLoi, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { Kpi, LuongMoc, type MocLuong } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { NhanEo, EO_NHAN, type DemEo, type EoTt } from "../components/EoDt";
import { MaCaDvbh } from "../components/MoCaDvbh";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { taiExcelEo } from "../lib/excelCanMua";
import { kyNhan, ngayDu, tien } from "../lib/ky";

/**
 * DUYET EO DOANH THU (3TNV-2601401 · TDH-059 phan 13, chu he thong 30/12/2026: "duyet EO la phu, khong anh huong den he thong chung").
 * Quan tri: tick cac thay doi DT => Chot dot gui EO => tai Excel, trinh tren EO => duoc duyet thi dien ma EO. Dot dang cho co the mo lai de cap nhat.
 * So da sua luon tinh ngay; man nay khong doi so nao.
 */
export interface DongEo { id: number; loai: string; id_ca: string; ky: string; id_ktv: string | null; ten_ktv: string | null; hoan_thanh: string | null; tinh: string | null; pa_id: number | null; pa_noi_dung: string | null;
  dt_sp: number; dt_lk: number; dt_dv: number; goc_sp: number; goc_lk: number; goc_dv: number; tien_doi: number | null; khoan_ky: string | null; khoan_ktv_dung: string | null; ghi_chu: string | null; nguoi: string; luc: string;
  tt: EoTt; dot: string | null; dot_khac: string | null; ma_eo: string | null; ly_do_xu_ly: string | null; trang_thai: string; sua_tiep: number | null }
export interface DotEo { id: number; ma: string; trang_thai: string; mo: number; huy: number; so_phieu: number; tien_tang: number; tien_giam: number; can_gd: number; nguoi_gom: string; gom_luc: string; nguoi_duyet: string | null; duyet_luc: string | null;
  viec_eo: string | null; ghi_chu: string | null; ket_qua: string | null }
const gio = (s?: string | null) => (s ? `${ngayDu(s)} ${s.slice(11, 16)}` : "");
const doi = (n: number | null | undefined) => { const x = Number(n) || 0; return x ? <span style={{ color: x > 0 ? "var(--coral-600, #d70015)" : "var(--teal-600, #1d8a3c)" }}>{x > 0 ? "+" : "−"}{tien(Math.abs(x))}</span> : "0"; };
const cap = (a: number, b: number) => (a === b ? <span className="muted">{tien(b)}</span> : <>{tien(a)} → <b>{tien(b)}</b></>);
const ttDot = (d: DotEo): [string, string] => (d.huy ? ["Đã huỷ", ""] : d.trang_thai === "xong" ? ["EO đã duyệt", "b-ok"] : d.mo ? ["Đang mở lại", "b-err"] : ["Chờ EO duyệt", "b-warn"]);
const tongDoi = (ds: DongEo[]) => ds.reduce((s, x) => s + (Number(x.tien_doi) || 0) * (x.khoan_ktv_dung ? 0 : 1), 0);

const cotDong = (coTt: boolean): CotBang<DongEo>[] => [
  { k: "id_ca", l: "Mã ca", t: "text", m: "title", v: (r) => r.id_ca, r: (r) => <MaCaDvbh id={r.id_ca} /> },
  ...(coTt ? [{ k: "tt", l: "Duyệt EO", t: "set", m: "badge", v: (r: DongEo) => EO_NHAN[r.tt][0], r: (r: DongEo) => <NhanEo e={{ ...r, dot: r.dot ?? r.dot_khac }} /> } as CotBang<DongEo>] : []),
  { k: "id_ktv", l: "KTV", t: "text", m: "sub", v: (r) => r.id_ktv ?? "", r: (r) => <span title={r.ten_ktv ?? ""}>{r.id_ktv}</span> },
  { k: "dt_lk", l: "DT linh kiện", t: "num", al: "r", r: (r) => cap(r.goc_lk, r.dt_lk) },
  { k: "tien_doi", l: "Tiền phải mua đổi", t: "num", al: "r", m: "amt", v: (r) => r.tien_doi ?? 0, r: (r) => doi(r.tien_doi) },
  { k: "dt_sp", l: "DT sản phẩm", t: "num", al: "r", r: (r) => cap(r.goc_sp, r.dt_sp) },
  { k: "dt_dv", l: "DT dịch vụ", t: "num", al: "r", r: (r) => cap(r.goc_dv, r.dt_dv) },
  { k: "ghi_chu", l: "Lý do sửa", t: "text", v: (r) => r.ghi_chu ?? "", r: (r) => <span className="o-gon" title={r.ghi_chu ?? ""}>{r.ghi_chu}</span> },
  { k: "nguon", l: "Nguồn", t: "set", v: (r) => (r.pa_id ? "Phản ánh KTV" : "Văn phòng"), r: (r) => (r.pa_id ? <span title={r.pa_noi_dung ?? ""}>PA-{r.pa_id}</span> : "Văn phòng") },
  { k: "loai", l: "Cách ghi", t: "set", v: (r) => (r.loai === "khoan" ? "Khoản điều chỉnh" : "Sửa DT ca"), r: (r) => (r.loai === "khoan" ? <span title={`${kyNhan(r.ky)} đã chốt`}>Khoản điều chỉnh{r.khoan_ky ? ` ${kyNhan(r.khoan_ky).toLowerCase()}` : ""}</span> : "Sửa DT ca") },
  { k: "ky", l: "Kỳ", t: "set", v: (r) => kyNhan(r.ky) },
  { k: "hoan_thanh", l: "Hoàn thành", t: "date", v: (r) => r.hoan_thanh?.slice(0, 10) ?? "" },
  { k: "nguoi", l: "Người sửa", t: "set", v: (r) => r.nguoi },
  { k: "luc", l: "Sửa lúc", t: "date", v: (r) => r.luc.slice(0, 10), r: (r) => gio(r.luc) },
];

export default function DotDuyet() {
  const { quanTri } = useQuyen();
  const toast = useToast();
  const qc = useQueryClient();
  const [mo, setMo] = useState<number | null>(null);
  const [chot, setChot] = useState(false);
  const [loc, setLoc] = useState<EoTt | null>(null);
  const q = useQuery({ queryKey: ["eo"], queryFn: () => api.get<{ cho: DongEo[]; dot: DotEo[]; dem: DemEo; nguong_gd: number; chua_gui_dvbh: number }>("/dot-duyet") });
  useThanhTren({ tieuDe: "Duyệt EO" }, []);
  const cho = q.data?.cho ?? [], dot = q.data?.dot ?? [], gomDuoc = cho.filter((r) => r.tt === "chua_gui");
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const khoa = gomDuoc.map((r) => r.id).join(",");
  useEffect(() => { setChon(new Set(khoa ? khoa.split(",").map(Number) : [])); }, [khoa]);   // mac dinh tick moi dong gui duoc
  const lamMoi = () => { for (const k of ["eo", "eo-ct", "eo-dem", "ca-van-de", "tong-hop"]) qc.invalidateQueries({ queryKey: [k] }); };
  const dem = (t: EoTt) => cho.filter((r) => r.tt === t).length, dotCho = dot.filter((d) => d.trang_thai === "cho").length;
  const the = (t: EoTt, l: string, s: string, cls: "cam" | "red") => <Kpi l={l} v={dem(t)} cls={dem(t) ? cls : ""} s={loc === t ? "đang lọc · bấm để bỏ" : s} onClick={() => setLoc(loc === t ? null : t)} />;
  const chonDs = gomDuoc.filter((r) => chon.has(r.id));
  const guiDvbh = async () => {
    try { const { dvbh: d } = await api.post<{ dvbh: { so_ca: number; da_ghi?: number; loi?: string } }>("/dot-duyet/gui-dvbh"); toast(d.loi ? `DVBH chưa ghi: ${loiVN(new ApiLoi(0, d.loi))}` : `DVBH đã ghi ${d.da_ghi} / ${d.so_ca} ca`); lamMoi(); }
    catch (e) { toast(loiVN(e)); }
  };
  const cotDot: CotBang<DotEo>[] = [
    { k: "ma", l: "Mã đợt", t: "text", m: "title", r: (r) => <b>{r.ma}</b> },
    { k: "tt", l: "Trạng thái", t: "set", m: "badge", v: (r) => ttDot(r)[0], r: (r) => <span className={`badge ${ttDot(r)[1]}`}>{ttDot(r)[0]}</span> },
    { k: "viec_eo", l: "Mã EO", t: "text", m: "sub", v: (r) => r.viec_eo ?? "", r: (r) => r.viec_eo ?? <span className="muted">{r.huy ? "—" : "Chưa có"}</span> },
    { k: "so_phieu", l: "Số ca", t: "num", al: "r" },
    { k: "tien_tang", l: "Phải mua tăng", t: "num", al: "r", r: (r) => doi(r.tien_tang) },
    { k: "tien_giam", l: "Phải mua giảm", t: "num", al: "r", r: (r) => doi(r.tien_giam) },
    { k: "can_gd", l: "Mức tiền", t: "set", v: (r) => (r.can_gd ? "Trên 20 triệu" : "Đến 20 triệu"), r: (r) => (r.can_gd ? <span className="badge b-err">Trên 20 triệu</span> : "") },
    { k: "gom_luc", l: "Chốt lúc", t: "date", v: (r) => r.gom_luc.slice(0, 10), r: (r) => gio(r.gom_luc) },
    { k: "nguoi_gom", l: "Người chốt", t: "set" },
    { k: "duyet_luc", l: "Điền mã EO lúc", t: "date", v: (r) => r.duyet_luc?.slice(0, 10) ?? "", r: (r) => gio(r.duyet_luc) },
    { k: "ghi_chu", l: "Ghi chú", t: "text", v: (r) => r.ghi_chu ?? "" },
  ];
  return (
    <div className="gd-p">
      <div className="g4" style={{ marginBottom: 10 }}>
        {the("chua_gui", "Chưa gửi EO", "Đang tính, chờ gom đợt", "cam")}{the("can_duyet_lai", "Cần duyệt lại", "Sửa tiếp khi đợt cũ đang chờ", "red")}{the("khong_duyet", "EO không duyệt", "Cần sửa lại doanh thu", "red")}
        <Kpi l="Đợt chờ EO" v={dotCho} cls={dotCho ? "cam" : ""} s={`${q.data?.dem.cho_eo ?? 0} ca trong các đợt`} />
      </div>
      <p className="ghichu" style={{ margin: "0 2px 8px" }}>Doanh thu đã sửa <b>vẫn tính bình thường</b> — màn này chỉ theo dõi việc xin duyệt trên EO, không đổi số nào.</p>
      <BangDemo id="eo-cho" cot={cotDong(true)} dong={loc ? cho.filter((r) => r.tt === loc) : cho} tieuDe="Doanh thu đã sửa, chưa duyệt EO" khoa={(r) => r.id} soDongTrang={[20, 50, 100, 200]} tenFile="doanh-thu-chua-duyet-eo"
        anMacDinh={["dt_sp", "ky", "hoan_thanh"]} chon={quanTri ? chon : undefined} onChon={quanTri ? (s) => { const ok = new Set<string | number>(gomDuoc.map((r) => r.id)); if ([...s].some((x) => !ok.has(x))) toast("Dòng “Cần duyệt lại” / “EO không duyệt” chưa gom được: mở lại đợt cũ hoặc sửa lại doanh thu trước"); setChon(new Set([...s].filter((x) => ok.has(x)))); } : undefined}
        chanCot={(rs) => ({ tien_doi: doi(tongDoi(rs)) })} trong={q.isLoading ? "Đang tải…" : q.isError ? loiVN(q.error) : "Mọi doanh thu đã sửa đều được duyệt EO"} />
      <div style={{ height: 14 }} />
      <BangDemo id="eo-dot" lenTren={false} cot={cotDot} dong={dot} tieuDe="Các đợt gửi EO" khoa={(r) => r.id} soDongTrang={[20, 50, 100]} tenFile="dot-gui-eo" bam={(r) => setMo(r.id)} trong={q.isLoading ? "Đang tải…" : "Chưa có đợt nào"} />
      <ThanhViec buoc="Duyệt EO doanh thu" buocXanh={chonDs.length > 0} vaiTro={<VaiTroToi />}
        moTa={!quanTri ? "Quản trị chốt đợt và điền mã EO" : chonDs.length ? `Đã tick ${chonDs.length} ca để gửi EO` : "Bấm 1 đợt để tải Excel, điền mã EO hoặc mở lại"}
        chinh={quanTri && chonDs.length ? { label: `Chốt đợt gửi EO (${chonDs.length})`, onClick: () => setChot(true) } : null}
        phu={quanTri && q.data?.chua_gui_dvbh ? [{ label: `Gửi lại DVBH ca kỳ đã chốt (${q.data.chua_gui_dvbh})`, onClick: guiDvbh }] : []} />
      {chot && <TamChot ds={chonDs} onClose={() => setChot(false)} onXong={(ma) => { setChot(false); lamMoi(); toast(`Đã chốt ${ma} — tải Excel để trình EO`); qc.fetchQuery({ queryKey: ["eo"], queryFn: () => api.get<{ dot: DotEo[] }>("/dot-duyet") }).then((x) => setMo(x.dot.find((d) => d.ma === ma)?.id ?? null)).catch(() => undefined); }} />}
      {mo != null && <TamDot id={mo} onClose={() => setMo(null)} onDoi={lamMoi} />}
    </div>
  );
}

function TamChot({ ds, onClose, onXong }: { ds: DongEo[]; onClose: () => void; onXong: (ma: string) => void }) {
  const toast = useToast();
  const [ghi, setGhi] = useState("");
  const [dang, setDang] = useState(false);
  const tang = ds.reduce((s, x) => s + Math.max(0, Number(x.tien_doi) || 0), 0), giam = ds.reduce((s, x) => s + Math.min(0, Number(x.tien_doi) || 0), 0);
  const lam = async () => {
    setDang(true);
    try { const r = await api.post<{ ma: string }>("/dot-duyet/chot", { ids: ds.map((x) => x.id), ghi_chu: ghi }); onXong(r.ma); } catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  return (
    <TamTruot tieuDe={`Chốt đợt gửi EO · ${ds.length} ca`} onClose={onClose} nutOk={dang ? "Đang chốt…" : "Chốt đợt"} onOk={dang ? undefined : lam}>
      <div className="g3" style={{ marginBottom: 10 }}><Kpi l="Số ca" v={ds.length} /><Kpi l="Phải mua tăng" v={doi(tang)} /><Kpi l="Phải mua giảm" v={doi(giam)} /></div>
      {tang - giam > 20_000_000 && <p className="ghichu" style={{ color: "var(--amber-700, #9c4f00)" }}>Tổng tiền đổi trên 20 triệu — lưu ý trình đúng cấp duyệt trên EO.</p>}
      <div className="form-luoi"><label style={{ gridColumn: "1 / -1" }}>Ghi chú đợt (không bắt buộc)<input value={ghi} maxLength={300} onChange={(e) => setGhi(e.target.value)} placeholder="Vd: Sửa doanh thu tuần 4 tháng 12" /></label></div>
      <p className="ghichu">Chốt xong: tải Excel để trình trên EO; được duyệt thì vào đợt điền mã EO. Trong lúc chờ vẫn sửa doanh thu được, và mở lại đợt để cập nhật được.</p>
    </TamTruot>
  );
}

function TamDot({ id, onClose, onDoi }: { id: number; onClose: () => void; onDoi: () => void }) {
  const { quanTri } = useQuyen();
  const toast = useToast();
  const q = useQuery({ queryKey: ["eo-ct", id], queryFn: () => api.get<{ dot: DotEo; rows: DongEo[]; them: DongEo[] }>(`/dot-duyet/${id}`) });
  const d = q.data?.dot, rows = q.data?.rows ?? [], them = q.data?.them ?? [];
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [ma, setMa] = useState("");
  const [lyDo, setLyDo] = useState("");
  const [suaMa, setSuaMa] = useState(false);
  const [dang, setDang] = useState(false);
  const khoa = d ? `${d.mo}:${rows.map((r) => r.id).join(",")}` : "";
  useEffect(() => { setChon(new Set(d?.mo ? rows.map((r) => r.id) : [])); }, [khoa]);   // eslint-disable-line react-hooks/exhaustive-deps
  const goi = async (duong: string, body: unknown, ok: (r: any) => string, dong?: boolean) => {
    setDang(true);
    try { const r = await api.post<any>(`/dot-duyet/${id}/${duong}`, body); toast(ok(r)); onDoi(); if (dong) onClose(); } catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  const cho = d?.trang_thai === "cho" && !d.mo, xong = d?.trang_thai === "xong" && !d.huy, suaTiep = rows.filter((r) => r.sua_tiep).length;
  const dienMa = () => {
    if (!ma.trim()) return toast("Nhập mã EO");
    if (cho && chon.size && !lyDo.trim()) return toast(`Ghi lý do EO không duyệt ${chon.size} ca đã tick`);
    void goi("ma-eo", { ma_eo: ma, khong_duyet: cho ? [...chon] : [], ly_do: lyDo }, (r) => (xong ? "Đã sửa mã EO" : `Đã ghi mã EO · duyệt ${r.duyet} ca${r.khong_duyet ? ` · ${r.khong_duyet} ca EO không duyệt` : ""}`)).then(() => { setSuaMa(false); setMa(""); });
  };
  const luong: MocLuong[] = d ? [
    { k: "Chốt đợt", l: `${d.so_phieu} ca`, tt: d.mo ? "cur" : "done", ngay: d.mo ? undefined : gio(d.gom_luc), tip: `${d.nguoi_gom} · ${gio(d.gom_luc)}` },
    { k: "Chờ EO", l: d.mo ? "Đợt đang mở lại" : cho ? "Trình trên EO" : "Đã duyệt", tt: d.mo || d.huy ? "" : cho ? "cur" : "done", tip: "Tải Excel, trình duyệt trên EO" },
    { k: "Mã EO", l: d.viec_eo ?? "Chưa có", tt: xong ? "done" : "", ngay: d.duyet_luc ? gio(d.duyet_luc) : undefined, tip: d.nguoi_duyet ? `${d.nguoi_duyet} · ${gio(d.duyet_luc)}` : "Điền sau khi EO duyệt" },
  ] : [];
  const bang = d?.mo ? [...rows, ...them] : rows;
  const kq = (() => { try { return JSON.parse(d?.ket_qua ?? "null") as { ly_do?: string } | null; } catch { return null; } })();
  return (
    <TamTruot tieuDe={d ? `${d.ma} · ${ttDot(d)[0]}` : "Đợt gửi EO"} onClose={onClose} rong={1040}
      ft={<div style={{ display: "flex", gap: 8, flexWrap: "wrap", width: "100%" }}>
        <button className="btn" onClick={onClose}>Đóng</button>
        {!!rows.length && <button className="btn" onClick={() => { void taiExcelEo(d!, bang.filter((r) => !d!.mo || chon.has(r.id))).then(() => toast("Đã tải Excel gửi EO")).catch((e) => { console.error(e); toast("Không tạo được file Excel"); }); }}>↓ Excel gửi EO</button>}
        <span style={{ flex: 1 }} />
        {quanTri && !!d?.mo && <button className="btn" style={{ color: "var(--coral-600, #d70015)" }} disabled={dang} onClick={() => { if (confirm(`Huỷ ${d.ma}? Các ca về “Chưa gửi EO”, doanh thu không đổi.`)) void goi("huy", {}, () => `Đã huỷ ${d.ma}`, true); }}>Huỷ đợt</button>}
        {quanTri && !!d?.mo && <button className="btn pri" disabled={dang || !chon.size} onClick={() => goi("chot-lai", { ids: [...chon] }, (r) => `Đã chốt lại ${r.ma} · ${r.so_phieu} ca`)}>Chốt lại đợt ({chon.size})</button>}
        {quanTri && cho && <button className="btn" disabled={dang} onClick={() => goi("mo-lai", {}, (r) => `Đã mở lại ${r.ma}${r.cap_nhat ? ` · cập nhật ${r.cap_nhat} ca vừa sửa` : ""}`)}>Mở lại đợt</button>}
        {quanTri && xong && !suaMa && <button className="btn" onClick={() => { setMa(d!.viec_eo ?? ""); setSuaMa(true); }}>Sửa mã EO</button>}
        {quanTri && (cho || suaMa) && <button className="btn pri" disabled={dang} onClick={dienMa}>{suaMa ? "Lưu mã EO" : "Ghi mã EO đã duyệt"}</button>}
      </div>}>
      {q.isLoading && <div className="empty">Đang tải…</div>}{q.isError && <div className="empty">{loiVN(q.error)}</div>}
      {d && <>
        <LuongMoc ds={luong} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", margin: "8px 0 10px" }}>
          {!d.mo && <><span className="badge">Phải mua tăng {doi(d.tien_tang)}</span><span className="badge">Phải mua giảm {doi(d.tien_giam)}</span></>}
          {!!d.can_gd && <span className="badge b-err">Trên 20 triệu</span>}{d.ghi_chu && <span className="muted">{d.ghi_chu}</span>}
        </div>
        {cho && !!suaTiep && <p className="ghichu" style={{ color: "var(--coral-600, #d70015)" }}><b>{suaTiep} ca đã sửa tiếp sau khi chốt đợt</b> — bấm “Mở lại đợt” để cập nhật số mới, hoặc cứ chờ EO duyệt rồi gửi số mới ở đợt sau.</p>}
        {!!d.mo && <p className="ghichu">Đợt đang mở: tick các ca muốn gửi (gồm {them.length} ca chưa gửi có thể thêm vào), rồi <b>Chốt lại đợt</b>.</p>}
        {quanTri && (cho || suaMa) && <div className="form-luoi" style={{ marginBottom: 10 }}>
          <label>Mã EO{cho ? " (điền sau khi được duyệt)" : ""}<input value={ma} maxLength={80} onChange={(e) => setMa(e.target.value)} placeholder="Vd: EO-2612-0451" /></label>
          {cho && chon.size > 0 && <label>Lý do EO không duyệt {chon.size} ca đã tick<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="Vd: Thiếu phiếu sửa chữa" /></label>}
        </div>}
        {xong && kq?.ly_do && <p className="ghichu">Lý do EO không duyệt: {kq.ly_do}</p>}
        <BangDemo id="eo-ct" lenTren={false} noq cot={cotDong(true)} dong={bang} tieuDe={d.mo ? "Chọn ca cho đợt" : "Các ca trong đợt"} khoa={(r) => r.id} soDongTrang={[20, 50, 100, 200]} anMacDinh={["dt_sp", "ky", "hoan_thanh", "nguoi", "luc"]} tenFile={`${d.ma}`}
          chon={quanTri && (cho || d.mo) ? chon : undefined} onChon={quanTri && (cho || d.mo) ? setChon : undefined} chanCot={(rs) => ({ tien_doi: doi(tongDoi(rs)) })} trong="Đợt không còn ca nào" />
        {quanTri && cho && <p className="ghichu">EO duyệt hết thì chỉ cần điền mã. Nếu EO <b>không duyệt</b> một số ca: tick các ca đó và ghi lý do — doanh thu giữ nguyên, app cảnh báo tới khi sửa lại.</p>}
      </>}
    </TamTruot>
  );
}

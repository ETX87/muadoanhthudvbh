import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { MaCaDvbh } from "../components/MoCaDvbh";
import { gioNk } from "../components/LichSu";
import { docFile, taiMau } from "../lib/docExcel";
import { kyNhan, ngayDu, tien } from "../lib/ky";
import { useQuyen, VaiTroToi } from "../lib/quyen";

/**
 * CA XUAT HOA DON (30/12/2026): ca co hoa don => khong phai mua linh kien. Gom ca DVBH danh dau (tu keo) + ca nhap o day (Excel / dan ma ca).
 * Ky dang mo: danh dau, tinh lai ngay. Ky da chot: ghi khoan dieu chinh vao ky dang mo. Luon XEM TRUOC roi moi ghi. Quy tac o backend routes/caHoaDon.ts.
 */
interface HD { id: string; nguon: "app" | "dvbh"; cach: string; so_tien: number | null; tien_giam: number | null; ghi_chu: string | null; ten_file: string | null; nguoi: string | null; luc: string | null; ky: string | null; co_ca: number; dvbh: number | null;
  id_ktv: string | null; ten: string | null; hoan_thanh: string | null; tinh: string | null; dt_lk: number | null; khoan_id: number | null; khoan_ky: string | null; khoan_so: number | null }
interface DongXem { id: string; kq: string; ky: string | null; ky_ghi: string | null; id_ktv: string | null; hoan_thanh: string | null; dt_lk: number | null; so_tien: number | null; tien_giam: number; ghi_chu: string | null; canh_bao: string | null }
interface Xem { ten: string; vao: Record<string, unknown>[]; rows: DongXem[]; khoan_tay: { id_ktv: string; ky: string; so_tien: number; ghi_chu: string | null }[] }
const KQ: Record<string, [string, string]> = { danh_dau: ["Đánh dấu, không tính phải mua", "b-ok"], khoan: ["Kỳ đã chốt: ghi khoản điều chỉnh", "b-info"], cho_ca: ["Chưa có ca, lưu chờ", "b-warn"], da_ghi: ["Đã nhập trước đó", ""], dvbh_co: ["DVBH đã đánh dấu", ""],
  da_co_khoan: ["Đã có khoản điều chỉnh theo phản ánh", ""], khong_doi_tien: ["Ca này vốn không phải mua", ""], khong_hd: ["Ghi “Không” xuất hoá đơn", ""], loi: ["Dữ liệu sai", "b-err"] };
const SE_GHI = ["danh_dau", "khoan", "cho_ca"];
const ttHd = (r: HD): [string, string] => (!r.co_ca ? ["Chờ ca về", "b-warn"] : r.cach === "khoan" ? (r.khoan_id ? [`Đã trừ ở ${kyNhan(r.khoan_ky!)}`, "b-info"] : ["Khoản trừ đã bị xoá", "b-err"]) : ["Không tính phải mua", "b-ok"]);
const MAP: Record<string, string> = { "Mã phiếu": "id", "Mã ca": "id", "ID ca": "id", "ID": "id", "Mã yêu cầu": "id", "Xuất hóa đơn": "co_hd", "Xuất hoá đơn": "co_hd", "Hóa đơn": "co_hd", "Hoá đơn": "co_hd", "Số tiền": "so_tien", "Ghi chú": "ghi_chu" };
const TEN_COT = ["Mã phiếu", "Mã ca", "ID ca", "ID", "Mã yêu cầu"];
async function docHd(f: File) { for (const c of TEN_COT) { try { return await docFile(f, MAP, [c]); } catch { /* thu ten cot khac */ } } throw new Error(`Không thấy cột mã ca — đặt tên cột là một trong: ${TEN_COT.join(", ")}`); }

export default function CaHoaDon() {
  const { nhap } = useQuyen();
  const qc = useQueryClient(), toast = useToast();
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [moNhap, setMoNhap] = useState(false);
  const [xoa, setXoa] = useState(false);
  const q = useQuery({ queryKey: ["ca-hoa-don"], queryFn: () => api.get<{ rows: HD[] }>("/ca-hoa-don") });
  const rows = q.data?.rows ?? [], cua = rows.filter((r) => r.nguon === "app");
  useThanhTren({ tieuDe: "Ca xuất hoá đơn" }, []);
  const chonXoa = cua.filter((r) => chon.has(r.id));
  const cot: CotBang<HD>[] = [
    { k: "id", l: "Mã ca", t: "text", m: "title", r: (r) => <MaCaDvbh id={r.id} /> },
    { k: "tt", l: "Trạng thái", t: "set", m: "badge", v: (r) => ttHd(r)[0], r: (r) => <span className={`badge ${ttHd(r)[1]}`}>{ttHd(r)[0]}</span> },
    { k: "nguon", l: "Nguồn", t: "set", m: "badge", v: (r) => (r.nguon === "dvbh" ? "DVBH tự kéo" : r.dvbh ? "Nhập tay + DVBH" : "Nhập tay") },
    { k: "ky", l: "Kỳ của ca", t: "set", v: (r) => (r.ky ? kyNhan(r.ky) : "—") },
    { k: "id_ktv", l: "ID KTV", t: "text", m: "sub", v: (r) => r.id_ktv ?? "" }, { k: "ten", l: "Tên KTV", t: "text", v: (r) => r.ten ?? "" },
    { k: "hoan_thanh", l: "Hoàn thành", t: "date", r: (r) => ngayDu(r.hoan_thanh) },
    { k: "dt_lk", l: "DT linh kiện", t: "num", al: "r", r: (r) => (r.dt_lk == null ? "—" : tien(r.dt_lk)) },
    { k: "giam", l: "Phải mua giảm", t: "num", al: "r", m: "amt", v: (r) => (r.cach === "khoan" ? -(r.khoan_so ?? 0) : r.tien_giam ?? 0), r: (r) => (r.nguon === "dvbh" || !r.co_ca || (r.cach === "danh_dau" && !r.tien_giam) ? <span className="muted">—</span> : tien(r.cach === "khoan" ? -(r.khoan_so ?? 0) : r.tien_giam ?? 0)) },
    { k: "so_tien", l: "Số tiền trong file", t: "num", al: "r", r: (r) => (r.so_tien == null ? "" : tien(r.so_tien)) },
    { k: "ghi_chu", l: "Ghi chú", t: "text", v: (r) => r.ghi_chu ?? "" }, { k: "nguoi", l: "Người nhập", t: "set", v: (r) => r.nguoi ?? "" },
    { k: "luc", l: "Lúc", t: "date", r: (r) => (r.luc ? gioNk(r.luc) : "—") }, { k: "ten_file", l: "File", t: "text", v: (r) => r.ten_file ?? "" },
  ];
  const dem = (f: (r: HD) => boolean) => rows.filter(f).length;
  return (
    <div className="gd-p">
      <div className="g4" style={{ marginBottom: 10 }}>
        <Kpi l="DVBH tự kéo" v={dem((r) => r.nguon === "dvbh")} s="Đơn linh kiện có hoá đơn" />
        <Kpi l="Nhập trong app" v={cua.length} s="Excel hoặc dán mã ca" />
        <Kpi l="Đã trừ bằng khoản" v={tien(cua.reduce((s, r) => s - (r.khoan_so ?? 0), 0))} s={`${dem((r) => !!r.khoan_id)} ca thuộc kỳ đã chốt`} />
        <Kpi l="Chờ ca về" v={dem((r) => !r.co_ca)} cls={dem((r) => !r.co_ca) ? "cam" : ""} s="Kiểm lại mã ca" />
      </div>
      <BangDemo<HD> id="ca-hoa-don" tieuDe="Ca xuất hoá đơn" dong={rows} cot={cot} khoa={(r) => r.id} soDongTrang={[20, 50, 100, 200]} tenFile="ca-xuat-hoa-don" anMacDinh={["ten_file", "ten", "nguoi"]}
        chon={nhap ? chon : undefined} onChon={nhap ? setChon : undefined} trong={q.isLoading ? "Đang tải…" : q.isError ? loiVN(q.error) : "Chưa có ca xuất hoá đơn nào"}
        chanCot={(rs) => ({ giam: tien(rs.reduce((s, r) => s + (r.cach === "khoan" ? -(r.khoan_so ?? 0) : r.tien_giam ?? 0), 0)) })} />
      <p className="ghichu">Ca có hoá đơn thì KTV không phải mua linh kiện. Ca nhập ở đây được giữ nguyên khi đồng bộ DVBH lại.</p>
      <ThanhViec buoc="Ca xuất hoá đơn" vaiTro={<VaiTroToi />} moTa={chonXoa.length ? `Đã tick ${chonXoa.length} ca nhập trong app` : nhap ? "Nhập file Excel hoặc dán mã ca" : "Chỉ xem"}
        chinh={nhap ? { label: "＋ Nhập ca hoá đơn", onClick: () => setMoNhap(true) } : null}
        phu={nhap && chonXoa.length ? [{ label: `Bỏ đánh dấu ${chonXoa.length} ca`, onClick: () => setXoa(true), nguyHiem: true }] : []} />
      {moNhap && <TamNhap onClose={() => setMoNhap(false)} onXong={(s) => { toast(s); setMoNhap(false); qc.invalidateQueries(); }} />}
      {xoa && <TamXoa ds={chonXoa} onClose={() => setXoa(false)} onXong={(s) => { toast(s); setXoa(false); setChon(new Set()); qc.invalidateQueries(); }} />}
    </div>
  );
}

function TamNhap({ onClose, onXong }: { onClose: () => void; onXong: (s: string) => void }) {
  const toast = useToast();
  const oFile = useRef<HTMLInputElement>(null);
  const [ma, setMa] = useState(""), [ghiChu, setGhiChu] = useState("");
  const [dang, setDang] = useState(false);
  const [xem, setXem] = useState<Xem | null>(null);
  const xemTruoc = async (ten: string, vao: Record<string, unknown>[]) => {
    if (!vao.length) return toast("Không có mã ca nào");
    setDang(true);
    try { setXem({ ten, vao, ...(await api.post<Pick<Xem, "rows" | "khoan_tay">>("/ca-hoa-don/xem-truoc", { rows: vao })) }); } catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  const chonFile = async (f: File) => { try { await xemTruoc(f.name, await docHd(f)); } catch (e) { toast((e as Error).message); } };
  const se = useMemo(() => (xem?.rows ?? []).filter((r) => SE_GHI.includes(r.kq)), [xem]);
  const tong = (k: string) => se.filter((r) => r.kq === k).reduce((s, r) => s + r.tien_giam, 0), n = (k: string) => se.filter((r) => r.kq === k).length;
  const ghi = async () => {
    setDang(true);
    try { const r = await api.post<{ ghi: number; khoan: number; tien_khoan: number }>("/ca-hoa-don/ghi", { rows: xem!.vao, ten_file: xem!.ten }); onXong(`Đã ghi ${r.ghi} ca${r.khoan ? ` · điều chỉnh ${tien(r.tien_khoan)}` : ""}`); }
    catch (e) { toast(loiVN(e)); setDang(false); }
  };
  if (!xem) return (
    <TamTruot tieuDe="Nhập ca xuất hoá đơn" onClose={onClose} rong={640} nutOk={dang ? "Đang xem…" : "Xem trước"}
      onOk={() => { if (!dang) void xemTruoc("Dán mã ca", [...new Set(ma.split(/[\s,;]+/).filter(Boolean))].map((id) => ({ id, ghi_chu: ghiChu }))); }}>
      <div className="card" style={{ padding: 14, marginBottom: 12 }}>
        <b>Cách 1 — File Excel</b>
        <p className="ghichu">Cần cột <b>Mã phiếu</b> (hoặc Mã ca / ID ca). Có thể thêm: Xuất hoá đơn (Có / Không), Số tiền, Ghi chú.</p>
        <input ref={oFile} type="file" accept=".xlsx,.xls,.xlsm" disabled={dang} aria-label="File ca xuất hoá đơn" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void chonFile(f); }} />{" "}
        <button className="lnk" onClick={() => taiMau("mau_ca_xuat_hoa_don.xlsx", ["Mã phiếu", "Xuất hoá đơn", "Số tiền", "Ghi chú"], [["SC2612010001", "Có", 477000, "Ví dụ"]])}>Tải file mẫu</button>
      </div>
      <div className="form-luoi">
        <label style={{ gridColumn: "1 / -1" }}><b>Cách 2 — Dán mã ca</b> (mỗi dòng 1 mã, hoặc cách nhau bằng dấu phẩy)<textarea rows={5} value={ma} onChange={(e) => setMa(e.target.value)} placeholder={"SC2612010001\nSC2612010002"} /></label>
        <label style={{ gridColumn: "1 / -1" }}>Ghi chú (không bắt buộc)<input value={ghiChu} maxLength={300} onChange={(e) => setGhiChu(e.target.value)} /></label>
      </div>
    </TamTruot>);
  return (
    <TamTruot tieuDe={`Xem trước · ${xem.ten}`} onClose={onClose} rong={980}
      ft={<div style={{ display: "flex", gap: 8, flexWrap: "wrap", width: "100%" }}><button className="btn" disabled={dang} onClick={() => setXem(null)}>‹ Chọn lại</button><span style={{ flex: 1 }} />
        <button className="btn pri" disabled={dang || !se.length} onClick={ghi}>{dang ? "Đang ghi…" : `Ghi ${se.length} ca`}</button></div>}>
      <div className="g4" style={{ marginBottom: 10 }}>
        <Kpi l="Kỳ đang mở" v={n("danh_dau")} s={`Phải mua giảm ${tien(tong("danh_dau"))}`} />
        <Kpi l="Kỳ đã chốt" v={n("khoan")} s={`Khoản điều chỉnh −${tien(tong("khoan"))}`} />
        <Kpi l="Chờ ca về" v={n("cho_ca")} cls={n("cho_ca") ? "cam" : ""} s="Chưa có trong app" />
        <Kpi l="Không ghi" v={xem.rows.length - se.length} s="Xem cột Kết quả" />
      </div>
      {!!xem.khoan_tay.length && <p className="ghichu" style={{ color: "var(--coral-600, #d70015)" }}><b>Kiểm trùng:</b> đã có khoản điều chỉnh giảm nhập tay — {xem.khoan_tay.map((k) => `${k.id_ktv} ${kyNhan(k.ky)}: ${tien(k.so_tien)}${k.ghi_chu ? ` (${k.ghi_chu})` : ""}`).join("; ")}. Nếu khoản đó đã trừ cho các ca này thì đừng ghi nữa.</p>}
      <BangDemo<DongXem> id="ca-hoa-don-xem" lenTren={false} noq tieuDe="Chưa ghi gì — kiểm rồi bấm Ghi" dong={xem.rows} khoa={(r) => r.id} soDongTrang={[20, 50, 100, 200]}
        cot={[{ k: "id", l: "Mã ca", t: "text", m: "title" }, { k: "kq", l: "Kết quả", t: "set", m: "badge", v: (r) => KQ[r.kq]?.[0] ?? r.kq, r: (r) => <span className={`badge ${KQ[r.kq]?.[1] ?? ""}`}>{KQ[r.kq]?.[0] ?? r.kq}</span> },
          { k: "id_ktv", l: "ID KTV", t: "text", m: "sub", v: (r) => r.id_ktv ?? "" }, { k: "ky", l: "Kỳ của ca", t: "set", v: (r) => (r.ky ? kyNhan(r.ky) : "—") }, { k: "ky_ghi", l: "Trừ vào kỳ", t: "set", v: (r) => (r.ky_ghi ? kyNhan(r.ky_ghi) : "—") },
          { k: "dt_lk", l: "DT linh kiện", t: "num", al: "r", r: (r) => (r.dt_lk == null ? "—" : tien(r.dt_lk)) }, { k: "tien_giam", l: "Phải mua giảm", t: "num", al: "r", m: "amt", r: (r) => tien(r.tien_giam) },
          { k: "canh_bao", l: "Lưu ý", t: "text", m: "meta", v: (r) => r.canh_bao ?? "" }]} chanCot={() => ({ tien_giam: tien(tong("danh_dau") + tong("khoan")) })} />
    </TamTruot>);
}

function TamXoa({ ds, onClose, onXong }: { ds: HD[]; onClose: () => void; onXong: (s: string) => void }) {
  const toast = useToast();
  const [lyDo, setLyDo] = useState(""), [dang, setDang] = useState(false);
  const khoan = ds.filter((r) => r.khoan_id);
  const lam = async () => {
    if (!lyDo.trim()) return toast("Ghi lý do");
    setDang(true);
    try { const r = await api.post<{ xoa: number }>("/ca-hoa-don/xoa", { ids: ds.map((x) => x.id), ly_do: lyDo }); onXong(`Đã bỏ đánh dấu ${r.xoa} ca`); } catch (e) { toast(loiVN(e)); setDang(false); }
  };
  return (
    <TamTruot tieuDe={`Bỏ đánh dấu ${ds.length} ca?`} onClose={onClose} okCls="warn" nutOk={dang ? "Đang bỏ…" : `Bỏ đánh dấu ${ds.length} ca`} onOk={() => { if (!dang) void lam(); }}>
      <p>Các ca này sẽ <b>tính phải mua trở lại</b>{khoan.length ? <>; xoá {khoan.length} khoản điều chỉnh, tổng {tien(khoan.reduce((s, r) => s + (r.khoan_so ?? 0), 0))}</> : null}.</p>
      <div className="form-luoi"><label style={{ gridColumn: "1 / -1" }}>Lý do (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label></div>
    </TamTruot>);
}

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { TamTruot, useThanhTren } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { ChonNhieu, noiDs } from "../components/ChonNhieu";
import { cacThayDoi, cauThayDoi, gioNk, nhanVaiTro, type DongNk } from "../components/LichSu";
import { VaiTroToi } from "../lib/quyen";
import { kyNhan } from "../lib/ky";

/**
 * NHAT KY (3TNV-2601401 · TDH-059 phan 15, BRD ban 12 "Luu log moi thay doi"): loc theo nguoi, vai tro, hanh dong, ngay + tim ma ca / so phieu / PA- / KTV.
 * Loc chay O MAY CHU (toan bo nhat ky), khong chi 1.000 dong dang hien. Chi xem - khong ai xoa / sua duoc nhat ky.
 */
interface Loc { nguoi: string[]; vai_tro: string[]; hanh_dong: string[]; tu: string; den: string; q: string }
const TRONG: Loc = { nguoi: [], vai_tro: [], hanh_dong: [], tu: "", den: "", q: "" };
const chuoi = (l: Loc) => { const p = new URLSearchParams(); for (const k of ["nguoi", "vai_tro", "hanh_dong"] as const) if (l[k].length) p.set(k, noiDs(l[k])); for (const k of ["tu", "den", "q"] as const) if (l[k].trim()) p.set(k, l[k].trim()); return p.toString(); };
const soLoc = (l: Loc) => [l.nguoi.length, l.vai_tro.length, l.hanh_dong.length, l.tu || l.den, l.q.trim()].filter(Boolean).length;
const gon = (ds: string[]) => (ds.length ? ds[0] + (ds.length > 1 ? ` +${ds.length - 1}` : "") : "");
const ngay = (s: string) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : "…");

export function NhatKy() {
  const [loc, setLoc] = useState<Loc>(TRONG);
  const [moLoc, setMoLoc] = useState(false);
  const [xem, setXem] = useState<DongNk | null>(null);
  const n = soLoc(loc), ts = chuoi(loc);
  const q = useQuery({ queryKey: ["nhat-ky", ts], queryFn: () => api.get<{ rows: DongNk[]; tong: number; toi_da: number }>(`/nhat-ky${ts ? `?${ts}` : ""}`), placeholderData: keepPreviousData });
  useThanhTren({ tieuDe: "Nhật ký", truoc: <button className={`btn sm${n ? " pri" : ""}`} onClick={() => setMoLoc(true)}>≡ Bộ lọc{n ? ` (${n})` : ""}</button> }, [n]);
  const cot: CotBang<DongNk>[] = [
    { k: "luc", l: "Lúc", t: "date", v: (r) => r.luc.slice(0, 10), x: (r) => r.luc, r: (r) => gioNk(r.luc) },
    { k: "nguoi", l: "Người", t: "set", m: "sub", v: (r) => r.nguoi ?? "" },
    { k: "vai_tro", l: "Vai trò", t: "set", m: "badge", v: (r) => nhanVaiTro(r.vai_tro), r: (r) => (r.vai_tro ? <span className="badge">{nhanVaiTro(r.vai_tro)}</span> : <span className="muted" title="Dòng ghi trước khi app lưu vai trò">—</span>) },
    { k: "hanh_dong", l: "Hành động", t: "set", m: "title" },
    { k: "doi_tuong", l: "Đối tượng", t: "text", v: (r) => r.doi_tuong ?? "", r: (r) => <span className="o-gon" title={r.doi_tuong ?? ""}>{r.doi_tuong}</span> },
    { k: "thay_doi", l: "Thay đổi", t: "text", v: cauThayDoi, r: (r) => <span className="o-gon" title={cauThayDoi(r)}>{cauThayDoi(r)}</span> },
    { k: "ly_do", l: "Lý do", t: "text", v: (r) => r.ly_do ?? "", r: (r) => <span className="o-gon" title={r.ly_do ?? ""}>{r.ly_do}</span> },
    { k: "ky", l: "Kỳ", t: "set", v: (r) => r.ky ?? "" },
    { k: "truoc", l: "Trước (dữ liệu gốc)", t: "text", v: (r) => r.truoc ?? "", r: (r) => <span className="o-gon">{r.truoc}</span> },
    { k: "sau", l: "Sau (dữ liệu gốc)", t: "text", v: (r) => r.sau ?? "", r: (r) => <span className="o-gon">{r.sau}</span> },
  ];
  const chip = (t: string, bo: Partial<Loc>) => <span className="chip" key={t}>{t}<button aria-label="Xoá lọc" onClick={() => setLoc({ ...loc, ...bo })}>×</button></span>;
  const con = (q.data?.tong ?? 0) - (q.data?.rows.length ?? 0);
  return (
    <div className="gd-p">
      {n > 0 && <div className="chipsx" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
        {!!loc.nguoi.length && chip(`Người: ${gon(loc.nguoi)}`, { nguoi: [] })}
        {!!loc.vai_tro.length && chip(`Vai trò: ${gon(loc.vai_tro.map(nhanVaiTro))}`, { vai_tro: [] })}
        {!!loc.hanh_dong.length && chip(`Hành động: ${gon(loc.hanh_dong)}`, { hanh_dong: [] })}
        {(loc.tu || loc.den) && chip(`Ngày: ${ngay(loc.tu)} – ${ngay(loc.den)}`, { tu: "", den: "" })}
        {loc.q.trim() && chip(`Tìm: “${loc.q.trim()}”`, { q: "" })}
        <button className="lnk" onClick={() => setLoc(TRONG)}>Xoá hết lọc</button>
      </div>}
      {con > 0 && <div className="ghichu" style={{ marginBottom: 8 }}>Có <b>{q.data!.tong.toLocaleString("vi-VN")}</b> dòng khớp, đang hiện <b>{q.data!.rows.length.toLocaleString("vi-VN")}</b> dòng mới nhất — thu hẹp ngày hoặc thêm lọc ở "≡ Bộ lọc" để xem phần cũ hơn.</div>}
      <BangDemo id="nhat-ky" dong={q.data?.rows ?? []} tieuDe="Nhật ký" khoa={(r) => r.id} soDongTrang={[20, 50, 100]} cot={cot} anMacDinh={["truoc", "sau"]} tenFile="nhat-ky" bam={setXem}
        trong={q.isLoading ? "Đang tải…" : q.isError ? loiVN(q.error) : n ? "Không có dòng nào khớp bộ lọc" : "Chưa có nhật ký"} />
      <ThanhViec buoc="Nhật ký" vaiTro={<VaiTroToi />} moTa="Bấm 1 dòng để xem đủ thay đổi · nhật ký chỉ xem, không sửa / xoá được" />
      {moLoc && <TamLoc loc={loc} onClose={() => setMoLoc(false)} onApDung={(l) => { setLoc(l); setMoLoc(false); }} />}
      {xem && <TamNhatKy r={xem} onClose={() => setXem(null)} />}
    </div>
  );
}

function TamLoc({ loc, onApDung, onClose }: { loc: Loc; onApDung: (l: Loc) => void; onClose: () => void }) {
  const [g, setG] = useState<Loc>(loc);
  const q = useQuery({ queryKey: ["nhat-ky-gt"], queryFn: () => api.get<Record<"nguoi" | "vai_tro" | "hanh_dong", { v: string | null; n: number }[]>>("/nhat-ky/gia-tri"), staleTime: 60_000 });
  const o = (k: "nguoi" | "vai_tro" | "hanh_dong", l: string, ph: string) => (
    <div style={{ marginBottom: 12 }}><div className="muted" style={{ fontSize: 12.5, marginBottom: 4 }}>{l}</div>
      <ChonNhieu value={g[k]} onChange={(v) => setG({ ...g, [k]: v })} placeholder={q.isLoading ? "Đang tải…" : ph} width="100%"
        options={(q.data?.[k] ?? []).filter((x) => x.v).map((x) => ({ v: x.v!, l: k === "vai_tro" ? nhanVaiTro(x.v) : x.v!, n: x.n }))} /></div>
  );
  return (
    <TamTruot tieuDe="Bộ lọc nhật ký" onClose={onClose} nutOk="Áp dụng" onOk={() => onApDung(g)} chan={<button className="btn warn-o" onClick={() => onApDung(TRONG)}>Xoá hết lọc</button>}>
      {q.isError && <p className="ghichu">{loiVN(q.error)}</p>}
      {o("nguoi", "Người", "Mọi người")}{o("vai_tro", "Vai trò", "Mọi vai trò")}{o("hanh_dong", "Hành động", "Mọi hành động")}
      <div className="form-luoi">
        <label>Từ ngày<input type="date" value={g.tu} onChange={(e) => setG({ ...g, tu: e.target.value })} /></label>
        <label>Đến ngày<input type="date" value={g.den} onChange={(e) => setG({ ...g, den: e.target.value })} /></label>
        <label style={{ gridColumn: "1 / -1" }}>Mã ca / số phiếu / PA- / KTV / lý do<input value={g.q} onChange={(e) => setG({ ...g, q: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") onApDung(g); }} placeholder="Vd: SC2612250351" /></label>
      </div>
      <p className="ghichu">Tick nhiều giá trị trong 1 ô = khớp một trong số đó; các ô khác nhau phải cùng khớp. Lọc trên toàn bộ nhật ký.</p>
    </TamTruot>
  );
}

function TamNhatKy({ r, onClose }: { r: DongNk; onClose: () => void }) {
  const td = cacThayDoi(r);
  return (
    <TamTruot tieuDe={r.hanh_dong} onClose={onClose} rong={680}>
      <div style={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "6px 14px", fontSize: 14, overflowWrap: "anywhere" }}>
        <span className="muted">Lúc</span><span>{gioNk(r.luc)}</span>
        <span className="muted">Người</span><span>{r.nguoi ?? "—"} · {nhanVaiTro(r.vai_tro)}</span>
        {r.doi_tuong && <><span className="muted">Đối tượng</span><span>{r.doi_tuong}{(r.so_lien_quan ?? 0) > 1 ? ` (${r.so_lien_quan} mã)` : ""}</span></>}
        {r.ky && <><span className="muted">Kỳ</span><span>{/^\d{6}$/.test(r.ky) ? kyNhan(r.ky) : r.ky}</span></>}
        {r.ly_do && <><span className="muted">Lý do</span><span>{r.ly_do}</span></>}
      </div>
      <div className="sec" style={{ marginTop: 14 }}>Thay đổi</div>
      {!td.length ? <div className="muted">Thao tác này không ghi số trước / sau.</div> : <table className="tbl" style={{ width: "100%" }}>
        <thead><tr><th>Mục</th><th>Trước</th><th>Sau</th></tr></thead>
        <tbody>{td.map(([t, a, b], i) => <tr key={i}><td>{t}</td><td style={{ overflowWrap: "anywhere", whiteSpace: "normal" }}>{a ?? "—"}</td><td style={{ overflowWrap: "anywhere", whiteSpace: "normal" }}><b>{b ?? "—"}</b></td></tr>)}</tbody></table>}
    </TamTruot>
  );
}

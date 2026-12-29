import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api, ApiLoi, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { kyCong, kyNhan, thamSo, tien, useKy } from "../lib/ky";

/**
 * QUAN LY KHOAN TAY: tru luong / tien cat ma / dieu chinh (chu he thong 29/12/2026: "chi thay cong cu import, vay cong cu de quan ly, tim va sua, thay doi... o dau?").
 * Tim / loc, them, sua, xoa 1 hoac nhieu khoan. Ky da chot: bat buoc ly do + chot lai; ky sau da chot: khoa (backend kiemTraSua). Moi thao tac ghi nhat ky.
 */
interface Khoan { id: number; loai: string; ky: string; id_ktv: string; ten: string | null; nhom: string | null; so_tien: number; ngay: string | null; ghi_chu: string | null; tao_boi: string | null; tao_luc: string | null; da_chot: number }
const LOAI: Record<string, { l: string; cls: string; gon: string; goiY: string }> = {
  tru_luong: { l: "Trừ lương", cls: "b-ok", gon: "giảm Nợ chốt kỳ", goiY: "Tiền đã trừ vào lương để trả nợ linh kiện → giảm Nợ chốt kỳ" },
  cat_ma: { l: "Tiền cắt mã", cls: "b-warn", gon: "tính như đã mua", goiY: "Tính như đã mua linh kiện → tăng Đã mua" },
  dieu_chinh: { l: "Điều chỉnh cần mua", cls: "", gon: "cộng / trừ Tổng cần mua", goiY: "Cộng / trừ vào Tổng cần mua (số đã nhân tỷ lệ, được nhập số âm)" },
};
const tenGon = (s: string | null) => (s ?? "").replace(/^\([^)]*\)\s*/, "");

export default function KhoanTay() {
  const { ky, daChot } = useKy();
  const { nhap } = useQuyen();
  const nav = useNavigate();
  const [moiKy, setMoiKy] = useState(false);
  const [loc, setLoc] = useState<string | null>(null);
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [tam, setTam] = useState<Khoan | "moi" | null>(null);
  const [xoa, setXoa] = useState<Khoan[] | null>(null);
  useThanhTren({ tieuDe: "Khoản tay" }, []);
  const q = useQuery({ queryKey: ["khoan", moiKy ? "tat-ca" : ky], queryFn: () => api.get<{ rows: Khoan[] }>(`/khoan${moiKy ? "" : `?ky=${ky}`}`), enabled: !!ky });
  const rows = q.data?.rows ?? [];
  const dong = loc ? rows.filter((r) => r.loai === loc) : rows;
  const chonRows = rows.filter((r) => chon.has(r.id));
  const doiPhamVi = (v: boolean) => { setMoiKy(v); setChon(new Set()); };
  const cot: CotBang<Khoan>[] = [
    { k: "id_ktv", l: "ID KTV", t: "text", m: "title" },
    { k: "ten", l: "Tên KTV", t: "text", m: "sub", v: (r) => tenGon(r.ten), r: (r) => (r.ten ? <span className="o-gon" title={tenGon(r.ten)}>{tenGon(r.ten)}</span> : <span className="badge b-err" title="ID này không có trong Danh mục KTV">Không có trong danh mục</span>) },
    { k: "nhom", l: "Nhóm", t: "set", v: (r) => r.nhom ?? "" },
    { k: "ky", l: "Áp dụng kỳ", t: "set", v: (r) => kyNhan(r.ky) },
    { k: "loai", l: "Loại", t: "set", m: "badge", v: (r) => LOAI[r.loai]?.l ?? r.loai, r: (r) => <span className={`badge ${LOAI[r.loai]?.cls ?? ""}`}>{LOAI[r.loai]?.l ?? r.loai}</span> },
    { k: "so_tien", l: "Số tiền", t: "num", al: "r", m: "amt", r: (r) => <b>{tien(r.so_tien)}</b> },
    { k: "ngay", l: "Ngày", t: "date", v: (r) => r.ngay ?? "", r: (r) => (r.ngay ? `${r.ngay.slice(8, 10)}/${r.ngay.slice(5, 7)}/${r.ngay.slice(0, 4)}` : "") },
    { k: "ghi_chu", l: "Ghi chú", t: "text", v: (r) => r.ghi_chu ?? "", r: (r) => <span className="o-gon" title={r.ghi_chu ?? ""}>{r.ghi_chu ?? ""}</span> },
    { k: "tao_boi", l: "Người nhập", t: "set", v: (r) => r.tao_boi ?? "" },
    { k: "tao_luc", l: "Nhập lúc", t: "date", v: (r) => r.tao_luc?.slice(0, 10) ?? "", r: (r) => (r.tao_luc ? `${r.tao_luc.slice(8, 10)}/${r.tao_luc.slice(5, 7)} ${r.tao_luc.slice(11, 16)}` : "") },
  ];
  return (
    <div className="gd-p">
      <div className="g3" style={{ marginBottom: 12 }}>
        {Object.entries(LOAI).map(([k, x]) => { const ds = rows.filter((r) => r.loai === k); return (
          <Kpi key={k} l={x.l} v={tien(ds.reduce((s, r) => s + r.so_tien, 0))} cls={loc === k ? "ok" : ""} s={loc === k ? "đang lọc · bấm để bỏ" : `${ds.length} khoản · ${x.gon}`} onClick={() => setLoc(loc === k ? null : k)} />); })}
      </div>
      <BangDemo id="khoan-quan-ly" cot={cot} dong={dong} tieuDe={loc ? LOAI[loc].l : "Danh sách"} khoa={(r) => r.id} soDongTrang={[20, 50, 100, 200]} anMacDinh={["nhom"]}
        chon={nhap ? chon : undefined} onChon={nhap ? setChon : undefined} bam={nhap ? (r) => setTam(r) : undefined} tenFile={`khoan-tay-${moiKy ? "moi-ky" : ky}`}
        congCu={<div className="seg"><button className={moiKy ? "" : "on"} onClick={() => doiPhamVi(false)}>{ky ? kyNhan(ky) : "Kỳ này"}</button><button className={moiKy ? "on" : ""} onClick={() => doiPhamVi(true)}>Mọi kỳ</button></div>}
        chanCot={(rs) => ({ so_tien: tien(rs.reduce((s, x) => s + x.so_tien, 0)) })}
        trong={q.isLoading ? "Đang tải…" : q.isError ? loiVN(q.error) : `Chưa có khoản nào${moiKy ? "" : ` trong ${ky ? kyNhan(ky) : "kỳ"}`}`} />
      <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} khoản` : "Khoản tay"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={chon.size ? `Tổng ${tien(chonRows.reduce((s, r) => s + r.so_tien, 0))}` : !nhap ? "Vai trò Chỉ xem" : `Bấm 1 dòng để sửa / xoá${daChot ? " · kỳ đã chốt: cần lý do, sửa xong phải Chốt lại" : ""}`}
        chinh={nhap ? { label: "＋ Thêm khoản", onClick: () => setTam("moi") } : null}
        phu={nhap ? [
          ...(chon.size ? [{ label: `Xoá ${chon.size} khoản`, nguyHiem: true, onClick: () => setXoa(chonRows) }, { label: "Bỏ chọn", onClick: () => setChon(new Set()) }] : []),
          { label: "Import Excel", onClick: () => nav(`/nhap?${thamSo(ky ?? "", "")}`) },
        ] : []} />
      {tam && ky && <TamKhoan k={tam === "moi" ? null : tam} ky={ky} daChot={tam === "moi" ? daChot : !!tam.da_chot} onClose={() => setTam(null)} onXoa={(k) => { setTam(null); setXoa([k]); }} />}
      {xoa && <TamXoa ds={xoa} onClose={() => setXoa(null)} onXong={() => { setXoa(null); setChon(new Set()); }} />}
    </div>
  );
}

const GhiChuChot = ({ ky }: { ky: string }) => <p className="ghichu" style={{ color: "var(--amber-700, #9c4f00)" }}>{kyNhan(ky)} đã chốt: bắt buộc nhập lý do, và lưu xong phải vào <b>Chốt kỳ → Chốt lại</b> thì số chốt mới đổi.</p>;

function TamKhoan({ k, ky, daChot, onClose, onXoa }: { k: Khoan | null; ky: string; daChot: boolean; onClose: () => void; onXoa: (k: Khoan) => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const kyAp = k?.ky ?? ky;
  const [loai, setLoai] = useState(k?.loai ?? "tru_luong");
  const [id, setId] = useState(k?.id_ktv ?? "");
  const [tim, setTim] = useState("");
  const [so, setSo] = useState(k ? tien(k.so_tien) : "");
  const [ngay, setNgay] = useState(k?.ngay ?? "");
  const [ghiChu, setGhiChu] = useState(k ? k.ghi_chu ?? "" : `Trừ lương nợ ${kyNhan(kyCong(ky, -1)).toLowerCase()}`);
  const [lyDo, setLyDo] = useState("");
  const [trung, setTrung] = useState<string | null>(null);
  const [dang, setDang] = useState(false);
  const goiY = useQuery({ queryKey: ["tim-nhanh", tim], queryFn: () => api.get<{ nhom: { l: string; ds: any[] }[] }>(`/tim-nhanh?q=${encodeURIComponent(tim.trim())}`), enabled: tim.trim().length >= 2, staleTime: 30_000 });
  const ds = (goiY.data?.nhom ?? []).filter((n) => n.l === "KTV" || n.l === "Mã kế toán").flatMap((n) => n.ds.map((x) => ({ id: x.id_ktv as string, ten: tenGon(x.ten ?? x.ten_ke_toan ?? "") })))
    .filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i);
  const ct = useQuery({ queryKey: ["ktv", id, kyAp, ""], queryFn: () => api.get<any>(`/ktv/${encodeURIComponent(id)}?ky=${kyAp}`), enabled: !!id });
  const d = ct.data?.dong;
  const doiSo = (s: string) => { const am = loai === "dieu_chinh" && s.trim().startsWith("-"), x = s.replace(/\D/g, ""); setTrung(null); setSo(x ? (am ? "-" : "") + Number(x).toLocaleString("vi-VN") : am ? "-" : ""); };
  const soTien = Number(so.replace(/[^\d-]/g, ""));
  const luu = async () => {
    if (!id) return toast("Chọn KTV");
    if (!soTien) return toast("Nhập số tiền");
    if (daChot && !lyDo.trim()) return toast("Kỳ đã chốt — nhập lý do");
    setDang(true);
    const b = { ky: kyAp, loai, id_ktv: id, so_tien: soTien, ngay: ngay || null, ghi_chu: ghiChu, ly_do: lyDo || undefined, xac_nhan_trung: !!trung };
    try { await (k ? api.put(`/khoan/${k.id}`, b) : api.post("/khoan", b)); toast(k ? "Đã lưu" : `Đã thêm ${LOAI[loai].l.toLowerCase()} ${so} cho ${id}`); qc.invalidateQueries(); onClose(); }
    catch (e) { if (e instanceof ApiLoi && e.ma === "KHOAN_TRUNG") setTrung(String((e.chiTiet as any)?.chi_tiet ?? "")); else toast(loiVN(e)); } finally { setDang(false); }
  };
  return (
    <TamTruot tieuDe={k ? `Sửa khoản · ${k.id_ktv}` : `Thêm khoản · ${kyNhan(kyAp)}`} onClose={onClose} nutOk={dang ? "Đang lưu…" : trung ? "Vẫn thêm" : "Lưu"} onOk={dang ? undefined : luu}
      chan={k ? <button className="btn" style={{ color: "var(--coral-600, #d70015)" }} onClick={() => onXoa(k)}>Xoá khoản</button> : undefined}>
      {daChot && <GhiChuChot ky={kyAp} />}
      <div className="form-luoi">
        <label>Loại<select value={loai} onChange={(e) => { setLoai(e.target.value); setTrung(null); }}>{Object.entries(LOAI).map(([v, x]) => <option key={v} value={v}>{x.l}</option>)}</select></label>
        <label>Số tiền<input inputMode="numeric" style={{ textAlign: "right" }} value={so} onChange={(e) => doiSo(e.target.value)} placeholder="Vd: 1.500.000" /></label>
        <label style={{ gridColumn: "1 / -1" }}>KTV{id
          ? <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "var(--ink)", minHeight: 34 }}><b>{id}</b><span className="muted">{tenGon(d?.ten ?? k?.ten ?? "")}</span><button type="button" className="lnk" onClick={() => { setId(""); setTim(""); setTrung(null); }}>Đổi</button></span>
          : <input autoFocus value={tim} onChange={(e) => setTim(e.target.value)} placeholder="Gõ ID, tên hoặc mã kế toán…" />}</label>
        {!id && tim.trim().length >= 2 && <div style={{ gridColumn: "1 / -1", display: "grid", gap: 2, maxHeight: 220, overflow: "auto", background: "var(--s100, #f5f5f7)", borderRadius: 12, padding: 6 }}>
          {ds.map((x) => <button type="button" key={x.id} className="lnk" style={{ textAlign: "left", padding: "7px 8px" }} onClick={() => { setId(x.id); setTrung(null); }}><b>{x.id}</b> · {x.ten}</button>)}
          {!ds.length && <span className="muted" style={{ padding: 8 }}>{goiY.isFetching ? "Đang tìm…" : "Không thấy KTV"}</span>}
        </div>}
        <label>Ngày (không bắt buộc)<input type="date" value={ngay} onChange={(e) => setNgay(e.target.value)} /></label>
        <label style={{ gridColumn: "1 / -1" }}>Ghi chú<input value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} /></label>
        {daChot && <label style={{ gridColumn: "1 / -1" }}>Lý do sửa kỳ đã chốt<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label>}
      </div>
      {trung && <p className="ghichu" style={{ color: "var(--coral-600, #d70015)" }}><b>Có thể bị trùng:</b> {trung} Bấm "Vẫn thêm" nếu đây là khoản khác.</p>}
      <p className="ghichu">{LOAI[loai].goiY}.{d ? <> Hiện tại {kyNhan(kyAp).toLowerCase()}: còn thiếu kỳ trước <b>{tien(d.du_kt)}</b> · đã trừ lương <b>{tien(d.tru_luong)}</b> · nợ chốt <b>{tien(d.no_chot)}</b> · cần đặt <b>{tien(d.can_dat)}</b>.</> : id && ct.isSuccess ? " KTV chưa có số liệu trong kỳ này." : ""}</p>
    </TamTruot>
  );
}

function TamXoa({ ds, onClose, onXong }: { ds: Khoan[]; onClose: () => void; onXong: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [lyDo, setLyDo] = useState("");
  const [dang, setDang] = useState(false);
  const chot = ds.find((x) => x.da_chot);
  const lam = async () => {
    if (chot && !lyDo.trim()) return toast("Kỳ đã chốt — nhập lý do");
    setDang(true);
    try { const r = await api.post<{ xoa: number }>("/khoan/xoa", { ids: ds.map((x) => x.id), ly_do: lyDo || undefined }); toast(`Đã xoá ${r.xoa} khoản`); qc.invalidateQueries(); onXong(); }
    catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  return (
    <TamTruot tieuDe={`Xoá ${ds.length} khoản?`} onClose={onClose} nutOk={dang ? "Đang xoá…" : `Xoá ${ds.length} khoản`} okCls="warn" onOk={dang ? undefined : lam}>
      {chot && <GhiChuChot ky={chot.ky} />}
      <div className="kq">{ds.slice(0, 30).map((x) => `${x.id_ktv} · ${LOAI[x.loai]?.l ?? x.loai} · ${tien(x.so_tien)} · ${kyNhan(x.ky)}`).join("\n")}{ds.length > 30 ? `\n… và ${ds.length - 30} khoản nữa` : ""}</div>
      {chot && <div className="form-luoi" style={{ marginTop: 10 }}><label>Lý do xoá<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label></div>}
      <p className="ghichu">Nội dung đã xoá vẫn lưu trong Nhật ký để tra lại.</p>
    </TamTruot>
  );
}

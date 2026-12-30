import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { Kpi } from "../gd/Khoi";
import { ngayDu } from "../lib/ky";
import { useNavigate } from "react-router-dom";
import { BangDangNhap } from "./DangNhap";
import { TEN_TRANG_THAI, TEN_VAI_TRO, VAI_TRO, useQuyen, VaiTroToi } from "../lib/quyen";
import { ChonNhieu } from "../components/ChonNhieu";

interface TK { email: string; ten: string | null; vai_tro: string | null; trang_thai_duyet: string; tao_luc: string | null; duyet_boi: string | null; duyet_luc: string | null; dang_nhap_cuoi: string | null; so_lan: number;
  id_ktv?: string | null; khu_vuc_gs?: string | null; gan_tu_dong?: number;
  /** dong lay tu danh ba Linh kien, chua co tai khoan */ danh_ba?: boolean; khoa: string }
interface ChuaVao { ma_ktv: string; ten: string | null; khu_vuc_ma: string | null; email: string | null }
/** Trang thai hien tren man: tai khoan that + 2 trang thai cua KTV trong danh ba chua co tai khoan */
const TT: Record<string, [string, string]> = { "Cho duyet": ["Chờ duyệt", "b-warn"], "Da duyet": ["Đang dùng", "b-ok"], Khoa: ["Đã khoá", "b-err"], chua_dn: ["Chưa đăng nhập", ""], thieu_gmail: ["Thiếu Gmail", "b-err"] };
const NHOM: Record<string, (r: TK) => boolean> = { da_dn: (r) => !!r.dang_nhap_cuoi, chua_dn: (r) => r.trang_thai_duyet === "chua_dn" || (!r.danh_ba && !r.dang_nhap_cuoi), tuan: (r) => !!r.dang_nhap_cuoi && r.dang_nhap_cuoi >= truoc7(), thieu: (r) => r.trang_thai_duyet === "thieu_gmail" };
const truoc7 = () => new Date(Date.now() + 7 * 3600_000 - 7 * 86400_000).toISOString().slice(0, 19).replace("T", " ");
/** form: pham vi dang mang (TDH-059 phan 2) */
type Form = Partial<TK> & { ds_ktv?: string[]; ds_kv?: string[] };
interface DanhBa { ktv: { ma_ktv: string; ten: string | null; khu_vuc_ma: string | null; khu_vuc_ten: string | null; email: string | null; dang_lam: number }[];
  khu_vuc: { khu_vuc_ma: string; khu_vuc_ten: string | null; so_ktv: number }[] }
const mang = (s?: string | null): string[] => { try { const a = JSON.parse(s ?? "[]"); return Array.isArray(a) ? a.map(String) : []; } catch { return []; } };
const gio = (s: string | null) => (s ? `${ngayDu(s)} ${s.slice(11, 16)}` : "—");

/** GS trong danh ba Linh kien (ban sao laGsDanhBa o backend middleware/session.ts): khong tu vao, Quan tri gan khu vuc */
const laGs = (x: ChuaVao) => /^GS(\d|MN|MB)/i.test(x.ma_ktv) || /^GS\s/i.test((x.ten ?? "").trim());
/** Tai khoan that truoc, roi KTV trong danh ba chua co tai khoan (1 Gmail nhieu ma = 1 dong) */
function gopDs(rows: TK[], chua: ChuaVao[]): TK[] {
  const m = new Map<string, TK>();
  for (const x of chua) {
    const k = x.email ?? `ma:${x.ma_ktv}`, cu = m.get(k);
    if (cu) cu.id_ktv = JSON.stringify([...mang(cu.id_ktv), x.ma_ktv]);
    else m.set(k, { khoa: k, email: x.email ?? "", ten: x.ten, vai_tro: laGs(x) ? "GS" : "KTV", khu_vuc_gs: laGs(x) && x.khu_vuc_ma ? JSON.stringify([x.khu_vuc_ma]) : null, trang_thai_duyet: x.email ? "chua_dn" : "thieu_gmail", tao_luc: null, duyet_boi: null, duyet_luc: null, dang_nhap_cuoi: null, so_lan: 0,
      id_ktv: JSON.stringify([x.ma_ktv]), gan_tu_dong: 1, danh_ba: true });
  }
  return [...rows.map((r) => ({ ...r, khoa: r.email })), ...m.values()];
}

export default function TaiKhoan() {
  const { me } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const nav = useNavigate();
  const [nhom, setNhom] = useState<string | null>(null);
  const [dangDb, setDangDb] = useState(false);
  const [sua, setSua] = useState<null | { moi: boolean; gt: Form }>(null);
  const moSua = (moi: boolean, gt: Partial<TK>) => setSua({ moi, gt: { ...gt, ds_ktv: mang(gt.id_ktv), ds_kv: mang(gt.khu_vuc_gs) } });
  // Kho anh Google Drive (TDH-059 phan 8a): Quan tri ket noi 1 lan - anh KTV dinh kem phan anh luu o day
  const drive = useQuery({ queryKey: ["drive-tt"], queryFn: () => api.get<{ ket_noi: boolean; can_ket_noi_lai?: boolean; google_email?: string; ket_noi_boi?: string; ket_noi_luc?: string }>("/drive/trang-thai") });
  const db = useQuery({ queryKey: ["tai-khoan-danh-ba"], queryFn: () => api.get<DanhBa>("/tai-khoan/danh-ba"), enabled: !!sua, staleTime: 10 * 60_000 });
  const q = useQuery({ queryKey: ["tai-khoan"], queryFn: () => api.get<{ rows: TK[]; chua_vao: ChuaVao[]; dong_bo: { luc: string; nguoi: string | null; so_dong: number } | null }>("/tai-khoan") });
  const ds = useMemo<TK[]>(() => gopDs(q.data?.rows ?? [], q.data?.chua_vao ?? []), [q.data]);
  const dem = (k: string) => ds.filter(NHOM[k]).length;
  const choDuyet = (q.data?.rows ?? []).filter((x) => x.trang_thai_duyet === "Cho duyet").length;
  useThanhTren({ tieuDe: "Quản lý tài khoản", phu: choDuyet ? `${choDuyet} chờ duyệt` : undefined }, [choDuyet]);
  const luu = async () => {
    const g = sua!.gt;
    try {
      const pv = { id_ktv: g.vai_tro === "KTV" ? g.ds_ktv ?? [] : [], khu_vuc_gs: g.vai_tro === "GS" ? g.ds_kv ?? [] : [] };
      if (sua!.moi) await api.post("/tai-khoan", { email: g.email, ten: g.ten, vai_tro: g.vai_tro, ...pv });
      else await api.put(`/tai-khoan/${encodeURIComponent(g.email!)}`, { ten: g.ten ?? "", vai_tro: g.vai_tro || null, trang_thai_duyet: g.trang_thai_duyet, ...pv });
      toast("Đã lưu"); setSua(null); qc.invalidateQueries({ queryKey: ["tai-khoan"] }); qc.invalidateQueries({ queryKey: ["nhac-nho"] });
    } catch (e) { toast(loiVN(e)); }
  };
  const dongBo = async () => {
    setDangDb(true);
    try {
      const r = await api.post<{ so_ktv: number; co_email: number; them: number; bot: number; tai_khoan_doi_ma: number }>("/nhac-nho/dong-bo-linh-kien");
      toast(`Đã đồng bộ ${r.so_ktv} KTV · ${r.co_email} có Gmail · thêm ${r.them}, bớt ${r.bot}${r.tai_khoan_doi_ma ? ` · ${r.tai_khoan_doi_ma} tài khoản đổi mã KTV` : ""}`);
      qc.invalidateQueries();
    } catch (e) { toast(loiVN(e)); } finally { setDangDb(false); }
  };
  /** Bam 1 dong: KTV => ho so (ca, tien, cac ky, lich su); vai khac => phan quyen + lich su dang nhap */
  const mo = (r: TK) => { const ma = mang(r.id_ktv); if (r.danh_ba && r.vai_tro === "GS") moSua(true, r); else if (r.vai_tro === "KTV" && ma.length) nav(`/ho-so?ids=${encodeURIComponent(ma.join("|"))}${r.email ? `&email=${encodeURIComponent(r.email)}` : ""}`); else moSua(false, r); };
  const the = (k: string, l: string, s: string, cls: "" | "red" | "ok" | "cam" = "") => <Kpi l={l} v={q.isLoading ? "…" : dem(k).toLocaleString("vi-VN")} cls={cls} s={nhom === k ? "đang lọc · bấm để bỏ" : s} onClick={() => setNhom(nhom === k ? null : k)} />;
  const duyetNhanh = async (r: TK, vai: string) => {
    try { await api.put(`/tai-khoan/${encodeURIComponent(r.email)}`, { vai_tro: vai, trang_thai_duyet: "Da duyet" }); toast(`Đã duyệt ${r.email}`); qc.invalidateQueries(); }
    catch (e) { toast(loiVN(e)); }
  };
  return (
    <div className="gd-p">
      <div className="g4" style={{ marginBottom: 10 }}>
        {the("da_dn", "Đã đăng nhập", "Có ít nhất 1 lần", "ok")}
        {the("tuan", "Đăng nhập 7 ngày qua", "Lần gần nhất trong 7 ngày")}
        {the("chua_dn", "Chưa đăng nhập", "KTV có Gmail thì tự vào được")}
        {the("thieu", "Thiếu Gmail", "Bổ sung Gmail bên app Linh kiện", dem("thieu") ? "red" : "")}
      </div>
      <div className="g2" style={{ marginBottom: 10 }}>
      <div className="card" style={{ padding: "8px 14px", margin: 0, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }} title="Gmail đăng nhập ⇒ mã KTV trong danh bạ app Linh kiện ⇒ các ca DVBH có đúng mã đó">
        <b>Danh bạ Linh kiện</b>
        <span className={`badge ${q.data?.dong_bo ? "b-ok" : "b-warn"}`}>{q.data?.dong_bo ? `${gio(q.data.dong_bo.luc)} · ${q.data.dong_bo.so_dong} KTV` : "Chưa đồng bộ"}</span>
        <span style={{ flex: 1 }} />
        <button className="btn" disabled={dangDb} onClick={dongBo}>{dangDb ? "Đang đồng bộ…" : "↻ Đồng bộ ngay"}</button>
      </div>
      <div className="card" style={{ padding: "8px 14px", margin: 0, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }} title="Ảnh KTV / GS đính kèm phản ánh lưu ở thư mục riêng của app, chia sẻ theo link">
        <b>Kho ảnh Google Drive</b>
        {drive.data?.ket_noi ? <span className="badge b-ok">Đã kết nối · {drive.data.google_email}</span>
          : <span className="badge b-warn">{drive.data?.can_ket_noi_lai ? "Cần kết nối lại" : "Chưa kết nối"}</span>}
        <span style={{ flex: 1 }} />
        <a className="btn" href="/api/drive/ket-noi">{drive.data?.ket_noi ? "Kết nối lại" : "Kết nối Google Drive"}</a>
      </div>
      </div>
      <details style={{ margin: "0 2px 10px" }}><summary className="lnk" style={{ cursor: "pointer" }}>Vai trò được làm gì</summary><p className="ghichu">
        <b>Quản trị</b>: toàn quyền (chốt kỳ, danh mục, cấu hình, tài khoản). <b>Nhập liệu</b>: xem + đồng bộ DVBH, import file, điều chỉnh ca / khoản tay.
        <b> Kế toán</b>: xem mọi màn + sửa tiền về, import MISA. <b>Chỉ xem</b>: xem báo cáo, xuất Excel.
        <b> GS</b>: cổng KTV cho mọi KTV khu vực phụ trách. <b>KTV</b>: cổng KTV của mình — Gmail khớp danh bạ app Linh kiện thì <b>tự vào</b> (cột “Tự gắn”).
        Người khác đăng nhập Google lần đầu ở trạng thái <b>Chờ duyệt</b> cho tới khi Quản trị cấp vai trò. Mọi thay đổi ghi nhật ký.
      </p></details>
      <BangDemo id="tai-khoan" dong={nhom ? ds.filter(NHOM[nhom]) : ds} tieuDe="Tài khoản" khoa={(r) => r.khoa} bam={mo} soDongTrang={[20, 50, 100, 200]} tenFile="tai-khoan" anMacDinh={["duyet_boi", "duyet_luc", "gan_tu_dong"]}
        cot={[
          { k: "email", l: "Email", t: "text", m: "title", r: (r) => <>{r.email || <span className="muted">(chưa có Gmail)</span>}{r.email === me?.email && <span className="muted"> (bạn)</span>}</> },
          { k: "ten", l: "Tên", t: "text", m: "sub" },
          { k: "vai_tro", l: "Vai trò", t: "set", v: (r) => (r.vai_tro ? TEN_VAI_TRO[r.vai_tro] ?? r.vai_tro : "—"), m: "badge" },
          { k: "pham_vi", l: "Phạm vi", t: "text", v: (r) => (r.vai_tro === "KTV" ? mang(r.id_ktv).join(", ") : r.vai_tro === "GS" ? `Khu vực ${mang(r.khu_vuc_gs).join(", ")}` : "Tất cả"),
            r: (r) => (r.vai_tro === "KTV" ? mang(r.id_ktv).join(", ") : r.vai_tro === "GS" ? <>Khu vực <b>{mang(r.khu_vuc_gs).join(", ") || "—"}</b></> : <span className="muted">Tất cả</span>) },
          { k: "gan_tu_dong", l: "Tự gắn", t: "set", v: (r) => (r.danh_ba ? (r.vai_tro === "GS" ? "Chờ gán khu vực" : "Tự vào khi đăng nhập") : r.gan_tu_dong ? "Tự gắn theo danh bạ" : "Quản trị cấp") },
          { k: "trang_thai_duyet", l: "Trạng thái", t: "set", m: "badge", v: (r) => TT[r.trang_thai_duyet]?.[0] ?? r.trang_thai_duyet,
            r: (r) => <span className={`badge ${TT[r.trang_thai_duyet]?.[1] ?? ""}`}>{TT[r.trang_thai_duyet]?.[0] ?? r.trang_thai_duyet}</span> },
          { k: "dang_nhap_cuoi", l: "Đăng nhập gần nhất", t: "date", m: "meta", r: (r) => gio(r.dang_nhap_cuoi) },
          { k: "so_lan", l: "Số lần đăng nhập", t: "num", al: "r" },
          { k: "duyet_boi", l: "Duyệt bởi", t: "set", v: (r) => r.duyet_boi ?? "" },
          { k: "duyet_luc", l: "Duyệt lúc", t: "date", r: (r) => gio(r.duyet_luc) },
          { k: "x", l: "", r: (r) => (r.trang_thai_duyet === "Cho duyet" ? <span style={{ display: "flex", gap: 6 }} onClick={(e) => e.stopPropagation()}>
            <button className="btn sm" onClick={() => duyetNhanh(r, "Xem")}>Duyệt · Chỉ xem</button>
            <button className="btn sm" onClick={() => duyetNhanh(r, "Nhap lieu")}>Duyệt · Nhập liệu</button></span>
            : r.danh_ba ? (r.email ? <button className="btn sm" onClick={(e) => { e.stopPropagation(); moSua(true, r); }}>Cấp vai trò</button> : null) : <button className="btn sm" onClick={(e) => { e.stopPropagation(); moSua(false, r); }}>Phân quyền</button>) },
        ]}
        trong={q.isLoading ? "Đang tải…" : "Chưa có tài khoản"} />
      <ThanhViec buoc="Tài khoản" vaiTro={<VaiTroToi />} moTa={choDuyet ? `${choDuyet} tài khoản đang chờ duyệt` : "Bấm KTV để mở hồ sơ: ca, tiền về, các kỳ, lịch sử"}
        chinh={{ label: "+ Thêm tài khoản", onClick: () => moSua(true, { vai_tro: "Xem" }) }} />
      {sua && <TamTruot tieuDe={sua.moi ? "Thêm tài khoản" : `Phân quyền — ${sua.gt.email}`} onClose={() => setSua(null)} nutOk="Lưu" onOk={luu}>
        <div className="form-luoi">
          <label>Email Google{sua.moi ? <input value={sua.gt.email ?? ""} onChange={(e) => setSua({ ...sua, gt: { ...sua.gt, email: e.target.value } })} placeholder="ten@gmail.com" />
            : <input value={sua.gt.email} disabled />}</label>
          <label>Tên hiển thị<input value={sua.gt.ten ?? ""} onChange={(e) => setSua({ ...sua, gt: { ...sua.gt, ten: e.target.value } })} /></label>
          <label>Vai trò<select value={sua.gt.vai_tro ?? ""} onChange={(e) => setSua({ ...sua, gt: { ...sua.gt, vai_tro: e.target.value || null } })}>
            {!sua.moi && <option value="">(Chưa cấp)</option>}{VAI_TRO.map((v) => <option key={v} value={v}>{TEN_VAI_TRO[v]}</option>)}</select></label>
          {!sua.moi && <label>Trạng thái<select value={sua.gt.trang_thai_duyet} onChange={(e) => setSua({ ...sua, gt: { ...sua.gt, trang_thai_duyet: e.target.value } })}>
            {Object.entries(TEN_TRANG_THAI).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>}
          {sua.gt.vai_tro === "KTV" && <label style={{ gridColumn: "1 / -1" }}>Mã KTV của tài khoản (1 Gmail có thể nhiều mã)
            <ChonNhieu value={sua.gt.ds_ktv ?? []} onChange={(v) => setSua({ ...sua, gt: { ...sua.gt, ds_ktv: v } })} width="100%" placeholder={db.isLoading ? "Đang tải danh bạ…" : "Chọn mã KTV"}
              options={(db.data?.ktv ?? []).map((k) => ({ v: k.ma_ktv, l: `${k.ma_ktv} · ${k.ten ?? ""}${k.dang_lam ? "" : " (đã nghỉ)"}` }))} /></label>}
          {sua.gt.vai_tro === "GS" && <label style={{ gridColumn: "1 / -1" }}>Khu vực phụ trách (GS thấy mọi KTV của các khu vực này)
            <ChonNhieu value={sua.gt.ds_kv ?? []} onChange={(v) => setSua({ ...sua, gt: { ...sua.gt, ds_kv: v } })} width="100%" placeholder={db.isLoading ? "Đang tải danh bạ…" : "Chọn khu vực"}
              options={(db.data?.khu_vuc ?? []).map((k) => ({ v: k.khu_vuc_ma, l: `${k.khu_vuc_ma} · ${k.khu_vuc_ten ?? ""}`, n: k.so_ktv }))} /></label>}
        </div>
        <p className="ghichu">Thêm trước email → người đó đăng nhập Google là dùng được ngay. Không tự hạ quyền / khoá chính mình; luôn phải còn ít nhất 1 Quản trị.
          KTV / GS: danh bạ (mã KTV, khu vực) lấy từ app Linh kiện — chưa thấy thì bấm “↻ Đồng bộ ngay”. Mọi thay đổi ghi nhật ký (trước / sau).</p>
        {!sua.moi && <BangDangNhap email={sua.gt.email} />}
      </TamTruot>}
    </div>
  );
}

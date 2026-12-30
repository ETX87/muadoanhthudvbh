import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { ngayDu, tien, useKy } from "../lib/ky";
import { useQuyen, VaiTroToi } from "../lib/quyen";

export interface Viec { loai: string; muc_do: "cao" | "vua" | "thap"; id: string; ten: string | null; chi_tiet: string; so_tien: number;
  goi_y: { ma_misa?: string | null; id_ktv?: string; ten_lk?: string | null; khu_vuc_ma?: string | null; dang_lam_lk?: number } | null }
export interface BoQua { id: string; ten: string | null; ly_do: string; nguoi: string; luc: string; so_ca: number; so_tien: number }
export interface NhacNhoRes { viec: Viec[]; bo_qua?: BoQua[]; lk_cap_nhat: string | null; lk_so_ktv: number; cho_duyet: number }
const MUC: Record<string, [string, string]> = { cao: ["Cần xử lý", "b-err"], vua: ["Nên xử lý", "b-warn"], thap: ["Tham khảo", "b-info"] };
const NHOM = ["Tỉnh MN", "Tỉnh MB", "CTV 24h", "BH HCM", "BH HN", "Dịch vụ HN", "Dịch vụ HCM", "Dịch vụ B2B", "DRS MN", "PBH", "KDTT", "TN", "QL", "Khác"];
/** goi y nhom tu khu vuc ben Linh kien (MB* -> Tinh MB, MN* -> Tinh MN) - Admin van chon lai */
const nhomGoiY = (kv?: string | null) => (kv?.startsWith("MB") ? "Tỉnh MB" : kv?.startsWith("MN") ? "Tỉnh MN" : "");

export function useNhacNho(bat = true) {
  const { ky } = useKy();
  return useQuery({ queryKey: ["nhac-nho", ky], queryFn: () => api.get<NhacNhoRes>(`/nhac-nho?ky=${ky}`), enabled: !!ky && bat, staleTime: 120_000 });
}

export default function NhacNho() {
  const { quanTri } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const q = useNhacNho();
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [tam, setTam] = useState<null | { id_ktv: string; ma_kt: string; ten: string; nhom: string }[]>(null);
  const [dang, setDang] = useState(false);
  // "Bo qua" ID khong thuoc DVBH (chi an khoi Nhac nho, khong doi cach tinh)
  const [boQuaTam, setBoQuaTam] = useState<null | { id: string; ten: string | null }[]>(null);
  const [lyDo, setLyDo] = useState("");
  const [xemBoQua, setXemBoQua] = useState(false);
  const [chonKp, setChonKp] = useState<Set<string | number>>(new Set());
  const d = q.data;
  const boQua = d?.bo_qua ?? [];
  const viec = d?.viec ?? [];
  const k = (v: Viec) => `${v.loai}|${v.id}`;
  useThanhTren({ tieuDe: "Nhắc nhở dữ liệu chưa đủ", phu: d?.lk_cap_nhat ? `Danh bạ Linh kiện: ${ngayDu(d.lk_cap_nhat)} ${d.lk_cap_nhat.slice(11, 16)}` : "Chưa kéo danh bạ Linh kiện" }, [d?.lk_cap_nhat]);
  const keoLk = async () => {
    setDang(true);
    try { const r = await api.post<any>("/nhac-nho/dong-bo-linh-kien"); toast(`Đã kéo ${r.so_ktv} KTV từ app Linh kiện`); qc.invalidateQueries({ queryKey: ["nhac-nho"] }); }
    catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  const moApDung = () => {
    const ds = viec.filter((v) => chon.has(k(v)) && v.loai !== "Ca không rõ KTV" && v.loai !== "Linh kiện báo đã nghỉ / khoá").map((v) =>
      v.loai.startsWith("Phiếu mua LK")
        ? { id_ktv: v.goi_y?.id_ktv ?? "", ma_kt: v.id, ten: v.goi_y?.ten_lk ?? v.ten ?? "", nhom: nhomGoiY(v.goi_y?.khu_vuc_ma) }
        : { id_ktv: v.id, ma_kt: v.goi_y?.ma_misa ?? "", ten: v.ten ?? v.goi_y?.ten_lk ?? "", nhom: nhomGoiY(v.goi_y?.khu_vuc_ma) });
    if (!ds.length) { toast("Tick các dòng KTV mới / chưa có mã MISA / phiếu chưa gán KTV"); return; }
    setTam(ds);
  };
  const apDung = async () => {
    const thieu = tam!.filter((x) => !x.id_ktv || !x.nhom);
    if (thieu.length) { toast("Mỗi dòng cần ID KTV và Nhóm"); return; }
    try { const r = await api.post<any>("/nhac-nho/ap-dung", { rows: tam }); toast(`Đã cập nhật ${r.ghi} KTV`); setTam(null); setChon(new Set()); qc.invalidateQueries(); }
    catch (e) { toast(loiVN(e)); }
  };
  const moBoQua = () => {
    const ds = new Map<string, string | null>();
    for (const v of viec) if (chon.has(k(v)) && v.id !== "(không rõ KTV)") ds.set(v.id, v.ten);
    if (!ds.size) { toast("Tick các dòng cần bỏ qua"); return; }
    setLyDo(""); setBoQuaTam([...ds].map(([id, ten]) => ({ id, ten })));
  };
  const luuBoQua = async () => {
    if (!lyDo.trim()) { toast("Nhập lý do bỏ qua"); return; }
    try { const r = await api.post<any>("/nhac-nho/bo-qua", { rows: boQuaTam, ly_do: lyDo }); toast(`Đã bỏ qua ${r.ghi} ID`); setBoQuaTam(null); setChon(new Set()); qc.invalidateQueries({ queryKey: ["nhac-nho"] }); }
    catch (e) { toast(loiVN(e)); }
  };
  const khoiPhuc = async () => {
    try { const r = await api.post<any>("/nhac-nho/bo-qua/khoi-phuc", { ids: [...chonKp] }); toast(`Đã khôi phục ${r.xoa} ID`); setChonKp(new Set()); qc.invalidateQueries({ queryKey: ["nhac-nho"] }); }
    catch (e) { toast(loiVN(e)); }
  };
  const dem = (m: string) => viec.filter((v) => v.muc_do === m).length;
  return (
    <div className="gd-p">
      <div className="g5" style={{ marginBottom: 12 }}>
        <Kpi l="Cần xử lý" v={dem("cao")} s="ảnh hưởng số tiền" cls={dem("cao") ? "red" : "ok"} />
        <Kpi l="Nên xử lý" v={dem("vua")} cls={dem("vua") ? "cam" : ""} />
        <Kpi l="Tham khảo" v={dem("thap")} s="từ app Linh kiện" />
        <Kpi l="Tài khoản chờ duyệt" v={d?.cho_duyet ?? 0} cls={d?.cho_duyet ? "cam" : ""} />
        <Kpi l="Đã bỏ qua" v={boQua.length} s="ID không thuộc DVBH · bấm để xem" onClick={() => { setChonKp(new Set()); setXemBoQua(true); }} />
      </div>
      <BangDemo id="nhac-nho" dong={viec} tieuDe="Việc cần bổ sung" khoa={k} chon={quanTri ? chon : undefined} onChon={quanTri ? setChon : undefined} soDongTrang={[20, 50, 100]}
        cot={[
          { k: "muc_do", l: "Mức độ", t: "set", v: (r) => MUC[r.muc_do][0], r: (r) => <span className={`badge ${MUC[r.muc_do][1]}`}>{MUC[r.muc_do][0]}</span>, m: "badge" },
          { k: "loai", l: "Loại", t: "set", m: "title" },
          { k: "id", l: "ID KTV / Mã NV", t: "text", m: "sub" },
          { k: "ten", l: "Tên", t: "text" },
          { k: "chi_tiet", l: "Chi tiết", t: "text" },
          { k: "so_tien", l: "Số tiền liên quan", t: "num", al: "r", r: (r) => (r.so_tien ? tien(r.so_tien) : "—") },
          { k: "goi_y", l: "Gợi ý từ Linh kiện", t: "text", v: (r) => (r.goi_y ? [r.goi_y.ma_misa && `Mã MISA ${r.goi_y.ma_misa}`, r.goi_y.id_ktv && `KTV ${r.goi_y.id_ktv}`,
            r.goi_y.khu_vuc_ma, r.goi_y.dang_lam_lk === 0 && "đã nghỉ"].filter(Boolean).join(" · ") : "") },
        ]}
        trong={q.isLoading ? "Đang kiểm tra…" : "Không có dữ liệu thiếu — đã khai báo đủ 👍"} />
      <p className="ghichu" style={{ marginTop: 10 }}>Kiểm theo kỳ đang chọn: KTV có ca nhưng chưa có trong danh mục / chưa có mã MISA (tiền về sẽ không được tính), phiếu mua LK
        có mã NV chưa gán KTV, KTV chưa có nhóm, ca không rõ KTV. Mỗi KTV 1 dòng. ID không thuộc DVBH (GS, tài khoản nhận ca…) tick rồi "Bỏ qua" để không nhắc lại. "Kéo từ Linh kiện" lấy danh bạ KTV + mã MISA của app Linh kiện để gợi ý — chỉ ghi vào danh mục khi bấm Áp dụng.</p>
      {quanTri && <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size}` : "Nhắc nhở"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={chon.size ? "Kiểm lại ID / mã MISA / nhóm rồi lưu vào danh mục" : "Tick dòng cần bổ sung → Áp dụng gợi ý"}
        chinh={chon.size ? { label: "Áp dụng gợi ý…", onClick: moApDung } : { label: dang ? "Đang kéo…" : "Kéo từ Linh kiện", onClick: keoLk, tat: dang }}
        phu={chon.size ? [{ label: "Bỏ qua (không thuộc DVBH)…", onClick: moBoQua }, { label: "Kéo từ Linh kiện", onClick: keoLk }, { label: "Bỏ chọn", onClick: () => setChon(new Set()) }] : []} />}
      {boQuaTam && <TamTruot tieuDe={`Bỏ qua ${boQuaTam.length} ID — không thuộc DVBH`} onClose={() => setBoQuaTam(null)} nutOk={`Bỏ qua ${boQuaTam.length} ID`} onOk={luuBoQua}>
        <div style={{ fontSize: 13, display: "grid", gap: 4, marginBottom: 10 }}>
          {boQuaTam.map((x) => <div key={x.id}><b>{x.id}</b>{x.ten && x.ten !== x.id ? ` — ${x.ten}` : ""}</div>)}
        </div>
        <label className="form-luoi" style={{ display: "grid", gap: 4 }}><b>Lý do (bắt buộc)</b>
          <input value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="vd: tài khoản GS / tài khoản nhận ca, không mua linh kiện" autoFocus /></label>
        <p className="ghichu">Ẩn khỏi Nhắc nhở và <b>không tính tiền</b> ở kỳ chưa chốt: ca của ID này không cần mua ("Bỏ qua (không thuộc DVBH)"), phiếu mua LK của ID này không tính đã mua.
          Kỳ đã chốt giữ nguyên số lúc chốt. Số dư kỳ trước (nếu có) vẫn giữ. Khôi phục được ở thẻ "Đã bỏ qua". Có ghi nhật ký.</p>
      </TamTruot>}
      {xemBoQua && <TamTruot tieuDe={`Đã bỏ qua — ${boQua.length} ID`} onClose={() => setXemBoQua(false)} rong={900}
        nutOk={quanTri && chonKp.size ? `Khôi phục ${chonKp.size} ID` : undefined} onOk={quanTri && chonKp.size ? khoiPhuc : undefined}>
        <BangDemo id="nhac-nho-bo-qua" dong={boQua} tieuDe="ID không nhắc lại" khoa={(r) => r.id} chon={quanTri ? chonKp : undefined} onChon={quanTri ? setChonKp : undefined}
          cot={[
            { k: "id", l: "ID KTV / Mã NV", t: "text", m: "title" },
            { k: "ten", l: "Tên", t: "text", m: "sub" },
            { k: "ly_do", l: "Lý do", t: "text" },
            { k: "so_ca", l: "Ca kỳ này", t: "num", al: "r" },
            { k: "so_tien", l: "Cần mua kỳ này", t: "num", al: "r", r: (r) => (r.so_tien ? tien(r.so_tien) : "—") },
            { k: "nguoi", l: "Người bỏ qua", t: "set" },
            { k: "luc", l: "Lúc", t: "date" },
          ]}
          trong="Chưa bỏ qua ID nào" />
        <p className="ghichu">Tick ID rồi bấm Khôi phục để nhắc lại. Số ca / cần mua là của kỳ đang chọn (vẫn được tính vào Tổng hợp).</p>
      </TamTruot>}
      {tam && <TamTruot tieuDe={`Áp dụng gợi ý — ${tam.length} dòng`} onClose={() => setTam(null)} nutOk="Lưu vào danh mục" onOk={apDung} rong={860}>
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1.6fr 1fr", gap: 8, fontSize: 12.5 }} className="form-luoi">
          <b>ID KTV (DVBH)</b><b>Mã MISA</b><b>Tên</b><b>Nhóm</b>
          {tam.map((x, i) => {
            const doi = (p: Partial<typeof x>) => setTam(tam.map((y, j) => (j === i ? { ...y, ...p } : y)));
            return [<input key={`a${i}`} value={x.id_ktv} onChange={(e) => doi({ id_ktv: e.target.value })} />,
              <input key={`b${i}`} value={x.ma_kt} onChange={(e) => doi({ ma_kt: e.target.value })} placeholder="(chưa có)" />,
              <input key={`c${i}`} value={x.ten} onChange={(e) => doi({ ten: e.target.value })} />,
              <select key={`d${i}`} value={x.nhom} onChange={(e) => doi({ nhom: e.target.value })}><option value="">— chọn —</option>{NHOM.map((n) => <option key={n}>{n}</option>)}</select>];
          })}
        </div>
        <p className="ghichu">Nhóm quyết định tiền về có được tính (chỉ Tỉnh MN, Tỉnh MB, BH HCM, BH HN, CTV 24h). Gợi ý nhóm lấy theo khu vực bên Linh kiện — kiểm lại trước khi lưu.
          Áp dụng cho kỳ chưa chốt; ghi nhật ký.</p>
      </TamTruot>}
    </div>
  );
}

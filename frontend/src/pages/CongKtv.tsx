import { Fragment, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { Kpi, LuongMoc, type MocLuong } from "../gd/Khoi";
import { nhanVaiTro } from "../components/LichSu";
import { ThanhViec } from "../components/ThanhViec";
import { TamPhanAnh, TEN_LOAI_PA, TT_PA, type NhomPA } from "../components/PhanAnh";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ChonNhieu, noiDs, tachDs } from "../components/ChonNhieu";
import { kyCong, kyNhan, ngayDu, tien, useKy } from "../lib/ky";
import { useQuyen } from "../lib/quyen";

/**
 * CONG KTV / GS (3TNV-2601401 · TDH-059 phan 5, BRD thiet-ke/cong-ktv.html ban 12): 3 man Cua toi · Ca · Phieu thu.
 * So lieu tu /api/toi/* (may chu da chan pham vi). GS: o chon KTV (chon nhieu) tren thanh tren, luu o URL ?ktv=a|b de giu khi chuyen man.
 * Ky dang mo = "tam tinh den hom nay"; ky da chot = so chinh thuc (khop mail Bao cao ky).
 */
interface PhamVi { vai_tro: string; khu_vuc: string[]; ktv: { ma_ktv: string; ten: string | null; khu_vuc_ma: string | null; khu_vuc_ten: string | null; dang_lam: number }[] }
interface DongTq { id_ktv: string; ten: string | null; khu_vuc: string | null; so_ca: number; du_kt: number; dt_lk: number; can_mua_ca: number; dieu_chinh: number;
  tong_can_mua: number; tien_ve: number; cat_ma: number; da_mua: number; tru_luong: number; no_chot: number; can_dat: number }
interface CaToi { id: string; id_ktv: string; hoan_thanh: string; tiep_nhan: string | null; tinh: string | null; huyen: string | null; khu_vuc: string | null;
  dt_sp: number; dt_lk: number; dt_dv: number; ty_le: number; can_mua: number; ly_do: string; nhom_yeu_cau: string | null; loai_yeu_cau: string | null;
  mo_ta_loi: string | null; chuyen_ky: string | null; sua_dt: string | null }
interface PhieuToi { so_ct: string; dong: number; id_ktv: string; ngay_ht: string; so_tien: number; tinh: number; loai: string; ma_nv: string | null; ten_dt: string | null;
  dien_giai: string | null; sua_tay: boolean; them_tay: boolean }
const LOAI_TV: Record<string, string> = { mua: "Tính là đã mua", hoa_don: "Xuất hoá đơn (không tính)", khong_nv: "Không có mã NV", chua_ma: "Chưa có mã kế toán",
  ngoai_nhom: "Ngoài nhóm phải mua", bo_qua: "ID bỏ qua" };
/** nhan ly do cua 1 ca: ly do khong phai mua; khong co ly do ma DT LK = 0 => "Không có DT LK" (tranh hieu nham "Phải mua" 0d) */
const nhanCa = (r: { ly_do: string; can_mua: number }) => r.ly_do || (r.can_mua > 0 ? "Phải mua" : "Không có DT LK");
const LOAI_KHOAN: Record<string, string> = { tru_luong: "Trừ lương", cat_ma: "Tiền cắt mã", dieu_chinh: "Điều chỉnh" };

/** Pham vi + KTV dang chon (GS) dung chung 3 man */
function usePhamVi() {
  const { me } = useQuyen();
  const [sp, setSp] = useSearchParams();
  const pv = useQuery({ queryKey: ["toi-pham-vi"], queryFn: () => api.get<PhamVi>("/toi/pham-vi"), staleTime: 10 * 60_000 });
  const chon = tachDs(sp.get("ktv"));
  const datChon = (v: string[]) => { const n = new URLSearchParams(sp); if (v.length) n.set("ktv", noiDs(v)); else n.delete("ktv"); setSp(n, { replace: true }); };
  const laGs = me?.vai_tro === "GS";
  const loc = chon.length ? `&id_ktv=${encodeURIComponent(noiDs(chon))}` : "";
  // KTV co nhieu ma cung can o chon: duong dan trong mail loc san 1 ma, phai doi / bo loc duoc
  const oChon = laGs || (pv.data?.ktv.length ?? 0) > 1 ? <ChonNhieu value={chon} onChange={datChon} width={220} placeholder={`${laGs ? "Mọi KTV khu vực" : "Mọi mã của tôi"} (${pv.data?.ktv.length ?? 0})`}
    options={(pv.data?.ktv ?? []).map((k) => ({ v: k.ma_ktv, l: `${k.ma_ktv} · ${k.ten ?? ""}${k.dang_lam ? "" : " (nghỉ)"}` }))} /> : undefined;
  return { pv, chon, datChon, laGs, loc, oChon };
}

/** Mo duong dan cua KTV khac (vd mail chuyen tiep, dang nhap nham Gmail): bao ro + loi ra, thay vi "Ban khong co ca nao". May chu da chan du lieu (403 NGOAI_PHAM_VI). */
export function CanhPhamVi({ children }: { children: ReactNode }) {
  const { me } = useQuyen();
  const { pv, chon, datChon } = usePhamVi();
  const co = new Set((pv.data?.ktv ?? []).map((k) => k.ma_ktv.toLowerCase()));
  const la = pv.data ? chon.filter((x) => !co.has(x.toLowerCase())) : [];
  if (!la.length) return <>{children}</>;
  return (
    <div className="gd-p"><div className="empty">
      <b>Đường dẫn này dành cho KTV {la.join(", ")}</b>
      <div style={{ margin: "6px 0 14px" }}>Bạn đang đăng nhập bằng {me?.email}, không xem được số liệu của người khác.</div>
      <button className="btn pri" onClick={() => datChon([])}>Xem trang của tôi</button>{" "}
      <button className="btn" onClick={() => { void api.post("/auth/logout").then(() => location.reload()); }}>Đổi tài khoản Google</button>
    </div></div>
  );
}

function NhanKy({ chot }: { chot: boolean }) {
  return chot ? <span className="badge b-ok">Số chính thức (đã chốt)</span> : <span className="badge b-warn">Tạm tính đến hôm nay</span>;
}

export function CuaToi() {
  const { ky } = useKy();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const { pv, laGs, loc, oChon, datChon } = usePhamVi();
  const q = useQuery({ queryKey: ["toi-tq", ky, loc], queryFn: () => api.get<{ trang_thai: string; chinh_thuc: boolean; rows: DongTq[]; tong: Record<string, number> }>(`/toi/tong-quan?ky=${ky}${loc}`), enabled: !!ky });
  useThanhTren({ tieuDe: laGs ? "Khu vực của tôi" : "Của tôi", truoc: oChon }, [oChon, pv.data, sp.toString()]);
  const t = q.data?.tong ?? {};
  const rows = q.data?.rows ?? [];
  const khongCo = !q.isLoading && !rows.some((r) => r.so_ca || r.du_kt || r.da_mua || r.tru_luong || r.dieu_chinh);
  const cot: CotBang<DongTq>[] = [
    { k: "id_ktv", l: "Mã KTV", t: "text", m: "title" }, { k: "ten", l: "Tên", t: "text", m: "sub", v: (r) => r.ten ?? "" },
    { k: "khu_vuc", l: "Khu vực", t: "set", v: (r) => r.khu_vuc ?? "" }, { k: "so_ca", l: "Số ca", t: "num", al: "r" },
    { k: "du_kt", l: "Còn thiếu kỳ trước", t: "num", al: "r", r: (r) => tien(r.du_kt) }, { k: "tong_can_mua", l: "Phải mua", t: "num", al: "r", r: (r) => tien(r.tong_can_mua) },
    { k: "da_mua", l: "Đã mua", t: "num", al: "r", r: (r) => tien(r.da_mua) }, { k: "tru_luong", l: "Trừ lương", t: "num", al: "r", r: (r) => tien(r.tru_luong) },
    { k: "can_dat", l: "Cần đặt", t: "num", al: "r", m: "amt", r: (r) => <b style={{ color: r.can_dat > 0 ? "var(--coral-600, #d70015)" : undefined }}>{tien(r.can_dat)}</b> },
  ];
  // chua co so thi KHONG hien 0 / "Da du" (KTV mo tu mail de hieu nham)
  if (!q.data) return <div className="gd-p"><div className="empty">{q.isError ? <>{loiVN(q.error)} <button className="lnk" onClick={() => void q.refetch()}>Tải lại</button></> : "Đang tải số liệu…"}</div></div>;
  return (
    <div className="gd-p">
      <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "0 2px 10px" }}><b>{ky ? kyNhan(ky) : ""}</b>{q.data && <NhanKy chot={q.data.chinh_thuc} />}</div>
      <div className="g4" style={{ marginBottom: 12 }}>
        <Kpi l="Còn thiếu kỳ trước" v={tien(t.du_kt ?? 0)} />
        <Kpi l="Phải mua kỳ này" v={tien(t.tong_can_mua ?? 0)} s={`${(t.so_ca ?? 0).toLocaleString("vi-VN")} ca · DT LK ${tien(t.dt_lk ?? 0)}`} onClick={() => nav(`/toi/ca?${sp.toString()}`)} />
        <Kpi l="Đã mua" v={tien(t.da_mua ?? 0)} s={t.tru_luong ? `Trừ lương ${tien(t.tru_luong)}` : "Phiếu thu + cắt mã"} onClick={() => nav(`/toi/phieu-thu?${sp.toString()}`)} />
        <Kpi l="Cần đặt hàng" v={tien(t.can_dat ?? 0)} cls={(t.can_dat ?? 0) > 0 ? "red" : "ok"} s={(t.can_dat ?? 0) > 0 ? "Còn thiếu — đặt mua thêm linh kiện" : "Đã đủ"} />
      </div>
      {khongCo ? <div className="empty"><b>Bạn không có ca nào</b> trong {ky ? kyNhan(ky) : "kỳ này"} — đổi kỳ ở thanh trên.</div>
        : laGs ? <BangDemo id="toi-khu-vuc" cot={cot} dong={rows} tieuDe="KTV khu vực" khoa={(r) => r.id_ktv} soDongTrang={[20, 50, 100]} tenFile={`khu-vuc-${ky}`}
            bam={(r) => { datChon([r.id_ktv]); nav(`/toi/ca?ky=${ky}&ktv=${encodeURIComponent(r.id_ktv)}`); }}
            chanCot={(rs) => ({ so_ca: rs.reduce((s, x) => s + x.so_ca, 0).toLocaleString("vi-VN"), tong_can_mua: tien(rs.reduce((s, x) => s + x.tong_can_mua, 0)),
              da_mua: tien(rs.reduce((s, x) => s + x.da_mua, 0)), can_dat: tien(rs.reduce((s, x) => s + x.can_dat, 0)) })}
            trong={q.isLoading ? "Đang tải…" : "Chưa có KTV trong khu vực"} />
        : <div className="card" style={{ padding: "12px 14px" }}>
            {rows.map((r) => (
              <div key={r.id_ktv} style={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "6px 14px", fontSize: 14 }}>
                <span className="muted">Mã KTV</span><b>{r.id_ktv}</b>
                <span className="muted">Còn thiếu kỳ trước</span><span>{tien(r.du_kt)}</span>
                <span className="muted">DT linh kiện ({r.so_ca} ca)</span><span>{tien(r.dt_lk)}</span>
                <span className="muted">Phải mua theo ca</span><span>{tien(r.can_mua_ca)}</span>
                {!!r.dieu_chinh && <><span className="muted">Điều chỉnh</span><span>{tien(r.dieu_chinh)}</span></>}
                <span className="muted">Tổng phải mua</span><span>{tien(r.tong_can_mua)}</span>
                <span className="muted">Đã mua (tiền về + cắt mã)</span><span>{tien(r.da_mua)}</span>
                {!!r.tru_luong && <><span className="muted">Trừ lương</span><span>{tien(r.tru_luong)}</span></>}
                <span className="muted">Tiền lũy kế sang tháng {ky ? kyNhan(kyCong(ky, 1)).replace("Kỳ ", "") : "sau"}</span><span>{tien(r.no_chot)}</span>
                <span className="muted">Cần đặt hàng</span><b>{tien(r.can_dat)}</b>
              </div>))}
          </div>}
    </div>
  );
}

export function CaCuaToi() {
  const { ky } = useKy();
  const { pv, laGs, loc, oChon } = usePhamVi();
  const [mo, setMo] = useState<CaToi | null>(null);
  const [bao, setBao] = useState<CaToi | null>(null);
  const q = useQuery({ queryKey: ["toi-ca", ky, loc], queryFn: () => api.get<{ trang_thai: string; ca: CaToi[] }>(`/toi/ca?ky=${ky}${loc}`), enabled: !!ky });
  useThanhTren({ tieuDe: "Ca", truoc: oChon }, [oChon, pv.data]);
  const cot: CotBang<CaToi>[] = [
    { k: "id", l: "Mã ca", t: "text", m: "title" },
    ...(laGs ? [{ k: "id_ktv", l: "KTV", t: "set" } as CotBang<CaToi>] : []),
    { k: "hoan_thanh", l: "Hoàn thành", t: "date", m: "sub", v: (r) => r.hoan_thanh.slice(0, 10), r: (r) => <>{ngayDu(r.hoan_thanh)}<span className="muted"> · {r.tinh ?? ""}</span></> },
    { k: "tinh", l: "Tỉnh", t: "set", v: (r) => r.tinh ?? "" }, { k: "huyen", l: "Huyện", t: "set", v: (r) => r.huyen ?? "" },
    { k: "dt_lk", l: "DT linh kiện", t: "num", al: "r", r: (r) => tien(r.dt_lk) },
    { k: "can_mua", l: "Phải mua", t: "num", al: "r", m: "amt", r: (r) => <b>{tien(r.can_mua)}</b> },
    { k: "ly_do", l: "Lý do", t: "set", m: "badge", v: (r) => nhanCa(r), r: (r) => <span className={`badge ${r.can_mua > 0 ? "b-warn" : ""}`}>{nhanCa(r)}</span> },
    { k: "loai_yeu_cau", l: "Loại yêu cầu", t: "set", v: (r) => r.loai_yeu_cau ?? "" },
    { k: "dt_dv", l: "DT dịch vụ", t: "num", al: "r", r: (r) => tien(r.dt_dv) }, { k: "dt_sp", l: "DT sản phẩm", t: "num", al: "r", r: (r) => tien(r.dt_sp) },
  ];
  return (
    <div className="gd-p">
      <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "0 2px 10px" }}><b>{ky ? kyNhan(ky) : ""}</b>{q.data && <NhanKy chot={q.data.trang_thai === "da_chot"} />}</div>
      <BangDemo id="toi-ca" cot={cot} dong={q.data?.ca ?? []} tieuDe="Ca" khoa={(r) => r.id} soDongTrang={[20, 50, 100, 200]} tenFile={`ca-${ky}`}
        anMacDinh={["loai_yeu_cau", "dt_dv", "dt_sp"]} bam={(r) => setMo(r)}
        chanCot={(rs) => ({ dt_lk: tien(rs.reduce((s, x) => s + x.dt_lk, 0)), can_mua: tien(rs.reduce((s, x) => s + x.can_mua, 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Bạn không có ca nào trong kỳ này"} />
      {mo && <TamTruot tieuDe={`Ca ${mo.id}`} onClose={() => setMo(null)}>
        <div style={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "6px 14px", fontSize: 14 }}>
          <span className="muted">KTV</span><span>{mo.id_ktv}</span>
          <span className="muted">Tiếp nhận → hoàn thành</span><span>{mo.tiep_nhan ? ngayDu(mo.tiep_nhan) : "—"} → {ngayDu(mo.hoan_thanh)}</span>
          <span className="muted">Nơi</span><span>{[mo.huyen, mo.tinh, mo.khu_vuc].filter(Boolean).join(" · ")}</span>
          <span className="muted">Yêu cầu</span><span>{[mo.nhom_yeu_cau, mo.loai_yeu_cau].filter(Boolean).join(" · ") || "—"}</span>
          <span className="muted">Mô tả lỗi</span><span>{mo.mo_ta_loi ?? "—"}</span>
          <span className="muted">DT SP / LK / DV</span><span>{tien(mo.dt_sp)} / <b>{tien(mo.dt_lk)}</b> / {tien(mo.dt_dv)}{mo.sua_dt === "sua" ? " (đã sửa DT)" : ""}</span>
          <span className="muted">Tiền phải mua</span><b>{tien(mo.can_mua)}{mo.ly_do ? ` — không phải mua: ${mo.ly_do}` : ` (${Math.round(mo.ty_le * 1000) / 10}% × DT LK)`}</b>
          {mo.chuyen_ky && <><span className="muted">Chuyển kỳ</span><span>Tính vào {kyNhan(mo.chuyen_ky)}</span></>}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
          <button className="btn pri" onClick={() => { setBao(mo); setMo(null); }}>Báo sai ca này</button></div>
      </TamTruot>}
      {bao && ky && <TamPhanAnh nhom="ca" ky={ky} idCa={bao.id} tieuDe={`Báo sai ca ${bao.id}`} onClose={() => setBao(null)}
        tomTat={<>KTV <b>{bao.id_ktv}</b> · hoàn thành {ngayDu(bao.hoan_thanh)} · {bao.tinh ?? ""} · DT LK <b>{tien(bao.dt_lk)}</b> · phải mua <b>{tien(bao.can_mua)}</b>{bao.ly_do ? ` (${bao.ly_do})` : ""}</>} />}
    </div>
  );
}

export function PhieuThuCuaToi() {
  const { ky } = useKy();
  const { pv, laGs, loc, oChon } = usePhamVi();
  const [bao, setBao] = useState<PhieuToi | null>(null);
  const q = useQuery({ queryKey: ["toi-pt", ky, loc], queryFn: () => api.get<{ trang_thai: string; phieu: PhieuToi[]; khoan: { id: number; loai: string; id_ktv: string; so_tien: number; ngay: string | null; ghi_chu: string | null }[] }>(`/toi/phieu-thu?ky=${ky}${loc}`), enabled: !!ky });
  useThanhTren({ tieuDe: "Phiếu thu", truoc: oChon }, [oChon, pv.data]);
  const cot: CotBang<PhieuToi>[] = [
    { k: "so_ct", l: "Số CT", t: "text", m: "title" },
    ...(laGs ? [{ k: "id_ktv", l: "KTV", t: "set" } as CotBang<PhieuToi>] : []),
    { k: "ngay_ht", l: "Ngày", t: "date", v: (r) => r.ngay_ht.slice(0, 10), r: (r) => ngayDu(r.ngay_ht) },
    { k: "so_tien", l: "Số tiền", t: "num", al: "r", m: "amt", r: (r) => tien(r.so_tien) },
    { k: "loai", l: "Phân loại", t: "set", m: "badge", v: (r) => LOAI_TV[r.loai] ?? r.loai,
      r: (r) => <span className={`badge ${r.loai === "mua" ? "b-ok" : "b-warn"}`}>{LOAI_TV[r.loai] ?? r.loai}</span> },
    { k: "tinh", l: "Tính là đã mua", t: "num", al: "r", r: (r) => tien(r.tinh) },
    { k: "dien_giai", l: "Diễn giải", t: "text", v: (r) => r.dien_giai ?? "", r: (r) => <span className="o-gon" title={r.dien_giai ?? ""}>{r.dien_giai}</span> },
    { k: "ten_dt", l: "Người nộp", t: "text", v: (r) => r.ten_dt ?? "" },
  ];
  return (
    <div className="gd-p">
      <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "0 2px 10px" }}><b>{ky ? kyNhan(ky) : ""}</b>{q.data && <NhanKy chot={q.data.trang_thai === "da_chot"} />}</div>
      <BangDemo id="toi-pt" cot={cot} dong={q.data?.phieu ?? []} tieuDe="Phiếu thu" khoa={(r) => `${r.so_ct}#${r.dong}`} soDongTrang={[20, 50, 100]} tenFile={`phieu-thu-${ky}`}
        anMacDinh={["ten_dt"]} bam={(r) => setBao(r)} chanCot={(rs) => ({ so_tien: tien(rs.reduce((s, x) => s + x.so_tien, 0)), tinh: tien(rs.reduce((s, x) => s + x.tinh, 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Chưa có phiếu thu nào trong kỳ này"} />
      {!!q.data?.khoan.length && <>
        <div style={{ height: 14 }} />
        <BangDemo id="toi-khoan" lenTren={false} tieuDe="Khoản tay (trừ lương / cắt mã / điều chỉnh)" dong={q.data.khoan} khoa={(r) => r.id} max={200}
          cot={[{ k: "loai", l: "Loại", t: "set", v: (r) => LOAI_KHOAN[r.loai] ?? r.loai }, ...(laGs ? [{ k: "id_ktv", l: "KTV", t: "set" } as CotBang<any>] : []),
            { k: "so_tien", l: "Số tiền", t: "num", al: "r", r: (r) => tien(r.so_tien) }, { k: "ghi_chu", l: "Ghi chú", t: "text", v: (r) => r.ghi_chu ?? "" }]} />
      </>}
      <p className="ghichu" style={{ marginTop: 10 }}>Chỉ phiếu “Tính là đã mua” được trừ vào tiền phải mua. Bấm 1 phiếu để báo <b>tiền về sai / thừa</b>;
        đã chuyển tiền mà chưa thấy phiếu: vào <b>Phản ánh</b> › “+ Phản ánh chung” › Tiền về thiếu.</p>
      {bao && ky && <TamPhanAnh nhom="phieu" ky={ky} soCt={bao.so_ct} dong={bao.dong} tieuDe={`Báo sai phiếu ${bao.so_ct}`} onClose={() => setBao(null)}
        tomTat={<>Ngày {ngayDu(bao.ngay_ht)} · số tiền <b>{tien(bao.so_tien)}</b> · {LOAI_TV[bao.loai] ?? bao.loai}{bao.dien_giai ? ` · ${bao.dien_giai}` : ""}</>} />}
    </div>
  );
}

interface PhanAnhRow { id: number; ky: string; id_ktv: string; loai: string; id_ca: string | null; so_ct: string | null; dong: number | null; so_dung: string | null;
  noi_dung: string; trang_thai: string; nguoi_gui: string; gui_thay: number; gui_luc: string; han_tra_loi: string | null; tra_loi: string | null;
  ly_do_tu_choi: string | null; xu_ly_luc: string | null; anh: string | null }
const gioNgan = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 16)}` : "");
const mangAnh = (s: string | null) => { try { const a = JSON.parse(s ?? "[]"); return Array.isArray(a) ? (a as string[]) : []; } catch { return []; } };

/** PHAN ANH CUA TOI (phan 8b): danh sach phan anh trong pham vi + "+ Phan anh chung"; bam 1 dong = luong ngang + Xem chi tiet (nhat ky, anh) */
export function PhanAnhCuaToi() {
  const { ky } = useKy();
  const { pv, laGs, loc, oChon } = usePhamVi();
  const [moi, setMoi] = useState(false);
  const [mo, setMo] = useState<PhanAnhRow | null>(null);
  const q = useQuery({ queryKey: ["toi-pa", ky, loc], queryFn: () => api.get<{ rows: PhanAnhRow[] }>(`/toi/phan-anh?ky=${ky}${loc}`), enabled: !!ky });
  useThanhTren({ tieuDe: "Phản ánh", truoc: oChon }, [oChon, pv.data]);
  const doiTuong = (r: PhanAnhRow) => (r.id_ca ? `Ca ${r.id_ca}` : r.so_ct ? `Phiếu ${r.so_ct}` : "Chung");
  const cot: CotBang<PhanAnhRow>[] = [
    { k: "id", l: "Mã", t: "text", m: "title", v: (r) => `PA-${r.id}` },
    { k: "trang_thai", l: "Trạng thái", t: "set", m: "badge", v: (r) => TT_PA[r.trang_thai]?.[0] ?? r.trang_thai,
      r: (r) => <span className={`badge ${TT_PA[r.trang_thai]?.[1] ?? ""}`}>{TT_PA[r.trang_thai]?.[0] ?? r.trang_thai}</span> },
    { k: "loai", l: "Loại", t: "set", v: (r) => TEN_LOAI_PA[r.loai] ?? r.loai },
    { k: "doi_tuong", l: "Ca / phiếu", t: "text", m: "sub", v: doiTuong },
    ...(laGs ? [{ k: "id_ktv", l: "KTV", t: "set" } as CotBang<PhanAnhRow>] : []),
    { k: "gui_luc", l: "Gửi lúc", t: "date", v: (r) => r.gui_luc.slice(0, 10), r: (r) => gioNgan(r.gui_luc) },
    { k: "han_tra_loi", l: "Hạn trả lời", t: "date", v: (r) => r.han_tra_loi?.slice(0, 10) ?? "", r: (r) => (r.han_tra_loi ? ngayDu(r.han_tra_loi) : "") },
    { k: "tra_loi", l: "Văn phòng trả lời", t: "text", v: (r) => r.tra_loi ?? r.ly_do_tu_choi ?? "", r: (r) => <span className="o-gon" title={r.tra_loi ?? r.ly_do_tu_choi ?? ""}>{r.tra_loi ?? r.ly_do_tu_choi ?? ""}</span> },
  ];
  const luong = (r: PhanAnhRow): MocLuong[] => {
    // moc dang cho: P1 / P2 = Tham dinh (B2), P3 = Duyet (B3), P4 / P5 = xong het; moc Gui luon da qua
    const i = r.trang_thai === "P3" ? 2 : r.trang_thai === "P4" || r.trang_thai === "P5" ? 4 : 1;
    const ten = ["Gửi", "Thẩm định", "Áp dụng", r.trang_thai === "P5" ? "Từ chối" : "Trả lời"];
    return ten.map((l, j) => ({ k: `B${j + 1}`, l, tt: j < i ? "done" : j === i ? "cur" : "",
      ngay: j === 0 ? gioNgan(r.gui_luc) : j === 3 && r.xu_ly_luc ? gioNgan(r.xu_ly_luc) : j === i && r.han_tra_loi ? ngayDu(r.han_tra_loi) : undefined,
      tip: j === 0 ? `Gửi ${gioNgan(r.gui_luc)} · ${r.nguoi_gui}` : j === i && r.han_tra_loi ? `Hạn văn phòng trả lời ${ngayDu(r.han_tra_loi)}` : undefined }));
  };
  return (
    <div className="gd-p">
      <BangDemo id="toi-pa" cot={cot} dong={q.data?.rows ?? []} tieuDe="Phản ánh" khoa={(r) => r.id} soDongTrang={[20, 50, 100]} tenFile={`phan-anh-${ky}`}
        bam={(r) => setMo(r)} trong={q.isLoading ? "Đang tải…" : "Chưa có phản ánh nào trong kỳ này"} />
      <ThanhViec buoc="Phản ánh" moTa="Báo sai trên từng ca (màn Ca) / phiếu thu (màn Phiếu thu), hoặc phản ánh chung: tiền về thiếu, sai trừ lương…"
        chinh={{ label: "＋ Phản ánh chung", onClick: () => setMoi(true) }} />
      {moi && ky && <TamPhanAnh nhom={"chung" as NhomPA} ky={ky} tieuDe={`Phản ánh chung · ${kyNhan(ky)}`} onClose={() => setMoi(false)}
        dsKtv={pv.data?.ktv.map((k) => ({ ma_ktv: k.ma_ktv, ten: k.ten }))} />}
      {mo && <ChiTietPhanAnh r={mo} luong={luong(mo)} doiTuong={doiTuong(mo)} onClose={() => setMo(null)} />}
    </div>
  );
}

function ChiTietPhanAnh({ r, luong, doiTuong, onClose }: { r: PhanAnhRow; luong: MocLuong[]; doiTuong: string; onClose: () => void }) {
  const [ct, setCt] = useState(false);
  // GS tham dinh phan anh cua KTV khu vuc (da chot: GS khu vuc tham dinh) - TDH-059 phan 9
  const { me } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const [ghiTd, setGhiTd] = useState("");
  const gsThamDinh = me?.vai_tro === "GS" && ["P1", "P2"].includes(r.trang_thai);
  const thamDinh = async (ket_luan: "dung" | "sai") => {
    if (!ghiTd.trim()) return toast("Ghi nhận xét thẩm định");
    try { await api.post(`/toi/phan-anh/${r.id}/tham-dinh`, { ket_luan, ghi_chu: ghiTd }); toast(ket_luan === "dung" ? "Đã xác nhận đúng → văn phòng sẽ áp dụng" : "Đã ghi không đúng → từ chối");
      qc.invalidateQueries({ queryKey: ["toi-pa"] }); onClose(); } catch (e) { toast(loiVN(e)); }
  };
  const log = useQuery({ queryKey: ["toi-pa-ct", r.id], queryFn: () => api.get<{ log: { luc: string; nguoi: string; vai_tro: string | null; hanh_dong: string; ghi_chu: string | null }[] }>(`/toi/phan-anh/${r.id}`), enabled: ct });
  const anh = mangAnh(r.anh);
  let so: Record<string, unknown> = {}; try { so = JSON.parse(r.so_dung ?? "{}"); } catch { /* */ }
  return (
    <TamTruot tieuDe={`PA-${r.id} · ${TEN_LOAI_PA[r.loai] ?? r.loai}`} onClose={onClose}
      ft={gsThamDinh ? <div style={{ display: "flex", gap: 8, width: "100%" }}><button className="btn" onClick={onClose}>Đóng</button><span style={{ flex: 1 }} />
        <button className="btn" onClick={() => thamDinh("sai")}>Không đúng</button><button className="btn pri" onClick={() => thamDinh("dung")}>Thẩm định: đúng</button></div> : undefined}>
      <LuongMoc ds={luong} />
      <div style={{ display: "flex", alignItems: "center", margin: "6px 0 10px" }}>
        <span className={`badge ${TT_PA[r.trang_thai]?.[1] ?? ""}`}>{TT_PA[r.trang_thai]?.[0] ?? r.trang_thai}</span><span style={{ flex: 1 }} />
        <button className="lnk" onClick={() => setCt(!ct)}>{ct ? "▴ Thu gọn" : "▾ Xem chi tiết"}</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "6px 14px", fontSize: 14 }}>
        <span className="muted">Đối tượng</span><span>{doiTuong} · KTV {r.id_ktv} · {kyNhan(r.ky)}</span>
        {Object.entries(so).map(([k, v]) => <Fragment key={k}><span className="muted">{k === "dt_lk" ? "DT LK đúng" : k === "so_tien" ? "Số tiền" : k === "tru_luong" ? "Trừ lương đúng" : k === "ngay" ? "Ngày chuyển" : k}</span>
          <span>{typeof v === "number" ? tien(v) : String(v)}</span></Fragment>)}
        <span className="muted">Nội dung</span><span style={{ whiteSpace: "pre-wrap" }}>{r.noi_dung}</span>
        {(r.tra_loi || r.ly_do_tu_choi) && <><span className="muted">Văn phòng trả lời</span><b>{r.tra_loi ?? r.ly_do_tu_choi}</b></>}
      </div>
      {!!anh.length && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        {anh.map((u, i) => <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt={`Ảnh ${i + 1}`} referrerPolicy="no-referrer"
          style={{ width: 84, height: 84, objectFit: "cover", borderRadius: 10, background: "#f5f5f7" }} /></a>)}</div>}
      {gsThamDinh && <label style={{ display: "block", marginTop: 12 }}>Nhận xét thẩm định (GS)<textarea value={ghiTd} onChange={(e) => setGhiTd(e.target.value)}
        placeholder="Vd: Đúng theo phiếu sửa chữa / KTV báo sai, ca có thay bo mạch" style={{ width: "100%" }} /></label>}
      {ct && <div className="ghichu" style={{ marginTop: 12 }}>
        <b>Nhật ký</b>{r.gui_thay ? " · GS gửi thay KTV" : ""}
        {(log.data?.log ?? []).map((l, i) => <div key={i}>{gioNgan(l.luc)} · {l.hanh_dong} · {l.nguoi}{l.vai_tro ? ` (${nhanVaiTro(l.vai_tro)})` : ""}{l.ghi_chu ? ` — ${l.ghi_chu}` : ""}</div>)}
        {log.isLoading && <div>Đang tải…</div>}
      </div>}
    </TamTruot>
  );
}

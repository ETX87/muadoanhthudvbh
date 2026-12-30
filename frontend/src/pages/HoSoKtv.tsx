import { useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { useThanhTren } from "../gd/ThanhTren";
import { MaCaDvbh } from "../components/MoCaDvbh";
import { cauThayDoi, gioNk, nhanVaiTro, type DongNk } from "../components/LichSu";
import { TEN_LOAI_PA, TT_PA } from "../components/PhanAnh";
import { tenMay, type LanDn } from "./DangNhap";
import { kyCong, kyNhan, ngayDu, tien, useKy } from "../lib/ky";
import { useQuyen } from "../lib/quyen";

/**
 * HO SO KTV (30/12/2026, chu he thong "an vao se co danh sach cac ca trong ky, danh sach tien trong ky, bang tom tat cac ky, lich su, cac chi phi"):
 * /ho-so?ids=a|b[&email=][&ky=][&tab=]. Bam 1 ky o bang tom tat = mo nhanh ky do. Chi doc - sua van o man goc (Ca DT co van de, Tien ve, Khoan tay).
 */
interface DongKy { ky: string; trang_thai: string; chot_luc: string | null; id_ktv: string; so_ca: number; du_kt: number; dt_lk: number; can_mua_ca: number; dieu_chinh: number; tong_can_mua: number;
  tien_ve: number; cat_ma: number; da_mua: number; tru_luong: number; no_chot: number; can_dat: number }
interface HoSo { ids: string[]; danh_ba: { ma_ktv: string; ma_misa: string | null; ten: string | null; khu_vuc_ma: string | null; khu_vuc_ten: string | null; dang_lam: number; email: string | null; cap_nhat_luc: string | null }[];
  danh_muc: { id_ktv: string; ten: string | null; nhom: string | null; tinh: string | null; da_nghi: number }[]; ma_kt: { ma_kt: string; id_ktv: string }[]; ky: DongKy[] }
interface Su { k: string; luc: string; loai: string; viec: string; chi_tiet: string; nguoi: string; ky: string | null }
const LOAI_TV: Record<string, string> = { mua: "Mua linh kiện", hoa_don: "Xuất hoá đơn", khong_nv: "Không có mã NV", chua_ma: "Chưa có mã KT", ngoai_nhom: "Ngoài nhóm phải mua", bo_qua: "Bỏ qua" };
const LOAI_KHOAN: Record<string, string> = { tru_luong: "Trừ lương", cat_ma: "Tiền cắt mã", dieu_chinh: "Điều chỉnh" };
const LOAI_MAIL: Record<string, string> = { bao_cao_ky: "Mail Báo cáo kỳ", nhac_dat_hang: "Mail Nhắc đặt hàng", thu: "Mail thử" };
const TT_MAIL: Record<string, string> = { da_gui: "Đã gửi", cho: "Chờ gửi", loi: "Lỗi", huy: "Đã huỷ" };
const TABS = [["ky", "Các kỳ"], ["ca", "Ca"], ["tien", "Tiền về"], ["phi", "Chi phí"], ["ls", "Lịch sử"]] as const;
const tong = (ds: DongKy[], k: keyof DongKy) => ds.reduce((s, x) => s + (Number(x[k]) || 0), 0);
const so = (k: string, l: string, them?: Partial<CotBang<any>>): CotBang<any> => ({ k, l, t: "num", al: "r", r: (r) => tien(r[k]), ...them });

export default function HoSoKtv() {
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const { quanTri } = useQuyen();
  const { ky, daChot } = useKy();
  const ids = sp.get("ids") ?? "", tab = sp.get("tab") ?? "ky", nhieuMa = ids.includes("|");
  const ts = `ids=${encodeURIComponent(ids)}`;
  const dat = (o: Record<string, string>) => { const n = new URLSearchParams(sp); for (const [k, v] of Object.entries(o)) n.set(k, v); setSp(n, { replace: true }); };
  const q = useQuery({ queryKey: ["ho-so", ids], queryFn: () => api.get<HoSo>(`/ho-so?${ts}`), enabled: !!ids });
  const ct = useQuery({ queryKey: ["ho-so-ky", ids, ky], queryFn: () => api.get<{ ca: any[]; tien_ve: any[]; khoan: any[] }>(`/ho-so/ky?${ts}&ky=${ky}`), enabled: !!ids && !!ky && ["ca", "tien", "phi"].includes(tab) });
  const ls = useQuery({ queryKey: ["ho-so-ls", ids], queryFn: () => api.get<{ nhat_ky: DongNk[]; phan_anh: any[]; mail: any[] }>(`/ho-so/lich-su?${ts}`), enabled: !!ids && tab === "ls" });
  const dn = useQuery({ queryKey: ["dang-nhap", sp.get("email") ?? ""], queryFn: () => api.get<{ rows: LanDn[] }>(`/tai-khoan/dang-nhap?email=${encodeURIComponent(sp.get("email") ?? "")}`), enabled: quanTri && !!sp.get("email") && tab === "ls" });
  const d = q.data, lk = d?.danh_ba ?? [], ten = lk[0]?.ten ?? d?.danh_muc[0]?.ten ?? "";
  const email = sp.get("email") ?? lk.find((x) => x.email)?.email ?? "";
  const trongKy = (d?.ky ?? []).filter((x) => x.ky === ky);
  useThanhTren({ tieuDe: ten || ids.replace(/\|/g, ", "), back: () => (window.history.length > 1 ? nav(-1) : nav("/tai-khoan")),
    tabs: TABS.map(([k, l]) => ({ k, l })), tab, onTab: (k: string) => dat({ tab: k }) }, [ten, ids, tab, sp.toString()]);

  const su = useMemo<Su[]>(() => {
    const x = ls.data; if (!x) return [];
    return [
      ...x.nhat_ky.map((r) => ({ k: `n${r.id}`, luc: r.luc, loai: "Sửa đổi trong app", viec: r.hanh_dong, chi_tiet: [r.doi_tuong, cauThayDoi(r), r.ly_do && `Lý do: ${r.ly_do}`].filter(Boolean).join(" · "), nguoi: `${r.nguoi ?? ""}${r.vai_tro ? ` (${nhanVaiTro(r.vai_tro)})` : ""}`, ky: (r as any).ky ?? null })),
      ...x.phan_anh.map((r) => ({ k: `p${r.id}`, luc: r.gui_luc, loai: "Phản ánh", viec: `PA-${r.id} · ${TEN_LOAI_PA[r.loai] ?? r.loai}`, chi_tiet: [TT_PA[r.trang_thai]?.[0], r.id_ca ?? r.so_ct, r.noi_dung, r.tra_loi ?? r.ly_do_tu_choi].filter(Boolean).join(" · "), nguoi: r.nguoi_gui, ky: r.ky })),
      ...x.mail.map((r) => ({ k: `m${r.id}`, luc: r.luc, loai: "Mail", viec: LOAI_MAIL[r.loai] ?? r.loai, chi_tiet: `${TT_MAIL[r.trang_thai] ?? r.trang_thai} · ${r.den} · ${tien(r.so_tien)}`, nguoi: r.tao_boi ?? "", ky: r.ky })),
      ...(dn.data?.rows ?? []).map((r) => ({ k: `d${r.id}`, luc: r.luc, loai: "Đăng nhập", viec: "Đăng nhập", chi_tiet: `${tenMay(r.user_agent)} · ${r.ip ?? ""}`, nguoi: r.email, ky: null })),
    ].sort((a, b) => String(b.luc).localeCompare(String(a.luc)));
  }, [ls.data, dn.data]);

  const cotMa: CotBang<any>[] = nhieuMa ? [{ k: "id_ktv", l: "Mã KTV", t: "set" }] : [];
  const taiCt = ct.isLoading ? "Đang tải…" : ct.isError ? loiVN(ct.error) : "";
  if (!ids) return <div className="gd-p"><div className="empty">Chưa chọn KTV — mở từ Tài khoản › Quản lý tài khoản.</div></div>;
  if (q.isError) return <div className="gd-p"><div className="empty">{loiVN(q.error)}</div></div>;
  return (
    <div className="gd-p">
      <div className="card" style={{ padding: "10px 14px", margin: "0 0 10px", display: "flex", gap: "6px 18px", flexWrap: "wrap", fontSize: 13.5 }}>
        <span><span className="muted">Mã KTV (ID DVBH)</span> <b>{ids.replace(/\|/g, ", ")}</b></span>
        <span><span className="muted">Gmail</span> {email || <span className="badge b-warn">Chưa có</span>}</span>
        <span><span className="muted">Khu vực</span> {lk[0]?.khu_vuc_ma ?? "—"}</span>
        <span><span className="muted">Nhóm</span> {d?.danh_muc[0]?.nhom ?? "—"}</span>
        <span><span className="muted">Mã kế toán</span> {d?.ma_kt.map((x) => x.ma_kt).join(", ") || (d ? <span className="badge b-warn">Chưa có</span> : "…")}</span>
        {!!lk.length && <span className={`badge ${lk.some((x) => x.dang_lam) ? "b-ok" : "b-err"}`}>{lk.some((x) => x.dang_lam) ? "Đang làm" : "Đã nghỉ"}</span>}
        {d && !lk.length && <span className="badge b-warn">Không có trong danh bạ Linh kiện</span>}
      </div>
      <div className="g4" style={{ marginBottom: 10 }}>
        <Kpi l="Còn thiếu kỳ trước" v={q.isLoading ? "…" : tien(tong(trongKy, "du_kt"))} s={ky ? kyNhan(kyCong(ky, -1)) : ""} />
        <Kpi l="Phải mua trong kỳ" v={q.isLoading ? "…" : tien(tong(trongKy, "tong_can_mua"))} s={`${tong(trongKy, "so_ca")} ca · ${tong(trongKy, "dieu_chinh") ? `gồm điều chỉnh ${tien(tong(trongKy, "dieu_chinh"))}` : `DT LK ${tien(tong(trongKy, "dt_lk"))}`}`} onClick={() => dat({ tab: "ca" })} />
        <Kpi l="Đã mua + trừ lương" v={q.isLoading ? "…" : tien(tong(trongKy, "da_mua") + tong(trongKy, "tru_luong"))} s={`Tiền về ${tien(tong(trongKy, "tien_ve"))} · trừ lương ${tien(tong(trongKy, "tru_luong"))}`} onClick={() => dat({ tab: "tien" })} />
        <Kpi l="Cần đặt hàng" v={q.isLoading ? "…" : tien(tong(trongKy, "can_dat"))} cls={tong(trongKy, "can_dat") > 0 ? "red" : "ok"} s={daChot ? "Số đã chốt" : "Tạm tính, kỳ đang mở"} />
      </div>
      {tab === "ky" && <BangDemo<DongKy> id="ho-so-ky" tieuDe="Các kỳ" dong={d?.ky ?? []} khoa={(r) => `${r.ky}|${r.id_ktv}`} bam={(r) => dat({ ky: r.ky, tab: "ca" })} soDongTrang={[20, 50, 100]} tenFile={`cac-ky-${ids.replace(/\|/g, "-")}`}
        anMacDinh={["dt_lk", "can_mua_ca", "tien_ve", "cat_ma", "dieu_chinh"]} trong={q.isLoading ? "Đang tính các kỳ…" : "KTV chưa có số liệu kỳ nào"}
        cot={[{ k: "ky", l: "Kỳ", t: "set", m: "title", v: (r) => kyNhan(r.ky), r: (r) => <b>{kyNhan(r.ky)}{r.ky === ky ? " ●" : ""}</b> }, ...cotMa,
          { k: "trang_thai", l: "Trạng thái", t: "set", m: "badge", v: (r) => (r.trang_thai === "da_chot" ? "Đã chốt" : "Đang mở"), r: (r) => <span className={`badge ${r.trang_thai === "da_chot" ? "b-ok" : "b-warn"}`} title={r.chot_luc ? `Chốt ${gioNk(r.chot_luc)}` : ""}>{r.trang_thai === "da_chot" ? "Đã chốt" : "Đang mở"}</span> },
          so("so_ca", "Số ca"), so("dt_lk", "DT linh kiện"), so("du_kt", "Thiếu kỳ trước"), so("can_mua_ca", "Phải mua theo ca"), so("dieu_chinh", "Điều chỉnh"), so("tong_can_mua", "Phải mua"),
          so("tien_ve", "Tiền về"), so("cat_ma", "Cắt mã"), so("da_mua", "Đã mua"), so("tru_luong", "Trừ lương"), so("no_chot", "Còn thiếu cuối kỳ"),
          so("can_dat", "Cần đặt", { m: "amt", r: (r) => <b style={{ color: r.can_dat > 0 ? "var(--coral-600, #d70015)" : undefined }}>{tien(r.can_dat)}</b> })]}
        chanCot={(rs) => ({ so_ca: tien(tong(rs, "so_ca")), dt_lk: tien(tong(rs, "dt_lk")), can_mua_ca: tien(tong(rs, "can_mua_ca")), dieu_chinh: tien(tong(rs, "dieu_chinh")), tong_can_mua: tien(tong(rs, "tong_can_mua")), tien_ve: tien(tong(rs, "tien_ve")), cat_ma: tien(tong(rs, "cat_ma")), da_mua: tien(tong(rs, "da_mua")), tru_luong: tien(tong(rs, "tru_luong")) })} />}
      {tab === "ky" && <p className="ghichu">Bấm 1 kỳ để mở danh sách ca của kỳ đó; đổi kỳ nhanh ở ô chọn kỳ trên thanh trên. “Còn thiếu cuối kỳ” chuyển sang kỳ sau nên không cộng dồn.</p>}
      {tab === "ca" && <BangDemo<any> id="ho-so-ca" tieuDe="Ca trong kỳ" dong={ct.data?.ca ?? []} khoa={(r) => r.id} soDongTrang={[20, 50, 100, 200]} tenFile={`ca-${ids.replace(/\|/g, "-")}-${ky}`} trong={taiCt || "Không có ca nào trong kỳ"}
        anMacDinh={["huyen", "loai_yeu_cau", "dt_sp"]}
        cot={[{ k: "id", l: "Mã ca", t: "text", m: "title", r: (r) => <MaCaDvbh id={r.id} /> }, ...cotMa, { k: "hoan_thanh", l: "Hoàn thành", t: "date", m: "sub", r: (r) => ngayDu(r.hoan_thanh) }, { k: "tinh", l: "Tỉnh", t: "set" }, { k: "huyen", l: "Huyện", t: "set" },
          { k: "loai_yeu_cau", l: "Loại yêu cầu", t: "set", v: (r) => r.loai_yeu_cau ?? "" }, { k: "mo_ta_loi", l: "Mô tả lỗi", t: "text", v: (r) => r.mo_ta_loi ?? "", r: (r) => <span className="o-gon" title={r.mo_ta_loi ?? ""}>{r.mo_ta_loi ?? ""}</span> },
          so("dt_sp", "DT SP"), so("dt_lk", "DT LK", { r: (r) => <>{tien(r.dt_lk)}{r.sua_tt === "sua" && <span title={`Đã sửa trong app, số DVBH ${tien(r.goc_lk)}`}> ✎</span>}</> }), so("dt_dv", "DT DV"),
          { k: "ly_do", l: "Tính tiền mua", t: "set", m: "badge", v: (r) => r.ly_do || "Phải mua", r: (r) => <span className={`badge ${r.ly_do ? "" : "b-info"}`}>{r.ly_do || "Phải mua"}</span> }, so("can_mua", "Phải mua", { m: "amt" })]}
        chanCot={(rs) => ({ dt_lk: tien(tong(rs, "dt_lk")), dt_dv: tien(tong(rs as any, "dt_dv" as any)), can_mua: tien(tong(rs as any, "can_mua" as any)) })} />}
      {tab === "tien" && <BangDemo<any> id="ho-so-tien" tieuDe="Tiền về trong kỳ" dong={ct.data?.tien_ve ?? []} khoa={(r) => `${r.so_ct}#${r.dong}`} soDongTrang={[20, 50, 100, 200]} tenFile={`tien-ve-${ids.replace(/\|/g, "-")}-${ky}`} trong={taiCt || "Không có phiếu thu nào trong kỳ"}
        cot={[{ k: "so_ct", l: "Số CT", t: "text", m: "title" }, ...cotMa, { k: "ngay_ht", l: "Ngày hạch toán", t: "date", m: "sub" }, so("so_tien", "Số tiền", { m: "amt" }), so("tinh", "Tính là đã mua"),
          { k: "loai", l: "Phân loại", t: "set", m: "badge", v: (r) => LOAI_TV[r.loai] ?? r.loai, r: (r) => <span className={`badge ${r.loai === "mua" ? "b-ok" : ""}`}>{LOAI_TV[r.loai] ?? r.loai}</span> }, { k: "ma_nv", l: "Mã NV", t: "text", v: (r) => r.ma_nv ?? "" },
          { k: "ten_dt", l: "Đối tượng", t: "text", v: (r) => r.ten_dt ?? "" }, { k: "dien_giai", l: "Diễn giải", t: "text", v: (r) => r.dien_giai ?? "", r: (r) => <span className="o-gon" title={r.dien_giai ?? ""}>{r.dien_giai}</span> }]}
        chanCot={(rs) => ({ so_tien: tien(tong(rs as any, "so_tien" as any)), tinh: tien(tong(rs as any, "tinh" as any)) })} />}
      {tab === "phi" && <BangDemo<any> id="ho-so-phi" tieuDe="Chi phí trong kỳ" dong={ct.data?.khoan ?? []} khoa={(r) => r.id} soDongTrang={[20, 50, 100]} tenFile={`chi-phi-${ids.replace(/\|/g, "-")}-${ky}`} trong={taiCt || "Kỳ này không có khoản trừ lương, cắt mã hay điều chỉnh"}
        cot={[{ k: "loai", l: "Loại", t: "set", m: "title", v: (r) => LOAI_KHOAN[r.loai] ?? r.loai }, ...cotMa, so("so_tien", "Số tiền", { m: "amt" }), { k: "ngay", l: "Ngày", t: "date" }, { k: "ghi_chu", l: "Ghi chú", t: "text", m: "sub", v: (r) => r.ghi_chu ?? "" },
          { k: "tao_boi", l: "Người nhập", t: "set", v: (r) => r.tao_boi ?? "" }, { k: "tao_luc", l: "Nhập lúc", t: "date" }]} chanCot={(rs) => ({ so_tien: tien(tong(rs as any, "so_tien" as any)) })} />}
      {tab === "ls" && <BangDemo<Su> id="ho-so-ls" tieuDe="Lịch sử" dong={su} khoa={(r) => r.k} soDongTrang={[20, 50, 100, 200]} tenFile={`lich-su-${ids.replace(/\|/g, "-")}`} trong={ls.isLoading ? "Đang tải…" : ls.isError ? loiVN(ls.error) : "Chưa có lịch sử nào"}
        cot={[{ k: "luc", l: "Lúc", t: "date", m: "sub", r: (r) => (r.luc ? gioNk(r.luc) : "—"), x: (r) => r.luc }, { k: "loai", l: "Nguồn", t: "set", m: "badge", r: (r) => <span className={`badge ${r.loai === "Phản ánh" ? "b-warn" : r.loai === "Mail" ? "b-info" : ""}`}>{r.loai}</span> },
          { k: "viec", l: "Việc", t: "set", m: "title" }, { k: "chi_tiet", l: "Chi tiết", t: "text", m: "meta", r: (r) => <span className="o-gon" title={r.chi_tiet}>{r.chi_tiet}</span> }, { k: "ky", l: "Kỳ", t: "set", v: (r) => (r.ky ? kyNhan(r.ky) : "") }, { k: "nguoi", l: "Người", t: "text" }]} />}
    </div>
  );
}

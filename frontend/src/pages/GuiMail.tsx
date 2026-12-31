import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { taiExcelCanMua } from "../lib/excelCanMua";
import { kyNhan, tien, useKy } from "../lib/ky";

/**
 * GUI MAIL CHO KTV / CTV / TRAM (2026-12-20, chu he thong: "them tinh nang gui mail cho nhan vien (tham khao app tinh luong)").
 * 2 loai: Bao cao ky (sau chot) · Nhac can dat hang (giua ky). Email keo tu app Linh kien. Gmail API (Quan tri ket noi hop thu).
 * Mac dinh CHE DO THU (khong gui that) - backend MAIL_CHE_DO.
 */
/** khop SO_THEO_DOI o backend lib/theoDoi.ts */
const TEN_SO = { tien_ve: "Tiền về", tru_luong: "Trừ lương", can_mua_ca: "Ca CRM", cat_ma: "Cắt mã", dieu_chinh: "Điều chỉnh", du_kt: "Nợ kỳ trước" };
interface NguoiNhan { id_ktv: string; ten: string | null; email: string | null; email_hop_le: boolean; so_ca: number; phat_sinh: boolean; tong_can_mua: number; da_mua: number; no_chot: number;
  can_dat: number;
  /** Can dat - so trong mail da gui gan nhat; null = chua gui lan nao */ lech: number | null;
  /** lan so cua KTV doi gan nhat + doi cai gi [truoc, sau] */ doi: { luc: string | null; gi: Partial<Record<keyof typeof TEN_SO, [number, number]>> } | null;
  mail: { trang_thai: string; id: number; gui_luc: string | null; so_lan_gui: number; dang_cho: boolean; ngay_gui: string[] } | null }
/** khop kiemTruocGui o backend routes/mail.ts */
interface Kiem { tru_luong: { so: number; tien: number }; dieu_chinh: { so: number; tien: number }; sua_dt: number }
interface ThuMail { id: number; dot: string; ky: string; loai: string; id_ktv: string | null; den: string; ten: string | null; tieu_de: string; so_tien: number | null;
  hen_gio: string; trang_thai: string; so_lan: number; loi: string | null; gui_luc: string | null; che_do: string | null; tao_boi: string; tao_luc: string; so_dinh_kem: number }
interface TrangThai { ket_noi: { email: string; ket_noi_boi: string; ket_noi_luc: string } | null; che_do: "that" | "thu"; loai: Record<string, string>;
  danh_ba: { n: number; co_email: number; luc: string | null } }
/** 1 dot gui (1 lan bam "Gui mail…") - GET /mail/dot. kg_* = so nguoi KHONG gui theo ly do; khong_gui = ten (chi tu v0.017) */
interface DotGui { dot: string; /** ly do gui (noi bo) */ tieu_de: string | null; loai: string; tao_luc: string; tao_boi: string; hen_gio: string; so_thu: number; da_gui: number; cho: number; loi: number; huy: number; tien: number;
  gui_tu: string | null; gui_den: string | null; la_thu: number; pham_vi: string | null; kg_da_nhan: number; kg_dang_cho: number; kg_khong_doi: number; kg_thieu_email: number;
  khong_gui: { khong_doi?: string[]; da_nhan: string[]; dang_cho: string[]; thieu_email: string[] } | null }
const SO_LAN_TOI_DA = 3;   // khop SO_LAN_TOI_DA o backend lib/gmail.ts
const kgTong = (d: DotGui) => d.kg_da_nhan + d.kg_dang_cho + d.kg_khong_doi + d.kg_thieu_email;
const ttDot = (d: DotGui): [string, string] => (d.cho ? [d.da_gui || d.loi || d.hen_gio <= d.tao_luc ? "Đang gửi" : "Hẹn giờ", "b-warn"] : d.loi ? ["Có lỗi", "b-err"] : d.da_gui ? ["Gửi xong", "b-ok"] : ["Đã huỷ", ""]);
type Tab = "bao_cao_ky" | "nhac_dat_hang" | "bao_cao_gui" | "hang_doi";
/** duong dan /gui-mail/<nhanh> (menu nhanh ben trai) <-> man */
const NHANH: Record<string, Tab> = { "bao-cao-ky": "bao_cao_ky", "nhac-dat-hang": "nhac_dat_hang", "bao-cao-gui": "bao_cao_gui", "hang-doi": "hang_doi" };
const TEN_TAB: Record<Tab, string> = { bao_cao_ky: "Báo cáo kỳ", nhac_dat_hang: "Nhắc đặt hàng", bao_cao_gui: "Báo cáo gửi", hang_doi: "Hàng đợi mail" };
/** 4 pham vi gui (chu he thong 2026-12-20) - khop PHAM_VI o backend routes/mail.ts */
type PhamVi = "tat_ca" | "can_dat" | "phat_sinh" | "chon";
const PV_NHAN: Record<PhamVi, [string, string]> = {
  tat_ca: ["Gửi tất cả", "Mọi người trong danh sách, kể cả người đã mua đủ"],
  can_dat: ["Chỉ người còn cần đặt > 0", "Tiền cần đặt hàng dương"],
  phat_sinh: ["Người có phát sinh trong kỳ", "Có ca doanh thu hoặc tiền về (phiếu thu / cắt mã) trong kỳ"],
  chon: ["Chỉ người đang tick chọn", "Theo các dòng đã tick trong bảng"],
};
const trongPv = (r: NguoiNhan, pv: PhamVi, chon: Set<string | number>) =>
  pv === "can_dat" ? r.can_dat > 0 : pv === "phat_sinh" ? r.phat_sinh : pv === "chon" ? chon.has(r.id_ktv) : true;
const TT_MAIL: Record<string, [string, string]> = { cho: ["Chờ gửi", "b-warn"], da_gui: ["Đã gửi", "b-ok"], loi: ["Lỗi", "b-err"], huy: ["Đã huỷ", ""] };
const KET_NOI: Record<string, string> = { ok: "Đã kết nối hộp thư gửi.", loi_state: "Kết nối lỗi (phiên hết hạn) — bấm lại.", loi_token: "Google từ chối cấp quyền.",
  thieu_refresh: "Google không trả quyền dài hạn — gỡ quyền app ở tài khoản Google rồi kết nối lại.", thieu_quyen_gui: "Chưa tick quyền gửi mail ở màn Google.", loi_email: "Không đọc được địa chỉ hộp thư." };
const noiDungDoi = (r: NguoiNhan) => (Object.keys(TEN_SO) as (keyof typeof TEN_SO)[]).filter((k) => r.doi?.gi[k]).map((k) => TEN_SO[k]);
const gioNgan = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 16)}` : "");

/** /gui-mail (khong nhanh, vd quay ve tu Google) -> mo nhanh hop voi ky: da chot = Bao cao ky, dang mo = Nhac dat hang */
export default function GuiMail() {
  const { nhanh } = useParams();
  const { search } = useLocation();
  const { daChot, tai } = useKy();
  const tab = NHANH[nhanh ?? ""];
  if (!tab) return tai ? null : <Navigate to={`/gui-mail/${daChot ? "bao-cao-ky" : "nhac-dat-hang"}${search}`} replace />;
  return <ManGuiMail key={tab} tab={tab} />;
}
function ManGuiMail({ tab }: { tab: Tab }) {
  const { ky } = useKy();
  const nav = useNavigate();
  const { search } = useLocation();
  const setTab = (t: Tab) => nav(`/gui-mail/${Object.keys(NHANH).find((k) => NHANH[k] === t)}${search}`);
  const { nhap, quanTri } = useQuyen();
  const toast = useToast();
  const qc = useQueryClient();
  const [sp, setSp] = useSearchParams();
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [xem, setXem] = useState<{ src: string; tieu: string; /** API danh sach file kem (+ ?tep= / &tep= de tai) */ tep: string } | null>(null);
  const [xacNhan, setXacNhan] = useState(false);
  const [dang, setDang] = useState(false);
  useEffect(() => { setChon(new Set()); }, [ky]);
  useEffect(() => {   // ket qua quay ve tu Google (?ket_noi=...)
    const k = sp.get("ket_noi");
    if (k) { toast(KET_NOI[k] ?? k); const n = new URLSearchParams(sp); n.delete("ket_noi"); setSp(n, { replace: true }); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const tt = useQuery({ queryKey: ["gmail-tt"], queryFn: () => api.get<TrangThai>("/gmail/trang-thai") });
  const loai = tab === "hang_doi" || tab === "bao_cao_gui" ? null : tab;
  const [moDot, setMoDot] = useState<string | null>(null);
  const dg = useQuery({ queryKey: ["mail-dot", ky], queryFn: () => api.get<{ rows: DotGui[] }>(`/mail/dot?ky=${ky}`), enabled: !!ky && tab === "bao_cao_gui",
    refetchInterval: (q) => ((q.state.data?.rows ?? []).some((x) => x.cho) ? 15000 : false) });
  const nn = useQuery({ queryKey: ["mail-nguoi", ky, loai], queryFn: () => api.get<{ chan: string | null; kiem: Kiem; rows: NguoiNhan[] }>(`/mail/nguoi-nhan?ky=${ky}&loai=${loai}`), enabled: !!ky && !!loai });
  const hd = useQuery({ queryKey: ["mail-hang-doi", ky], queryFn: () => api.get<{ rows: ThuMail[] }>(`/mail?ky=${ky}`), enabled: !!ky,
    refetchInterval: (q) => ((q.state.data?.rows ?? []).some((x) => x.trang_thai === "cho") ? 15000 : false) });
  const demHd = useMemo(() => { const d: Record<string, number> = {}; for (const x of hd.data?.rows ?? []) d[x.trang_thai] = (d[x.trang_thai] ?? 0) + 1; return d; }, [hd.data]);
  useThanhTren({ tieuDe: TEN_TAB[tab] }, [tab]);

  const lamMoi = () => { qc.invalidateQueries({ queryKey: ["mail-nguoi"] }); qc.invalidateQueries({ queryKey: ["mail-hang-doi"] }); qc.invalidateQueries({ queryKey: ["mail-dot"] }); qc.invalidateQueries({ queryKey: ["gmail-tt"] }); };
  const t = tt.data;
  const rows = nn.data?.rows ?? [];
  const ids = [...chon].map(String);
  const conGui = (ids.length ? rows.filter((r) => chon.has(r.id_ktv)) : rows).filter((r) => r.email_hop_le);
  const chuaGui = conGui.filter((r) => !r.mail?.so_lan_gui && !r.mail?.dang_cho);

  const keoEmail = async () => {
    try { const r = await api.post<{ so_ktv: number; co_email: number }>("/nhac-nho/dong-bo-linh-kien"); toast(`Đã kéo ${r.so_ktv} KTV từ app Linh kiện · ${r.co_email} người có email`); lamMoi(); }
    catch (e) { toast(loiVN(e)); }
  };
  const guiThu = async () => {
    try { const r = await api.post<{ gui: number; che_do: string; bo_qua: string | null }>("/mail/gui-thu");
      toast(r.bo_qua ? `Chưa gửi được: ${r.bo_qua}` : r.che_do === "that" ? "Đã gửi mail thử tới hộp thư của bạn" : "Chế độ thử: đã ghi vào hàng đợi, KHÔNG gửi thật"); lamMoi(); }
    catch (e) { toast(loiVN(e)); }
  };
  const lenLich = async (pv: PhamVi, henGio: string, guiLai: boolean, dinhKem: boolean, boKhongDoi: boolean, tieuDe: string) => {
    setDang(true);
    try {
      const r = await api.post<{ so_thu: number; thieu_email: number; bo_qua_da_gui: number; bo_qua_dang_cho: number; bo_qua_khong_doi: number; che_do: string }>("/mail/len-lich",
        { ky, loai, pham_vi: pv, ids: pv === "chon" ? ids : undefined, hen_gio: henGio || null, gui_lai: guiLai, dinh_kem: dinhKem, bo_khong_doi: boKhongDoi, tieu_de_dot: tieuDe });
      toast(`Đã xếp ${r.so_thu} mail${henGio ? ` hẹn ${henGio.replace("T", " ")}` : ""}` + (r.thieu_email ? ` · ${r.thieu_email} người thiếu email` : "") +
        (r.bo_qua_da_gui ? ` · KHÔNG gửi ${r.bo_qua_da_gui} người đã nhận trước đó` : "") + (r.bo_qua_dang_cho ? ` · ${r.bo_qua_dang_cho} người đang có mail chờ` : "") + (r.bo_qua_khong_doi ? ` · bỏ ${r.bo_qua_khong_doi} người không đổi số` : "") + (r.che_do === "thu" ? " · CHẾ ĐỘ THỬ (không gửi thật)" : ""));
      setXacNhan(false); setChon(new Set()); setTab("bao_cao_gui"); lamMoi();
    } catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  const thaoTacHd = async (duong: "huy" | "gui-lai", ds: number[]) => {
    if (!ds.length) return toast(duong === "huy" ? "Chỉ huỷ được mail chờ gửi / lỗi" : "Chỉ gửi lại được mail lỗi / đã huỷ");
    try { const r = await api.post<{ so_thu: number }>(`/mail/${duong}`, { ids: ds }); toast(`${duong === "huy" ? "Đã huỷ" : "Đã xếp gửi lại"} ${r.so_thu} mail`); setChon(new Set()); lamMoi(); }
    catch (e) { toast(loiVN(e)); }
  };

  // cac ngay da co gui mail loai nay trong ky (moi nhat truoc) -> loc cot Mail theo TUNG ngay (chu he thong 28/12/2026: gui 21/12 ma chua gui 28/12 phai loc ra duoc)
  const ngayGui = [...new Set(rows.flatMap((r) => r.mail?.ngay_gui ?? []))].sort().reverse();
  const nn2 = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
  const nhanMail = (r: NguoiNhan) => [...ngayGui.map((d) => (r.mail?.ngay_gui.includes(d) ? `Đã gửi ${nn2(d)}` : `Chưa gửi ${nn2(d)}`)),
    ...(r.mail?.so_lan_gui ? [] : ["Chưa gửi lần nào trong kỳ"]), ...(r.mail?.dang_cho ? ["Chờ gửi"] : []), ...(r.mail?.trang_thai === "loi" ? ["Lỗi"] : [])];
  const cotNguoi: CotBang<NguoiNhan>[] = [
    { k: "id_ktv", l: "ID KTV", t: "text", m: "title" },
    { k: "ten", l: "Tên", t: "text", m: "sub", v: (r) => r.ten ?? "" },
    { k: "can_dat", l: "Cần đặt", t: "num", al: "r", m: "amt", r: (r) => <b>{tien(r.can_dat)}</b> },
    { k: "lech", l: "Đổi so với mail trước", t: "set", v: (r) => (r.lech === null ? "Chưa gửi lần nào" : r.lech > 0 ? "Tăng" : r.lech < 0 ? "Giảm" : "Không đổi"), x: (r) => r.lech,
      r: (r) => (r.lech === null ? <span className="muted">Chưa gửi</span> : r.lech === 0 ? <span className="muted">Không đổi</span>
        : <b style={{ color: r.lech > 0 ? "var(--coral-600, #d70015)" : "var(--teal-600, #1d8a3c)" }} title={`Cần đặt trong mail trước: ${tien(r.can_dat - r.lech)} → nay ${tien(r.can_dat)}`}>{r.lech > 0 ? "▲ +" : "▼ "}{tien(r.lech)}</b>) },
    { k: "doi_luc", l: "Cập nhật gần nhất", t: "date", v: (r) => r.doi?.luc?.slice(0, 10) ?? "", x: (r) => (r.doi?.luc ? `${r.doi.luc} ${noiDungDoi(r).join(", ")}`.trim() : ""),
      r: (r) => { if (!r.doi?.luc) return <span className="muted" title="Chưa có thay đổi từ khi app bắt đầu theo dõi">—</span>;
        const moi = !!r.mail?.gui_luc && r.doi.luc > r.mail.gui_luc, nd = noiDungDoi(r);
        return <span title={(moi ? "Đổi SAU lần gửi mail gần nhất\n" : "") + Object.entries(r.doi.gi).map(([k, x]) => `${TEN_SO[k as keyof typeof TEN_SO]}: ${tien(x![0])} → ${tien(x![1])}`).join("\n")}
          style={moi ? { color: "var(--amber-700, #9c4f00)", fontWeight: 650 } : undefined}>{gioNgan(r.doi.luc)}{nd.length ? ` · ${nd.join(", ")}` : ""}</span>; } },
    { k: "doi_gi", l: "Nội dung cập nhật", t: "set", v: (r) => (r.doi?.luc ? noiDungDoi(r) : []) },
    { k: "tt_mail", l: "Mail", t: "set", m: "badge", v: nhanMail,
      r: (r) => {
        const m = r.mail;
        if (!m) return <span className="badge">Chưa gửi</span>;
        if (m.trang_thai !== "da_gui") return <span className={`badge ${TT_MAIL[m.trang_thai]?.[1] ?? ""}`}>{TT_MAIL[m.trang_thai]?.[0] ?? m.trang_thai}</span>;
        const moi = m.ngay_gui.includes(ngayGui[0]);   // xanh = co trong ngay gui gan nhat; cam = chi nhan dot truoc
        return <span className={`badge ${moi ? "b-ok" : "b-warn"}`} title={`Các ngày đã gửi: ${m.ngay_gui.map(nn2).join(", ")}`}>{moi ? "" : `Chưa gửi ${nn2(ngayGui[0])} · `}{moi ? "Đã gửi" : "đã gửi"} {gioNgan(m.gui_luc)}{m.so_lan_gui > 1 ? ` · ${m.so_lan_gui} lần` : ""}</span>;
      } },
    { k: "email", l: "Email", t: "text", v: (r) => (r.email_hop_le ? r.email ?? "" : `Thiếu email ${r.email ?? ""}`.trim()), r: (r) => (r.email_hop_le ? r.email : <span className="badge b-err">Thiếu email</span>) },
    { k: "gui_cuoi", l: "Gửi lần cuối", t: "date", v: (r) => r.mail?.gui_luc?.slice(0, 10) ?? "", x: (r) => r.mail?.gui_luc ?? "", r: (r) => gioNgan(r.mail?.gui_luc) },
    { k: "so_ca", l: "Số ca", t: "num", al: "r" },
    { k: "tong_can_mua", l: "Tổng phải mua", t: "num", al: "r", r: (r) => tien(r.tong_can_mua) },
    { k: "da_mua", l: "Đã mua", t: "num", al: "r", r: (r) => tien(r.da_mua) },
    { k: "no_chot", l: "Còn thiếu", t: "num", al: "r", r: (r) => tien(r.no_chot) },
  ];
  const cotHd: CotBang<ThuMail>[] = [
    { k: "tao_luc", l: "Tạo lúc", t: "date", v: (r) => r.tao_luc.slice(0, 10), r: (r) => gioNgan(r.tao_luc) },
    { k: "loai", l: "Loại", t: "set", v: (r) => t?.loai?.[r.loai] ?? r.loai },
    { k: "id_ktv", l: "ID KTV", t: "text", m: "title", v: (r) => r.id_ktv ?? "" },
    { k: "den", l: "Gửi tới", t: "text", m: "sub" },
    { k: "tieu_de", l: "Tiêu đề", t: "text", r: (r) => <span className="o-gon" title={r.tieu_de}>{r.tieu_de}</span> },
    { k: "so_tien", l: "Cần đặt", t: "num", al: "r", r: (r) => (r.so_tien == null ? "" : tien(r.so_tien)) },
    { k: "hen_gio", l: "Hẹn gửi", t: "date", v: (r) => r.hen_gio.slice(0, 10), r: (r) => gioNgan(r.hen_gio) },
    { k: "trang_thai", l: "Trạng thái", t: "set", m: "badge", v: (r) => TT_MAIL[r.trang_thai]?.[0] ?? r.trang_thai,
      r: (r) => <span className={`badge ${TT_MAIL[r.trang_thai]?.[1] ?? ""}`}>{TT_MAIL[r.trang_thai]?.[0] ?? r.trang_thai}</span> },
    { k: "che_do", l: "Chế độ", t: "set", v: (r) => (r.che_do === "that" ? "Thật" : r.che_do === "thu" ? "Thử" : "") },
    { k: "gui_luc", l: "Gửi lúc", t: "date", v: (r) => r.gui_luc?.slice(0, 10) ?? "", r: (r) => gioNgan(r.gui_luc) },
    { k: "loi", l: "Lỗi", t: "text", v: (r) => r.loi ?? "", r: (r) => <span className="o-gon" title={r.loi ?? ""}>{r.loi ?? ""}</span> },
    { k: "tao_boi", l: "Người tạo", t: "set" },
  ];
  const cotDot: CotBang<DotGui>[] = [
    { k: "tao_luc", l: "Đợt gửi", t: "date", m: "title", v: (r) => r.tao_luc.slice(0, 10), x: (r) => r.tao_luc, r: (r) => <b>{gioNgan(r.tao_luc)}</b> },
    { k: "tieu_de", l: "Tiêu đề / lý do", t: "text", m: "sub", v: (r) => r.tieu_de ?? "", r: (r) => (r.tieu_de ? <span className="o-gon" title={r.tieu_de}>{r.tieu_de}</span> : <span className="muted">Chưa đặt</span>) },
    { k: "tt", l: "Kết quả", t: "set", m: "badge", v: (r) => ttDot(r)[0], r: (r) => <span className={`badge ${ttDot(r)[1]}`}>{ttDot(r)[0]}{r.la_thu ? " · thử" : ""}</span> },
    { k: "so_thu", l: "Số mail", t: "num", al: "r" },
    { k: "da_gui", l: "Thành công", t: "num", al: "r", m: "amt", r: (r) => <b style={{ color: "var(--teal-600, #1d8a3c)" }}>{r.da_gui}</b> },
    { k: "loi", l: "Lỗi", t: "num", al: "r", r: (r) => (r.loi ? <b style={{ color: "var(--red, #ff3b30)" }}>{r.loi}</b> : 0) },
    { k: "cho", l: "Chờ gửi", t: "num", al: "r" },
    { k: "huy", l: "Đã huỷ", t: "num", al: "r" },
    { k: "kg", l: "Không gửi", t: "num", al: "r", v: kgTong, r: (r) => <span title={`Đã nhận trước đó ${r.kg_da_nhan} · đang có mail chờ ${r.kg_dang_cho} · không đổi số ${r.kg_khong_doi} · thiếu email ${r.kg_thieu_email}`}>{kgTong(r)}</span> },
    { k: "loai", l: "Loại", t: "set", v: (r) => t?.loai?.[r.loai] ?? r.loai },
    { k: "tien", l: "Tổng cần đặt", t: "num", al: "r", r: (r) => tien(r.tien) },
    { k: "pham_vi", l: "Phạm vi", t: "set", v: (r) => PV_NHAN[r.pham_vi as PhamVi]?.[0] ?? "" },
    { k: "gui_den", l: "Gửi xong lúc", t: "date", v: (r) => r.gui_den?.slice(0, 10) ?? "", x: (r) => r.gui_den ?? "", r: (r) => gioNgan(r.gui_den) },
    { k: "tao_boi", l: "Người gửi", t: "set" },
  ];
  const hdRows = hd.data?.rows ?? [];
  const chonHd = hdRows.filter((x) => chon.has(x.id));

  return (
    <div className="gd-p">
      <div className="g4" style={{ marginBottom: 12 }}>
        <Kpi l="Hộp thư gửi" v={t?.ket_noi ? t.ket_noi.email : "Chưa kết nối"} cls={t?.ket_noi ? "ok" : "cam"}
          s={t?.ket_noi ? `${t.ket_noi.ket_noi_boi} · ${gioNgan(t.ket_noi.ket_noi_luc)}` : quanTri ? "Bấm để kết nối Gmail" : "Nhờ Quản trị kết nối"}
          onClick={quanTri ? () => { location.href = "/api/gmail/ket-noi"; } : undefined} />
        <Kpi l="Chế độ gửi" v={t?.che_do === "that" ? "GỬI THẬT" : "Thử"} cls={t?.che_do === "that" ? "red" : ""} s={t?.che_do === "that" ? "Mail đến hộp thư nhân viên" : "Chỉ ghi hàng đợi, không gửi"} />
        <Kpi l="Email trong danh bạ" v={t?.danh_ba ? `${t.danh_ba.co_email ?? 0} / ${t.danh_ba.n ?? 0}` : "—"} s={quanTri ? `Kéo từ app Linh kiện${t?.danh_ba?.luc ? ` · ${gioNgan(t.danh_ba.luc)}` : ""} — bấm để kéo lại` : "Kéo từ app Linh kiện"}
          onClick={quanTri ? keoEmail : undefined} />
        <Kpi l={`Mail ${ky ? kyNhan(ky) : ""}`} v={`${demHd.da_gui ?? 0} đã gửi`} cls={demHd.loi ? "red" : ""} s={`${demHd.cho ?? 0} chờ · ${demHd.loi ?? 0} lỗi`} onClick={() => setTab("hang_doi")} />
      </div>

      {loai && <>
        {nn.data?.chan && <div className="ghichu" style={{ marginBottom: 10 }}><b>Không gửi được loại này:</b> {nn.data.chan}</div>}
        {nn.data && !nn.data.chan && ky && <NhacTruocGui kiem={nn.data.kiem} ky={ky} />}
        <BangDemo id={`mail-${loai}`} cot={cotNguoi} dong={rows} tieuDe={loai === "bao_cao_ky" ? "Người nhận báo cáo kỳ" : "Tất cả KTV trong kỳ"} khoa={(r) => r.id_ktv}
          chon={nhap ? chon : undefined} onChon={nhap ? setChon : undefined} anMacDinh={["doi_gi", "gui_cuoi"]} soDongTrang={[20, 50, 100, 200]} tenFile={`nguoi-nhan-mail-${loai}-${ky}`}
          xuatRieng={async (rs) => { const n = await taiExcelCanMua(ky!, "", rs.map((r) => r.id_ktv)); return `Đã tải Excel 3 sheet: ${n.ktv} KTV · ${n.ca} ca có doanh thu · ${n.tien_ve} dòng tiền về`; }}
          bam={(r) => setXem({ src: `/api/mail/xem-mau?ky=${ky}&loai=${loai}&id=${encodeURIComponent(r.id_ktv)}`, tieu: `Xem trước mail · ${r.id_ktv}`, tep: `/mail/xem-dinh-kem?ky=${ky}&loai=${loai}&id=${encodeURIComponent(r.id_ktv)}` })}
          chanCot={(rs) => ({ can_dat: tien(rs.reduce((s, x) => s + x.can_dat, 0)) })}
          trong={nn.isLoading ? "Đang tải…" : "Không có KTV nào có số liệu trong kỳ"} />
        <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} người` : "Gửi mail"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
          moTa={nn.data?.chan ?? `${conGui.length} người có email${ids.length ? " (đã tick)" : ""} · ${conGui.filter((r) => r.can_dat > 0).length} còn cần đặt · ${chuaGui.length} chưa gửi lần nào trong kỳ · bấm 1 dòng để xem trước mail`}
          chinh={nhap && !nn.data?.chan ? { label: "Gửi mail…", onClick: () => (rows.some((r) => r.email_hop_le) ? setXacNhan(true) : toast("Không có ai có email để gửi")) } : null}
          phu={[
            { label: "Gửi thử cho tôi", onClick: guiThu },
            ...(chon.size ? [{ label: "Bỏ chọn", onClick: () => setChon(new Set()) }] : []),
          ]} />
      </>}

      {tab === "bao_cao_gui" && <>
        <BangDemo id="mail-dot" cot={cotDot} dong={dg.data?.rows ?? []} tieuDe="Báo cáo từng đợt gửi" khoa={(r) => r.dot} soDongTrang={[20, 50, 100]} tenFile={`bao-cao-dot-gui-mail-${ky}`}
          bam={(r) => setMoDot(r.dot)}
          chanCot={(rs) => ({ so_thu: rs.reduce((s, x) => s + x.so_thu, 0), da_gui: rs.reduce((s, x) => s + x.da_gui, 0), loi: rs.reduce((s, x) => s + x.loi, 0), cho: rs.reduce((s, x) => s + x.cho, 0), huy: rs.reduce((s, x) => s + x.huy, 0) })}
          trong={dg.isLoading ? "Đang tải…" : dg.isError ? loiVN(dg.error) : "Chưa có đợt gửi nào trong kỳ"} />
        <ThanhViec buoc="Báo cáo gửi" vaiTro={<VaiTroToi />} moTa="Bấm 1 đợt để đặt / sửa tiêu đề và xem từng người: gửi thành công, lỗi (kèm lý do), đang chờ, không gửi" />
      </>}

      {tab === "hang_doi" && <>
        <BangDemo id="mail-hang-doi" cot={cotHd} dong={hdRows} tieuDe="Hàng đợi mail" khoa={(r) => r.id} chon={nhap ? chon : undefined} onChon={nhap ? setChon : undefined}
          soDongTrang={[20, 50, 100, 200]} tenFile={`hang-doi-mail-${ky}`} anMacDinh={["tao_boi", "che_do"]}
          bam={(r) => setXem({ src: `/api/mail/${r.id}/xem`, tieu: r.tieu_de, tep: `/mail/${r.id}/dinh-kem` })} trong={hd.isLoading ? "Đang tải…" : "Chưa có mail nào trong kỳ"} />
        <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} mail` : "Hàng đợi"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
          moTa="Mail chờ gửi được gửi tự động mỗi phút · lỗi tự thử lại tối đa 3 lần"
          chinh={nhap && chon.size ? { label: `Gửi lại (${chonHd.filter((x) => x.trang_thai === "loi" || x.trang_thai === "huy").length})`,
            onClick: () => thaoTacHd("gui-lai", chonHd.filter((x) => x.trang_thai === "loi" || x.trang_thai === "huy").map((x) => x.id)) } : null}
          phu={nhap ? [
            ...(chon.size ? [{ label: "Huỷ mail chờ", nguyHiem: true, onClick: () => thaoTacHd("huy", chonHd.filter((x) => x.trang_thai === "cho" || x.trang_thai === "loi").map((x) => x.id)) },
              { label: "Bỏ chọn", onClick: () => setChon(new Set()) }] : []),
            { label: "Gửi ngay mail đến hạn", onClick: async () => { try { const r = await api.post<{ gui: number; loi: number }>("/mail/xu-ly-ngay"); toast(`Đã xử lý: ${r.gui} gửi · ${r.loi} lỗi`); lamMoi(); } catch (e) { toast(loiVN(e)); } } },
          ] : []} />
      </>}

      {moDot && (dg.data?.rows ?? []).filter((x) => x.dot === moDot).map((x) => <ChiTietDot key={x.dot} d={x} loai={t?.loai?.[x.loai] ?? x.loai} nhap={nhap} onClose={() => setMoDot(null)}
        onXem={(r) => setXem({ src: `/api/mail/${r.id}/xem`, tieu: r.tieu_de, tep: `/mail/${r.id}/dinh-kem` })} onGuiLai={(ds) => thaoTacHd("gui-lai", ds)} />)}
      {xem && <XemMail src={xem.src} tieu={xem.tieu} tep={xem.tep} onClose={() => setXem(null)} />}
      {xacNhan && loai && <XacNhanGui kiem={nn.data?.kiem} ky={ky ?? ""} nhac={loai === "nhac_dat_hang"} loai={t?.loai?.[loai] ?? loai} rows={rows} chon={chon} cheDo={t?.che_do ?? "thu"}
        coHopThu={!!t?.ket_noi} dang={dang} onClose={() => setXacNhan(false)} onOk={lenLich} />}
    </div>
  );
}

interface DongDot { tep: number; khoa: string; id_ktv: string; ten: string; den: string; kq: string; cls: string; ly_do: string; so_tien: number | null; gui_luc: string | null; so_lan: number; thu: ThuMail | null }
const LY_DO_MAU = ["Nhắc đặt hàng định kỳ", "Cập nhật tiền trừ lương", "Cập nhật tiền về", "Gửi bù người chưa nhận", "Sửa số liệu / đính chính"];
/** O tieu de / ly do luot gui + goi y bam nhanh (bam = dien, sua tiep duoc) */
function ONhapTieuDe({ v, dat }: { v: string; dat: (s: string) => void }) {
  return (
    <div className="form-luoi" style={{ marginBottom: 12 }}>
      <label style={{ gridColumn: "1 / -1" }}>Tiêu đề / lý do gửi lượt này (nội bộ, không hiện trong mail)
        <input value={v} maxLength={200} onChange={(e) => dat(e.target.value)} placeholder="Vd: Gửi lại sau khi nhập trừ lương nợ kỳ 11" /></label>
      <div style={{ gridColumn: "1 / -1", display: "flex", gap: 6, flexWrap: "wrap" }}>{LY_DO_MAU.map((x) => <button key={x} type="button" className="btn sm" onClick={() => dat(x)}>{x}</button>)}</div>
    </div>
  );
}
function TieuDeDot({ d, nhap }: { d: DotGui; nhap: boolean }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [sua, setSua] = useState(false);
  const [v, setV] = useState(d.tieu_de ?? "");
  const [dang, setDang] = useState(false);
  const luu = async () => {
    setDang(true);
    try { await api.put(`/mail/dot/${encodeURIComponent(d.dot)}`, { tieu_de: v }); await qc.invalidateQueries({ queryKey: ["mail-dot"] }); toast("Đã lưu tiêu đề lượt gửi"); setSua(false); }
    catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  if (sua) return <div><ONhapTieuDe v={v} dat={setV} /><div style={{ display: "flex", gap: 8, marginBottom: 12 }}><button className="btn sm pri" disabled={dang} onClick={luu}>{dang ? "Đang lưu…" : "Lưu tiêu đề"}</button><button className="btn sm" onClick={() => setSua(false)}>Huỷ</button></div></div>;
  return <div style={{ display: "flex", gap: 10, alignItems: "baseline", marginBottom: 10, fontSize: 14.5 }}><span><span className="muted">Lý do gửi: </span>{d.tieu_de ? <b>{d.tieu_de}</b> : <span className="muted">chưa đặt</span>}</span>
    {nhap && <button className="lnk" onClick={() => { setV(d.tieu_de ?? ""); setSua(true); }}>{d.tieu_de ? "Sửa" : "＋ Đặt tiêu đề"}</button>}</div>;
}
/** Chi tiet 1 dot: the so (bam de loc) + bang tung nguoi, gom ca nguoi KHONG gui */
function ChiTietDot({ d, loai, nhap, onClose, onXem, onGuiLai }: { d: DotGui; loai: string; nhap: boolean; onClose: () => void; onXem: (r: ThuMail) => void; onGuiLai: (ids: number[]) => Promise<void> | void }) {
  const [loc, setLoc] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["mail-dot", "ct", d.dot, d.da_gui, d.loi, d.cho, d.huy], queryFn: () => api.get<{ rows: ThuMail[] }>(`/mail?dot=${encodeURIComponent(d.dot)}`) });
  const rows = useMemo<DongDot[]>(() => {
    const a = (q.data?.rows ?? []).map((r): DongDot => ({ tep: r.so_dinh_kem, khoa: String(r.id), id_ktv: r.id_ktv ?? "", ten: r.ten ?? "", den: r.den, kq: r.trang_thai === "da_gui" ? "Thành công" : TT_MAIL[r.trang_thai]?.[0] ?? r.trang_thai,
      cls: TT_MAIL[r.trang_thai]?.[1] ?? "", ly_do: (r.loi ?? "") + (r.trang_thai === "loi" ? (r.so_lan < SO_LAN_TOI_DA ? " · sẽ tự thử lại" : " · đã hết lượt thử, cần bấm Gửi lại") : ""),
      so_tien: r.so_tien, gui_luc: r.gui_luc, so_lan: r.so_lan, thu: r }));
    const k = (ds: string[] | undefined, ly: string) => (ds ?? []).map((id): DongDot => ({ tep: 0, khoa: `kg-${id}`, id_ktv: id, ten: "", den: "", kq: "Không gửi", cls: "", ly_do: ly, so_tien: null, gui_luc: null, so_lan: 0, thu: null }));
    return [...a, ...k(d.khong_gui?.thieu_email, "Thiếu email"), ...k(d.khong_gui?.da_nhan, "Đã nhận mail loại này trước đó"), ...k(d.khong_gui?.dang_cho, "Đang có mail chờ gửi"), ...k(d.khong_gui?.khong_doi, "Tiền cần đặt không đổi so với mail trước")];
  }, [q.data, d.khong_gui]);
  const loiIds = (q.data?.rows ?? []).filter((r) => r.trang_thai === "loi").map((r) => r.id);
  const the = (nhan: string, l: string, n: number, cls: "red" | "ok" | "cam" | "") => <Kpi l={l} v={n} cls={n ? cls : ""} s={loc === nhan ? "đang lọc · bấm để bỏ" : `${Math.round((n / Math.max(1, d.so_thu)) * 100)}% số mail`} onClick={() => setLoc(loc === nhan ? null : nhan)} />;
  const cot: CotBang<DongDot>[] = [
    { k: "id_ktv", l: "ID KTV", t: "text", m: "title" },
    { k: "ten", l: "Tên", t: "text", m: "sub" },
    { k: "kq", l: "Kết quả", t: "set", m: "badge", r: (r) => <span className={`badge ${r.cls}`}>{r.kq}</span> },
    { k: "ly_do", l: "Lý do / lỗi", t: "text", r: (r) => <span className="o-gon" title={r.ly_do}>{r.ly_do}</span> },
    { k: "tep", l: "File kèm", t: "num", al: "r", r: (r) => r.tep || "" },
    { k: "den", l: "Gửi tới", t: "text" },
    { k: "gui_luc", l: "Gửi lúc", t: "date", v: (r) => r.gui_luc?.slice(0, 10) ?? "", x: (r) => r.gui_luc ?? "", r: (r) => gioNgan(r.gui_luc) },
    { k: "so_tien", l: "Cần đặt", t: "num", al: "r", m: "amt", r: (r) => (r.so_tien == null ? "" : tien(r.so_tien)) },
  ];
  return (
    <TamTruot tieuDe={`Đợt ${gioNgan(d.tao_luc)} · ${loai}`} onClose={onClose} rong={1040}
      nutOk={nhap && loiIds.length ? `Gửi lại ${loiIds.length} mail lỗi` : undefined} onOk={() => { void onGuiLai(loiIds); }}>
      <TieuDeDot d={d} nhap={nhap} />
      <div className="g4" style={{ marginBottom: 10 }}>
        {the("Thành công", "Thành công", d.da_gui, "ok")}{the("Lỗi", "Lỗi", d.loi, "red")}{the("Chờ gửi", "Chờ gửi", d.cho, "cam")}
        <Kpi l="Không gửi" v={kgTong(d)} s={`${d.kg_da_nhan} đã nhận · ${d.kg_dang_cho} đang chờ${d.kg_khong_doi ? ` · ${d.kg_khong_doi} không đổi` : ""} · ${d.kg_thieu_email} thiếu email`} onClick={d.khong_gui ? () => setLoc(loc === "Không gửi" ? null : "Không gửi") : undefined} />
      </div>
      <div className="ghichu" style={{ marginBottom: 10 }}>
        <b>{d.so_thu} mail</b>{d.huy ? ` (${d.huy} đã huỷ)` : ""} · {d.tao_boi} · phạm vi: {PV_NHAN[d.pham_vi as PhamVi]?.[0] ?? "—"}{d.gui_tu ? ` · gửi từ ${gioNgan(d.gui_tu)} đến ${gioNgan(d.gui_den)}` : ` · hẹn ${gioNgan(d.hen_gio)}`}
        {d.la_thu ? <div><b>Chế độ thử</b> — không gửi tới nhân viên.</div> : null}
        <div>"Thành công" = Gmail đã nhận gửi. Địa chỉ sai / hộp thư đầy thì Gmail báo trả lại vào hộp thư gửi, app không đọc được.</div>
        {!d.khong_gui && kgTong(d) > 0 && <div>Đợt gửi trước v0.017 chỉ lưu số người không gửi, không lưu tên.</div>}
      </div>
      <BangDemo id="mail-dot-ct" lenTren={false} noq cot={cot} dong={loc ? rows.filter((r) => r.kq === loc) : rows} tieuDe={loc ? `Từng người · ${loc}` : "Từng người"} khoa={(r) => r.khoa}
        soDongTrang={[20, 50, 100, 200]} tenFile={`dot-gui-mail-${d.dot}`} bam={(r) => { if (r.thu) onXem(r.thu); }}
        trong={q.isLoading ? "Đang tải…" : q.isError ? loiVN(q.error) : undefined} />
    </TamTruot>
  );
}

/** Xem mail: tai HTML (kem cookie phien) roi nap vao iframe sandbox bang srcDoc (khong chay script, khong tai lai trang) */
function XemMail({ src, tieu, tep, onClose }: { src: string; tieu: string; tep: string; onClose: () => void }) {
  const tk = useQuery({ queryKey: ["mail-tep", tep], queryFn: () => api.get<{ rows: { loai: string; ten_file: string; so_dong: number }[] }>(tep), retry: false });
  const q = useQuery({ queryKey: ["xem-mail", src], queryFn: async () => {
    const r = await fetch(src, { credentials: "include" });
    if (!r.ok) throw new Error(`Không tải được mail (HTTP ${r.status})`);
    return r.text();
  }, retry: false });
  return (
    <TamTruot tieuDe={tieu} onClose={onClose} rong={680} z={80}>
      {!!tk.data?.rows.length && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
        <span className="muted" style={{ fontSize: 12.5 }}>File đính kèm:</span>
        {tk.data.rows.map((f) => <a key={f.loai} className="btn sm" href={`/api${tep}${tep.includes("?") ? "&" : "?"}tep=${f.loai}`} download={f.ten_file} title={`Tải ${f.ten_file}`}>↓ {f.loai === "ca" ? "Ca CRM" : "Tiền về"} · {f.so_dong} dòng</a>)}
      </div>}
      {tk.isError && <div className="muted" style={{ marginBottom: 8 }}>Không tải được danh sách file đính kèm: {loiVN(tk.error)}</div>}
      {q.isLoading && <div className="muted">Đang dựng mail…</div>}
      {q.isError && <div className="muted">{loiVN(q.error)}</div>}
      {q.data && <iframe title="Xem mail" srcDoc={q.data} sandbox="allow-same-origin" style={{ width: "100%", height: "70vh", border: 0, borderRadius: 12, background: "#f5f5f7" }} />}
    </TamTruot>
  );
}

/** Nhac du lieu hay bi quen truoc khi gui mail (chu he thong 31/12/2026) - chi nhac, khong chan gui. dayDu = khung xac nhan: hien ca khi da co du lieu */
const thieuTruocGui = (k: Kiem) => ({ tl: !k.tru_luong.so, dt: !(k.dieu_chinh.so + k.sua_dt) });
function NhacTruocGui({ kiem, ky, dayDu }: { kiem: Kiem; ky: string; dayDu?: boolean }) {
  const { tl, dt } = thieuTruocGui(kiem);
  if (!tl && !dt && !dayDu) return null;
  const coDt = [kiem.sua_dt && `${kiem.sua_dt} ca đã sửa DT`, kiem.dieu_chinh.so && `${kiem.dieu_chinh.so} khoản điều chỉnh (${tien(kiem.dieu_chinh.tien)})`].filter(Boolean).join(" · ");
  return (
    <div className="ghichu" role={tl || dt ? "alert" : undefined} style={{ marginBottom: 10, ...(tl || dt ? { background: "var(--amber-100, #fff1dc)", color: "var(--amber-700, #9c4f00)", padding: "10px 14px", borderRadius: 12 } : {}) }}>
      {(tl || dt) && <b>⚠ Kiểm lại trước khi gửi — {kyNhan(ky)} có thể còn thiếu số liệu:</b>}
      <div>{tl ? <>Chưa có khoản <b>trừ lương</b> nào — <Link className="lnk" style={{ margin: 0, padding: 0 }} to={`/khoan-tay?ky=${ky}`}>nhập ở Trừ lương &amp; khoản tay</Link></> : <>✓ Trừ lương: {kiem.tru_luong.so} khoản · {tien(kiem.tru_luong.tien)}</>}</div>
      <div>{dt ? <>Chưa có khoản <b>chỉnh doanh thu</b> nào (sửa DT ca, khoản điều chỉnh) — <Link className="lnk" style={{ margin: 0, padding: 0 }} to={`/ca-van-de?ky=${ky}`}>xem Ca DT có vấn đề</Link></> : <>✓ Chỉnh doanh thu: {coDt}</>}</div>
      {(tl || dt) && <div>Kỳ này đúng là không có thì cứ gửi bình thường.</div>}
    </div>
  );
}

function XacNhanGui({ kiem, ky, nhac, loai, rows, chon, cheDo, coHopThu, dang, onClose, onOk }: { kiem?: Kiem; ky: string; nhac: boolean; loai: string; rows: NguoiNhan[]; chon: Set<string | number>; cheDo: string; coHopThu: boolean;
  dang: boolean; onClose: () => void; onOk: (pv: PhamVi, henGio: string, guiLai: boolean, dinhKem: boolean, boKhongDoi: boolean, tieuDe: string) => void }) {
  const [pv, setPv] = useState<PhamVi>(chon.size ? "chon" : nhac ? "can_dat" : "tat_ca");   // mail nhac: mac dinh chi nguoi con thieu, danh sach thi du moi KTV
  const [hen, setHen] = useState("");
  const [dinhKem, setDinhKem] = useState(true);
  const [tieuDe, setTieuDe] = useState("");
  const [boKhongDoi, setBoKhongDoi] = useState(false);   // tat san: khong tu y bo ai (chu he thong 28/12/2026)
  const [guiLai, setGuiLai] = useState(nhac);   // khop guiLaiMacDinh o backend: mail nhac gui duoc nhieu lan / ky, bao cao ky 1 lan
  const dem = (p: PhamVi) => {
    const ds = rows.filter((r) => trongPv(r, p, chon));
    const coEmail = ds.filter((r) => r.email_hop_le);
    const cho = coEmail.filter((r) => r.mail?.dang_cho).length;
    const da = coEmail.filter((r) => !r.mail?.dang_cho && !!r.mail?.so_lan_gui);
    const kd = coEmail.filter((r) => !r.mail?.dang_cho && r.lech === 0).length;   // khong doi = da tung gui, nen luon nam trong "da nhan truoc do"
    return { tong: ds.length, khongDoi: kd, thieu: ds.length - coEmail.length, cho, daGui: da.length, chua: coEmail.length - cho - da.length,
      ganNhat: da.reduce((m, r) => ((r.mail?.gui_luc ?? "") > m ? r.mail!.gui_luc! : m), "") };
  };
  const d = dem(pv);
  const thieu = !!kiem && Object.values(thieuTruocGui(kiem)).some(Boolean);
  const boDi = guiLai && boKhongDoi ? d.khongDoi : 0;
  const so = (guiLai ? d.chua + d.daGui : d.chua) - boDi;
  return (
    <TamTruot tieuDe={`Gửi mail: ${loai}`} onClose={onClose} nutOk={dang ? "Đang xếp…" : `${thieu ? "Vẫn gửi" : "Gửi"} ${so} mail`} onOk={() => { if (!dang && so) onOk(pv, hen, guiLai, dinhKem, boKhongDoi, tieuDe); }}>
      <div className="ghichu" style={{ marginBottom: 10 }}>
        {cheDo === "that" ? <><b style={{ color: "var(--red, #ff3b30)" }}>GỬI THẬT</b> — mail sẽ đến hộp thư từng nhân viên.</> : <><b>Chế độ thử</b> — chỉ ghi vào hàng đợi, KHÔNG gửi tới nhân viên.</>}
        {cheDo === "that" && !coHopThu && <div style={{ color: "var(--red, #ff3b30)" }}>Chưa kết nối hộp thư gửi — mail sẽ báo lỗi tới khi Quản trị kết nối.</div>}
        <div>Nội dung chốt tại lúc xếp: số liệu sửa sau đó không đổi mail đã xếp.</div>
      </div>
      {kiem && <NhacTruocGui kiem={kiem} ky={ky} dayDu />}
      <ONhapTieuDe v={tieuDe} dat={setTieuDe} />
      <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
        {(Object.keys(PV_NHAN) as PhamVi[]).map((k) => {
          const x = dem(k), tat = k === "chon" && !chon.size;
          return (
            <label key={k} className="card" style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "10px 12px", cursor: tat ? "not-allowed" : "pointer", opacity: tat ? 0.5 : 1,
              outline: pv === k ? "2px solid var(--brand, #0071e3)" : "none" }}>
              <input type="radio" name="pham-vi" checked={pv === k} disabled={tat} onChange={() => setPv(k)} style={{ width: "auto", marginTop: 3 }} />
              <span style={{ flex: 1 }}><b>{PV_NHAN[k][0]}</b> <span className="muted">· {x.tong} người</span>
                <div className="muted" style={{ fontSize: 12 }}>{PV_NHAN[k][1]} — {x.chua} chưa gửi lần nào{x.daGui ? `, ${x.daGui} đã nhận trước đó` : ""}{x.cho ? `, ${x.cho} đang chờ gửi` : ""}{x.thieu ? `, ${x.thieu} thiếu email` : ""}</div></span>
            </label>);
        })}
      </div>
      <div className="form-luoi">
        <label>Hẹn giờ gửi (để trống = gửi ngay)<input type="datetime-local" value={hen} onChange={(e) => setHen(e.target.value)} /></label>
        <label style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 8 }}><input type="checkbox" checked={guiLai} onChange={(e) => setGuiLai(e.target.checked)} style={{ width: "auto" }} />
          Gửi lại cả {d.daGui} người đã nhận trước đó</label>
        <label style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 8 }}><input type="checkbox" checked={dinhKem} onChange={(e) => setDinhKem(e.target.checked)} style={{ width: "auto" }} />
          Đính kèm chi tiết Excel (ca CRM + tiền về)</label>
        {d.khongDoi > 0 && guiLai && <label style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 8 }}><input type="checkbox" checked={boKhongDoi} onChange={(e) => setBoKhongDoi(e.target.checked)} style={{ width: "auto" }} />
          Không gửi lại {d.khongDoi} người có tiền cần đặt không đổi</label>}
      </div>
      <div className="ghichu" style={{ marginTop: 10 }}>
        <div>Sẽ gửi <b>{so}</b> / {d.tong} người{guiLai && d.daGui - boDi ? <> — gồm {d.daGui - boDi} người đã nhận trước đó (gần nhất {gioNgan(d.ganNhat)})</> : null}.</div>
        {!guiLai && d.daGui > 0 && <div style={{ color: "var(--red, #ff3b30)" }}><b>KHÔNG gửi {d.daGui} người</b> đã nhận mail loại này trong kỳ (gần nhất {gioNgan(d.ganNhat)}) — tick ô trên để gửi cả họ.</div>}
        {boDi > 0 && <div style={{ color: "var(--amber-700, #9c4f00)" }}>Không gửi lại {boDi} người vì tiền cần đặt không đổi so với mail gần nhất.</div>}
        {d.cho > 0 && <div style={{ color: "var(--red, #ff3b30)" }}>Không gửi {d.cho} người đang có mail chờ gửi — muốn gửi số mới thì huỷ mail chờ ở tab Hàng đợi trước.</div>}
        {d.thieu > 0 && <div style={{ color: "var(--red, #ff3b30)" }}>Không gửi {d.thieu} người thiếu email.</div>}
      </div>
      {!so && <div className="muted" style={{ marginTop: 8 }}>Không có mail nào để gửi với lựa chọn này.</div>}
    </TamTruot>
  );
}

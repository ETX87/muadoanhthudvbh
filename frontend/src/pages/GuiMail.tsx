import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { kyNhan, tien, useKy } from "../lib/ky";

/**
 * GUI MAIL CHO KTV / CTV / TRAM (2026-12-20, chu he thong: "them tinh nang gui mail cho nhan vien (tham khao app tinh luong)").
 * 2 loai: Bao cao ky (sau chot) · Nhac can dat hang (giua ky). Email keo tu app Linh kien. Gmail API (Quan tri ket noi hop thu).
 * Mac dinh CHE DO THU (khong gui that) - backend MAIL_CHE_DO.
 */
interface NguoiNhan { id_ktv: string; ten: string | null; email: string | null; email_hop_le: boolean; so_ca: number; phat_sinh: boolean; tong_can_mua: number; da_mua: number; no_chot: number;
  can_dat: number; mail: { trang_thai: string; id: number; gui_luc: string | null; so_lan_gui: number; dang_cho: boolean } | null }
interface ThuMail { id: number; dot: string; ky: string; loai: string; id_ktv: string | null; den: string; ten: string | null; tieu_de: string; so_tien: number | null;
  hen_gio: string; trang_thai: string; so_lan: number; loi: string | null; gui_luc: string | null; che_do: string | null; tao_boi: string; tao_luc: string }
interface TrangThai { ket_noi: { email: string; ket_noi_boi: string; ket_noi_luc: string } | null; che_do: "that" | "thu"; loai: Record<string, string>;
  danh_ba: { n: number; co_email: number; luc: string | null } }
type Tab = "bao_cao_ky" | "nhac_dat_hang" | "hang_doi";
/** 4 pham vi gui (chu he thong 2026-12-20) - khop PHAM_VI o backend routes/mail.ts */
type PhamVi = "tat_ca" | "can_dat" | "phat_sinh" | "chon";
const PV_NHAN: Record<PhamVi, [string, string]> = {
  tat_ca: ["Gửi tất cả", "Mọi người trong danh sách"],
  can_dat: ["Chỉ người còn cần đặt > 0", "Tiền cần đặt hàng dương"],
  phat_sinh: ["Người có phát sinh trong kỳ", "Có ca doanh thu hoặc tiền về (phiếu thu / cắt mã) trong kỳ"],
  chon: ["Chỉ người đang tick chọn", "Theo các dòng đã tick trong bảng"],
};
const trongPv = (r: NguoiNhan, pv: PhamVi, chon: Set<string | number>) =>
  pv === "can_dat" ? r.can_dat > 0 : pv === "phat_sinh" ? r.phat_sinh : pv === "chon" ? chon.has(r.id_ktv) : true;
const TT_MAIL: Record<string, [string, string]> = { cho: ["Chờ gửi", "b-warn"], da_gui: ["Đã gửi", "b-ok"], loi: ["Lỗi", "b-red"], huy: ["Đã huỷ", ""] };
const KET_NOI: Record<string, string> = { ok: "Đã kết nối hộp thư gửi.", loi_state: "Kết nối lỗi (phiên hết hạn) — bấm lại.", loi_token: "Google từ chối cấp quyền.",
  thieu_refresh: "Google không trả quyền dài hạn — gỡ quyền app ở tài khoản Google rồi kết nối lại.", thieu_quyen_gui: "Chưa tick quyền gửi mail ở màn Google.", loi_email: "Không đọc được địa chỉ hộp thư." };
const gioNgan = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 16)}` : "");

export default function GuiMail() {
  const { ky, daChot } = useKy();
  const { nhap, quanTri } = useQuyen();
  const toast = useToast();
  const qc = useQueryClient();
  const [sp, setSp] = useSearchParams();
  const [tab, setTab] = useState<Tab>(daChot ? "bao_cao_ky" : "nhac_dat_hang");
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [xem, setXem] = useState<{ src: string; tieu: string } | null>(null);
  const [xacNhan, setXacNhan] = useState(false);
  const [dang, setDang] = useState(false);
  useEffect(() => { setTab(daChot ? "bao_cao_ky" : "nhac_dat_hang"); setChon(new Set()); }, [ky, daChot]);
  useEffect(() => {   // ket qua quay ve tu Google (?ket_noi=...)
    const k = sp.get("ket_noi");
    if (k) { toast(KET_NOI[k] ?? k); const n = new URLSearchParams(sp); n.delete("ket_noi"); setSp(n, { replace: true }); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const tt = useQuery({ queryKey: ["gmail-tt"], queryFn: () => api.get<TrangThai>("/gmail/trang-thai") });
  const loai = tab === "hang_doi" ? null : tab;
  const nn = useQuery({ queryKey: ["mail-nguoi", ky, loai], queryFn: () => api.get<{ chan: string | null; rows: NguoiNhan[] }>(`/mail/nguoi-nhan?ky=${ky}&loai=${loai}`), enabled: !!ky && !!loai });
  const hd = useQuery({ queryKey: ["mail-hang-doi", ky], queryFn: () => api.get<{ rows: ThuMail[] }>(`/mail?ky=${ky}`), enabled: !!ky,
    refetchInterval: (q) => ((q.state.data?.rows ?? []).some((x) => x.trang_thai === "cho") ? 15000 : false) });
  const demHd = useMemo(() => { const d: Record<string, number> = {}; for (const x of hd.data?.rows ?? []) d[x.trang_thai] = (d[x.trang_thai] ?? 0) + 1; return d; }, [hd.data]);
  useThanhTren({ tieuDe: "Gửi mail nhân viên", tabs: [
    { k: "bao_cao_ky", l: "Báo cáo kỳ" }, { k: "nhac_dat_hang", l: "Nhắc đặt hàng" }, { k: "hang_doi", l: "Hàng đợi", c: demHd.cho || demHd.loi || null, red: !!demHd.loi },
  ], tab, onTab: (k) => { setTab(k as Tab); setChon(new Set()); } }, [tab, demHd.cho, demHd.loi]);

  const lamMoi = () => { qc.invalidateQueries({ queryKey: ["mail-nguoi"] }); qc.invalidateQueries({ queryKey: ["mail-hang-doi"] }); qc.invalidateQueries({ queryKey: ["gmail-tt"] }); };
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
  const lenLich = async (pv: PhamVi, henGio: string, guiLai: boolean) => {
    setDang(true);
    try {
      const r = await api.post<{ so_thu: number; thieu_email: number; bo_qua_da_gui: number; bo_qua_dang_cho: number; che_do: string }>("/mail/len-lich",
        { ky, loai, pham_vi: pv, ids: pv === "chon" ? ids : undefined, hen_gio: henGio || null, gui_lai: guiLai });
      toast(`Đã xếp ${r.so_thu} mail${henGio ? ` hẹn ${henGio.replace("T", " ")}` : ""}` + (r.thieu_email ? ` · ${r.thieu_email} người thiếu email` : "") +
        (r.bo_qua_da_gui ? ` · KHÔNG gửi ${r.bo_qua_da_gui} người đã nhận trước đó` : "") + (r.bo_qua_dang_cho ? ` · ${r.bo_qua_dang_cho} người đang có mail chờ` : "") + (r.che_do === "thu" ? " · CHẾ ĐỘ THỬ (không gửi thật)" : ""));
      setXacNhan(false); setChon(new Set()); lamMoi();
    } catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  const thaoTacHd = async (duong: "huy" | "gui-lai", ds: number[]) => {
    if (!ds.length) return toast(duong === "huy" ? "Chỉ huỷ được mail chờ gửi / lỗi" : "Chỉ gửi lại được mail lỗi / đã huỷ");
    try { const r = await api.post<{ so_thu: number }>(`/mail/${duong}`, { ids: ds }); toast(`${duong === "huy" ? "Đã huỷ" : "Đã xếp gửi lại"} ${r.so_thu} mail`); setChon(new Set()); lamMoi(); }
    catch (e) { toast(loiVN(e)); }
  };

  const cotNguoi: CotBang<NguoiNhan>[] = [
    { k: "id_ktv", l: "ID KTV", t: "text", m: "title" },
    { k: "ten", l: "Tên", t: "text", m: "sub", v: (r) => r.ten ?? "" },
    { k: "email", l: "Email", t: "text", v: (r) => r.email ?? "", r: (r) => (r.email_hop_le ? r.email : <span className="badge b-red">Thiếu email</span>) },
    { k: "tt_mail", l: "Mail", t: "set", m: "badge", v: (r) => (r.mail ? TT_MAIL[r.mail.trang_thai]?.[0] ?? r.mail.trang_thai : "Chưa gửi"),
      r: (r) => (r.mail ? <span className={`badge ${TT_MAIL[r.mail.trang_thai]?.[1] ?? ""}`}>{TT_MAIL[r.mail.trang_thai]?.[0]}{r.mail.trang_thai === "da_gui" ? ` ${gioNgan(r.mail.gui_luc)}` : ""}{r.mail.so_lan_gui > 1 ? ` · ${r.mail.so_lan_gui} lần` : ""}</span> : <span className="badge">Chưa gửi</span>) },
    { k: "so_ca", l: "Số ca", t: "num", al: "r" },
    { k: "tong_can_mua", l: "Tổng phải mua", t: "num", al: "r", r: (r) => tien(r.tong_can_mua) },
    { k: "da_mua", l: "Đã mua", t: "num", al: "r", r: (r) => tien(r.da_mua) },
    { k: "no_chot", l: "Còn thiếu", t: "num", al: "r", r: (r) => tien(r.no_chot) },
    { k: "can_dat", l: "Cần đặt", t: "num", al: "r", m: "amt", r: (r) => <b>{tien(r.can_dat)}</b> },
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
        <BangDemo id={`mail-${loai}`} cot={cotNguoi} dong={rows} tieuDe={loai === "bao_cao_ky" ? "Người nhận báo cáo kỳ" : "Người còn thiếu cần đặt"} khoa={(r) => r.id_ktv}
          chon={nhap ? chon : undefined} onChon={nhap ? setChon : undefined} soDongTrang={[20, 50, 100, 200]} tenFile={`nguoi-nhan-mail-${loai}-${ky}`}
          bam={(r) => setXem({ src: `/api/mail/xem-mau?ky=${ky}&loai=${loai}&id=${encodeURIComponent(r.id_ktv)}`, tieu: `Xem trước mail · ${r.id_ktv}` })}
          chanCot={(rs) => ({ can_dat: tien(rs.reduce((s, x) => s + x.can_dat, 0)) })}
          trong={nn.isLoading ? "Đang tải…" : loai === "nhac_dat_hang" ? "Không có ai còn thiếu cần đặt trong kỳ" : "Không có người nhận"} />
        <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} người` : "Gửi mail"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
          moTa={nn.data?.chan ?? `${conGui.length} người có email${ids.length ? " (đã tick)" : ""} · ${chuaGui.length} chưa gửi · bấm 1 dòng để xem trước mail`}
          chinh={nhap && !nn.data?.chan ? { label: "Gửi mail…", onClick: () => (rows.some((r) => r.email_hop_le) ? setXacNhan(true) : toast("Không có ai có email để gửi")) } : null}
          phu={[
            { label: "Gửi thử cho tôi", onClick: guiThu },
            ...(chon.size ? [{ label: "Bỏ chọn", onClick: () => setChon(new Set()) }] : []),
          ]} />
      </>}

      {tab === "hang_doi" && <>
        <BangDemo id="mail-hang-doi" cot={cotHd} dong={hdRows} tieuDe="Hàng đợi mail" khoa={(r) => r.id} chon={nhap ? chon : undefined} onChon={nhap ? setChon : undefined}
          soDongTrang={[20, 50, 100, 200]} tenFile={`hang-doi-mail-${ky}`} anMacDinh={["tao_boi", "che_do"]}
          bam={(r) => setXem({ src: `/api/mail/${r.id}/xem`, tieu: r.tieu_de })} trong={hd.isLoading ? "Đang tải…" : "Chưa có mail nào trong kỳ"} />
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

      {xem && <XemMail src={xem.src} tieu={xem.tieu} onClose={() => setXem(null)} />}
      {xacNhan && loai && <XacNhanGui nhac={loai === "nhac_dat_hang"} loai={t?.loai?.[loai] ?? loai} rows={rows} chon={chon} cheDo={t?.che_do ?? "thu"}
        coHopThu={!!t?.ket_noi} dang={dang} onClose={() => setXacNhan(false)} onOk={lenLich} />}
    </div>
  );
}

/** Xem mail: tai HTML (kem cookie phien) roi nap vao iframe sandbox bang srcDoc (khong chay script, khong tai lai trang) */
function XemMail({ src, tieu, onClose }: { src: string; tieu: string; onClose: () => void }) {
  const q = useQuery({ queryKey: ["xem-mail", src], queryFn: async () => {
    const r = await fetch(src, { credentials: "include" });
    if (!r.ok) throw new Error(`Không tải được mail (HTTP ${r.status})`);
    return r.text();
  }, retry: false });
  return (
    <TamTruot tieuDe={tieu} onClose={onClose} rong={680}>
      {q.isLoading && <div className="muted">Đang dựng mail…</div>}
      {q.isError && <div className="muted">{loiVN(q.error)}</div>}
      {q.data && <iframe title="Xem mail" srcDoc={q.data} sandbox="allow-same-origin" style={{ width: "100%", height: "70vh", border: 0, borderRadius: 12, background: "#f5f5f7" }} />}
    </TamTruot>
  );
}

function XacNhanGui({ nhac, loai, rows, chon, cheDo, coHopThu, dang, onClose, onOk }: { nhac: boolean; loai: string; rows: NguoiNhan[]; chon: Set<string | number>; cheDo: string; coHopThu: boolean;
  dang: boolean; onClose: () => void; onOk: (pv: PhamVi, henGio: string, guiLai: boolean) => void }) {
  const [pv, setPv] = useState<PhamVi>(chon.size ? "chon" : "tat_ca");
  const [hen, setHen] = useState("");
  const [guiLai, setGuiLai] = useState(nhac);   // khop guiLaiMacDinh o backend: mail nhac gui duoc nhieu lan / ky, bao cao ky 1 lan
  const dem = (p: PhamVi) => {
    const ds = rows.filter((r) => trongPv(r, p, chon));
    const coEmail = ds.filter((r) => r.email_hop_le);
    const cho = coEmail.filter((r) => r.mail?.dang_cho).length;
    const da = coEmail.filter((r) => !r.mail?.dang_cho && !!r.mail?.so_lan_gui);
    return { tong: ds.length, thieu: ds.length - coEmail.length, cho, daGui: da.length, chua: coEmail.length - cho - da.length,
      ganNhat: da.reduce((m, r) => ((r.mail?.gui_luc ?? "") > m ? r.mail!.gui_luc! : m), "") };
  };
  const d = dem(pv);
  const so = guiLai ? d.chua + d.daGui : d.chua;
  return (
    <TamTruot tieuDe={`Gửi mail: ${loai}`} onClose={onClose} nutOk={dang ? "Đang xếp…" : `Gửi ${so} mail`} onOk={() => { if (!dang && so) onOk(pv, hen, guiLai); }}>
      <div className="ghichu" style={{ marginBottom: 10 }}>
        {cheDo === "that" ? <><b style={{ color: "var(--red, #ff3b30)" }}>GỬI THẬT</b> — mail sẽ đến hộp thư từng nhân viên.</> : <><b>Chế độ thử</b> — chỉ ghi vào hàng đợi, KHÔNG gửi tới nhân viên.</>}
        {cheDo === "that" && !coHopThu && <div style={{ color: "var(--red, #ff3b30)" }}>Chưa kết nối hộp thư gửi — mail sẽ báo lỗi tới khi Quản trị kết nối.</div>}
        <div>Nội dung chốt tại lúc xếp: số liệu sửa sau đó không đổi mail đã xếp.</div>
      </div>
      <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
        {(Object.keys(PV_NHAN) as PhamVi[]).map((k) => {
          const x = dem(k), tat = k === "chon" && !chon.size;
          return (
            <label key={k} className="card" style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "10px 12px", cursor: tat ? "not-allowed" : "pointer", opacity: tat ? 0.5 : 1,
              outline: pv === k ? "2px solid var(--brand, #0071e3)" : "none" }}>
              <input type="radio" name="pham-vi" checked={pv === k} disabled={tat} onChange={() => setPv(k)} style={{ width: "auto", marginTop: 3 }} />
              <span style={{ flex: 1 }}><b>{PV_NHAN[k][0]}</b> <span className="muted">· {x.tong} người</span>
                <div className="muted" style={{ fontSize: 12 }}>{PV_NHAN[k][1]} — {x.chua} chưa gửi{x.daGui ? `, ${x.daGui} đã gửi` : ""}{x.cho ? `, ${x.cho} đang chờ gửi` : ""}{x.thieu ? `, ${x.thieu} thiếu email` : ""}</div></span>
            </label>);
        })}
      </div>
      <div className="form-luoi">
        <label>Hẹn giờ gửi (để trống = gửi ngay)<input type="datetime-local" value={hen} onChange={(e) => setHen(e.target.value)} /></label>
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}><input type="checkbox" checked={guiLai} onChange={(e) => setGuiLai(e.target.checked)} style={{ width: "auto" }} />
          Gửi lại cả {d.daGui} người đã nhận trước đó</label>
      </div>
      <div className="ghichu" style={{ marginTop: 10 }}>
        <div>Sẽ gửi <b>{so}</b> / {d.tong} người{guiLai && d.daGui ? <> — gồm {d.daGui} người đã nhận trước đó (gần nhất {gioNgan(d.ganNhat)})</> : null}.</div>
        {!guiLai && d.daGui > 0 && <div style={{ color: "var(--red, #ff3b30)" }}><b>KHÔNG gửi {d.daGui} người</b> đã nhận mail loại này trong kỳ (gần nhất {gioNgan(d.ganNhat)}) — tick ô trên để gửi cả họ.</div>}
        {d.cho > 0 && <div style={{ color: "var(--red, #ff3b30)" }}>Không gửi {d.cho} người đang có mail chờ gửi — muốn gửi số mới thì huỷ mail chờ ở tab Hàng đợi trước.</div>}
        {d.thieu > 0 && <div style={{ color: "var(--red, #ff3b30)" }}>Không gửi {d.thieu} người thiếu email.</div>}
      </div>
      {!so && <div className="muted" style={{ marginTop: 8 }}>Không có mail nào để gửi với lựa chọn này.</div>}
    </TamTruot>
  );
}

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { Kpi, LuongMoc, type MocLuong } from "../gd/Khoi";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { KhoiLichSu } from "../components/LichSu";
import { ThanhViec } from "../components/ThanhViec";
import { MaCaDvbh, NutMoCaDvbh } from "../components/MoCaDvbh";
import { ThongTinOdoo } from "../components/ThongTinOdoo";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { exportRowsToXlsx } from "../lib/exportXlsx";
import { ngayDu, tien, useKy } from "../lib/ky";

/**
 * CA DOANH THU CO VAN DE (chu he thong 2026-12-19): ca co tien < 1.000d, co DT san pham > 0, DT dich vu > 150k (xet so DVBH goc),
 * CHI KTV thuoc DS can mua (nhom thuoc "nhom phai mua"); ca da sua DT van hien.
 * Bam 1 ca -> sua DT (app dung so moi de tinh, giu qua dong bo) hoac xac nhan DT dung. DS da sua -> nut "Gui DVBH" goi API, DVBH ghi thang so sua
 * (2026-12-19); van giu xuat file + danh dau tay lam du phong.
 * TDH-059 phan 11: "Lưu DT sửa" chi lap DE NGHI SDT-n cho duyet (chua doi so tinh) — dot duyet (phan 12) moi ghi so moi + gui DVBH.
 */
interface DeNghi { id: number; pa_id: number | null; dt_sp: number; dt_lk: number; dt_dv: number; goc_sp: number; goc_lk: number; goc_dv: number;
  ghi_chu: string | null; nguoi: string; luc: string }
interface XuLy { trang_thai: "sua" | "dung"; dt_sp: number | null; dt_lk: number | null; dt_dv: number | null; goc_sp: number; goc_lk: number; goc_dv: number;
  ghi_chu: string | null; nguoi: string; luc: string; gui_dvbh_luc: string | null; gui_dvbh_nguoi: string | null }
interface CaVD {
  id: string; ky: string; id_ktv: string; ktv: string | null; khu_vuc: string | null; tinh: string | null; huyen: string | null; hoan_thanh: string;
  dt_sp: number; dt_lk: number; dt_dv: number; goc_sp: number; goc_lk: number; goc_dv: number; ly_do: string; can_mua: number;
  mo_ta_loi: string | null; nhom_yeu_cau: string | null; loai_yeu_cau: string | null; van_de: string[]; xu_ly: XuLy | null; dvbh_da_sua: boolean; de_nghi: DeNghi | null;
}
type TT = "cho" | "de_nghi" | "sua" | "gui" | "dvbh" | "dung";
const TT_NHAN: Record<TT, [string, string]> = {
  cho: ["Chờ xử lý", "b-warn"], de_nghi: ["Đề nghị sửa · chờ duyệt", "b-warn"], sua: ["Đã sửa DT · chưa gửi DVBH", "b-info"], gui: ["Đã gửi DVBH", ""], dvbh: ["DVBH đã sửa", "b-ok"], dung: ["Xác nhận DT đúng", "b-ok"],
};
const ttCa = (r: CaVD): TT => r.de_nghi ? "de_nghi" : !r.xu_ly ? "cho" : r.xu_ly.trang_thai === "dung" ? "dung" : r.dvbh_da_sua ? "dvbh" : r.xu_ly.gui_dvbh_luc ? "gui" : "sua";
const gio = (s?: string | null) => (s ? `${ngayDu(s)} ${s.slice(11, 16)}` : "");

export default function CaVanDe() {
  const { ky, daChot } = useKy();
  const { nhap } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [loc, setLoc] = useState<TT | null>(null);
  const [mo, setMo] = useState<CaVD | null>(null);
  const q = useQuery({ queryKey: ["ca-van-de", ky], queryFn: () => api.get<{ rows: CaVD[]; so_ca_ngoai_ds: number }>(`/ca-van-de?ky=${ky}`), enabled: !!ky });
  useThanhTren({ tieuDe: "Ca doanh thu có vấn đề" }, []);
  const tat = q.data?.rows ?? [];
  const dem = useMemo(() => { const d: Record<TT, number> = { cho: 0, de_nghi: 0, sua: 0, gui: 0, dvbh: 0, dung: 0 }; for (const r of tat) d[ttCa(r)]++; return d; }, [tat]);
  const dong = loc ? tat.filter((r) => ttCa(r) === loc) : tat;
  const duocSua = nhap && !daChot;
  const lamMoi = () => { qc.invalidateQueries({ queryKey: ["ca-van-de"] }); qc.invalidateQueries({ queryKey: ["ca"] }); qc.invalidateQueries({ queryKey: ["tong-hop"] }); };
  const xuLy = async (ids: string[], hanh_dong: "dung" | "bo", ghi_chu?: string) => {
    try { const r = await api.post<{ so_ca: number; bo_qua_da_sua: number }>("/ca-van-de/xu-ly", { ids, hanh_dong, ghi_chu });
      toast(`${hanh_dong === "dung" ? "Đã xác nhận đúng" : "Đã bỏ xử lý"} ${r.so_ca} ca` + (r.bo_qua_da_sua ? ` · bỏ qua ${r.bo_qua_da_sua} ca đã sửa DT (đổi số phải lập đề nghị chờ duyệt)` : "")); setChon(new Set()); lamMoi(); }
    catch (e) { toast(loiVN(e)); }
  };
  const guiDvbh = async (ids: string[], huy = false) => {
    try { const r = await api.post<{ so_ca: number }>("/ca-van-de/gui-dvbh", { ids, huy }); toast(`${huy ? "Bỏ đánh dấu" : "Đã đánh dấu gửi DVBH"} ${r.so_ca} ca`); setChon(new Set()); lamMoi(); }
    catch (e) { toast(loiVN(e)); }
  };
  const [dangGui, setDangGui] = useState(false);
  const guiApi = async (idsGui?: string[]) => {
    if (idsGui && !idsGui.length) return toast("Các ca đã tick chưa có ca nào đã sửa DT");
    setDangGui(true);
    try {
      const r = await api.post<{ da_ghi: number; khong_doi: number; khong_tim_thay: number; lech_goc: number; loi: number }>("/ca-van-de/gui-dvbh-api", idsGui ? { ids: idsGui } : { ky });
      const loiCon = r.khong_tim_thay + r.lech_goc + r.loi;
      toast(`DVBH đã ghi ${r.da_ghi} ca` + (r.khong_doi ? ` · ${r.khong_doi} ca DVBH đã đúng sẵn` : "") +
        (loiCon ? ` · ${loiCon} ca CHƯA ghi (${[r.lech_goc && `${r.lech_goc} lệch số gốc — DVBH vừa sửa khác`, r.khong_tim_thay && `${r.khong_tim_thay} không tìm thấy`, r.loi && `${r.loi} lỗi số`].filter(Boolean).join(", ")})` : ""));
      setChon(new Set()); lamMoi();
    } catch (e) { toast(loiVN(e)); } finally { setDangGui(false); }
  };
  const xuatDsSua = () => {
    const ds = tat.filter((r) => ttCa(r) === "sua" || ttCa(r) === "gui");
    if (!ds.length) return toast("Chưa có ca nào đã sửa DT");
    exportRowsToXlsx(ds, [
      { header: "Mã ca", get: (r) => r.id }, { header: "ID KTV", get: (r) => r.id_ktv }, { header: "KTV", get: (r) => r.ktv },
      { header: "Hoàn thành", get: (r) => r.hoan_thanh }, { header: "Tỉnh", get: (r) => r.tinh },
      { header: "DT SP (DVBH)", get: (r) => r.goc_sp }, { header: "DT LK (DVBH)", get: (r) => r.goc_lk }, { header: "DT DV (DVBH)", get: (r) => r.goc_dv },
      { header: "DT SP đúng", get: (r) => r.xu_ly?.dt_sp }, { header: "DT LK đúng", get: (r) => r.xu_ly?.dt_lk }, { header: "DT DV đúng", get: (r) => r.xu_ly?.dt_dv },
      { header: "Vấn đề", get: (r) => r.van_de.join("; ") }, { header: "Ghi chú", get: (r) => r.xu_ly?.ghi_chu }, { header: "Người sửa", get: (r) => r.xu_ly?.nguoi },
      { header: "Lúc sửa", get: (r) => r.xu_ly?.luc }, { header: "Đã gửi DVBH", get: (r) => r.xu_ly?.gui_dvbh_luc },
    ], `ds-sua-dt-gui-dvbh-${ky}.xlsx`, "Sua DT");
  };
  const cot: CotBang<CaVD>[] = [
    { k: "id", l: "Mã ca", t: "text", m: "title", r: (r) => <MaCaDvbh id={r.id} /> },
    { k: "tt", l: "Trạng thái", t: "set", m: "badge", v: (r) => TT_NHAN[ttCa(r)][0], r: (r) => <span className={`badge ${TT_NHAN[ttCa(r)][1]}`}>{TT_NHAN[ttCa(r)][0]}</span> },
    { k: "van_de", l: "Vấn đề", t: "set", v: (r) => r.van_de, r: (r) => r.van_de.join(" · ") },
    { k: "id_ktv", l: "ID KTV", t: "text", m: "sub" },
    { k: "tinh", l: "Tỉnh", t: "set" },
    { k: "hoan_thanh", l: "Hoàn thành", t: "date", v: (r) => r.hoan_thanh.slice(0, 10) },
    { k: "loai_yeu_cau", l: "Loại yêu cầu", t: "set", v: (r) => r.loai_yeu_cau ?? "" },
    { k: "goc_sp", l: "DT SP (DVBH)", t: "num", al: "r", r: (r) => tien(r.goc_sp) },
    { k: "goc_lk", l: "DT LK (DVBH)", t: "num", al: "r", r: (r) => tien(r.goc_lk) },
    { k: "goc_dv", l: "DT DV (DVBH)", t: "num", al: "r", r: (r) => tien(r.goc_dv) },
    { k: "de_nghi_lk", l: "DT LK đề nghị", t: "num", al: "r", v: (r) => r.de_nghi?.dt_lk ?? "", r: (r) => (r.de_nghi ? <b>{tien(r.de_nghi.dt_lk)}</b> : "") },
    { k: "dt_lk", l: "DT LK đang tính", t: "num", al: "r", m: "amt", r: (r) => (r.dt_lk !== r.goc_lk ? <b>{tien(r.dt_lk)}</b> : tien(r.dt_lk)) },
    { k: "can_mua", l: "Cần mua", t: "num", al: "r", r: (r) => tien(r.can_mua) },
    { k: "ly_do", l: "Cần mua?", t: "set", v: (r) => r.ly_do || "Cần mua" },
    { k: "ghi_chu", l: "Ghi chú xử lý", t: "text", v: (r) => r.xu_ly?.ghi_chu ?? "", r: (r) => <span className="o-gon" title={r.xu_ly?.ghi_chu ?? ""}>{r.xu_ly?.ghi_chu ?? ""}</span> },
    { k: "nguoi", l: "Người xử lý", t: "set", v: (r) => r.xu_ly?.nguoi ?? "" },
    { k: "luc", l: "Lúc xử lý", t: "date", v: (r) => r.xu_ly?.luc?.slice(0, 10) ?? "" },
    { k: "mo_ta_loi", l: "Mô tả lỗi", t: "text", v: (r) => r.mo_ta_loi ?? "", r: (r) => <span className="o-gon" title={r.mo_ta_loi ?? ""}>{r.mo_ta_loi ?? ""}</span> },
  ];
  const ids = [...chon].map(String);
  const chonRows = tat.filter((r) => chon.has(r.id));
  return (
    <div className="gd-p">
      <div className="g5" style={{ marginBottom: 12, gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
        {(Object.keys(TT_NHAN) as TT[]).map((k) => (
          <Kpi key={k} l={TT_NHAN[k][0]} v={dem[k]} cls={loc === k ? "tim" : k === "cho" && dem.cho ? "cam" : ""} s={loc === k ? "Đang lọc · bấm để bỏ" : "Bấm để lọc"}
            onClick={() => setLoc(loc === k ? null : k)} />
        ))}
      </div>
      <BangDemo id="ca-van-de" cot={cot} dong={dong} tieuDe="Ca DT có vấn đề" khoa={(r) => r.id} chon={duocSua ? chon : undefined} onChon={duocSua ? setChon : undefined}
        bam={(r) => setMo(r)} soDongTrang={[20, 50, 100, 200]} anMacDinh={["loai_yeu_cau", "ly_do", "nguoi", "luc", "mo_ta_loi"]} tenFile={`ca-dt-van-de-${ky}`}
        chanCot={(rs) => ({ goc_lk: tien(rs.reduce((s, x) => s + x.goc_lk, 0)), dt_lk: tien(rs.reduce((s, x) => s + x.dt_lk, 0)), can_mua: tien(rs.reduce((s, x) => s + x.can_mua, 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Không có ca nào có vấn đề doanh thu trong kỳ"} />
      {!!q.data?.so_ca_ngoai_ds && <p className="ghichu" style={{ marginTop: 8 }}>Chỉ xét KTV thuộc danh sách cần mua (danh bạ KTV có nhóm thuộc "nhóm phải mua" ở Danh mục ›
        Cấu hình). Đã ẩn {q.data.so_ca_ngoai_ds.toLocaleString("vi-VN")} ca có vấn đề của KTV ngoài danh sách.</p>}
      <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} ca` : "Soát doanh thu"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={daChot ? "Kỳ đã chốt — chỉ xem." : chon.size ? "Xác nhận DT đúng / gửi DVBH cho các ca đã tick" : "Bấm 1 ca để đề nghị sửa DT (chờ duyệt) hoặc xác nhận đúng · DS đã duyệt gửi thẳng sang DVBH"}
        chinh={!duocSua ? { label: "Xuất DS sửa gửi DVBH", onClick: xuatDsSua } : chon.size ? { label: `Xác nhận DT đúng (${chon.size})`, onClick: () => xuLy(ids, "dung") }
          : { label: dangGui ? "Đang gửi DVBH…" : `Gửi DVBH (${dem.sua} ca đã sửa)`, onClick: () => { if (!dangGui) guiApi(); } }}
        phu={!duocSua ? [] : chon.size ? [
          { label: "Gửi DVBH các ca đã tick", onClick: () => { if (!dangGui) guiApi(chonRows.filter((r) => r.xu_ly?.trang_thai === "sua").map((r) => r.id)); } },
          { label: "Đánh dấu đã gửi DVBH (không qua API)", onClick: () => guiDvbh(chonRows.filter((r) => r.xu_ly?.trang_thai === "sua").map((r) => r.id)) },
          { label: "Bỏ đánh dấu gửi", onClick: () => guiDvbh(chonRows.filter((r) => r.xu_ly?.gui_dvbh_luc).map((r) => r.id), true) },
          { label: "Bỏ xử lý (về Chờ)", onClick: () => xuLy(ids, "bo"), nguyHiem: true },
          { label: "Bỏ chọn", onClick: () => setChon(new Set()) },
        ] : [{ label: "Xuất DS sửa (Excel)", onClick: xuatDsSua },
          { label: "Đánh dấu đã gửi DVBH (không qua API)", onClick: () => guiDvbh(tat.filter((r) => ttCa(r) === "sua").map((r) => r.id)) }]} />
      {mo && <TamCa r={mo} duocSua={duocSua} onClose={() => setMo(null)} onXong={() => { setMo(null); lamMoi(); }} onXuLy={xuLy} />}
    </div>
  );
}

function TamCa({ r, duocSua, onClose, onXong, onXuLy }: { r: CaVD; duocSua: boolean; onClose: () => void; onXong: () => void;
  onXuLy: (ids: string[], h: "dung" | "bo", ghi?: string) => Promise<void> }) {
  const toast = useToast();
  const x = r.xu_ly, dn = r.de_nghi;
  const fmt = (n: number | null | undefined) => (n == null ? "" : Number(n).toLocaleString("vi-VN"));
  const [f, setF] = useState(dn ? { sp: fmt(dn.dt_sp), lk: fmt(dn.dt_lk), dv: fmt(dn.dt_dv) }
    : { sp: fmt(x?.trang_thai === "sua" ? x.dt_sp : r.goc_sp), lk: fmt(x?.trang_thai === "sua" ? x.dt_lk : r.goc_lk), dv: fmt(x?.trang_thai === "sua" ? x.dt_dv : r.goc_dv) });
  const [ghi, setGhi] = useState(dn ? "" : x?.ghi_chu ?? "");
  const [ct, setCt] = useState(false);
  const [dang, setDang] = useState(false);
  const so = (s: string) => Number(s.replace(/[^\d]/g, "") || 0);
  const tt = ttCa(r);
  const luong: MocLuong[] = [
    { k: "Phát hiện", l: r.van_de.join(", ") || "—", tt: "done", ngay: ngayDu(r.hoan_thanh), tip: `Hoàn thành ca ${gio(r.hoan_thanh)} · ${r.van_de.join(", ")}` },
    { k: "Xử lý", l: dn ? `Đề nghị SDT-${dn.id}` : x ? (x.trang_thai === "sua" ? "Sửa DT" : "Xác nhận đúng") : "Chờ sửa / xác nhận", tt: dn || x ? "done" : "cur",
      ngay: dn ? ngayDu(dn.luc) : x ? ngayDu(x.luc) : undefined,
      tip: dn ? `Đề nghị SDT-${dn.id} · ${dn.nguoi} · ${gio(dn.luc)}` : x ? `${x.trang_thai === "sua" ? "Sửa DT" : "Xác nhận đúng"} · ${x.nguoi} · ${gio(x.luc)}` : "Đang chờ xử lý" },
    { k: "Duyệt", l: tt === "dung" ? "Không cần" : "Duyệt đợt sửa DT", tt: dn ? "cur" : x?.trang_thai === "sua" ? "done" : "",
      tip: dn ? "Chờ Quản trị duyệt trong đợt (gom thứ Sáu 16:00 / ngày 25)" : x?.trang_thai === "sua" ? "Đã có hiệu lực" : "Chưa có đề nghị" },
    { k: "Gửi DVBH", l: tt === "dung" ? "Không cần (DT đúng)" : "Gửi DS sửa", tt: dn ? "" : tt === "dvbh" || tt === "gui" ? "done" : tt === "sua" ? "cur" : "",
      ngay: x?.gui_dvbh_luc ? ngayDu(x.gui_dvbh_luc) : undefined, tip: x?.gui_dvbh_luc ? `${x.gui_dvbh_nguoi} · ${gio(x.gui_dvbh_luc)}` : tt === "dung" ? "Bỏ qua — DT đúng" : "Chưa gửi" },
    { k: "DVBH sửa", l: tt === "dung" ? "Không cần" : "DVBH cập nhật DT gốc", tt: dn ? "" : tt === "dvbh" ? "done" : tt === "gui" ? "cur" : "",
      tip: tt === "dvbh" ? "Số DVBH đã trùng số sửa" : "Lần đồng bộ sau sẽ tự nhận" },
  ];
  const luu = async () => {
    setDang(true);
    if (!ghi.trim()) { toast("Ghi lý do đề nghị sửa DT"); return; }
    try { const k = await api.post<{ de_nghi: string }>("/ca-van-de/xu-ly", { ids: [r.id], hanh_dong: "sua", dt_sp: so(f.sp), dt_lk: so(f.lk), dt_dv: so(f.dv), ghi_chu: ghi });
      toast(`Đã lập đề nghị ${k.de_nghi} — chờ duyệt, chưa đổi số tính`); onXong(); }
    catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  const o = (k: "sp" | "lk" | "dv", l: string, goc: number) => (
    <label>{l} <span className="muted">· DVBH {tien(goc)}</span>
      <input inputMode="numeric" style={{ textAlign: "right" }} value={f[k]} disabled={!duocSua}
        onChange={(e) => { const d = e.target.value.replace(/[^\d]/g, ""); setF({ ...f, [k]: d === "" ? "" : Number(d).toLocaleString("vi-VN") }); }} /></label>
  );
  return (
    <TamTruot tieuDe={`Ca ${r.id} · ${r.id_ktv}`} onClose={onClose} rong={640}
      ft={<div style={{ display: "flex", gap: 8, flexWrap: "wrap", width: "100%" }}>
        {duocSua && (x?.trang_thai === "dung" || (dn && !dn.pa_id)) && <button className="btn" onClick={() => onXuLy([r.id], "bo").then(onXong)}>{dn ? "Huỷ đề nghị" : "Bỏ xử lý"}</button>}
        <button className="btn" onClick={onClose}>Đóng</button><span style={{ flex: 1 }} />
        {duocSua && x?.trang_thai !== "sua" && !dn?.pa_id && <button className="btn" onClick={() => onXuLy([r.id], "dung", ghi).then(onXong)}>Xác nhận DT đúng</button>}
        {duocSua && <button className="btn pri" disabled={dang} onClick={luu}>{dang ? "Đang lưu…" : dn ? "Lập lại đề nghị" : "Đề nghị sửa DT"}</button>}
      </div>}>
      <LuongMoc ds={luong} />
      <div style={{ display: "flex", alignItems: "center", margin: "6px 0 10px" }}>
        <span className="badge">{TT_NHAN[tt][0]}</span><span style={{ flex: 1 }} />
        <NutMoCaDvbh id={r.id} />
        <button className="lnk" onClick={() => setCt(!ct)}>{ct ? "▴ Thu gọn" : "▾ Xem chi tiết"}</button>
      </div>
      <ThongTinOdoo ma={r.id} dt={{ sp: r.goc_sp, lk: r.goc_lk, dv: r.goc_dv }} />
      {ct && <div className="ghichu" style={{ marginBottom: 10 }}>
        <div><b>KTV:</b> {r.ktv ?? r.id_ktv} · {r.khu_vuc ?? ""}</div>
        <div><b>Nơi:</b> {r.tinh ?? ""} · {r.huyen ?? ""} · <b>Hoàn thành:</b> {gio(r.hoan_thanh)}</div>
        <div><b>Yêu cầu:</b> {r.nhom_yeu_cau ?? ""} · {r.loai_yeu_cau ?? ""}</div>
        <div><b>Mô tả lỗi:</b> {r.mo_ta_loi ?? "—"}</div>
        <div><b>Đang tính:</b> DT LK {tien(r.dt_lk)} → cần mua {tien(r.can_mua)} {r.ly_do ? `(${r.ly_do})` : ""}</div>
        {x && <div><b>Xử lý:</b> {x.trang_thai === "sua" ? "Sửa DT" : "Xác nhận đúng"} · {x.nguoi} · {gio(x.luc)} · DVBH lúc đó SP {tien(x.goc_sp)} / LK {tien(x.goc_lk)} / DV {tien(x.goc_dv)}</div>}
        <KhoiLichSu loai="ca" ma={r.id} moSan />
      </div>}
      {dn && <p className="ghichu" style={{ color: "var(--cam, #ff9500)" }}>⏳ Đề nghị <b>SDT-{dn.id}</b>{dn.pa_id ? ` (từ phản ánh PA-${dn.pa_id})` : ""} · SP {tien(dn.dt_sp)} / LK <b>{tien(dn.dt_lk)}</b> / DV {tien(dn.dt_dv)}
        · {dn.nguoi} · {gio(dn.luc)}{dn.ghi_chu ? ` — ${dn.ghi_chu}` : ""}. Chờ duyệt đợt — app vẫn tính theo số đang tính.</p>}
      <div className="form-luoi">
        {o("sp", "DT sản phẩm", r.goc_sp)}
        {o("lk", "DT linh kiện", r.goc_lk)}
        {o("dv", "DT dịch vụ", r.goc_dv)}
        <label style={{ gridColumn: "1 / -1" }}>Ghi chú<textarea value={ghi} disabled={!duocSua} onChange={(e) => setGhi(e.target.value)}
          placeholder="Vd: KTV nhập nhầm DT dịch vụ sang sản phẩm / DT 8đ là ca test" /></label>
      </div>
      <p className="ghichu">Vấn đề: <b>{r.van_de.join(" · ") || "—"}</b>. "Đề nghị sửa DT": lưu đề nghị SDT-… chờ Quản trị duyệt trong đợt — <b>chưa đổi số tính</b>; duyệt xong app mới dùng số mới
        (giữ qua các lần đồng bộ) và gửi DVBH. Lập lại đề nghị thì đề nghị cũ bị thay. "Xác nhận DT đúng": giữ số DVBH (ca đã sửa thì không dùng được — đổi số phải qua đề nghị). Kỳ đã chốt không sửa được. Mỗi lần lưu ghi nhật ký.</p>
    </TamTruot>
  );
}

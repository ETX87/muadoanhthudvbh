import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { TamTruot, useThanhTren } from "../gd/ThanhTren";
import { NhacEo, type DemEo } from "../components/EoDt";
import { ThanhViec } from "../components/ThanhViec";
import { MaCaDvbh } from "../components/MoCaDvbh";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { useNhacNho } from "./NhacNho";
import { taiExcelCanMua } from "../lib/excelCanMua";
import { ngayDu, ngayNgan, thamSo, tien, useKy, kyNhan } from "../lib/ky";

export interface DongKtv {
  id_ktv: string; ten: string | null; nhom: string | null; tinh: string | null; truong_nhom: string | null; dang_hoat_dong: boolean;
  du_kt: number; so_ca: number; dt_lk: number; can_mua_ca: number; dieu_chinh: number; tong_can_mua: number;
  tien_ve: number; cat_ma: number; da_mua: number; tru_luong: number; no_chot: number; can_dat: number;
}
interface TongHopRes {
  ky: string; trang_thai: string; khoang_dt: [string, string]; khoang_tv: [string, string]; nguon_du_kt: string;
  ktv: DongKtv[]; so_ca: number; dem_ca: Record<string, number>; dem_tien_ve: Record<string, { n: number; tien: number }>;
  lan_chay: { loai: string; luc: string }[]; eo?: DemEo;
}
const soCls = (n: number) => (n > 0 ? "so-duong" : n < 0 ? "so-am" : "");
const NGUON_DU: Record<string, string> = { nhap_tay: "nhập tay (Excel chốt kỳ trước)", chot_ky_truoc: "chốt kỳ trước trong app", khong_co: "chưa có — coi là 0" };

export default function TongHop() {
  const { ky, den } = useKy();
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const ktvMo = sp.get("ktv");
  const { nhap } = useQuyen();
  const nn = useNhacNho();
  const soCao = (nn.data?.viec ?? []).filter((v) => v.muc_do === "cao").length;
  const q = useQuery({ queryKey: ["tong-hop", ky, den], queryFn: () => api.get<TongHopRes>(`/tong-hop?${thamSo(ky!, den)}`), enabled: !!ky });
  const d = q.data;
  useThanhTren({ tieuDe: "Tổng hợp theo KTV", phu: d ? `Ca CRM ${ngayNgan(d.khoang_dt[0])}→${ngayNgan(d.khoang_dt[1])} · Tiền về ${ngayNgan(d.khoang_tv[0])}→${ngayNgan(d.khoang_tv[1])}` : undefined }, [d?.khoang_dt?.[1], d?.khoang_tv?.[1]]);
  const tong = useMemo(() => {
    const t = { du: 0, can: 0, mua: 0, luong: 0, no: 0, dat: 0, soDat: 0 };
    for (const x of d?.ktv ?? []) { t.du += x.du_kt; t.can += x.tong_can_mua; t.mua += x.da_mua; t.luong += x.tru_luong; if (x.dang_hoat_dong) t.no += x.no_chot; t.dat += x.can_dat; if (x.can_dat > 0) t.soDat++; }
    return t;
  }, [d]);
  const cot: CotBang<DongKtv>[] = [
    { k: "id_ktv", l: "ID KTV", t: "text", m: "title" },
    { k: "ten", l: "Tên", t: "text", m: "sub", r: (r) => <span className="o-gon" title={r.ten ?? ""}>{r.ten ?? "—"}</span> },
    { k: "nhom", l: "Nhóm", t: "set", m: "badge" },
    { k: "tinh", l: "Tỉnh", t: "set" },
    { k: "truong_nhom", l: "Quản lý KV", t: "set", v: (r) => r.truong_nhom ?? "" },
    { k: "du_kt", l: "Còn thiếu kỳ trước", t: "num", al: "r", r: (r) => <span className={soCls(r.du_kt)}>{tien(r.du_kt)}</span> },
    { k: "so_ca", l: "Số ca", t: "num", al: "r" },
    { k: "dt_lk", l: "DT linh kiện", t: "num", al: "r", r: (r) => tien(r.dt_lk) },
    { k: "can_mua_ca", l: "Cần mua (ca)", t: "num", al: "r", r: (r) => tien(r.can_mua_ca) },
    { k: "dieu_chinh", l: "Điều chỉnh", t: "num", al: "r", r: (r) => tien(r.dieu_chinh) },
    { k: "tong_can_mua", l: "Tổng cần mua", t: "num", al: "r", r: (r) => <b>{tien(r.tong_can_mua)}</b> },
    { k: "tien_ve", l: "Tiền về KT", t: "num", al: "r", r: (r) => tien(r.tien_ve) },
    { k: "cat_ma", l: "Tiền cắt mã", t: "num", al: "r", r: (r) => tien(r.cat_ma) },
    { k: "da_mua", l: "Đã mua", t: "num", al: "r", r: (r) => <b>{tien(r.da_mua)}</b> },
    { k: "tru_luong", l: "Trừ lương", t: "num", al: "r", r: (r) => tien(r.tru_luong) },
    { k: "no_chot", l: "Nợ chốt kỳ", t: "num", al: "r", m: "amt", r: (r) => <b className={soCls(r.no_chot)}>{tien(r.no_chot)}</b> },
    { k: "can_dat", l: "Cần đặt hàng", t: "num", al: "r", r: (r) => (r.can_dat ? <b className="so-duong">{tien(r.can_dat)}</b> : "—") },
    { k: "hd", l: "Trạng thái", t: "set", v: (r) => (r.dang_hoat_dong ? "Đang hoạt động" : "Đã nghỉ"), m: "meta" },
  ];
  const lanCuoi = (l: string) => d?.lan_chay.filter((x) => x.loai.startsWith(l)).map((x) => x.luc).sort().pop();
  const tv = d?.dem_tien_ve ?? {};
  return (
    <div className="gd-p">
      {!ky ? <div className="empty">Chưa có kỳ nào — vào Nhập liệu để đồng bộ DVBH / import file kế toán.</div> : <>
        <div className="g5" style={{ marginBottom: 12 }}>
          <Kpi l="Còn thiếu kỳ trước" v={tien(tong.du)} s={NGUON_DU[d?.nguon_du_kt ?? "khong_co"]} />
          <Kpi l="Tổng cần mua" v={tien(tong.can)} s={<>{d?.so_ca ?? 0} ca · {d?.dem_ca?.["Cần mua"] ?? 0} ca cần mua<br />Ca CRM {ngayNgan(d?.khoang_dt[0])} → {ngayNgan(d?.khoang_dt[1])}</>} />
          <Kpi l="Đã mua" v={tien(tong.mua)} s={<>{tv.mua?.n ?? 0} phiếu hợp lệ<br />Tiền về {ngayNgan(d?.khoang_tv[0])} → {ngayNgan(d?.khoang_tv[1])}</>} cls="ok" />
          <Kpi l="Trừ lương" v={tien(tong.luong)} />
          <Kpi l="Nợ chốt kỳ" v={tien(tong.no)} s="KTV đang hoạt động · âm = mua dư" cls={tong.no > 0 ? "red" : "ok"} />
          <Kpi l="Cần đặt hàng" v={tien(tong.dat)} s={`${tong.soDat} KTV còn thiếu`} cls="red" />
        </div>
        <div className="muted" style={{ fontSize: 12.5, margin: "0 2px 10px" }}>
          {kyNhan(ky)} · Đồng bộ DVBH gần nhất: {lanCuoi("dong_bo") ?? lanCuoi("import_dvbh") ?? "chưa"} · Import MISA gần nhất: {lanCuoi("import_misa") ?? "chưa"}
          {!!d?.eo && !!(d.eo.chua_gui + d.eo.cho_eo + d.eo.khong_duyet) && <> · <NhacEo d={d.eo} /></>}
          {soCao > 0 && <> · <a className="lnk" style={{ color: "var(--coral-600)" }} onClick={() => nav(`/nhac-nho?${thamSo(ky, den)}`)}>⚠ {soCao} dữ liệu chưa khai báo đủ — xem Nhắc nhở</a></>}
          {(tv.chua_ma?.n ?? 0) > 0 && <> · <a className="lnk" onClick={() => nav(`/tien-ve?${thamSo(ky, den)}`)}>⚠ {tv.chua_ma!.n} phiếu mua LK chưa có mã kế toán</a></>}
        </div>
        <BangDemo id="tong-hop-ktv" cot={cot} dong={d?.ktv ?? []} tieuDe="KTV / CTV / Trạm" khoa={(r) => r.id_ktv} soDongTrang={[20, 50, 100, 500]}
          xuatRieng={async (rs) => { const n = await taiExcelCanMua(ky, den, rs.map((r) => r.id_ktv)); return `Đã tải Excel 3 sheet: ${n.ktv} KTV · ${n.ca} ca có doanh thu · ${n.tien_ve} dòng tiền về`; }}
          bam={(r) => { const n = new URLSearchParams(sp); n.set("ktv", r.id_ktv); setSp(n); }}
          anMacDinh={["tinh", "truong_nhom", "dieu_chinh", "tien_ve", "cat_ma"]} tenFile={`tong-hop-${ky}${den ? "-den-" + den : ""}`}
          chanCot={(rs) => ({ du_kt: tien(rs.reduce((s, x) => s + x.du_kt, 0)), tong_can_mua: tien(rs.reduce((s, x) => s + x.tong_can_mua, 0)),
            da_mua: tien(rs.reduce((s, x) => s + x.da_mua, 0)), tru_luong: tien(rs.reduce((s, x) => s + x.tru_luong, 0)),
            no_chot: tien(rs.reduce((s, x) => s + x.no_chot, 0)), can_dat: tien(rs.reduce((s, x) => s + x.can_dat, 0)) })}
          trong={q.isLoading ? "Đang tính…" : "Chưa có số liệu kỳ này"} />
        {nhap && <ThanhViec buoc={d?.trang_thai === "da_chot" ? "Đã chốt" : "Đang mở"} vaiTro={<VaiTroToi />}
          moTa={d?.trang_thai === "da_chot" ? "Kỳ đã chốt — số liệu sửa sau sẽ cần lý do" : "Thứ 6: đồng bộ DVBH + import file MISA → số chốt đến hết thứ 5"}
          chinh={{ label: "Đồng bộ & Import", onClick: () => nav(`/nhap?${thamSo(ky, den)}`) }}
          phu={[{ label: "Chốt kỳ", onClick: () => nav(`/chot-ky?${thamSo(ky, den)}`) }, { label: "Theo tuần", onClick: () => nav(`/theo-tuan?${thamSo(ky, den)}`) }]} />}
      </>}
      {ktvMo && ky && <ChiTietKtv id={ktvMo} ky={ky} den={den} onClose={() => { const n = new URLSearchParams(sp); n.delete("ktv"); setSp(n); }} />}
    </div>
  );
}

const LY_DO_TV: Record<string, string> = { mua: "Mua linh kiện", hoa_don: "Xuất hoá đơn", khong_nv: "Không có mã NV", chua_ma: "Chưa có mã KT", ngoai_nhom: "Ngoài nhóm phải mua" };
function ChiTietKtv({ id, ky, den, onClose }: { id: string; ky: string; den: string; onClose: () => void }) {
  const [mo, setMo] = useState(false);
  const q = useQuery({ queryKey: ["ktv", id, ky, den], queryFn: () => api.get<any>(`/ktv/${encodeURIComponent(id)}?${thamSo(ky, den)}`) });
  const x: DongKtv | null = q.data?.dong ?? null;
  const ds = x ? [
    { k: "Kỳ trước", l: `Còn thiếu ${tien(x.du_kt)}`, tt: "done" as const, ngay: tien(x.du_kt), tip: "Còn thiếu chốt kỳ trước (âm = mua dư)" },
    { k: "Cần mua", l: `${x.so_ca} ca · ${tien(x.tong_can_mua)}`, tt: "done" as const, ngay: tien(x.tong_can_mua), tip: `Ca: ${tien(x.can_mua_ca)} · Điều chỉnh: ${tien(x.dieu_chinh)}` },
    { k: "Đã mua", l: tien(x.da_mua), tt: "done" as const, ngay: tien(x.da_mua), tip: `Tiền về KT: ${tien(x.tien_ve)} · Cắt mã: ${tien(x.cat_ma)}` },
    { k: "Trừ lương", l: tien(x.tru_luong), tt: (x.tru_luong ? "done" : "") as "done" | "", ngay: tien(x.tru_luong) },
    { k: x.can_dat > 0 ? "Cần đặt" : "Đã đủ", l: tien(x.no_chot), tt: "cur" as const, ngay: tien(x.no_chot), tip: "Nợ chốt kỳ" },
  ] : [];
  return (
    <TamTruot tieuDe={<>{id} {x?.ten ? `· ${x.ten}` : ""}</>} onClose={onClose} rong={980}>
      {q.isLoading ? <div className="empty">Đang tải…</div> : !x ? <div className="empty">KTV không có số liệu kỳ này.</div> : <>
        <div className="muted" style={{ fontSize: 12.5, marginBottom: 6 }}>{x.nhom ?? "—"} · {x.tinh ?? "—"} · {x.dang_hoat_dong ? "Đang hoạt động" : "Đã nghỉ"} · Mã KT: {(q.data.ma_kt ?? []).join(", ") || "—"}</div>
        <LuongTien ds={ds} />
        <div style={{ display: "flex", gap: 10, alignItems: "center", margin: "6px 0" }}>
          <b className={soCls(x.no_chot)} style={{ fontSize: 18 }}>{x.can_dat > 0 ? `Cần đặt hàng ${tien(x.can_dat)}` : x.no_chot < 0 ? `Mua dư ${tien(-x.no_chot)}` : "Đã đủ"}</b>
          <span style={{ flex: 1 }} /><Link className="lnk" to={`/ho-so?ids=${encodeURIComponent(id)}&ky=${ky}`}>Hồ sơ mọi kỳ</Link><button className="lnk" onClick={() => setMo(!mo)}>{mo ? "▴ Thu gọn" : "▾ Xem chi tiết"}</button>
        </div>
        {mo && <>
          <BangDemo id="ktv-ca" lenTren={false} tieuDe="Ca DVBH" dong={q.data.ca} khoa={(r: any) => r.id} max={500} tenFile={`ca-${id}-${ky}`}
            cot={[{ k: "id", l: "Mã ca", t: "text", r: (r: any) => <MaCaDvbh id={r.id} /> }, { k: "hoan_thanh", l: "Hoàn thành", t: "date", r: (r: any) => ngayDu(r.hoan_thanh) },
              { k: "tinh", l: "Tỉnh", t: "set" }, { k: "huyen", l: "Huyện", t: "set" },
              { k: "loai_yeu_cau", l: "Loại yêu cầu", t: "set", v: (r: any) => r.loai_yeu_cau ?? "" },
              { k: "mo_ta_loi", l: "Mô tả lỗi", t: "text", r: (r: any) => <span className="o-gon" title={r.mo_ta_loi ?? ""}>{r.mo_ta_loi ?? ""}</span> }, { k: "dt_lk", l: "DT LK", t: "num", al: "r", r: (r: any) => tien(r.dt_lk) },
              { k: "ly_do", l: "Không cần mua vì", t: "set", v: (r: any) => r.ly_do || "Cần mua" }, { k: "can_mua", l: "Phải mua", t: "num", al: "r", r: (r: any) => tien(r.can_mua) }]} />
          <div style={{ height: 12 }} />
          <BangDemo id="ktv-tv" lenTren={false} tieuDe="Phiếu thu kế toán" dong={q.data.tien_ve} khoa={(r: any) => `${r.so_ct}#${r.dong}`} max={500} tenFile={`tien-ve-${id}-${ky}`}
            cot={[{ k: "so_ct", l: "Số CT", t: "text" }, { k: "ngay_ht", l: "Ngày HT", t: "date" }, { k: "so_tien", l: "Số tiền", t: "num", al: "r", r: (r: any) => tien(r.so_tien) },
              { k: "loai", l: "Phân loại", t: "set", v: (r: any) => LY_DO_TV[r.loai] ?? r.loai }, { k: "ten_dt", l: "Đối tượng", t: "text" }, { k: "dien_giai", l: "Diễn giải", t: "text", r: (r: any) => <span className="o-gon" title={r.dien_giai}>{r.dien_giai}</span> }]} />
          <div style={{ height: 12 }} />
          <BangDemo id="ktv-khoan" lenTren={false} tieuDe="Khoản tay (trừ lương / cắt mã / điều chỉnh)" dong={q.data.khoan} khoa={(r: any) => r.id} max={200}
            cot={[{ k: "loai", l: "Loại", t: "set", v: (r: any) => ({ tru_luong: "Trừ lương", cat_ma: "Cắt mã", dieu_chinh: "Điều chỉnh" } as any)[r.loai] },
              { k: "so_tien", l: "Số tiền", t: "num", al: "r", r: (r: any) => tien(r.so_tien) }, { k: "ghi_chu", l: "Ghi chú", t: "text" }, { k: "tao_luc", l: "Tạo lúc", t: "date" }]} />
        </>}
      </>}
    </TamTruot>
  );
}

/** Luong ngang dang duong (giong LuongMoc / .flow) nhung moc hien SO TIEN, khong co nhan dung han / tre han. */
function LuongTien({ ds }: { ds: { k: string; l: string; tt: "done" | "cur" | ""; ngay?: string; tip?: string }[] }) {
  return (
    <div className="flow">
      {ds.map((m, i) => (
        <div key={m.k} className={`st ${m.tt}`} title={m.tip}>
          <div className="dot">{m.tt === "done" ? "✓" : i + 1}</div>
          <div className="k">{m.k}</div><div className="nm">{m.k}</div>
          <div className="dl tnum" style={{ fontWeight: 650 }}>{m.ngay}</div>
        </div>
      ))}
    </div>
  );
}

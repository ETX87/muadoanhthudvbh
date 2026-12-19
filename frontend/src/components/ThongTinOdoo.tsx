import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { tien } from "../lib/ky";

/**
 * Thong tin co ban 1 ca doc tu API ca Odoo cua Giam doc (backend /api/ca-odoo/:ma, dem 30 phut) - hien trong tam chi tiet ca
 * (chu he thong 2026-12-19). So tien LK / DV Odoo dat canh DT DVBH de soat nhanh. Khong hien ten khach, link anh.
 * KHONG tu tai khi mo ca (chu he thong: "ca nao can check se an nut dong bo du lieu ve, con khong thi ko can load") - bam nut moi goi API
 * (tiet kiem luot API ben cap); da tai trong phien thi mo lai ca hien luon.
 */
interface CaOdoo {
  ma: string; cong_ty: string | null; trang_thai: string | null; xong: boolean; loai_dv: string | null; hang: string | null;
  san_pham: string | null; nhom_sp: string | null; serial: string | null; ngay_mua: string | null;
  tiep_nhan: string | null; hoan_thanh: string | null; dong_ca: string | null; kenh: string | null; nhom_kh: string | null;
  ktv: string | null; noi_xu_ly: string | null; cach_xu_ly: string | null; vung: string | null;
  tinh_cu: string | null; huyen_cu: string | null; tinh_moi: string | null;
  hien_tuong: string | null; mo_ta: string | null; nhom_viec: string | null; loai_viec: string | null;
  tien_lk: number | null; tien_dv: number | null; da_thu: number | null; co_phi: boolean; da_nop_tien: boolean;
  sla_tre: boolean; sla_tre_gio: number | null; ly_do_tre: string | null; jobcard_dmx: string | null; phieu_bh: string | null;
  loi: { linh_kien: string | null; danh_gia: string | null; hien_tuong: string | null; xu_ly: string | null; ghi_chu: string | null }[];
  phieu: { ma: string | null; linh_kien: string | null; so_luong: number | null; trang_thai: string | null; tinh_trang_loi: string | null }[];
  lich_hen: number; anh_video: number; cap_nhat: string | null;
}

/** ISO UTC -> "dd/mm/yyyy HH:mm" gio VN */
const gioVN = (s: string | null) => {
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.split("-").reverse().join("/");
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export function ThongTinOdoo({ ma, dt }: { ma: string; dt?: { sp: number; lk: number; dv: number } }) {
  const qc = useQueryClient();
  const daCo = qc.getQueryData(["ca-odoo", ma]) !== undefined;
  const [bat, setBat] = useState(daCo);
  const q = useQuery({ queryKey: ["ca-odoo", ma], queryFn: () => api.get<{ ca: CaOdoo | null }>(`/ca-odoo/${encodeURIComponent(ma)}`),
    staleTime: Infinity, gcTime: 60 * 60_000, retry: false, enabled: bat });
  const dongBo = () => { if (!bat) setBat(true); else q.refetch(); };
  const o = q.data?.ca;
  const dong = (l: string, v: React.ReactNode) => (v === null || v === undefined || v === "" ? null :
    <div style={{ display: "contents" }}><span className="muted">{l}</span><span>{v}</span></div>);
  const lechLk = !!o && !!dt && o.tien_lk != null && o.tien_lk !== dt.lk;
  const lechDv = !!o && !!dt && o.tien_dv != null && o.tien_dv !== dt.dv;
  return (
    <div className="card" style={{ padding: "12px 14px", margin: "10px 0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <b>Thông tin ca từ Odoo</b>
        {o && <span className={`badge ${o.xong ? "b-ok" : "b-warn"}`}>{o.trang_thai ?? "—"}</span>}
        <span style={{ flex: 1 }} />
        {o?.cap_nhat && <span className="muted" style={{ fontSize: 11 }}>bản sao Odoo lúc {gioVN(o.cap_nhat)}</span>}
        <button className="btn" disabled={q.isFetching} onClick={dongBo}>{q.isFetching ? "Đang đồng bộ…" : bat ? "⟳ Đồng bộ lại" : "⟳ Đồng bộ từ Odoo"}</button>
      </div>
      {!bat && <div className="muted" style={{ fontSize: 13 }}>Cần kiểm tra ca này thì bấm "Đồng bộ từ Odoo" để lấy trạng thái, tiền LK / DV, sản phẩm, lỗi linh kiện.</div>}
      {q.isFetching && !q.data && <div className="muted">Đang tải từ API ca Odoo…</div>}
      {q.isError && <div className="muted">{loiVN(q.error)}</div>}
      {q.data && !o && <div className="muted">Odoo không có ca {ma}.</div>}
      {o && <>
        <div style={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "4px 12px", fontSize: 13 }}>
          {dong("Tiền LK / DV (Odoo)", <>
            <b style={{ color: lechLk ? "var(--orange, #ff9500)" : undefined }}>{tien(o.tien_lk ?? 0)}</b> / <b style={{ color: lechDv ? "var(--orange, #ff9500)" : undefined }}>{tien(o.tien_dv ?? 0)}</b>
            {dt && <span className="muted"> · DVBH: LK {tien(dt.lk)} / DV {tien(dt.dv)}{dt.sp ? ` / SP ${tien(dt.sp)}` : ""}</span>}
            {(lechLk || lechDv) && <span className="badge b-warn" style={{ marginLeft: 6 }}>Khác DVBH</span>}
          </>)}
          {dong("Đã thu", o.da_thu != null ? <>{tien(o.da_thu)}{o.co_phi ? " · có phí" : " · không phí"}{o.da_nop_tien ? " · đã nộp tiền" : ""}</> : null)}
          {dong("Loại", [o.loai_dv, o.cong_ty, o.kenh, o.nhom_kh].filter(Boolean).join(" · "))}
          {dong("Sản phẩm", [o.san_pham, o.serial && `SN ${o.serial}`, o.ngay_mua && `mua ${gioVN(o.ngay_mua)}`].filter(Boolean).join(" · "))}
          {dong("Hiện tượng", [o.hien_tuong, o.loai_viec].filter(Boolean).join(" · "))}
          {dong("Mô tả", o.mo_ta)}
          {dong("KTV / nơi xử lý", [o.ktv, o.noi_xu_ly, o.cach_xu_ly].filter(Boolean).join(" · "))}
          {dong("Khu vực", [o.vung, o.huyen_cu, o.tinh_cu, o.tinh_moi && o.tinh_moi !== o.tinh_cu ? `(mới: ${o.tinh_moi})` : null].filter(Boolean).join(" · "))}
          {dong("Tiếp nhận → xong", `${gioVN(o.tiep_nhan)} → ${gioVN(o.hoan_thanh) || "chưa xong"}`)}
          {dong("SLA", o.sla_tre ? `Trễ ${o.sla_tre_gio != null ? `${o.sla_tre_gio.toLocaleString("vi-VN")} giờ` : ""}${o.ly_do_tre ? ` · ${o.ly_do_tre}` : ""}` : "Đúng hạn")}
          {dong("Jobcard ĐMX", o.jobcard_dmx)}
        </div>
        {!!o.loi.length && <div style={{ marginTop: 8, fontSize: 13 }}><b>Lỗi / linh kiện</b>
          {o.loi.map((l, i) => <div key={i}>• {[l.linh_kien, l.danh_gia, l.xu_ly].filter(Boolean).join(" · ")}{l.ghi_chu ? <span className="muted"> — {l.ghi_chu}</span> : null}</div>)}</div>}
        {!!o.phieu.length && <div style={{ marginTop: 6, fontSize: 13 }}><b>Phiếu bảo hành LK</b>
          {o.phieu.map((p, i) => <div key={i}>• {[p.ma, p.linh_kien, p.so_luong != null ? `SL ${p.so_luong}` : null, p.tinh_trang_loi, p.trang_thai].filter(Boolean).join(" · ")}</div>)}</div>}
        <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>{o.lich_hen} lịch hẹn · {o.anh_video} ảnh / video — xem đầy đủ bên DVBH.</div>
      </>}
    </div>
  );
}

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { KhoiLichSu } from "../components/LichSu";
import { MaCaDvbh, NutMoCaDvbh } from "../components/MoCaDvbh";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { kyCong, kyNhan, ngayDu, thamSo, tien, useKy } from "../lib/ky";

interface Ca {
  id: string; ky: string; ky_goc: string; id_ktv: string; ktv: string | null; khu_vuc: string | null; tinh: string | null; huyen: string | null;
  tiep_nhan: string | null; hoan_thanh: string; dt_sp: number; dt_lk: number; dt_dv: number; la_b2b: number; xuat_hd: number;
  mo_ta_loi: string | null; nhom_yeu_cau: string | null; loai_yeu_cau: string | null;
  van_can_mua: number; chuyen_ky: string | null; ghi_chu: string | null; ly_do: string; ty_le: number; can_mua: number; tuan: string;
}

export default function CaDvbh() {
  const { ky, den, daChot } = useKy();
  const { nhap } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const [chon, setChon] = useState<Set<string | number>>(new Set());
  const [xem, setXem] = useState<Ca | null>(null);
  const [tam, setTam] = useState<null | { loai: "van" | "bo" | "chuyen" | "ghichu" }>(null);
  const q = useQuery({ queryKey: ["ca", ky, den], queryFn: () => api.get<{ ca: Ca[] }>(`/ca?${thamSo(ky!, den)}`), enabled: !!ky });
  const ca = q.data?.ca ?? [];
  useThanhTren({ tieuDe: "Ca DVBH trong kỳ" }, []);
  const cot: CotBang<Ca>[] = [
    { k: "id", l: "Mã ca", t: "text", m: "title", r: (r) => <MaCaDvbh id={r.id} /> },
    { k: "id_ktv", l: "ID KTV", t: "text", m: "sub" },
    { k: "khu_vuc", l: "Khu vực", t: "set" },
    { k: "tinh", l: "Tỉnh", t: "set" },
    { k: "huyen", l: "Quận / Huyện", t: "text" },
    { k: "nhom_yeu_cau", l: "Nhóm yêu cầu", t: "set", v: (r) => r.nhom_yeu_cau ?? "" },
    { k: "loai_yeu_cau", l: "Loại yêu cầu", t: "set", v: (r) => r.loai_yeu_cau ?? "" },
    { k: "mo_ta_loi", l: "Mô tả lỗi", t: "text", r: (r) => <span className="o-gon" title={r.mo_ta_loi ?? ""}>{r.mo_ta_loi ?? ""}</span> },
    { k: "tiep_nhan", l: "Tiếp nhận", t: "date", v: (r) => r.tiep_nhan?.slice(0, 10) ?? "" },
    { k: "hoan_thanh", l: "Hoàn thành", t: "date", v: (r) => r.hoan_thanh.slice(0, 10) },
    { k: "dt_sp", l: "DT sản phẩm", t: "num", al: "r", r: (r) => tien(r.dt_sp) },
    { k: "dt_lk", l: "DT linh kiện", t: "num", al: "r", r: (r) => tien(r.dt_lk), m: "amt" },
    { k: "dt_dv", l: "DT dịch vụ", t: "num", al: "r", r: (r) => tien(r.dt_dv) },
    { k: "nhom", l: "B2B", t: "set", v: (r) => (r.la_b2b ? (r.van_can_mua ? "B2B · vẫn cần mua" : "B2B") : "Không") },
    { k: "xuat_hd", l: "Hoá đơn", t: "set", v: (r) => (r.xuat_hd ? "Có" : "Không") },
    { k: "ly_do", l: "Cần mua?", t: "set", v: (r) => r.ly_do || "Cần mua", m: "badge",
      r: (r) => <span className={`badge ${r.ly_do ? "" : "b-warn"}`}>{r.ly_do || "Cần mua"}</span> },
    { k: "ty_le", l: "Tỷ lệ", t: "num", al: "r", r: (r) => `${(r.ty_le * 100).toLocaleString("vi-VN")}%` },
    { k: "can_mua", l: "Tiền phải mua", t: "num", al: "r", r: (r) => <b>{tien(r.can_mua)}</b> },
    { k: "chuyen_ky", l: "Chuyển kỳ", t: "set", v: (r) => (r.chuyen_ky ? `Từ ${r.ky_goc}` : "") },
    { k: "ghi_chu", l: "Ghi chú", t: "text", r: (r) => <span className="o-gon" title={r.ghi_chu ?? ""}>{r.ghi_chu ?? ""}</span> },
  ];
  const ids = [...chon].map(String);
  const luu = async (body: Record<string, unknown>) => {
    try {
      await api.put("/ca/dieu-chinh", { ids, ...body });
      toast(`Đã cập nhật ${ids.length} ca`); setChon(new Set()); setTam(null);
      qc.invalidateQueries({ queryKey: ["ca"] }); qc.invalidateQueries({ queryKey: ["tong-hop"] });
    } catch (e) { toast(loiVN(e)); }
  };
  return (
    <div className="gd-p">
      <BangDemo id="ca-dvbh" cot={cot} dong={ca} tieuDe="Ca DVBH" khoa={(r) => r.id} chon={nhap ? chon : undefined} onChon={nhap ? setChon : undefined} soDongTrang={[20, 50, 100, 200]} bam={setXem}
        anMacDinh={["khu_vuc", "tiep_nhan", "dt_sp", "dt_dv", "ty_le", "chuyen_ky"]} tenFile={`ca-dvbh-${ky}`}
        chanCot={(rs) => ({ dt_lk: tien(rs.reduce((s, x) => s + x.dt_lk, 0)), can_mua: tien(rs.reduce((s, x) => s + x.can_mua, 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Chưa có ca — bấm Đồng bộ DVBH ở màn Nhập liệu"} />
      {nhap && <ThanhViec buoc={chon.size ? `Đã chọn ${chon.size} ca` : "Ca DVBH"} buocXanh={chon.size > 0} vaiTro={<VaiTroToi />}
        moTa={chon.size ? "Bật / tắt ngoại lệ B2B, chuyển kỳ, ghi chú cho các ca đã tick" : "Tick ca B2B ngoại lệ → \"Vẫn cần mua\""}
        chinh={chon.size ? { label: "Vẫn cần mua", onClick: () => setTam({ loai: "van" }) } : null}
        phu={chon.size ? [{ label: "Bỏ \"vẫn cần mua\"", onClick: () => setTam({ loai: "bo" }) }, { label: "Chuyển kỳ…", onClick: () => setTam({ loai: "chuyen" }) },
          { label: "Ghi chú…", onClick: () => setTam({ loai: "ghichu" }) }, { label: "Bỏ chọn", onClick: () => setChon(new Set()) }] : []} />}
      {xem && <TamTruot tieuDe={`Ca ${xem.id} · ${xem.id_ktv}`} onClose={() => setXem(null)} rong={640} chan={<NutMoCaDvbh id={xem.id} />}>
        <div style={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "6px 14px", fontSize: 14 }}>
          <span className="muted">Hoàn thành</span><span>{ngayDu(xem.hoan_thanh)} · {xem.tinh ?? ""} · {xem.huyen ?? ""}</span>
          <span className="muted">Yêu cầu</span><span>{[xem.nhom_yeu_cau, xem.loai_yeu_cau].filter(Boolean).join(" · ") || "—"}</span>
          <span className="muted">Mô tả lỗi</span><span>{xem.mo_ta_loi ?? "—"}</span>
          <span className="muted">DT SP / LK / DV</span><span>{tien(xem.dt_sp)} / <b>{tien(xem.dt_lk)}</b> / {tien(xem.dt_dv)}</span>
          <span className="muted">Tiền phải mua</span><span><b>{tien(xem.can_mua)}</b>{xem.ly_do ? ` · ${xem.ly_do}` : ` · ${(xem.ty_le * 100).toLocaleString("vi-VN")}%`}</span>
          {xem.ghi_chu && <><span className="muted">Ghi chú</span><span>{xem.ghi_chu}</span></>}
        </div>
        <KhoiLichSu loai="ca" ma={xem.id} />
      </TamTruot>}
      {tam && ky && <TamDieuChinh loai={tam.loai} ky={ky} daChot={daChot} soCa={ids.length} onClose={() => setTam(null)} onLuu={luu} />}
    </div>
  );
}

function TamDieuChinh({ loai, ky, daChot, soCa, onClose, onLuu }: { loai: "van" | "bo" | "chuyen" | "ghichu"; ky: string; daChot: boolean; soCa: number;
  onClose: () => void; onLuu: (b: Record<string, unknown>) => void }) {
  const [kyMoi, setKyMoi] = useState(kyCong(ky, 1));
  const [ghi, setGhi] = useState("");
  const [lyDo, setLyDo] = useState("");
  const tieuDe = { van: "Vẫn cần mua (ngoại lệ B2B)", bo: "Bỏ \"vẫn cần mua\"", chuyen: "Chuyển kỳ tính", ghichu: "Ghi chú ca" }[loai];
  const ok = () => onLuu({
    ...(loai === "van" ? { van_can_mua: 1 } : loai === "bo" ? { van_can_mua: 0 } : loai === "chuyen" ? { chuyen_ky: kyMoi || null } : {}),
    ...(ghi || loai === "ghichu" ? { ghi_chu: ghi } : {}), ly_do: lyDo || undefined,
  });
  return (
    <TamTruot tieuDe={`${tieuDe} — ${soCa} ca`} onClose={onClose} nutOk="Lưu" onOk={ok}>
      <div className="form-luoi">
        {loai === "chuyen" && <label>Tính vào kỳ
          <select value={kyMoi} onChange={(e) => setKyMoi(e.target.value)}>
            <option value="">(Bỏ chuyển — theo ngày hoàn thành)</option>
            {[-2, -1, 1, 2].map((d) => kyCong(ky, d)).map((k) => <option key={k} value={k}>{kyNhan(k)}</option>)}
          </select></label>}
        <label>Ghi chú<textarea value={ghi} onChange={(e) => setGhi(e.target.value)} placeholder="Vd: ca B2B khách lẻ trả tiền LK cho KTV" /></label>
        {daChot && <label>Lý do sửa kỳ đã chốt (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label>}
      </div>
      <p className="ghichu">Điều chỉnh giữ nguyên qua các lần đồng bộ DVBH. Mỗi lần lưu ghi nhật ký.</p>
    </TamTruot>
  );
}

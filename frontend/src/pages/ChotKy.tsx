import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { TamTruot, useThanhTren, useToast } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { useQuyen, VaiTroToi } from "../lib/quyen";
import { kyCong, kyNhan, ngayDu, useKy, type KyRow } from "../lib/ky";

export function ChotKy() {
  const { ky, ds, daChot } = useKy();
  const { quanTri } = useQuyen();
  const qc = useQueryClient();
  const toast = useToast();
  const [mo, setMo] = useState(false);
  const [lyDo, setLyDo] = useState("");
  useThanhTren({ tieuDe: "Chốt kỳ" }, []);
  const sau = ds.find((x) => x.ky === (ky ? kyCong(ky, 1) : ""));
  const khoa = daChot && sau?.trang_thai === "da_chot";
  const chot = async () => {
    try {
      const r = await api.post<any>("/chot-ky", { ky, ly_do: lyDo || undefined });
      toast(`Đã chốt ${kyNhan(ky!)}: ${r.so_ktv} KTV, cần đặt hàng ${Math.round(r.can_dat).toLocaleString("vi-VN")}`);
      setMo(false); setLyDo(""); qc.invalidateQueries();
    } catch (e) { toast(loiVN(e)); }
  };
  return (
    <div className="gd-p">
      <BangDemo<KyRow> id="ds-ky" dong={ds} tieuDe="Các kỳ" khoa={(r) => r.ky}
        cot={[{ k: "ky", l: "Kỳ", t: "set", v: (r) => kyNhan(r.ky), m: "title" }, { k: "trang_thai", l: "Trạng thái", t: "set", v: (r) => (r.trang_thai === "da_chot" ? "Đã chốt" : "Đang mở"), m: "badge" },
          { k: "so_ca", l: "Số ca", t: "num", al: "r" }, { k: "ca_moi_nhat", l: "Ca mới nhất", t: "date" }, { k: "so_phieu", l: "Số phiếu thu", t: "num", al: "r" },
          { k: "tv_moi_nhat", l: "Phiếu mới nhất", t: "date" }, { k: "chot_luc", l: "Chốt lúc", t: "date", r: (r) => (r.chot_luc ? `${ngayDu(r.chot_luc)} ${r.chot_luc.slice(11, 16)}` : "—") },
          { k: "chot_boi", l: "Người chốt", t: "set" }]} />
      <div className="card ghichu" style={{ padding: 14, marginTop: 14 }}>
        <b>Khi nào chốt:</b> sau khi có file MISA đủ tháng (hết ngày cuối tháng) — doanh thu đã đủ từ ngày 25. Chốt = lưu ảnh số liệu từng KTV;
        "Nợ chốt kỳ" thành "Còn thiếu kỳ trước" của kỳ sau. Kỳ đã chốt vẫn sửa được (có lý do, ghi nhật ký) tới khi kỳ kế tiếp chốt — sửa xong bấm "Chốt lại".
      </div>
      {ky && quanTri && <ThanhViec buoc={kyNhan(ky)} vaiTro={<VaiTroToi />} moTa={khoa ? "Đã khoá — kỳ kế tiếp đã chốt" : daChot ? "Đã chốt — có thể chốt lại (cần lý do)" : "Đang mở"}
        chinh={khoa ? null : { label: daChot ? "Chốt lại" : "Chốt kỳ", onClick: () => setMo(true) }} />}
      {mo && ky && <TamTruot tieuDe={`${daChot ? "Chốt lại" : "Chốt"} ${kyNhan(ky)}`} onClose={() => setMo(false)} nutOk={daChot ? "Chốt lại" : "Chốt kỳ"} onOk={chot}>
        <p className="ghichu">Số liệu tính đến hết kỳ (không theo ô ngày). Sau khi chốt, kỳ {kyNhan(kyCong(ky, 1))} lấy nợ chốt làm số dư đầu kỳ (trừ khi đã nhập số dư tay).</p>
        {daChot && <div className="form-luoi"><label>Lý do chốt lại (bắt buộc)<input value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></label></div>}
      </TamTruot>}
    </div>
  );
}

export function NhatKy() {
  useThanhTren({ tieuDe: "Nhật ký sửa" }, []);
  const q = useQuery({ queryKey: ["nhat-ky"], queryFn: () => api.get<{ rows: any[] }>("/nhat-ky") });
  return (
    <div className="gd-p">
      <BangDemo id="nhat-ky" dong={q.data?.rows ?? []} tieuDe="Nhật ký" khoa={(r: any) => r.id} soDongTrang={[20, 50, 100]}
        cot={[{ k: "luc", l: "Lúc", t: "date", r: (r: any) => `${ngayDu(r.luc)} ${r.luc.slice(11, 16)}` }, { k: "nguoi", l: "Người", t: "set" },
          { k: "hanh_dong", l: "Hành động", t: "set", m: "title" }, { k: "ky", l: "Kỳ", t: "set" }, { k: "doi_tuong", l: "Đối tượng", t: "text" },
          { k: "ly_do", l: "Lý do", t: "text" }, { k: "truoc", l: "Trước", t: "text", r: (r: any) => <span className="o-gon" title={r.truoc}>{r.truoc}</span> },
          { k: "sau", l: "Sau", t: "text", r: (r: any) => <span className="o-gon" title={r.sau}>{r.sau}</span> }]} />
    </div>
  );
}

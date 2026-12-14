import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { Kpi } from "../gd/Khoi";
import { useThanhTren } from "../gd/ThanhTren";
import { ngayDu, tien, useKy } from "../lib/ky";

interface Tuan { tuan: string; den: string; so_ca: number; dt_lk: number; can_mua: number; tien_ve: number; so_phieu: number; lk_can_mua: number; lk_tien_ve: number }

export default function TheoTuan() {
  const { ky } = useKy();
  const q = useQuery({ queryKey: ["theo-tuan", ky], queryFn: () => api.get<{ tuan: Tuan[]; du_kt: number; khoan_rong: number; khoang_dt: [string, string]; khoang_tv: [string, string] }>(`/theo-tuan?ky=${ky}`), enabled: !!ky });
  useThanhTren({ tieuDe: "Theo tuần (thứ 6 → thứ 5)" }, []);
  const d = q.data;
  const cuoi = d?.tuan[d.tuan.length - 1];
  const dauKy = d ? (d.khoang_dt[0] < d.khoang_tv[0] ? d.khoang_dt[0] : d.khoang_tv[0]) : "";
  return (
    <div className="gd-p">
      <div className="g5" style={{ marginBottom: 12 }}>
        <Kpi l="Còn thiếu kỳ trước" v={tien(d?.du_kt)} />
        <Kpi l="Cần mua luỹ kế (ca)" v={tien(cuoi?.lk_can_mua)} />
        <Kpi l="Tiền về luỹ kế" v={tien(cuoi?.lk_tien_ve)} cls="ok" />
        <Kpi l="Khoản tay ròng" v={tien(d?.khoan_rong)} s="điều chỉnh − trừ lương − cắt mã" />
      </div>
      <BangDemo id="theo-tuan" dong={d?.tuan ?? []} tieuDe="Các tuần trong kỳ" khoa={(r) => r.tuan} tenFile={`theo-tuan-${ky}`}
        cot={[
          { k: "tuan", l: "Tuần", t: "date", r: (r) => `${ngayDu(r.tuan < dauKy ? dauKy : r.tuan)} → ${ngayDu(r.den)}`, m: "title" },
          { k: "so_ca", l: "Số ca", t: "num", al: "r" },
          { k: "dt_lk", l: "DT linh kiện", t: "num", al: "r", r: (r) => tien(r.dt_lk) },
          { k: "can_mua", l: "Cần mua phát sinh", t: "num", al: "r", r: (r) => tien(r.can_mua), m: "amt" },
          { k: "so_phieu", l: "Số phiếu", t: "num", al: "r" },
          { k: "tien_ve", l: "Tiền về phát sinh", t: "num", al: "r", r: (r) => tien(r.tien_ve) },
          { k: "lk_can_mua", l: "Cần mua luỹ kế", t: "num", al: "r", r: (r) => tien(r.lk_can_mua) },
          { k: "lk_tien_ve", l: "Tiền về luỹ kế", t: "num", al: "r", r: (r) => tien(r.lk_tien_ve) },
          { k: "chenh", l: "Còn thiếu luỹ kế (chưa tính khoản tay)", t: "num", al: "r", v: (r) => (d?.du_kt ?? 0) + r.lk_can_mua - r.lk_tien_ve,
            r: (r) => <b>{tien((d?.du_kt ?? 0) + r.lk_can_mua - r.lk_tien_ve)}</b> },
        ]}
        chanCot={(rs) => ({ so_ca: rs.reduce((s, x) => s + x.so_ca, 0), can_mua: tien(rs.reduce((s, x) => s + x.can_mua, 0)), tien_ve: tien(rs.reduce((s, x) => s + x.tien_ve, 0)) })}
        trong={q.isLoading ? "Đang tải…" : "Chưa có dữ liệu"} />
      <p className="ghichu" style={{ marginTop: 10 }}>Ca theo ngày hoàn thành (26 → 25), tiền về theo ngày hạch toán (1 → cuối tháng) — tuần đầu / cuối của 2 nguồn lệch nhau là đúng quy tắc.</p>
    </div>
  );
}

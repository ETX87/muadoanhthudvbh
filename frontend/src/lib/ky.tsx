/** Ky tinh phia giao dien. Ban sao quy tac backend/src/lib/ky.ts (doi 1 ben phai doi ben kia). */
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";

export interface KyRow { ky: string; trang_thai: string; chot_luc: string | null; chot_boi: string | null; so_ca: number; so_phieu: number; ca_moi_nhat: string | null; tv_moi_nhat: string | null }

export const kyNhan = (k: string) => `Kỳ ${k.slice(4)}/${k.slice(0, 4)}`;
export function kyCong(ky: string, d: number) {
  let y = +ky.slice(0, 4), m = +ky.slice(4) + d;
  while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; }
  return `${y}${String(m).padStart(2, "0")}`;
}
export const ngayNgan = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : "—");
export const ngayDu = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : "—");
export const tien = (n: number | null | undefined) => Math.round(Number(n || 0)).toLocaleString("vi-VN");

/** Ky + "chot den ngay" dung chung moi man - luu tren URL (?ky=YYYYMM&den=YYYY-MM-DD) de giu khi chuyen man / gui link. */
export function useKy() {
  const [sp, setSp] = useSearchParams();
  const q = useQuery({ queryKey: ["ky"], queryFn: () => api.get<{ ds: KyRow[]; mac_dinh: string; hom_nay: string }>("/ky") });
  const ky = sp.get("ky") ?? q.data?.mac_dinh ?? null;
  const den = sp.get("den") ?? "";
  const dat = (k: string | null, d?: string) => {
    const n = new URLSearchParams(sp);
    if (k) n.set("ky", k); else n.delete("ky");
    if (d !== undefined) { if (d) n.set("den", d); else n.delete("den"); }
    setSp(n, { replace: true });
  };
  const ds = q.data?.ds ?? [];
  const row = ds.find((x) => x.ky === ky);
  return { ky, den, dat, ds, row, daChot: row?.trang_thai === "da_chot", homNay: q.data?.hom_nay, tai: q.isLoading };
}

/** Khoang ngay cua ky (ban sao backend khoangDoanhThu / khoangTienVe): ca CRM 26/(N-1) -> 25/N, tien ve 1/N -> cuoi thang N */
export const khoangKy = (ky: string) => {
  const t = kyCong(ky, -1), y = ky.slice(0, 4), m = ky.slice(4);
  return { ca: `26/${t.slice(4)}/${t.slice(0, 4)} → 25/${m}/${y}`, tien: `01/${m}/${y} → ${new Date(Date.UTC(+y, +m, 0)).getUTCDate()}/${m}/${y}` };
};
export const thamSo = (ky: string, den: string) => `ky=${ky}${den ? `&den=${den}` : ""}`;

/** O chon ky + "chot den ngay" (che do xem - chon 1) dat tren thanh tren */
export function ChonKy({ anNgay }: { /** man khong dung "chot den ngay" (Gui mail: so luon tinh ca ky) */ anNgay?: boolean }) {
  const { ky, den, dat, ds, row } = useKy();
  if (!ky) return null;
  const co = ds.some((x) => x.ky === ky) ? ds : [{ ky, trang_thai: "mo" } as KyRow, ...ds];
  return (
    <span className="kychon gd-p">
      <select value={ky} onChange={(e) => dat(e.target.value, "")} title={`${kyNhan(ky)}: ca CRM hoàn thành ${khoangKy(ky).ca} · tiền về ${khoangKy(ky).tien}`}>
        {co.map((x) => <option key={x.ky} value={x.ky}>{kyNhan(x.ky)}{x.trang_thai === "da_chot" ? " · đã chốt" : ""}</option>)}
      </select>
      {!anNgay && <input type="date" value={den} onChange={(e) => dat(ky, e.target.value)} title="Chốt số đến hết ngày (bỏ trống = đến hiện tại / cả kỳ)" />}
      <span className={`tt ${row?.trang_thai === "da_chot" ? "chot" : "mo"}`}>{row?.trang_thai === "da_chot" ? "Đã chốt" : "Đang mở"}</span>
    </span>
  );
}

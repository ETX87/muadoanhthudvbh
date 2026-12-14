/**
 * Ky tinh (SRS muc 3) - nguon dinh nghia DUY NHAT cho backend. Ban sao FE: frontend/src/lib/ky.ts.
 *  - Doanh thu DVBH ky N: ca hoan thanh tu 26/(N-1) 00:00 den het 25/N (gio VN).
 *  - Tien ve ky N: ngay hach toan trong thang N (1 -> cuoi thang).
 *  - Tuan: thu 6 -> het thu 5.
 */
export function nowVN(): string {
  return new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 19).replace("T", " ");
}
export const homNayVN = () => nowVN().slice(0, 10);

const pad = (n: number) => String(n).padStart(2, "0");
export const kyHopLe = (k: unknown): k is string => typeof k === "string" && /^20\d{2}(0[1-9]|1[0-2])$/.test(k);

export function kyCong(ky: string, d: number): string {
  let y = +ky.slice(0, 4), m = +ky.slice(4) + d;
  while (m > 12) { m -= 12; y++; }
  while (m < 1) { m += 12; y--; }
  return `${y}${pad(m)}`;
}
/** ky doanh thu cua 1 ngay hoan thanh 'YYYY-MM-DD...' */
export function kyDoanhThu(ngay: string): string {
  const y = ngay.slice(0, 4), m = ngay.slice(5, 7), d = +ngay.slice(8, 10);
  const k = `${y}${m}`;
  return d >= 26 ? kyCong(k, 1) : k;
}
export const kyTienVe = (ngay: string) => ngay.slice(0, 4) + ngay.slice(5, 7);

/** [tu, den] (YYYY-MM-DD, tinh ca 2 dau) cua doanh thu DVBH ky */
export function khoangDoanhThu(ky: string): [string, string] {
  const truoc = kyCong(ky, -1);
  return [`${truoc.slice(0, 4)}-${truoc.slice(4)}-26`, `${ky.slice(0, 4)}-${ky.slice(4)}-25`];
}
export function khoangTienVe(ky: string): [string, string] {
  const y = +ky.slice(0, 4), m = +ky.slice(4);
  const cuoi = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [`${y}-${pad(m)}-01`, `${y}-${pad(m)}-${pad(cuoi)}`];
}

/** Ngay bat dau tuan (thu 6) chua ngay 'YYYY-MM-DD' */
export function dauTuan(ngay: string): string {
  const d = new Date(ngay.slice(0, 10) + "T00:00:00Z");
  const lui = (d.getUTCDay() - 5 + 7) % 7;
  d.setUTCDate(d.getUTCDate() - lui);
  return d.toISOString().slice(0, 10);
}
export function cuoiTuan(dau: string): string {
  const d = new Date(dau + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 6);
  return d.toISOString().slice(0, 10);
}

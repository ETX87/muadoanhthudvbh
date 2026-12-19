/**
 * Keo ca DVBH qua API gon ben app DVBH (SRS 4.1). Hop dong (phia DVBH can lam - xem SRS_tong_hop.md muc 4.1):
 *   GET {DVBH_API_BASE}/api/partner/mua-lk/ca?tu=YYYY-MM-DD&den=YYYY-MM-DD&page=1&pageSize=5000   header X-API-Key
 *   -> { total, page, pageSize, rows: [{ id, ktv, khu_vuc, tinh, quan_huyen, thoi_gian_tiep_nhan, thoi_gian_hoan_thanh,
 *        dt_san_pham, dt_linh_kien, dt_dich_vu, nhom_ca, xuat_hoa_don, mo_ta_loi, nhom_yeu_cau, loai_yeu_cau }] }
 *   dt_* = so da sua (module Sua DT), nhom_ca = B2B | ĐMX | KRF | Nước khác, xuat_hoa_don = 1 khi co don HD (khong tinh HD xuat cho Tram)
 *   hoac GS danh dau tay. Ca huy / luu tru khong tra ve.
 * Goi qua Service Binding (fetch workers.dev cung tai khoan bi loi 1042).
 */
import type { Env } from "../types";
import { idTuTen } from "./tinh";
import { kyDoanhThu } from "./ky";

export interface CaVao {
  id: string; ktv?: string | null; khu_vuc?: string | null; tinh?: string | null; quan_huyen?: string | null;
  thoi_gian_tiep_nhan?: string | null; thoi_gian_hoan_thanh: string;
  dt_san_pham?: number | string | null; dt_linh_kien?: number | string | null; dt_dich_vu?: number | string | null;
  nhom_ca?: string | null; xuat_hoa_don?: number | boolean | string | null;
  mo_ta_loi?: string | null; nhom_yeu_cau?: string | null; loai_yeu_cau?: string | null;
}

const so = (v: unknown) => { const n = Number(String(v ?? "").replace(/,/g, "")); return Number.isFinite(n) ? n : 0; };
const chu = (v: unknown) => (v == null || String(v).trim() === "" ? null : String(v).trim());
const co = (v: unknown) => v === true || v === 1 || /^(1|true|có|co|x)$/i.test(String(v ?? "").trim());

/** chuan hoa ngay gio ve 'YYYY-MM-DD HH:MM:SS' (nhan ca dd/mm/yyyy HH:mm) */
export function chuanNgay(v: unknown): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) return `${m[1]}-${m[2]}-${m[3]} ${m[4] ?? "00"}:${m[5] ?? "00"}:${m[6] ?? "00"}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")} ${(m[4] ?? "0").padStart(2, "0")}:${m[5] ?? "00"}:${m[6] ?? "00"}`;
  return null;
}

export interface CaGhi { id: string; ky: string; id_ktv: string; ktv: string | null; khu_vuc: string | null; tinh: string | null; huyen: string | null;
  tiep_nhan: string | null; hoan_thanh: string; dt_sp: number; dt_lk: number; dt_dv: number; la_b2b: number; xuat_hd: number;
  mo_ta_loi: string | null; nhom_yeu_cau: string | null; loai_yeu_cau: string | null }

export function chuanCa(r: CaVao): CaGhi | null {
  const ht = chuanNgay(r.thoi_gian_hoan_thanh);
  const id = String(r.id ?? "").trim();
  if (!ht || !id) return null;
  return {
    id, ky: kyDoanhThu(ht), id_ktv: idTuTen(r.ktv), ktv: r.ktv ? String(r.ktv) : null, khu_vuc: r.khu_vuc ?? null,
    tinh: r.tinh ?? null, huyen: r.quan_huyen ?? null, tiep_nhan: chuanNgay(r.thoi_gian_tiep_nhan), hoan_thanh: ht,
    dt_sp: so(r.dt_san_pham), dt_lk: so(r.dt_linh_kien), dt_dv: so(r.dt_dich_vu),
    la_b2b: String(r.nhom_ca ?? "").trim().toUpperCase() === "B2B" ? 1 : 0, xuat_hd: co(r.xuat_hoa_don) ? 1 : 0,
    mo_ta_loi: chu(r.mo_ta_loi), nhom_yeu_cau: chu(r.nhom_yeu_cau), loai_yeu_cau: chu(r.loai_yeu_cau),
  };
}

export async function keoCaDvbh(env: Env, tu: string, den: string): Promise<CaVao[]> {
  if (!env.DVBH_MUA_LK_API_KEY) throw new Error("CHUA_CO_KHOA_DVBH");
  const out: CaVao[] = [];
  for (let page = 1; page < 50; page++) {
    const url = `${env.DVBH_API_BASE}/api/partner/mua-lk/ca?tu=${tu}&den=${den}&page=${page}&pageSize=5000`;
    const res = await env.DVBH_SERVICE.fetch(url, { headers: { "X-API-Key": env.DVBH_MUA_LK_API_KEY } });
    if (!res.ok) throw new Error(`DVBH_HTTP_${res.status}`);
    const j = (await res.json()) as { rows: CaVao[]; total: number; pageSize: number };
    out.push(...j.rows);
    if (!j.rows.length || out.length >= j.total) break;
  }
  return out;
}

/**
 * Day DS sua DT sang DVBH (2026-12-19, chu he thong chon GHI THANG): POST {DVBH_API_BASE}/api/partner/mua-lk/sua-dt, cung khoa X-API-Key.
 * DVBH ghi thang dt_* (giong import Excel module "Sua DT · HĐ · BH", nguon "mua-lk"); goc_* lech so DVBH hien tai -> tra lech_goc, khong ghi de.
 */
export interface DongSuaDt { id: string; dt_san_pham: number; dt_linh_kien: number; dt_dich_vu: number;
  goc_san_pham: number; goc_linh_kien: number; goc_dich_vu: number; ly_do: string | null; nguoi: string }
export interface KqSuaDt { da_ghi: string[]; khong_doi: string[]; khong_tim_thay: string[]; lech_goc: { id: string; hien_tai: (number | null)[] }[]; loi: { id: string; loi: string }[] }
export async function guiSuaDtDvbh(env: Env, rows: DongSuaDt[]): Promise<KqSuaDt> {
  if (!env.DVBH_MUA_LK_API_KEY) throw new Error("CHUA_CO_KHOA_DVBH");
  const res = await env.DVBH_SERVICE.fetch(`${env.DVBH_API_BASE}/api/partner/mua-lk/sua-dt`, {
    method: "POST", headers: { "X-API-Key": env.DVBH_MUA_LK_API_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ rows }),
  });
  if (!res.ok) throw new Error(`DVBH_HTTP_${res.status}`);
  return (await res.json()) as KqSuaDt;
}

/** Ghi de toan bo ca cua ky (ca khong con trong nguon = xoa). Dieu chinh tay (ca_dieu_chinh) giu nguyen. */
export async function ghiCaKy(db: D1Database, ky: string, ds: CaGhi[], nguon: "api" | "excel", luc: string) {
  const cua = ds.filter((c) => c.ky === ky);
  const stmts: D1PreparedStatement[] = [db.prepare("DELETE FROM ca_dvbh WHERE ky = ?").bind(ky)];
  for (let i = 0; i < cua.length; i += 400) {
    stmts.push(db.prepare(
      `INSERT OR REPLACE INTO ca_dvbh (id, ky, id_ktv, ktv, khu_vuc, tinh, huyen, tiep_nhan, hoan_thanh, dt_sp, dt_lk, dt_dv, la_b2b, xuat_hd, mo_ta_loi, nhom_yeu_cau, loai_yeu_cau, nguon, dong_bo_luc)
       SELECT json_extract(value,'$.id'), json_extract(value,'$.ky'), json_extract(value,'$.id_ktv'), json_extract(value,'$.ktv'),
              json_extract(value,'$.khu_vuc'), json_extract(value,'$.tinh'), json_extract(value,'$.huyen'), json_extract(value,'$.tiep_nhan'),
              json_extract(value,'$.hoan_thanh'), json_extract(value,'$.dt_sp'), json_extract(value,'$.dt_lk'), json_extract(value,'$.dt_dv'),
              json_extract(value,'$.la_b2b'), json_extract(value,'$.xuat_hd'),
              json_extract(value,'$.mo_ta_loi'), json_extract(value,'$.nhom_yeu_cau'), json_extract(value,'$.loai_yeu_cau'), ?, ?
       FROM json_each(?)`).bind(nguon, luc, JSON.stringify(cua.slice(i, i + 400))));
  }
  for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
  return { ghi: cua.length, bo_qua_khac_ky: ds.length - cua.length };
}

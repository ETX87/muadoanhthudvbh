/**
 * Doc thong tin co ban 1 ca tu API ca bao hanh CRM Odoo (Karofi + 3T) cua Giam doc (chu he thong 2026-12-19:
 * "khi xem ca chi tiet ... load thong tin co ban tu app api cua giam doc").
 *   GET {ODOO_CA_API_BASE}/ca/{ma ca}   header X-Api-Key = secret ODOO_CA_API_KEY (dat bang `dat-khoa muadoanhthudvbh ODOO_CA_API_KEY`)
 * Gioi han ben cap: 60 luot/phut, 3.000 luot/ngay -> dem Cache API 30 phut / ca (du lieu ben do cung 30 phut moi doi).
 * CHI tra truong van hanh: KHONG tra ten khach (partner_id_ten), link anh / khao sat (link cong khai), dia chi.
 */
import type { Env } from "../types";

export interface CaOdoo {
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

const s = (v: unknown) => (v == null || v === false || String(v).trim() === "" ? null : String(v));
const n = (v: unknown) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

function rutGon(d: any): CaOdoo {
  const c = d.ca ?? {};
  return {
    ma: String(c.code ?? ""), cong_ty: s(c.company_id_ten), trang_thai: s(c.stage_id_ten), xong: !!c.stage_is_done, loai_dv: s(c.service_type_id_ten),
    hang: s(c.brand_id_ten), san_pham: s(c.product_id_ten), nhom_sp: s(c.product_categ_id_ten), serial: s(c.serial_no), ngay_mua: s(c.purchase_date),
    tiep_nhan: s(c.date_reception), hoan_thanh: s(c.date_done), dong_ca: s(c.date_close_shift), kenh: s(c.reception_channel_name), nhom_kh: s(c.customer_group_names),
    ktv: s(c.technician_id_ten), noi_xu_ly: s(c.location_id_ten), cach_xu_ly: s(c.implement_process_id_ten), vung: s(c.ts_zone_id_ten),
    tinh_cu: s(c.old_province_name), huyen_cu: s(c.old_district_name), tinh_moi: s(c.new_province_name),
    hien_tuong: s(c.fault_symptom_id_ten), mo_ta: s(c.description), nhom_viec: s(c.job_group_name), loai_viec: s(c.job_type_name),
    tien_lk: n(c.amount_part), tien_dv: n(c.amount_service), da_thu: n(c.collected_amount), co_phi: !!c.is_paid_service, da_nop_tien: !!c.cash_collection_done,
    sla_tre: !!c.sla_late_at_close, sla_tre_gio: n(c.sla_late_hours), ly_do_tre: s(c.overdue_reason_id_ten), jobcard_dmx: s(c.jobcard_dmx), phieu_bh: s(c.warranty_claim_id_ten),
    loi: (d.chi_tiet_loi ?? []).filter((x: any) => !x._da_xoa).map((x: any) => ({ linh_kien: s(x.product_id_ten ?? x.name), danh_gia: s(x.fault_assessment_id_ten),
      hien_tuong: s(x.fault_symptom_id_ten), xu_ly: s(x.solution_id_ten), ghi_chu: s(x.note) })),
    phieu: (d.phieu_bao_hanh ?? []).filter((x: any) => !x._da_xoa).map((x: any) => ({ ma: s(x.code), linh_kien: s(x.part_id_ten), so_luong: n(x.part_qty),
      trang_thai: s(x.state), tinh_trang_loi: s(x.fault_state) })),
    lich_hen: (d.lich_hen ?? []).length, anh_video: (d.anh_video ?? []).length, cap_nhat: s(c._keo_luc),
  };
}

/** null = Odoo khong co ca nay. Loi -> throw Error(ma loi). */
export async function docCaOdoo(env: Env, ma: string, ctx?: { waitUntil(p: Promise<unknown>): void }): Promise<CaOdoo | null> {
  if (!env.ODOO_CA_API_KEY) throw new Error("CHUA_CO_KHOA_ODOO");
  const base = env.ODOO_CA_API_BASE || "https://krf-baohanh.web.app/api/v1";
  const url = `${base}/ca/${encodeURIComponent(ma)}`;
  const cache = (caches as unknown as { default: Cache }).default;
  const khoaCache = new Request(`https://cache.muadoanhthudvbh.local/odoo-ca/${encodeURIComponent(ma)}`);
  const daCo = await cache.match(khoaCache);
  if (daCo) return (await daCo.json()) as CaOdoo | null;
  const res = await fetch(url, { headers: { "X-Api-Key": env.ODOO_CA_API_KEY.trim() } });
  if (res.status === 404) return null;
  if (res.status === 429) throw new Error("ODOO_QUA_GIOI_HAN");
  if (!res.ok) throw new Error(`ODOO_HTTP_${res.status}`);
  const kq = rutGon(await res.json());
  const luu = cache.put(khoaCache, new Response(JSON.stringify(kq), { headers: { "Content-Type": "application/json", "Cache-Control": "max-age=1800" } }));
  if (ctx) ctx.waitUntil(luu); else await luu;
  return kq;
}

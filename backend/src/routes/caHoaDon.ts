/**
 * CA XUAT HOA DON nhap tay / Excel (30/12/2026, chu he thong: "danh sach ca xuat hoa don toi co the nhap o dau") — bang ca_hoa_don, migration 0019.
 * Ca co hoa don => khong phai mua linh kien. Hai cach ghi:
 *  - ky cua ca DANG MO: 'danh_dau' — tinhKy tu coi la co hoa don (cong voi co DVBH). Ca chua co trong app cung luu, ca dong bo ve la tu ap dung.
 *  - ky cua ca DA CHOT: 'khoan' — so ky cu giu nguyen, ghi 1 khoan dieu chinh = − tien phai mua cua ca vao ky dang mo (khoan_khac.ca_hoa_don, chi muc duy nhat = 1 ca tru 1 lan).
 */
import type { Hono } from "hono";
import type { Env } from "../types";
import { nowVN } from "../lib/ky";
import { tinhKy, type CaTinh } from "../lib/tinh";
import { kyMoSau } from "../lib/khoanDieuChinh";

type GhiNhatKy = (db: D1Database, x: { nguoi: string; hanh_dong: string; doi_tuong?: string | null; ky?: string | null; truoc?: unknown; sau?: unknown; ly_do?: string | null; lien_quan?: { loai: "ca" | "phieu"; ma: string[] } }) => Promise<void>;
const TOI_DA = 2000;
export interface DongVao { id?: unknown; co_hd?: unknown; so_tien?: unknown; ghi_chu?: unknown }
/** kq: danh_dau · khoan · cho_ca = SE GHI; con lai = khong ghi, kem ly do */
type Kq = "danh_dau" | "khoan" | "cho_ca" | "da_ghi" | "dvbh_co" | "da_co_khoan" | "khong_doi_tien" | "khong_hd" | "loi";
interface Dong { id: string; kq: Kq; ky: string | null; ky_ghi: string | null; id_ktv: string | null; hoan_thanh: string | null; dt_lk: number | null; so_tien: number | null; tien_giam: number; ghi_chu: string | null; canh_bao: string | null }

const KHONG = ["khong", "k", "0", "no", "false"], CO = ["", "co", "x", "1", "yes", "true", "da xuat"];
const boDau = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").trim().toLowerCase();
const docSo = (v: unknown) => { if (v == null || v === "") return null; const n = typeof v === "number" ? v : Number(String(v).replace(/[^\d-]/g, "")); return Number.isFinite(n) ? n : null; };
const j = (x: unknown) => JSON.stringify(x);

async function phanLoai(db: D1Database, vao: DongVao[]): Promise<{ rows: Dong[]; khoan_tay: { id_ktv: string; ky: string; so_tien: number; ghi_chu: string | null }[] }> {
  const theoId = new Map<string, Dong & { bo?: boolean }>();
  for (const r of vao) {
    const id = String(r?.id ?? "").replace(/\s+/g, "").toUpperCase();
    if (!id) continue;
    const hd = boDau(r.co_hd), sai = !/^[A-Z0-9_-]{4,40}$/.test(id), la = !CO.includes(hd) && !KHONG.includes(hd);
    theoId.set(id, { id, kq: sai || la ? "loi" : KHONG.includes(hd) ? "khong_hd" : "cho_ca", ky: null, ky_ghi: null, id_ktv: null, hoan_thanh: null, dt_lk: null, so_tien: docSo(r.so_tien), tien_giam: 0,
      ghi_chu: String(r.ghi_chu ?? "").trim().slice(0, 300) || null, canh_bao: sai ? "Mã ca không đúng dạng" : la ? `Cột Xuất hoá đơn ghi “${String(r.co_hd)}”, chỉ nhận Có / Không` : null });
  }
  const xet = [...theoId.values()].filter((x) => x.kq === "cho_ca"), ids = j(xet.map((x) => x.id));
  const [ca, cu, kh, kyRs] = await db.batch<any>([
    db.prepare("SELECT c.id, c.xuat_hd, COALESCE(d.chuyen_ky, c.ky) AS ky FROM ca_dvbh c LEFT JOIN ca_dieu_chinh d ON d.id_ca = c.id WHERE c.id IN (SELECT value FROM json_each(?))").bind(ids),
    db.prepare("SELECT h.id_ca, h.cach, k.id AS khoan_id FROM ca_hoa_don h LEFT JOIN khoan_khac k ON k.ca_hoa_don = h.id_ca WHERE h.id_ca IN (SELECT value FROM json_each(?))").bind(ids),
    // da co khoan dieu chinh tu phan anh cua KTV cho chinh ca nay
    db.prepare("SELECT DISTINCT d.id_ca FROM de_nghi_dt d JOIN khoan_khac k ON k.de_nghi_id = d.id WHERE d.loai = 'khoan' AND d.id_ca IN (SELECT value FROM json_each(?))").bind(ids),
    db.prepare("SELECT ky FROM ky WHERE trang_thai = 'da_chot'"),
  ]);
  const caMap = new Map((ca.results as any[]).map((x) => [x.id, x])), cuMap = new Map((cu.results as any[]).map((x) => [x.id_ca, x]));
  const coKhoan = new Set((kh.results as any[]).map((x) => x.id_ca)), chot = new Set((kyRs.results as any[]).map((x) => x.ky));
  const tinh = new Map<string, Map<string, CaTinh>>(), kyGhi = new Map<string, string>();
  for (const x of xet) {
    const c = caMap.get(x.id), h = cuMap.get(x.id);
    x.ky = c?.ky ?? null;
    if (h && (h.cach === "danh_dau" || h.khoan_id)) { x.kq = "da_ghi"; continue; }
    if (coKhoan.has(x.id)) { x.kq = "da_co_khoan"; continue; }
    if (!c) { x.canh_bao = "Chưa có ca này trong app — lưu chờ, ca về là tự áp dụng"; continue; }
    if (!tinh.has(c.ky)) tinh.set(c.ky, new Map((await tinhKy(db, c.ky, null)).ca.map((y) => [y.id, y])));
    const t = tinh.get(c.ky)!.get(x.id);
    if (t) { x.id_ktv = t.id_ktv; x.hoan_thanh = t.hoan_thanh; x.dt_lk = t.dt_lk; }
    if (c.xuat_hd) { x.kq = "dvbh_co"; continue; }
    x.tien_giam = Math.round(t?.can_mua ?? 0);
    if (x.so_tien != null && x.dt_lk != null && Math.round(x.so_tien) !== Math.round(x.dt_lk)) x.canh_bao = `Số tiền trong file khác DT linh kiện của ca (${Math.round(x.dt_lk).toLocaleString("vi-VN")})`;
    if (!chot.has(c.ky)) { x.kq = "danh_dau"; x.ky_ghi = c.ky; continue; }
    if (!x.tien_giam) { x.kq = "khong_doi_tien"; continue; }
    if (!kyGhi.has(c.ky)) kyGhi.set(c.ky, await kyMoSau(db, c.ky));
    x.kq = "khoan"; x.ky_ghi = kyGhi.get(c.ky)!;
  }
  // khoan dieu chinh nhap TAY san co cua cac KTV sap ghi khoan: nhac kiem, tranh tru 2 lan
  const kt = xet.filter((x) => x.kq === "khoan");
  const tay = kt.length ? (await db.prepare(`SELECT id_ktv, ky, so_tien, ghi_chu FROM khoan_khac WHERE loai = 'dieu_chinh' AND so_tien < 0 AND de_nghi_id IS NULL AND ca_hoa_don IS NULL
      AND id_ktv IN (SELECT value FROM json_each(?)) AND ky IN (SELECT value FROM json_each(?))`).bind(j([...new Set(kt.map((x) => x.id_ktv))]), j([...new Set(kt.map((x) => x.ky_ghi))])).all<any>()).results : [];
  return { rows: [...theoId.values()], khoan_tay: tay };
}
const docVao = (b: any): DongVao[] | null => (Array.isArray(b?.rows) && b.rows.length && b.rows.length <= TOI_DA ? b.rows : null);

export function dangKyCaHoaDon(r: Hono<{ Bindings: Env }>, ghiNhatKy: GhiNhatKy) {
  /** Danh sach: ca nhap trong app (moi ky) + ca DVBH danh dau */
  r.get("/ca-hoa-don", async (c) => {
    const rs = await c.env.DB.prepare(`SELECT h.id_ca AS id, 'app' AS nguon, h.cach, h.so_tien, h.tien_giam, h.ghi_chu, h.ten_file, h.nguoi, h.luc, COALESCE(d.chuyen_ky, a.ky, h.ky) AS ky, a.id IS NOT NULL AS co_ca, a.xuat_hd AS dvbh,
          a.id_ktv, t.ten, a.hoan_thanh, a.tinh, CASE WHEN s.trang_thai = 'sua' THEN s.dt_lk ELSE a.dt_lk END AS dt_lk, k.id AS khoan_id, k.ky AS khoan_ky, k.so_tien AS khoan_so
        FROM ca_hoa_don h LEFT JOIN ca_dvbh a ON a.id = h.id_ca LEFT JOIN ca_dieu_chinh d ON d.id_ca = h.id_ca LEFT JOIN ca_sua_dt s ON s.id_ca = h.id_ca LEFT JOIN ktv t ON t.id_ktv = a.id_ktv LEFT JOIN khoan_khac k ON k.ca_hoa_don = h.id_ca
      UNION ALL SELECT a.id, 'dvbh', 'danh_dau', NULL, NULL, NULL, NULL, NULL, a.dong_bo_luc, COALESCE(d.chuyen_ky, a.ky), 1, 1, a.id_ktv, t.ten, a.hoan_thanh, a.tinh, CASE WHEN s.trang_thai = 'sua' THEN s.dt_lk ELSE a.dt_lk END, NULL, NULL, NULL
        FROM ca_dvbh a LEFT JOIN ca_dieu_chinh d ON d.id_ca = a.id LEFT JOIN ca_sua_dt s ON s.id_ca = a.id LEFT JOIN ktv t ON t.id_ktv = a.id_ktv WHERE a.xuat_hd = 1 AND NOT EXISTS (SELECT 1 FROM ca_hoa_don h WHERE h.id_ca = a.id)
      ORDER BY 9 DESC`).all();
    return c.json({ rows: rs.results });
  });

  /** Xem truoc: phan loai tung ca, KHONG ghi gi */
  r.post("/ca-hoa-don/xem-truoc", async (c) => {
    const vao = docVao(await c.req.json().catch(() => null));
    return vao ? c.json(await phanLoai(c.env.DB, vao)) : c.json({ error: "DU_LIEU_SAI" }, 400);
  });

  r.post("/ca-hoa-don/ghi", async (c) => {
    const b = await c.req.json<{ rows: DongVao[]; ten_file?: string }>().catch(() => null), vao = docVao(b);
    if (!vao) return c.json({ error: "DU_LIEU_SAI" }, 400);
    const db = c.env.DB, ai = c.get("user").email, luc = nowVN(), { rows } = await phanLoai(db, vao);
    const ghi = rows.filter((x) => ["danh_dau", "khoan", "cho_ca"].includes(x.kq)), khoan = ghi.filter((x) => x.kq === "khoan");
    if (!ghi.length) return c.json({ error: "KHONG_CO_CA_MOI" }, 409);
    // 1 batch = 1 giao dich: 2 nguoi cung ghi 1 ca => chi muc duy nhat chan, khong ghi nua voi
    try {
      await db.batch([
        db.prepare(`INSERT INTO ca_hoa_don (id_ca, cach, ky, so_tien, tien_giam, ghi_chu, ten_file, nguoi, luc)
          SELECT json_extract(value, '$.id'), CASE json_extract(value, '$.kq') WHEN 'khoan' THEN 'khoan' ELSE 'danh_dau' END, json_extract(value, '$.ky'), json_extract(value, '$.so_tien'), json_extract(value, '$.tien_giam'), json_extract(value, '$.ghi_chu'), ?, ?, ? FROM json_each(?) WHERE 1
          ON CONFLICT(id_ca) DO UPDATE SET cach = excluded.cach, ky = excluded.ky, so_tien = excluded.so_tien, tien_giam = excluded.tien_giam, ghi_chu = excluded.ghi_chu, ten_file = excluded.ten_file, nguoi = excluded.nguoi, luc = excluded.luc`)
          .bind(String(b!.ten_file ?? "").slice(0, 200) || null, ai, luc, j(ghi)),
        db.prepare(`INSERT INTO khoan_khac (loai, ky, id_ktv, so_tien, ngay, ghi_chu, tao_boi, tao_luc, ca_hoa_don)
          SELECT 'dieu_chinh', json_extract(value, '$.ky_ghi'), json_extract(value, '$.id_ktv'), -json_extract(value, '$.tien_giam'), NULL, 'Ca có hoá đơn ' || json_extract(value, '$.id') || ' (kỳ ' || json_extract(value, '$.ky') || ' đã chốt)', ?, ?, json_extract(value, '$.id') FROM json_each(?)`)
          .bind(ai, luc, j(khoan)),
      ]);
    } catch (e) {
      if (/UNIQUE/i.test(String((e as Error).message))) return c.json({ error: "VUA_CO_NGUOI_GHI" }, 409);
      throw e;
    }
    const dem = (k: Kq) => ghi.filter((x) => x.kq === k).length;
    const kq = { danh_dau: dem("danh_dau"), khoan: khoan.length, cho_ca: dem("cho_ca"), tien_khoan: -khoan.reduce((s, x) => s + x.tien_giam, 0) };
    await ghiNhatKy(db, { nguoi: ai, hanh_dong: "Nhập ca xuất hoá đơn", doi_tuong: ghi.slice(0, 20).map((x) => x.id).join(", ") + (ghi.length > 20 ? ` +${ghi.length - 20}` : ""),
      ky: [...new Set(ghi.map((x) => x.ky_ghi).filter(Boolean))].join(",") || null, sau: { ...kq, ten_file: b!.ten_file }, lien_quan: { loai: "ca", ma: ghi.map((x) => x.id) } });
    return c.json({ ok: true, ghi: ghi.length, ...kq });
  });

  /** Bo danh dau: ky dang mo => ca tinh phai mua lai; ca ky da chot => xoa khoan dieu chinh (chi khi ky ghi khoan chua chot) */
  r.post("/ca-hoa-don/xoa", async (c) => {
    const b = await c.req.json<{ ids: string[]; ly_do?: string }>().catch(() => null), db = c.env.DB, ly_do = String(b?.ly_do ?? "").trim();
    if (!Array.isArray(b?.ids) || !b!.ids.length) return c.json({ error: "IDS_SAI" }, 400);
    if (!ly_do) return c.json({ error: "CAN_LY_DO" }, 400);
    const ds = (await db.prepare(`SELECT h.*, k.id AS khoan_id, k.ky AS khoan_ky, k.so_tien AS khoan_so, (SELECT 1 FROM ky t WHERE t.trang_thai = 'da_chot' AND t.ky = CASE h.cach WHEN 'khoan' THEN k.ky ELSE COALESCE(d.chuyen_ky, a.ky) END) AS khoa
      FROM ca_hoa_don h LEFT JOIN khoan_khac k ON k.ca_hoa_don = h.id_ca LEFT JOIN ca_dvbh a ON a.id = h.id_ca LEFT JOIN ca_dieu_chinh d ON d.id_ca = h.id_ca WHERE h.id_ca IN (SELECT value FROM json_each(?))`).bind(j(b!.ids)).all<any>()).results;
    if (!ds.length) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const khoa = ds.filter((x) => x.khoa);
    if (khoa.length) return c.json({ error: "HOA_DON_KY_DA_CHOT", chi_tiet: khoa.slice(0, 10).map((x) => x.id_ca).join(", ") }, 409);
    const ids = ds.map((x) => x.id_ca);
    await db.batch([
      db.prepare("DELETE FROM khoan_khac WHERE ca_hoa_don IN (SELECT value FROM json_each(?))").bind(j(ids)),
      db.prepare("DELETE FROM ca_hoa_don WHERE id_ca IN (SELECT value FROM json_each(?))").bind(j(ids)),
    ]);
    await ghiNhatKy(db, { nguoi: c.get("user").email, hanh_dong: "Bỏ đánh dấu ca xuất hoá đơn", doi_tuong: ids.slice(0, 20).join(", ") + (ids.length > 20 ? ` +${ids.length - 20}` : ""), truoc: ds.slice(0, 50), ly_do, lien_quan: { loai: "ca", ma: ids } });
    return c.json({ ok: true, xoa: ids.length });
  });
}

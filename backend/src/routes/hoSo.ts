/**
 * HO SO KTV (30/12/2026): 1 KTV xuyen suot MOI KY — bang tom tat cac ky, ca / phieu thu / chi phi tung ky, lich su. CHI DOC, vai van phong
 * (GS / KTV bi middleware duocGoi chan, ho dung /toi/*). ?ids=a|b: 1 Gmail co the nhieu ma KTV; so ma KHONG phan biet hoa thuong.
 * So lieu: ky da chot = so chinh thuc chot_ky_ktv; ky dang mo = tinhKy (tam tinh) — cung nguon voi Tong hop KTV va Cong KTV.
 */
import type { Context, Hono } from "hono";
import type { Env } from "../types";
import { kyHopLe } from "../lib/ky";
import { tinhKy, type DongKtv } from "../lib/tinh";

type C = Context<{ Bindings: Env }>;
const COT = ["du_kt", "dt_lk", "can_mua_ca", "dieu_chinh", "tong_can_mua", "tien_ve", "cat_ma", "da_mua", "tru_luong", "no_chot", "can_dat"] as const;
const MA_TOI_DA = 20;
function docIds(c: C): string[] | null {
  const ds = [...new Set((c.req.query("ids") ?? "").split("|").map((x) => x.trim().toLowerCase()).filter(Boolean))];
  return ds.length && ds.length <= MA_TOI_DA ? ds : null;
}
const soDong = (id: string, d: Partial<DongKtv> | undefined) => ({ id_ktv: d?.id_ktv ?? id, ...Object.fromEntries(COT.map((k) => [k, Number((d as any)?.[k] ?? 0) || 0])) }) as { id_ktv: string } & Record<(typeof COT)[number], number>;

export function dangKyHoSo(r: Hono<{ Bindings: Env }>) {
  /** Thong tin KTV (danh ba Linh kien + danh muc + ma ke toan) + bang tom tat moi ky co du lieu, moi nhat o tren */
  r.get("/ho-so", async (c) => {
    const ids = docIds(c);
    if (!ids) return c.json({ error: "THAM_SO_SAI" }, 400);
    const db = c.env.DB, j = JSON.stringify(ids);
    const [lk, dm, ma, kyRs, chotRs, caRs] = await db.batch<any>([
      db.prepare("SELECT ma_ktv, ma_misa, ten, khu_vuc_ma, khu_vuc_ten, dang_lam, email, cap_nhat_luc FROM lk_danh_ba WHERE LOWER(ma_ktv) IN (SELECT value FROM json_each(?))").bind(j),
      db.prepare("SELECT id_ktv, ten, nhom, tinh, da_nghi FROM ktv WHERE LOWER(id_ktv) IN (SELECT value FROM json_each(?))").bind(j),
      db.prepare("SELECT ma_kt, id_ktv FROM ma_ke_toan WHERE LOWER(id_ktv) IN (SELECT value FROM json_each(?))").bind(j),
      db.prepare(`WITH k AS (SELECT ky FROM ky UNION SELECT DISTINCT ky FROM ca_dvbh UNION SELECT DISTINCT ky FROM tien_ve UNION SELECT DISTINCT ky FROM khoan_khac)
        SELECT k.ky, COALESCE(t.trang_thai, 'mo') AS trang_thai, t.chot_luc FROM k LEFT JOIN ky t ON t.ky = k.ky ORDER BY k.ky DESC`),
      db.prepare("SELECT * FROM chot_ky_ktv WHERE LOWER(id_ktv) IN (SELECT value FROM json_each(?))").bind(j),
      db.prepare(`SELECT COALESCE(d.chuyen_ky, c.ky) AS ky, LOWER(c.id_ktv) AS id, COUNT(*) AS n FROM ca_dvbh c LEFT JOIN ca_dieu_chinh d ON d.id_ca = c.id
        WHERE LOWER(c.id_ktv) IN (SELECT value FROM json_each(?)) GROUP BY 1, 2`).bind(j),
    ]);
    const soCa = new Map((caRs.results as any[]).map((x) => [`${x.ky}|${x.id}`, Number(x.n)]));
    const chot = new Map((chotRs.results as any[]).map((x) => [`${x.ky}|${String(x.id_ktv).toLowerCase()}`, x]));
    const rows: any[] = [];
    for (const k of kyRs.results as { ky: string; trang_thai: string; chot_luc: string | null }[]) {
      const daChot = k.trang_thai === "da_chot";
      const mo = daChot ? null : new Map((await tinhKy(db, k.ky, null)).ktv.map((d) => [d.id_ktv.toLowerCase(), d]));
      for (const id of ids) {
        const d = daChot ? chot.get(`${k.ky}|${id}`) : mo!.get(id), n = soCa.get(`${k.ky}|${id}`) ?? 0;
        if (d || n) rows.push({ ky: k.ky, trang_thai: k.trang_thai, chot_luc: k.chot_luc, so_ca: n, ...soDong(id, d) });
      }
    }
    return c.json({ ids, danh_ba: lk.results, danh_muc: dm.results, ma_kt: ma.results, ky: rows });
  });

  /** 1 ky cua KTV: so lieu, ca, phieu thu, chi phi (tru luong / cat ma / dieu chinh) */
  r.get("/ho-so/ky", async (c) => {
    const ids = docIds(c), ky = c.req.query("ky");
    if (!ids) return c.json({ error: "THAM_SO_SAI" }, 400);
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const co = new Set(ids), la = (x: string | null | undefined) => co.has((x ?? "").toLowerCase());
    const kq = await tinhKy(c.env.DB, ky, null);
    return c.json({ ky, trang_thai: kq.trang_thai, khoang_dt: kq.khoang_dt, khoang_tv: kq.khoang_tv,
      ca: kq.ca.filter((x) => la(x.id_ktv)), tien_ve: kq.tien_ve.filter((x) => la(x.id_ktv)), khoan: kq.khoan.filter((x) => la(x.id_ktv)) });
  });

  /** Lich su cua KTV: sua doi trong app (nhat ky co ma KTV hoac ca cua KTV), phan anh, mail da gui. Toi da 300 dong / nguon, moi nhat truoc */
  r.get("/ho-so/lich-su", async (c) => {
    const ids = docIds(c);
    if (!ids) return c.json({ error: "THAM_SO_SAI" }, 400);
    const db = c.env.DB, j = JSON.stringify(ids);
    const [nk, pa, ml] = await db.batch<any>([
      db.prepare(`SELECT id, luc, nguoi, vai_tro, hanh_dong, doi_tuong, ky, truoc, sau, ly_do FROM nhat_ky n
        WHERE id IN (SELECT nhat_ky_id FROM nhat_ky_doi_tuong WHERE loai = 'ca' AND ma IN (SELECT id FROM ca_dvbh WHERE LOWER(id_ktv) IN (SELECT value FROM json_each(?1))))
           OR EXISTS (SELECT 1 FROM json_each(?1) v WHERE instr(', ' || replace(replace(LOWER(COALESCE(n.doi_tuong, '')), ' · ', ', '), ' +', ', +') || ', ', ', ' || v.value || ', ') > 0)
        ORDER BY id DESC LIMIT 300`).bind(j),
      db.prepare("SELECT id, ky, loai, id_ca, so_ct, trang_thai, gui_luc, nguoi_gui, noi_dung, tra_loi, ly_do_tu_choi FROM phan_anh WHERE LOWER(id_ktv) IN (SELECT value FROM json_each(?)) ORDER BY id DESC LIMIT 300").bind(j),
      db.prepare("SELECT id, ky, loai, den, so_tien, trang_thai, COALESCE(gui_luc, hen_gio, tao_luc) AS luc, tieu_de, tao_boi FROM mail_hang_doi WHERE LOWER(id_ktv) IN (SELECT value FROM json_each(?)) ORDER BY id DESC LIMIT 300").bind(j),
    ]);
    return c.json({ nhat_ky: nk.results, phan_anh: pa.results, mail: ml.results });
  });
}

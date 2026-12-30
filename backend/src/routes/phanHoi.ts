/**
 * PHAN HOI KTV — phia van phong + GS tham dinh (3TNV-2601401 · TDH-059 phan 9, BRD thiet-ke/cong-ktv.html ban 12).
 * Van phong (/phan-hoi*): xem (moi vai van phong), tiep nhan / tham dinh / tra loi (Nhap lieu, Quan tri), tu choi (Quan tri — middleware CAN_QUAN_TRI).
 * GS (/toi/phan-anh/:id/tham-dinh): tham dinh phan anh cua KTV khu vuc minh (da chot: GS khu vuc tham dinh).
 * Trang thai: P1 Moi -> P2 Dang tham dinh -> P3 Cho duyet (tham dinh DUNG: de nghi cho dot duyet — phan 11/12) -> P4 Da xu ly / P5 Tu choi.
 * Moi buoc ghi phan_anh_log + nhat_ky (nguoi, vai tro, truoc / sau, ly do).
 */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { nowVN, kyHopLe } from "../lib/ky";
import { phamViKtv } from "../middleware/session";
import { LOAI_PA, PA_MO } from "./toi";
import { docCaTinh, taoDeNghiDt, huyDeNghiDt, maSdt } from "../lib/deNghiDt";
import { kyDaChot, taoDeNghiKhoan, LOAI_CO_KHOAN } from "../lib/khoanDieuChinh";

type C = Context<{ Bindings: Env }>;
type GhiNhatKy = (db: D1Database, x: { nguoi: string; hanh_dong: string; doi_tuong?: string | null; ky?: string | null; truoc?: unknown; sau?: unknown; ly_do?: string | null; lien_quan?: { loai: "ca" | "phieu"; ma: string[] } }) => Promise<void>;

async function docPa(db: D1Database, id: number) { return db.prepare("SELECT * FROM phan_anh WHERE id = ?").bind(id).first<any>(); }
/** Loai phan anh tien ve - Ke toan xu ly (da chot BRD ban 12) */
export const PA_TIEN_VE = ["tien_ve_sai", "tien_ve_thua", "tien_ve_thieu"];
/** Ke toan chi duoc dong vao phan anh tien ve */
const keToanCam = (c: C, pa: any) => c.get("user").vai_tro === "Ke toan" && !PA_TIEN_VE.includes(pa.loai);

/** Kiem phan anh truoc khi sua / them / xoa phieu thu "theo phan anh" (api.ts). Tra { pa } hoac { loi, ma } */
export async function kiemPaTienVe(db: D1Database, paId: unknown): Promise<{ pa: any } | { loi: string; ma: 400 | 404 | 409 }> {
  const pa = await docPa(db, Number(paId));
  if (!pa) return { loi: "KHONG_TIM_THAY_PHAN_ANH", ma: 404 };
  if (!PA_TIEN_VE.includes(pa.loai)) return { loi: "PA_KHONG_PHAI_TIEN_VE", ma: 400 };
  if (!PA_MO.includes(pa.trang_thai)) return { loi: "TRANG_THAI_KHONG_HOP_LE", ma: 409 };
  return { pa };
}
/** Ghi thao tac phieu thu vao nhat ky phan anh; PA dang Moi (P1) => tu sang P2 (dang xu ly) */
export async function ghiPaPhieu(db: D1Database, pa: any, nguoi: string, vaiTro: string | null, hanhDong: string, ghiChu: string) {
  const luc = nowVN(), sau = pa.trang_thai === "P1" ? "P2" : pa.trang_thai;
  await db.batch([
    db.prepare("UPDATE phan_anh SET trang_thai = ?, nguoi_xu_ly = ?, cap_nhat_luc = ? WHERE id = ?").bind(sau, nguoi, luc, pa.id),
    db.prepare("INSERT INTO phan_anh_log (phan_anh_id, luc, nguoi, vai_tro, hanh_dong, truoc, sau, ghi_chu) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(pa.id, luc, nguoi, vaiTro, hanhDong, pa.trang_thai, sau, ghiChu),
  ]);
}

/** Chuyen trang thai + ghi log 2 noi. Tra Response loi hoac null */
async function chuyen(c: C, ghiNhatKy: GhiNhatKy, pa: any, moi: { trang_thai: string; tra_loi?: string | null; ly_do_tu_choi?: string | null; so_de_nghi?: string | null },
  hanhDong: string, ghiChu: string | null) {
  const db = c.env.DB, u = c.get("user"), luc = nowVN(), xong = moi.trang_thai === "P4" || moi.trang_thai === "P5";
  await db.batch([
    db.prepare(`UPDATE phan_anh SET trang_thai = ?, tra_loi = COALESCE(?, tra_loi), ly_do_tu_choi = COALESCE(?, ly_do_tu_choi), so_dung = COALESCE(?, so_dung),
      nguoi_xu_ly = ?, xu_ly_luc = CASE WHEN ? THEN ? ELSE xu_ly_luc END, cap_nhat_luc = ? WHERE id = ?`)
      .bind(moi.trang_thai, moi.tra_loi ?? null, moi.ly_do_tu_choi ?? null, moi.so_de_nghi ?? null, u.email, xong ? 1 : 0, luc, luc, pa.id),
    db.prepare("INSERT INTO phan_anh_log (phan_anh_id, luc, nguoi, vai_tro, hanh_dong, truoc, sau, ghi_chu) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(pa.id, luc, u.email, u.vai_tro, hanhDong, pa.trang_thai, moi.trang_thai, ghiChu),
  ]);
  await ghiNhatKy(db, { nguoi: u.email, hanh_dong: `Phản ánh: ${hanhDong}`, doi_tuong: `PA-${pa.id} · ${pa.id_ktv}`, ky: pa.ky,
    truoc: { trang_thai: pa.trang_thai }, sau: { trang_thai: moi.trang_thai, so_de_nghi: moi.so_de_nghi ? JSON.parse(moi.so_de_nghi) : undefined }, ly_do: ghiChu,
    lien_quan: pa.id_ca ? { loai: "ca", ma: [pa.id_ca] } : pa.so_ct ? { loai: "phieu", ma: [`${pa.so_ct}#${pa.dong ?? 1}`] } : undefined });
}

/** Tham dinh (dung cho ca van phong va GS): dung => P3 Cho duyet (so de nghi), sai => P5 Tu choi (ly do) */
async function thamDinh(c: C, ghiNhatKy: GhiNhatKy, pa: any) {
  const b = await c.req.json<{ ket_luan: "dung" | "sai"; so_de_nghi?: Record<string, unknown>; ghi_chu?: string }>();
  const ghi = String(b.ghi_chu ?? "").trim();
  if (!["dung", "sai"].includes(b.ket_luan)) return c.json({ error: "KET_LUAN_SAI" }, 400);
  if (!["P1", "P2"].includes(pa.trang_thai)) return c.json({ error: "TRANG_THAI_KHONG_HOP_LE", chi_tiet: pa.trang_thai }, 409);
  if (!ghi) return c.json({ error: "CAN_GHI_CHU" }, 400);
  if (b.ket_luan === "sai") { await chuyen(c, ghiNhatKy, pa, { trang_thai: "P5", ly_do_tu_choi: ghi }, "Thẩm định: không đúng → từ chối", ghi); return c.json({ ok: true, trang_thai: "P5" }); }
  const so = b.so_de_nghi && typeof b.so_de_nghi === "object" ? JSON.stringify(Object.fromEntries(Object.entries(b.so_de_nghi).slice(0, 10).map(([k, v]) => [k.slice(0, 30), typeof v === "number" ? v : String(v).slice(0, 100)]))) : null;
  // Phan 11: "Sai doanh thu" dung => DE NGHI SUA DT cho duyet (SDT-n gan PA). Ky DA CHOT (phan 12b) => DE NGHI KHOAN DIEU CHINH o ky dang mo
  let sdt: string | null = null;
  const gop = { ...(JSON.parse(pa.so_dung ?? "{}") ?? {}), ...(so ? JSON.parse(so) : {}) } as Record<string, unknown>;
  if (LOAI_CO_KHOAN.includes(pa.loai) && (await kyDaChot(c.env.DB, pa.ky))) {
    const u = c.get("user");
    const k = await taoDeNghiKhoan(c.env.DB, pa, gop, `PA-${pa.id}: ${ghi}`.slice(0, 500), u);
    if ("loi" in k) return c.json({ error: k.loi, chi_tiet: k.chi_tiet }, k.ma);
    sdt = maSdt(k.id);
    await ghiNhatKy(c.env.DB, { nguoi: u.email, hanh_dong: "Đề nghị khoản điều chỉnh (chờ duyệt)", doi_tuong: `${pa.id_ktv} · ${sdt} · PA-${pa.id}`, ky: pa.ky, sau: { khoan: k.so, loai: pa.loai }, ly_do: ghi });
  } else if (pa.loai === "sai_dt") {
    const ca = pa.id_ca ? await docCaTinh(c.env.DB, pa.id_ca) : null;
    if (!ca) return c.json({ error: "KHONG_TIM_THAY_CA" }, 404);
    if (!(await kyDaChot(c.env.DB, ca.ky))) {
      const so2 = gop;
      const lay = (k: string, mac: unknown) => { const n = Number(so2[k] ?? mac); return Number.isFinite(n) && n >= 0 ? n : NaN; };
      const moi = { sp: lay("dt_sp", ca.dt_sp), lk: lay("dt_lk", ca.dt_lk), dv: lay("dt_dv", ca.dt_dv) };
      if ([moi.sp, moi.lk, moi.dv].some(Number.isNaN)) return c.json({ error: "SO_TIEN_SAI" }, 400);
      const u = c.get("user");
      const dn = await taoDeNghiDt(c.env.DB, { ca, dt_sp: moi.sp, dt_lk: moi.lk, dt_dv: moi.dv, ghi_chu: `PA-${pa.id}: ${ghi}`.slice(0, 500), nguoi: u.email, vai_tro: u.vai_tro, pa_id: pa.id });
      sdt = maSdt(dn.id);
      await ghiNhatKy(c.env.DB, { nguoi: u.email, hanh_dong: "Đề nghị sửa DT ca (chờ duyệt)", doi_tuong: `${ca.id} · ${sdt} · PA-${pa.id}`, ky: ca.ky,
        truoc: { dt_sp: ca.dt_sp, dt_lk: ca.dt_lk, dt_dv: ca.dt_dv, thay_de_nghi: dn.thay.map(maSdt) }, sau: { dt_sp: moi.sp, dt_lk: moi.lk, dt_dv: moi.dv }, ly_do: ghi });
    }
  }
  await chuyen(c, ghiNhatKy, pa, { trang_thai: "P3", so_de_nghi: so }, `Thẩm định: đúng → chờ duyệt${sdt ? ` (đề nghị ${sdt})` : ""}`, ghi);
  return c.json({ ok: true, trang_thai: "P3", de_nghi: sdt });
}

export function dangKyPhanHoi(r: Hono<{ Bindings: Env }>, ghiNhatKy: GhiNhatKy) {
  /** So dem cho menu: moi (P1) + qua han (chua xong, qua han_tra_loi) */
  r.get("/phan-hoi/dem", async (c) => {
    const x = await c.env.DB.prepare(`SELECT SUM(trang_thai = 'P1') AS moi, SUM(trang_thai IN ('P1','P2','P3') AND han_tra_loi < ?) AS qua_han,
      SUM(trang_thai IN ('P1','P2','P3')) AS dang_mo FROM phan_anh`).bind(nowVN()).first<any>();
    return c.json({ moi: x?.moi ?? 0, qua_han: x?.qua_han ?? 0, dang_mo: x?.dang_mo ?? 0 });
  });
  r.get("/phan-hoi", async (c) => {
    const ky = c.req.query("ky");
    const rs = await c.env.DB.prepare(`SELECT p.*, d.ten AS ten_ktv, d.khu_vuc_ma FROM phan_anh p LEFT JOIN lk_danh_ba d ON LOWER(d.ma_ktv) = LOWER(p.id_ktv)
      ${kyHopLe(ky) ? "WHERE p.ky = ?" : ""} ORDER BY CASE WHEN p.trang_thai IN ('P1','P2','P3') THEN 0 ELSE 1 END, p.id DESC LIMIT 2000`)
      .bind(...(kyHopLe(ky) ? [ky] : [])).all();
    return c.json({ rows: rs.results, loai: LOAI_PA, bay_gio: nowVN() });
  });
  /** Chi tiet + nhat ky + boi canh (ca / phieu) */
  r.get("/phan-hoi/:id", async (c) => {
    const db = c.env.DB, pa = await docPa(db, Number(c.req.param("id")));
    if (!pa) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const [log, ca, phieu, maKt] = await Promise.all([
      db.prepare("SELECT luc, nguoi, vai_tro, hanh_dong, truoc, sau, ghi_chu FROM phan_anh_log WHERE phan_anh_id = ? ORDER BY id").bind(pa.id).all(),
      pa.id_ca ? db.prepare(`SELECT c.id, c.id_ktv, c.ky, c.hoan_thanh, c.tinh, c.huyen, c.dt_sp, c.dt_lk, c.dt_dv, c.la_b2b, c.xuat_hd, s.trang_thai AS sua_tt, s.dt_lk AS sua_lk, s.dt_sp AS sua_sp, s.dt_dv AS sua_dv
        FROM ca_dvbh c LEFT JOIN ca_sua_dt s ON s.id_ca = c.id WHERE c.id = ?`).bind(pa.id_ca).first() : null,
      // du cot de Ke toan sua phieu ngay trong chi tiet (phan 10) - thieu cot se bi ghi rong khi luu
      pa.so_ct ? db.prepare("SELECT * FROM tien_ve WHERE so_ct = ? AND dong = ?").bind(pa.so_ct, pa.dong ?? 1).first() : null,
      db.prepare(`SELECT m.ma_kt, COALESCE(m.ten_ke_toan, d.ten) AS ten FROM ma_ke_toan m LEFT JOIN lk_danh_ba d ON LOWER(d.ma_ktv) = LOWER(m.id_ktv)
        WHERE LOWER(m.id_ktv) = LOWER(?) ORDER BY m.ma_kt LIMIT 1`).bind(pa.id_ktv).first(),
    ]);
    const deNghi = await db.prepare("SELECT * FROM de_nghi_dt WHERE pa_id = ? ORDER BY id DESC").bind(pa.id).all();
    return c.json({ phan_anh: pa, log: log.results, ca, phieu, ma_kt: maKt, de_nghi: deNghi.results, ky_da_chot: await kyDaChot(db, pa.ky) });
  });
  /** Tiep nhan hang loat: P1 -> P2 */
  r.post("/phan-hoi/tiep-nhan", async (c) => {
    const b = await c.req.json<{ ids: number[] }>();
    if (!Array.isArray(b.ids) || !b.ids.length || b.ids.length > 500) return c.json({ error: "DU_LIEU_SAI" }, 400);
    let n = 0;
    for (const id of b.ids) { const pa = await docPa(c.env.DB, Number(id)); if (pa?.trang_thai === "P1" && !keToanCam(c, pa)) { await chuyen(c, ghiNhatKy, pa, { trang_thai: "P2" }, "Tiếp nhận", null); n++; } }
    return c.json({ ok: true, so: n });
  });
  r.post("/phan-hoi/:id/tham-dinh", async (c) => {
    const pa = await docPa(c.env.DB, Number(c.req.param("id")));
    if (!pa) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    if (keToanCam(c, pa)) return c.json({ error: "KE_TOAN_CHI_TIEN_VE" }, 403);
    return thamDinh(c, ghiNhatKy, pa);
  });
  /** Tra loi & dong (loai khong can doi so trong app: B2B / co hoa don / khong phai ca toi -> bao DVBH, khac...) -> P4 */
  r.post("/phan-hoi/:id/tra-loi", async (c) => {
    const b = await c.req.json<{ tra_loi?: string }>();
    const tl = String(b.tra_loi ?? "").trim();
    if (!tl) return c.json({ error: "CAN_TRA_LOI" }, 400);
    const pa = await docPa(c.env.DB, Number(c.req.param("id")));
    if (!pa) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    if (keToanCam(c, pa)) return c.json({ error: "KE_TOAN_CHI_TIEN_VE" }, 403);
    if (!PA_MO.includes(pa.trang_thai)) return c.json({ error: "TRANG_THAI_KHONG_HOP_LE", chi_tiet: pa.trang_thai }, 409);
    const huy = await huyDeNghiDt(c.env.DB, { pa_id: pa.id }, c.get("user").email, "Phản ánh đã trả lời & đóng");
    await chuyen(c, ghiNhatKy, pa, { trang_thai: "P4", tra_loi: tl }, `Trả lời & đóng${huy ? " (huỷ đề nghị sửa DT đang chờ)" : ""}`, tl);
    return c.json({ ok: true });
  });
  /** Tu choi (Quan tri - middleware), bat buoc ly do -> P5 */
  r.post("/phan-hoi/:id/tu-choi", async (c) => {
    const b = await c.req.json<{ ly_do?: string }>();
    const ld = String(b.ly_do ?? "").trim();
    if (!ld) return c.json({ error: "CAN_LY_DO" }, 400);
    const pa = await docPa(c.env.DB, Number(c.req.param("id")));
    if (!pa) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    if (!PA_MO.includes(pa.trang_thai)) return c.json({ error: "TRANG_THAI_KHONG_HOP_LE", chi_tiet: pa.trang_thai }, 409);
    const huy = await huyDeNghiDt(c.env.DB, { pa_id: pa.id }, c.get("user").email, "Phản ánh bị từ chối");
    await chuyen(c, ghiNhatKy, pa, { trang_thai: "P5", ly_do_tu_choi: ld }, `Từ chối${huy ? " (huỷ đề nghị sửa DT đang chờ)" : ""}`, ld);
    return c.json({ ok: true });
  });

  /** GS tham dinh phan anh cua KTV khu vuc minh (cong KTV) */
  r.post("/toi/phan-anh/:id/tham-dinh", async (c) => {
    if (c.get("user").vai_tro !== "GS") return c.json({ error: "CHI_GS_THAM_DINH" }, 403);
    const pv = await phamViKtv(c);
    const pa = await docPa(c.env.DB, Number(c.req.param("id")));
    if (!pa || !pv?.has(String(pa.id_ktv).toLowerCase())) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    return thamDinh(c, ghiNhatKy, pa);
  });
}

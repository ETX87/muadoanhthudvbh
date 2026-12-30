/**
 * DOT DUYET SUA DT (3TNV-2601401 · TDH-059 phan 12a, BRD thiet-ke/cong-ktv.html ban 12 buoc 5).
 * - Gom (Nhap lieu / Quan tri): moi de nghi SDT 'cho' chua vao dot => 1 to trinh DD-<yymm>-<nn>; tinh tien phai mua doi tung dong (ty le x chenh DT LK, ca khong can mua = 0).
 * - Duyet (Quan tri, middleware CAN_QUAN_TRI): dong tick => ghi ca_sua_dt 'sua' (LUC NAY app moi tinh so moi) + gui DVBH + dong phan anh P4;
 *   dong bo tick => TRA VE (ly do): phan anh ve P2 tham dinh lai, de nghi van phong ve hang cho dot sau.
 * - Tu choi dong (ly do) => de nghi 'tu_choi', phan anh P5.
 * - Tong |tien phai mua doi| > 20.000.000d => can_gd (viec Giam doc tren EO — phan 13). Moi buoc ghi nhat ky (+ nhat ky phan anh).
 */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { nowVN } from "../lib/ky";
import { tinhKy } from "../lib/tinh";
import { guiSuaDtDvbh } from "../lib/dvbh";
import { maSdt } from "../lib/deNghiDt";
import { congNgayLamViec } from "./toi";

type C = Context<{ Bindings: Env }>;
type GhiNhatKy = (db: D1Database, x: { nguoi: string; hanh_dong: string; doi_tuong?: string | null; ky?: string | null; truoc?: unknown; sau?: unknown; ly_do?: string | null }) => Promise<void>;
export const NGUONG_GD = 20_000_000;

/** Ghi 1 buoc vao nhat ky phan anh + doi trang thai PA */
async function paBuoc(db: D1Database, paId: number, u: { email: string; vai_tro: string | null }, trangThai: string, hanhDong: string, ghiChu: string,
  them: { tra_loi?: string; ly_do_tu_choi?: string } = {}) {
  const pa = await db.prepare("SELECT id, trang_thai FROM phan_anh WHERE id = ?").bind(paId).first<{ id: number; trang_thai: string }>();
  if (!pa) return;
  const luc = nowVN(), xong = trangThai === "P4" || trangThai === "P5";
  await db.batch([
    db.prepare(`UPDATE phan_anh SET trang_thai = ?, tra_loi = COALESCE(?, tra_loi), ly_do_tu_choi = COALESCE(?, ly_do_tu_choi), nguoi_xu_ly = ?,
      xu_ly_luc = CASE WHEN ? THEN ? ELSE xu_ly_luc END, cap_nhat_luc = ? WHERE id = ?`)
      .bind(trangThai, them.tra_loi ?? null, them.ly_do_tu_choi ?? null, u.email, xong ? 1 : 0, luc, luc, paId),
    db.prepare("INSERT INTO phan_anh_log (phan_anh_id, luc, nguoi, vai_tro, hanh_dong, truoc, sau, ghi_chu) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(paId, luc, u.email, u.vai_tro, hanhDong, pa.trang_thai, trangThai, ghiChu),
  ]);
}

async function docDot(db: D1Database, id: number) { return db.prepare("SELECT * FROM dot_duyet WHERE id = ?").bind(id).first<any>(); }
/** Dot xong khi khong con dong 'cho' gan dot */
async function capNhatDot(db: D1Database, id: number) {
  const con = await db.prepare("SELECT COUNT(*) AS n FROM de_nghi_dt WHERE dot = (SELECT ma FROM dot_duyet WHERE id = ?) AND trang_thai = 'cho'").bind(id).first<{ n: number }>();
  if (!con?.n) await db.prepare("UPDATE dot_duyet SET trang_thai = 'xong' WHERE id = ?").bind(id).run();
}

/** Gom moi de nghi cho thanh 1 dot. Dung chung cho nut Gom (tay) va lich (phan 12b). Tra null neu khong co gi de gom. */
export async function gomDot(env: Env, nguoi: string, cach: "tay" | "lich") {
  const db = env.DB;
  const ds = (await db.prepare("SELECT * FROM de_nghi_dt WHERE trang_thai = 'cho' AND dot IS NULL ORDER BY id").all<any>()).results;
  if (!ds.length) return null;
  // tien phai mua doi = ty le x (DT LK de nghi - DT LK dang tinh); ca khong can mua (B2B, vung khong mua, co HD...) = 0
  const caMap = new Map<string, { ty_le: number; ly_do: string; dt_lk: number }>();
  for (const ky of new Set(ds.map((d) => d.ky as string))) {
    const kq = await tinhKy(db, ky, null);
    for (const x of kq.ca) caMap.set(x.id, { ty_le: x.ty_le, ly_do: x.ly_do, dt_lk: x.dt_lk });
  }
  const luc = nowVN(), yymm = luc.slice(2, 4) + luc.slice(5, 7);
  const so = ((await db.prepare("SELECT COUNT(*) AS n FROM dot_duyet WHERE ma LIKE ?").bind(`ĐD-${yymm}-%`).first<{ n: number }>())?.n ?? 0) + 1;
  const ma = `ĐD-${yymm}-${String(so).padStart(2, "0")}`;
  let tang = 0, giam = 0;
  const stmts: D1PreparedStatement[] = [];
  for (const d of ds) {
    const ca = caMap.get(d.id_ca);
    const doi = ca && !ca.ly_do ? Math.round(ca.ty_le * (Number(d.dt_lk) - ca.dt_lk)) : 0;
    if (doi > 0) tang += doi; else giam += doi;
    stmts.push(db.prepare("UPDATE de_nghi_dt SET dot = ?, tien_doi = ? WHERE id = ?").bind(ma, doi, d.id));
  }
  stmts.push(db.prepare(`INSERT INTO dot_duyet (ma, so_phieu, tien_tang, tien_giam, can_gd, nguoi_gom, gom_luc, cach_gom, han_duyet) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(ma, ds.length, tang, giam, tang - giam > NGUONG_GD ? 1 : 0, nguoi, luc, cach, congNgayLamViec(luc, 2)));
  await db.batch(stmts);
  return { ma, so_phieu: ds.length, tien_tang: tang, tien_giam: giam, can_gd: tang - giam > NGUONG_GD };
}

export function dangKyDotDuyet(r: Hono<{ Bindings: Env }>, ghiNhatKy: GhiNhatKy) {
  /** So de nghi cho gom + danh sach dot */
  r.get("/dot-duyet", async (c) => {
    const db = c.env.DB;
    const [cho, dot] = await db.batch([
      db.prepare("SELECT COUNT(*) AS n, SUM(pa_id IS NOT NULL) AS tu_pa FROM de_nghi_dt WHERE trang_thai = 'cho' AND dot IS NULL"),
      db.prepare(`SELECT d.*, (SELECT COUNT(*) FROM de_nghi_dt x WHERE x.dot = d.ma AND x.trang_thai = 'cho') AS con_cho FROM dot_duyet d ORDER BY d.id DESC LIMIT 500`),
    ]);
    return c.json({ cho_gom: cho.results[0], rows: dot.results, nguong_gd: NGUONG_GD, bay_gio: nowVN() });
  });
  /** To trinh: dot + cac dong (ca, KTV, nguon, so cu -> moi, tien doi) */
  r.get("/dot-duyet/:id", async (c) => {
    const db = c.env.DB, dot = await docDot(db, Number(c.req.param("id")));
    if (!dot) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const rs = await db.prepare(`SELECT d.*, c.hoan_thanh, c.tinh, c.dt_sp AS dvbh_sp, c.dt_lk AS dvbh_lk, c.dt_dv AS dvbh_dv, b.ten AS ten_ktv, p.noi_dung AS pa_noi_dung, p.trang_thai AS pa_tt
      FROM de_nghi_dt d LEFT JOIN ca_dvbh c ON c.id = d.id_ca LEFT JOIN lk_danh_ba b ON LOWER(b.ma_ktv) = LOWER(d.id_ktv) LEFT JOIN phan_anh p ON p.id = d.pa_id
      WHERE d.dot = ? ORDER BY d.id`).bind(dot.ma).all();
    return c.json({ dot, rows: rs.results });
  });
  r.post("/dot-duyet/gom", async (c) => {
    const ai = c.get("user").email;
    const kq = await gomDot(c.env, ai, "tay");
    if (!kq) return c.json({ error: "KHONG_CO_DE_NGHI_CHO_GOM" }, 400);
    await ghiNhatKy(c.env.DB, { nguoi: ai, hanh_dong: "Gom đợt duyệt sửa DT", doi_tuong: kq.ma, sau: kq });
    return c.json({ ok: true, ...kq });
  });

  /** Duyet: ids = dong DUYET (tick); dong 'cho' con lai cua dot = TRA VE voi ly_do_tra_ve (bat buoc neu co dong tra ve) */
  r.post("/dot-duyet/:id/duyet", async (c) => {
    const db = c.env.DB, u = c.get("user");
    const b = await c.req.json<{ ids: number[]; ly_do_tra_ve?: string }>();
    const dot = await docDot(db, Number(c.req.param("id")));
    if (!dot) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const ds = (await db.prepare("SELECT * FROM de_nghi_dt WHERE dot = ? AND trang_thai = 'cho'").bind(dot.ma).all<any>()).results;
    if (!ds.length) return c.json({ error: "DOT_DA_XU_LY" }, 409);
    const chon = new Set((Array.isArray(b.ids) ? b.ids : []).map(Number));
    const duyet = ds.filter((d) => chon.has(d.id)), traVe = ds.filter((d) => !chon.has(d.id));
    const lyDo = String(b.ly_do_tra_ve ?? "").trim();
    if (traVe.length && !lyDo) return c.json({ error: "CAN_LY_DO_TRA_VE", so: traVe.length }, 400);
    // ca thuoc ky da chot luc duyet: khong ghi ca_sua_dt (khoan dieu chinh — phan 12b) => tra ve
    const kyChot = new Set((await db.prepare("SELECT ky FROM ky WHERE trang_thai = 'da_chot'").all<{ ky: string }>()).results.map((x) => x.ky));
    const ghi = duyet.filter((d) => !kyChot.has(d.ky)), chot = duyet.filter((d) => kyChot.has(d.ky));
    const luc = nowVN(), stmts: D1PreparedStatement[] = [];
    for (const d of ghi) {
      const ca = await db.prepare("SELECT dt_sp, dt_lk, dt_dv FROM ca_dvbh WHERE id = ?").bind(d.id_ca).first<any>();
      stmts.push(
        db.prepare(`INSERT OR REPLACE INTO ca_sua_dt (id_ca, trang_thai, dt_sp, dt_lk, dt_dv, goc_sp, goc_lk, goc_dv, ghi_chu, nguoi, luc, gui_dvbh_luc, gui_dvbh_nguoi)
          VALUES (?, 'sua', ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)`).bind(d.id_ca, d.dt_sp, d.dt_lk, d.dt_dv, Number(ca?.dt_sp) || 0, Number(ca?.dt_lk) || 0, Number(ca?.dt_dv) || 0,
          `${maSdt(d.id)} · ${dot.ma}${d.ghi_chu ? `: ${d.ghi_chu}` : ""}`.slice(0, 500), u.email, luc),
        db.prepare("UPDATE de_nghi_dt SET trang_thai = 'da_duyet', nguoi_xu_ly = ?, xu_ly_luc = ? WHERE id = ?").bind(u.email, luc, d.id));
    }
    for (const d of [...traVe, ...chot]) {
      const lyD = chot.includes(d) ? "Kỳ của ca đã chốt — làm khoản điều chỉnh" : lyDo;
      // PA => tra ve tham dinh lai (de nghi 'tra_ve'); van phong => ve hang cho dot sau (giu 'cho', bo dot)
      stmts.push(d.pa_id ? db.prepare("UPDATE de_nghi_dt SET trang_thai = 'tra_ve', nguoi_xu_ly = ?, xu_ly_luc = ?, ly_do_xu_ly = ? WHERE id = ?").bind(u.email, luc, lyD, d.id)
        : db.prepare("UPDATE de_nghi_dt SET dot = NULL, tien_doi = NULL, ly_do_xu_ly = ? WHERE id = ?").bind(`Trả về từ ${dot.ma}: ${lyD}`, d.id));
    }
    if (stmts.length) await db.batch(stmts);
    for (const d of ghi) if (d.pa_id) await paBuoc(db, d.pa_id, u, "P4", `Duyệt sửa DT (${dot.ma})`, `${maSdt(d.id)} · ca ${d.id_ca}: DT LK ${d.goc_lk} → ${d.dt_lk}`,
      { tra_loi: `Đã duyệt sửa doanh thu ca ${d.id_ca}: DT linh kiện ${Number(d.goc_lk).toLocaleString("vi-VN")} → ${Number(d.dt_lk).toLocaleString("vi-VN")} (${dot.ma}).` });
    for (const d of [...traVe, ...chot]) if (d.pa_id) await paBuoc(db, d.pa_id, u, "P2", `Trả về thẩm định lại (${dot.ma})`, chot.includes(d) ? "Kỳ của ca đã chốt" : lyDo);

    // Gui DVBH ngay cho ca vua duyet (cong Gui DS sua DT dang chay). Loi => giu "Da duyet · chua ghi DVBH", gui lai o man Ca DT co van de.
    let dvbh: Record<string, unknown> = { so_ca: 0 };
    if (ghi.length) {
      const sua = (await db.prepare("SELECT * FROM ca_sua_dt WHERE trang_thai = 'sua' AND id_ca IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ghi.map((d) => d.id_ca))).all<any>()).results;
      try {
        const kq = await guiSuaDtDvbh(c.env, sua.map((s) => ({ id: s.id_ca, dt_san_pham: s.dt_sp ?? 0, dt_linh_kien: s.dt_lk ?? 0, dt_dich_vu: s.dt_dv ?? 0,
          goc_san_pham: s.goc_sp ?? 0, goc_linh_kien: s.goc_lk ?? 0, goc_dich_vu: s.goc_dv ?? 0, ly_do: `Mua LK: ${s.ghi_chu ?? ""}`, nguoi: u.email })));
        const xong = [...kq.da_ghi, ...kq.khong_doi];
        if (xong.length) await db.prepare("UPDATE ca_sua_dt SET gui_dvbh_luc = ?, gui_dvbh_nguoi = ? WHERE id_ca IN (SELECT value FROM json_each(?))").bind(nowVN(), `${u.email} (${dot.ma})`, JSON.stringify(xong)).run();
        dvbh = { so_ca: sua.length, da_ghi: kq.da_ghi.length, khong_doi: kq.khong_doi.length, chua_ghi: sua.length - xong.length };
      } catch (e) { dvbh = { so_ca: sua.length, loi: String((e as Error).message) }; }
    }
    const ketQua = { duyet: ghi.map((d) => maSdt(d.id)), tra_ve: traVe.map((d) => maSdt(d.id)), ky_chot: chot.map((d) => maSdt(d.id)), ly_do_tra_ve: lyDo || undefined, dvbh };
    await db.prepare("UPDATE dot_duyet SET nguoi_duyet = ?, duyet_luc = ?, ket_qua = ? WHERE id = ?").bind(u.email, luc, JSON.stringify(ketQua), dot.id).run();
    await capNhatDot(db, dot.id);
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Duyệt đợt sửa DT", doi_tuong: dot.ma, sau: ketQua, ly_do: lyDo || null });
    return c.json({ ok: true, ...ketQua });
  });

  /** Tu choi cac dong (ly do bat buoc) => de nghi 'tu_choi', PA P5 */
  r.post("/dot-duyet/:id/tu-choi", async (c) => {
    const db = c.env.DB, u = c.get("user");
    const b = await c.req.json<{ ids: number[]; ly_do?: string }>();
    const lyDo = String(b.ly_do ?? "").trim();
    if (!lyDo) return c.json({ error: "CAN_LY_DO" }, 400);
    const dot = await docDot(db, Number(c.req.param("id")));
    if (!dot) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const ds = (await db.prepare("SELECT * FROM de_nghi_dt WHERE dot = ? AND trang_thai = 'cho' AND id IN (SELECT value FROM json_each(?))")
      .bind(dot.ma, JSON.stringify((b.ids ?? []).map(Number))).all<any>()).results;
    if (!ds.length) return c.json({ error: "KHONG_CO_DONG_CHO" }, 400);
    const luc = nowVN();
    await db.batch(ds.map((d) => db.prepare("UPDATE de_nghi_dt SET trang_thai = 'tu_choi', nguoi_xu_ly = ?, xu_ly_luc = ?, ly_do_xu_ly = ? WHERE id = ?").bind(u.email, luc, lyDo, d.id)));
    for (const d of ds) if (d.pa_id) await paBuoc(db, d.pa_id, u, "P5", `Từ chối sửa DT (${dot.ma})`, lyDo, { ly_do_tu_choi: lyDo });
    await capNhatDot(db, dot.id);
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Từ chối dòng đợt sửa DT", doi_tuong: dot.ma, sau: { tu_choi: ds.map((d) => maSdt(d.id)) }, ly_do: lyDo });
    return c.json({ ok: true, so: ds.length });
  });
}

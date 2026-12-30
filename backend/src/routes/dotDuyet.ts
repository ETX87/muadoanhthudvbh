/**
 * DOT DUYET SUA DT (3TNV-2601401 · TDH-059 phan 12a, BRD thiet-ke/cong-ktv.html ban 12 buoc 5).
 * - Gom (Nhap lieu / Quan tri): moi de nghi SDT 'cho' chua vao dot => 1 to trinh DD-<yymm>-<nn>; tinh tien phai mua doi tung dong (ty le x chenh DT LK, ca khong can mua = 0).
 * - Duyet (Quan tri, middleware CAN_QUAN_TRI): dong tick => ghi ca_sua_dt 'sua' (LUC NAY app moi tinh so moi) + gui DVBH + dong phan anh P4;
 *   dong bo tick => TRA VE (ly do): phan anh ve P2 tham dinh lai, de nghi van phong ve hang cho dot sau.
 * - Tu choi dong (ly do) => de nghi 'tu_choi', phan anh P5.
 * - KY DA CHOT (phan 12b): khong ghi ca_sua_dt; ghi KHOAN DIEU CHINH vao ky dang mo (khoan_khac.de_nghi_id), DT dung van gui DVBH.
 * - Lich tu gom (cron moi phut san co): 16:00 thu Sau + 16:00 ngay 25 — tuGomTheoLich.
 * - Tong |tien phai mua doi| > 20.000.000d => can_gd (viec Giam doc tren EO — phan 13). Moi buoc ghi nhat ky (+ nhat ky phan anh).
 */
import type { Hono, Context } from "hono";
import type { Env } from "../types";
import { nowVN } from "../lib/ky";
import { chuanIdKtv, kyMoSau } from "../lib/khoanDieuChinh";
import { tinhKy } from "../lib/tinh";
import { guiSuaDtDvbh } from "../lib/dvbh";
import { maSdt } from "../lib/deNghiDt";
import { congNgayLamViec } from "./toi";

type C = Context<{ Bindings: Env }>;
type GhiNhatKy = (db: D1Database, x: { nguoi: string; hanh_dong: string; doi_tuong?: string | null; ky?: string | null; truoc?: unknown; sau?: unknown; ly_do?: string | null; lien_quan?: { loai: "ca" | "phieu"; ma: string[] } }) => Promise<void>;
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
export async function gomDot(env: Env, nguoi: string, cach: "tay" | "lich", luc = nowVN()) {
  const db = env.DB;
  const ds = (await db.prepare("SELECT * FROM de_nghi_dt WHERE trang_thai = 'cho' AND dot IS NULL ORDER BY id").all<any>()).results;
  if (!ds.length) return null;
  // tien phai mua doi = ty le x (DT LK de nghi - DT LK dang tinh); ca khong can mua (B2B, vung khong mua, co HD...) = 0
  const caMap = new Map<string, { ty_le: number; ly_do: string; dt_lk: number }>();
  for (const ky of new Set(ds.filter((d) => d.loai !== "khoan").map((d) => d.ky as string))) {
    const kq = await tinhKy(db, ky, null);
    for (const x of kq.ca) caMap.set(x.id, { ty_le: x.ty_le, ly_do: x.ly_do, dt_lk: x.dt_lk });
  }
  const yymm = luc.slice(2, 4) + luc.slice(5, 7);
  const so = ((await db.prepare("SELECT COUNT(*) AS n FROM dot_duyet WHERE ma LIKE ?").bind(`ĐD-${yymm}-%`).first<{ n: number }>())?.n ?? 0) + 1;
  const ma = `ĐD-${yymm}-${String(so).padStart(2, "0")}`;
  let tang = 0, giam = 0;
  const stmts: D1PreparedStatement[] = [];
  for (const d of ds) {
    const ca = caMap.get(d.id_ca);
    const doi = d.loai === "khoan" ? Number(d.khoan_so) || 0 : ca && !ca.ly_do ? Math.round(ca.ty_le * (Number(d.dt_lk) - ca.dt_lk)) : 0;
    if (doi > 0) tang += doi; else giam += doi;
    if (d.khoan_ktv_dung) { if (doi > 0) giam -= doi; else tang -= doi; }   // KTV dung nhan khoan nguoc dau
    stmts.push(db.prepare("UPDATE de_nghi_dt SET dot = ?, tien_doi = ? WHERE id = ?").bind(ma, doi, d.id));
  }
  stmts.push(db.prepare(`INSERT INTO dot_duyet (ma, so_phieu, tien_tang, tien_giam, can_gd, nguoi_gom, gom_luc, cach_gom, han_duyet) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(ma, ds.length, tang, giam, tang - giam > NGUONG_GD ? 1 : 0, nguoi, luc, cach, congNgayLamViec(luc, 2)));
  await db.batch(stmts);
  return { ma, so_phieu: ds.length, tien_tang: tang, tien_giam: giam, can_gd: tang - giam > NGUONG_GD };
}

/** Dung phut tu gom: 16:00-16:59 thu Sau hoac ngay 25 (gio VN). Cua so 1 gio de cron lo vai phut van gom. */
export function laGioTuGom(luc: string) {
  return luc.slice(11, 13) === "16" && (luc.slice(8, 10) === "25" || new Date(`${luc.slice(0, 10)}T00:00:00Z`).getUTCDay() === 5);
}
/** Cron goi moi phut: moi ngay gom toi da 1 dot tu dong, chi lay khi co de nghi tu truoc 16:00 (de nghi sau gio gom cho dot sau). */
export async function tuGomTheoLich(env: Env, luc = nowVN()) {
  if (!laGioTuGom(luc)) return null;
  const db = env.DB, ngay = luc.slice(0, 10);
  if (await db.prepare("SELECT 1 FROM dot_duyet WHERE cach_gom = 'lich' AND substr(gom_luc, 1, 10) = ?").bind(ngay).first()) return null;
  if (!(await db.prepare("SELECT 1 FROM de_nghi_dt WHERE trang_thai = 'cho' AND dot IS NULL AND luc <= ? LIMIT 1").bind(`${ngay} 16:00:00`).first())) return null;
  const kq = await gomDot(env, "Tự gom theo lịch", "lich", luc);
  if (kq) await db.prepare("INSERT INTO nhat_ky (luc, nguoi, hanh_dong, doi_tuong, sau) VALUES (?, 'Tự gom theo lịch', 'Gom đợt duyệt sửa DT', ?, ?)").bind(luc, kq.ma, JSON.stringify(kq)).run();
  if (kq) await db.prepare("INSERT OR IGNORE INTO nhat_ky_doi_tuong (nhat_ky_id, loai, ma) SELECT (SELECT MAX(id) FROM nhat_ky WHERE doi_tuong = ?1 AND nguoi = 'Tự gom theo lịch'), 'ca', id_ca FROM de_nghi_dt WHERE dot = ?1 AND id_ca <> ''").bind(kq.ma).run();
  return kq;
}

/** Gui DVBH moi dong DA DUYET cua dot chua ghi (ca ky mo + ky da chot). Dung khi duyet va nut "Gui lai DVBH". */
async function guiDvbhDot(env: Env, ma: string, nguoi: string): Promise<Record<string, unknown>> {
  const db = env.DB;
  const ds = (await db.prepare(`SELECT * FROM de_nghi_dt WHERE dot = ? AND trang_thai = 'da_duyet' AND gui_dvbh_luc IS NULL AND id_ca <> ''
    AND (dt_sp <> goc_sp OR dt_lk <> goc_lk OR dt_dv <> goc_dv)`).bind(ma).all<any>()).results;
  if (!ds.length) return { so_ca: 0 };
  try {
    const kq = await guiSuaDtDvbh(env, ds.map((d) => { const g = JSON.parse(d.gui_goc ?? "{}"); return { id: d.id_ca, dt_san_pham: d.dt_sp, dt_linh_kien: d.dt_lk, dt_dich_vu: d.dt_dv,
      goc_san_pham: g.sp ?? 0, goc_linh_kien: g.lk ?? 0, goc_dich_vu: g.dv ?? 0, ly_do: `Mua LK: ${maSdt(d.id)} · ${ma}${d.ghi_chu ? `: ${d.ghi_chu}` : ""}`.slice(0, 500), nguoi: d.nguoi_xu_ly ?? nguoi }; }));
    const xong = JSON.stringify([...kq.da_ghi, ...kq.khong_doi]), luc = nowVN();
    await db.batch([
      db.prepare("UPDATE de_nghi_dt SET gui_dvbh_luc = ? WHERE dot = ? AND trang_thai = 'da_duyet' AND id_ca IN (SELECT value FROM json_each(?))").bind(luc, ma, xong),
      db.prepare("UPDATE ca_sua_dt SET gui_dvbh_luc = ?, gui_dvbh_nguoi = ? WHERE trang_thai = 'sua' AND id_ca IN (SELECT value FROM json_each(?))").bind(luc, `${nguoi} (${ma})`, xong),
    ]);
    const daXong = kq.da_ghi.length + kq.khong_doi.length;
    return { so_ca: ds.length, da_ghi: kq.da_ghi.length, khong_doi: kq.khong_doi.length, chua_ghi: ds.length - daXong };
  } catch (e) { return { so_ca: ds.length, loi: String((e as Error).message) }; }
}

/** Moi ma ca cua 1 dot - de lich su tung ca co ca luc gom / gui lai */
const caCuaDot = async (db: D1Database, ma: string) => ({ loai: "ca" as const, ma: (await db.prepare("SELECT DISTINCT id_ca FROM de_nghi_dt WHERE dot = ? AND id_ca <> ''").bind(ma).all<{ id_ca: string }>()).results.map((x) => x.id_ca) });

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
    await ghiNhatKy(c.env.DB, { nguoi: ai, hanh_dong: "Gom đợt duyệt sửa DT", doi_tuong: kq.ma, sau: kq, lien_quan: await caCuaDot(c.env.DB, kq.ma) });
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
    // Ky da chot (gom ca de nghi sua DT ma ky vua chot trong luc cho) => khoan dieu chinh o ky dang mo, KHONG ghi ca_sua_dt (chot lai se tinh 2 lan)
    const kyChot = new Set((await db.prepare("SELECT ky FROM ky WHERE trang_thai = 'da_chot'").all<{ ky: string }>()).results.map((x) => x.ky));
    const luc = nowVN(), stmts: D1PreparedStatement[] = [], loi = new Map<number, string>(), khoanCua = new Map<number, { ky: string; so: number }>();
    for (const d of duyet) {
      const ca = d.id_ca ? await db.prepare("SELECT dt_sp, dt_lk, dt_dv FROM ca_dvbh WHERE id = ?").bind(d.id_ca).first<any>() : null;
      const g = { sp: Number(ca?.dt_sp) || 0, lk: Number(ca?.dt_lk) || 0, dv: Number(ca?.dt_dv) || 0 };
      const ghiChu = `${maSdt(d.id)} · ${dot.ma}${d.ghi_chu ? `: ${d.ghi_chu}` : ""}`.slice(0, 500);
      if (d.loai === "khoan" || kyChot.has(d.ky)) {
        const so = d.loai === "khoan" ? Number(d.khoan_so) || 0 : Number(d.tien_doi) || 0, kyGhi = await kyMoSau(db, d.ky);
        const idKtv = await chuanIdKtv(db, d.id_ktv);
        if (so && !idKtv) { loi.set(d.id, `KTV ${d.id_ktv ?? ""} chưa có trong danh mục`); continue; }
        // chi ghi khi de nghi con 'cho' (2 nguoi bam cung luc khong sinh trung khoan)
        const them = (ktv: string, n: number) => stmts.push(db.prepare(`INSERT INTO khoan_khac (loai, ky, id_ktv, so_tien, ngay, ghi_chu, tao_boi, tao_luc, de_nghi_id)
          SELECT 'dieu_chinh', ?, ?, ?, NULL, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM de_nghi_dt WHERE id = ? AND trang_thai = 'cho')`).bind(kyGhi, ktv, n, ghiChu, u.email, luc, d.id, d.id));
        if (so) { them(idKtv!, so); if (d.khoan_ktv_dung) them(d.khoan_ktv_dung, -so); khoanCua.set(d.id, { ky: kyGhi, so }); }
        stmts.push(db.prepare("UPDATE de_nghi_dt SET khoan_so = ?, khoan_ky = ? WHERE id = ? AND trang_thai = 'cho'").bind(so, so ? kyGhi : null, d.id));
      } else {
        stmts.push(db.prepare(`INSERT OR REPLACE INTO ca_sua_dt (id_ca, trang_thai, dt_sp, dt_lk, dt_dv, goc_sp, goc_lk, goc_dv, ghi_chu, nguoi, luc, gui_dvbh_luc, gui_dvbh_nguoi)
          VALUES (?, 'sua', ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)`).bind(d.id_ca, d.dt_sp, d.dt_lk, d.dt_dv, g.sp, g.lk, g.dv, ghiChu, u.email, luc));
      }
      stmts.push(db.prepare("UPDATE de_nghi_dt SET trang_thai = 'da_duyet', nguoi_xu_ly = ?, xu_ly_luc = ?, gui_goc = ? WHERE id = ? AND trang_thai = 'cho'").bind(u.email, luc, JSON.stringify(g), d.id));
    }
    const ghi = duyet.filter((d) => !loi.has(d.id)), veLai = [...traVe, ...duyet.filter((d) => loi.has(d.id))];
    const lyDoVe = (d: any) => loi.get(d.id) ?? lyDo;
    for (const d of veLai) {
      // PA => tra ve tham dinh lai (de nghi 'tra_ve'); van phong => ve hang cho dot sau (giu 'cho', bo dot)
      stmts.push(d.pa_id ? db.prepare("UPDATE de_nghi_dt SET trang_thai = 'tra_ve', nguoi_xu_ly = ?, xu_ly_luc = ?, ly_do_xu_ly = ? WHERE id = ?").bind(u.email, luc, lyDoVe(d), d.id)
        : db.prepare("UPDATE de_nghi_dt SET dot = NULL, tien_doi = NULL, ly_do_xu_ly = ? WHERE id = ?").bind(`Trả về từ ${dot.ma}: ${lyDoVe(d)}`, d.id));
    }
    if (stmts.length) await db.batch(stmts);
    const vn = (n: unknown) => Number(n).toLocaleString("vi-VN");
    for (const d of ghi) if (d.pa_id) {
      const k = khoanCua.get(d.id), mo = d.id_ca ? ` ca ${d.id_ca}` : d.pa_id ? ` phản ánh PA-${d.pa_id}` : "";
      const tl = k ? `Đã duyệt khoản điều chỉnh${mo} (kỳ ${d.ky.slice(4)}/${d.ky.slice(0, 4)} đã chốt): tiền phải mua kỳ ${k.ky.slice(4)}/${k.ky.slice(0, 4)} ${k.so > 0 ? "tăng" : "giảm"} ${vn(Math.abs(k.so))} (${dot.ma}).`
        : `Đã duyệt sửa doanh thu ca ${d.id_ca}: DT linh kiện ${vn(d.goc_lk)} → ${vn(d.dt_lk)} (${dot.ma}).`;
      await paBuoc(db, d.pa_id, u, "P4", `${k ? "Duyệt khoản điều chỉnh" : "Duyệt sửa DT"} (${dot.ma})`, `${maSdt(d.id)}: ${k ? `${vn(k.so)} vào kỳ ${k.ky}` : `DT LK ${d.goc_lk} → ${d.dt_lk}`}`, { tra_loi: tl });
    }
    for (const d of veLai) if (d.pa_id) await paBuoc(db, d.pa_id, u, "P2", `Trả về thẩm định lại (${dot.ma})`, lyDoVe(d));

    // Gui DVBH ngay cho ca vua duyet. Loi => "Da duyet · chua ghi DVBH", bam "Gui lai DVBH" o to trinh.
    const dvbh = ghi.length ? await guiDvbhDot(c.env, dot.ma, u.email) : { so_ca: 0 };
    const ketQua = { duyet: ghi.map((d) => maSdt(d.id)), tra_ve: veLai.map((d) => maSdt(d.id)), loi: [...loi].map(([id, l]) => `${maSdt(id)}: ${l}`),
      khoan: [...khoanCua].map(([id, k]) => ({ sdt: maSdt(id), ...k })), ly_do_tra_ve: lyDo || undefined, dvbh };
    await db.prepare("UPDATE dot_duyet SET nguoi_duyet = ?, duyet_luc = ?, ket_qua = ? WHERE id = ?").bind(u.email, luc, JSON.stringify(ketQua), dot.id).run();
    await capNhatDot(db, dot.id);
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Duyệt đợt sửa DT", doi_tuong: dot.ma, sau: ketQua, ly_do: lyDo || null, lien_quan: { loai: "ca", ma: [...ghi, ...veLai].map((d) => d.id_ca) } });
    return c.json({ ok: true, ...ketQua });
  });

  /** Gui lai DVBH cac dong da duyet chua ghi */
  r.post("/dot-duyet/:id/gui-dvbh", async (c) => {
    const db = c.env.DB, u = c.get("user"), dot = await docDot(db, Number(c.req.param("id")));
    if (!dot) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const dvbh = await guiDvbhDot(c.env, dot.ma, u.email);
    if (!dvbh.so_ca) return c.json({ error: "KHONG_CON_CA_CHUA_GHI" }, 400);
    await db.prepare("UPDATE dot_duyet SET ket_qua = ? WHERE id = ?").bind(JSON.stringify({ ...JSON.parse(dot.ket_qua ?? "{}"), dvbh }), dot.id).run();
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Gửi lại DVBH (đợt sửa DT)", doi_tuong: dot.ma, sau: dvbh, lien_quan: await caCuaDot(db, dot.ma) });
    return c.json({ ok: true, dvbh });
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
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: "Từ chối dòng đợt sửa DT", doi_tuong: dot.ma, sau: { tu_choi: ds.map((d) => maSdt(d.id)) }, ly_do: lyDo, lien_quan: { loai: "ca", ma: ds.map((d) => d.id_ca) } });
    return c.json({ ok: true, so: ds.length });
  });
}

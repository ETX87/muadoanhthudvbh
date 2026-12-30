/**
 * CONG KTV / GS — API "Cua toi" (3TNV-2601401 · TDH-059 phan 4, BRD thiet-ke/cong-ktv.html ban 12).
 * Chi GS / KTV goi duoc (middleware duocGoi: ^/toi/). PHAM VI chan o may chu bang phamViKtv(): KTV = ma cua minh, GS = moi KTV khu vuc phu trach.
 * ?id_ktv=a|b (tuy chon) loc them TRONG pham vi — ma ngoai pham vi => 403 NGOAI_PHAM_VI (khong lo du lieu nguoi khac).
 * So lieu: ky dang mo = tinh lai (tam tinh den hom nay); ky da chot = so CHINH THUC trong chot_ky_ktv (khop mail Bao cao ky).
 * Khong tra ten / SDT khach hang (ca_dvbh khong luu).
 */
import type { Context, Hono } from "hono";
import type { Env } from "../types";
import { phamViKtv } from "../middleware/session";
import { kyHopLe, khoangDoanhThu, khoangTienVe, nowVN } from "../lib/ky";
import { tinhKy, type DongKtv } from "../lib/tinh";
import { laUrlAnhDrive, nhanAnhTaiLen } from "../lib/anhUpload";

type C = Context<{ Bindings: Env }>;
type GhiNhatKy = (db: D1Database, x: { nguoi: string; hanh_dong: string; doi_tuong?: string | null; ky?: string | null; truoc?: unknown; sau?: unknown; ly_do?: string | null; lien_quan?: { loai: "ca" | "phieu"; ma: string[] } }) => Promise<void>;

// ---------- Phan anh (phan 7) ----------
export const LOAI_PA: Record<string, { nhom: "ca" | "phieu" | "chung"; ten: string }> = {
  sai_dt: { nhom: "ca", ten: "Sai doanh thu" }, khong_phai_ca_toi: { nhom: "ca", ten: "Ca không phải của tôi" }, co_hoa_don: { nhom: "ca", ten: "Ca có hoá đơn" },
  b2b: { nhom: "ca", ten: "Ca B2B" }, khac_ca: { nhom: "ca", ten: "Khác (theo ca)" },
  tien_ve_sai: { nhom: "phieu", ten: "Tiền về sai" }, tien_ve_thua: { nhom: "phieu", ten: "Tiền về thừa" },
  tien_ve_thieu: { nhom: "chung", ten: "Tiền về thiếu" }, sai_tru_luong: { nhom: "chung", ten: "Sai trừ lương" }, khac: { nhom: "chung", ten: "Khác" },
};
export const PA_MO = ["P1", "P2", "P3"];
/** Cong N ngay lam viec (bo Chu nhat; ngay le chua co danh muc) - tra 'YYYY-MM-DD 23:59:59' */
export function congNgayLamViec(tu: string, n: number): string {
  const d = new Date(`${tu.slice(0, 10)}T00:00:00Z`);
  let con = n;
  while (con > 0) { d.setUTCDate(d.getUTCDate() + 1); if (d.getUTCDay() !== 0) con--; }
  return `${d.toISOString().slice(0, 10)} 23:59:59`;
}
/** Han phan anh (da chot 26/12, B): ky dang mo => duoc; ky da chot => trong 5 ngay lam viec tu luc gui mail Bao cao ky cho KTV do
 *  (chua gui mail bao cao ky => van duoc, han chua bat dau). Tra null = duoc, hoac { han } = da qua han. */
async function quaHanPhanAnh(db: D1Database, ky: string, idKtv: string): Promise<{ han: string } | null> {
  const tt = (await db.prepare("SELECT trang_thai FROM ky WHERE ky = ?").bind(ky).first<{ trang_thai: string }>())?.trang_thai;
  if (tt !== "da_chot") return null;
  const gui = (await db.prepare(`SELECT MIN(gui_luc) AS g FROM mail_hang_doi WHERE ky = ? AND loai = 'bao_cao_ky' AND trang_thai = 'da_gui' AND LOWER(id_ktv) = ?`)
    .bind(ky, idKtv.toLowerCase()).first<{ g: string | null }>())?.g;
  if (!gui) return null;
  const han = congNgayLamViec(gui, 5);
  return nowVN() > han ? { han } : null;
}
const COT_SO = ["du_kt", "dt_lk", "can_mua_ca", "dieu_chinh", "tong_can_mua", "tien_ve", "cat_ma", "da_mua", "tru_luong", "no_chot", "can_dat"] as const;

/** Tap ma KTV duoc xem cho yeu cau nay (giao pham vi + loc ?id_ktv). Tra { ids } hoac { loi } */
async function phamVi(c: C): Promise<{ ids: Set<string> } | { loi: string; status: 400 | 403 }> {
  const pv = await phamViKtv(c);
  if (!pv) return { loi: "CHI_DANH_CHO_GS_KTV", status: 403 };
  const loc = (c.req.query("id_ktv") ?? "").split("|").map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (!loc.length) return { ids: pv };
  if (loc.some((x) => !pv.has(x))) return { loi: "NGOAI_PHAM_VI", status: 403 };
  return { ids: new Set(loc) };
}

async function soLieuKy(c: C, ky: string) {
  const db = c.env.DB;
  const [kq, chot] = await Promise.all([tinhKy(db, ky, null), db.prepare("SELECT * FROM chot_ky_ktv WHERE ky = ?").bind(ky).all<any>()]);
  return { kq, chot: new Map(chot.results.map((x) => [String(x.id_ktv).toLowerCase(), x])) };
}

export function dangKyToi(r: Hono<{ Bindings: Env }>, ghiNhatKy: GhiNhatKy) {
  /** Pham vi cua nguoi dang nhap: danh sach KTV duoc xem (ma, ten, khu vuc) — GS dung de chon KTV */
  r.get("/toi/pham-vi", async (c) => {
    const pv = await phamViKtv(c);
    if (!pv) return c.json({ error: "CHI_DANH_CHO_GS_KTV" }, 403);
    const u = c.get("user");
    const ds = pv.size ? (await c.env.DB.prepare(`SELECT ma_ktv, ten, khu_vuc_ma, khu_vuc_ten, dang_lam FROM lk_danh_ba
        WHERE LOWER(ma_ktv) IN (SELECT value FROM json_each(?)) ORDER BY khu_vuc_ma, ma_ktv`).bind(JSON.stringify([...pv])).all()).results : [];
    let kv: string[] = []; try { kv = JSON.parse(u.khu_vuc_gs ?? "[]"); } catch { /* */ }
    return c.json({ vai_tro: u.vai_tro, khu_vuc: kv, ktv: ds });
  });

  /** Tong quan ky: moi KTV trong pham vi 1 dong (KTV: thuong 1 dong; GS: ca khu vuc) + tong */
  r.get("/toi/tong-quan", async (c) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const pv = await phamVi(c);
    if ("loi" in pv) return c.json({ error: pv.loi }, pv.status);
    const { kq, chot } = await soLieuKy(c, ky);
    const daChot = kq.trang_thai === "da_chot";
    const theoMa = new Map(kq.ktv.map((d) => [d.id_ktv.toLowerCase(), d]));
    const ten = new Map(((await c.env.DB.prepare("SELECT ma_ktv, ten, khu_vuc_ma FROM lk_danh_ba WHERE LOWER(ma_ktv) IN (SELECT value FROM json_each(?))")
      .bind(JSON.stringify([...pv.ids])).all<{ ma_ktv: string; ten: string | null; khu_vuc_ma: string | null }>()).results).map((x) => [x.ma_ktv.toLowerCase(), x]));
    const rows = [...pv.ids].map((id) => {
      const d = theoMa.get(id) as DongKtv | undefined, ch = daChot ? chot.get(id) : undefined, lk = ten.get(id);
      const so = Object.fromEntries(COT_SO.map((k) => [k, Number((ch ?? d)?.[k as keyof DongKtv] ?? 0) || 0])) as Record<(typeof COT_SO)[number], number>;
      return { id_ktv: d?.id_ktv ?? lk?.ma_ktv ?? id, ten: d?.ten ?? lk?.ten ?? null, khu_vuc: lk?.khu_vuc_ma ?? null, so_ca: d?.so_ca ?? 0, ...so };
    }).sort((a, b) => b.can_dat - a.can_dat || a.id_ktv.localeCompare(b.id_ktv));
    const tong = Object.fromEntries(["so_ca", ...COT_SO].map((k) => [k, rows.reduce((s, x) => s + Number((x as any)[k] || 0), 0)]));
    return c.json({ ky, trang_thai: kq.trang_thai, chinh_thuc: daChot, khoang_dt: khoangDoanhThu(ky), khoang_tv: khoangTienVe(ky), rows, tong });
  });

  /** Ca cua pham vi (ky): ma ca, ngay, noi, DT, tien phai mua, ly do khong phai mua */
  r.get("/toi/ca", async (c) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const pv = await phamVi(c);
    if ("loi" in pv) return c.json({ error: pv.loi }, pv.status);
    const kq = await tinhKy(c.env.DB, ky, null);
    const ca = kq.ca.filter((x) => pv.ids.has((x.id_ktv || "").toLowerCase())).map((x) => ({
      id: x.id, id_ktv: x.id_ktv, hoan_thanh: x.hoan_thanh, tiep_nhan: x.tiep_nhan, tinh: x.tinh, huyen: x.huyen, khu_vuc: x.khu_vuc,
      dt_sp: x.dt_sp, dt_lk: x.dt_lk, dt_dv: x.dt_dv, ty_le: x.ty_le, can_mua: x.can_mua, ly_do: x.ly_do || "",
      nhom_yeu_cau: x.nhom_yeu_cau, loai_yeu_cau: x.loai_yeu_cau, mo_ta_loi: x.mo_ta_loi, chuyen_ky: x.chuyen_ky, sua_dt: x.sua_tt,
    })).sort((a, b) => a.hoan_thanh.localeCompare(b.hoan_thanh));
    return c.json({ ky, trang_thai: kq.trang_thai, ca });
  });

  /** Phieu thu (tien ve) gan voi pham vi: moi phan loai (mua = tinh la da mua; khac = khong tinh, ghi ro ly do) */
  r.get("/toi/phieu-thu", async (c) => {
    const ky = c.req.query("ky");
    if (!kyHopLe(ky)) return c.json({ error: "KY_SAI" }, 400);
    const pv = await phamVi(c);
    if ("loi" in pv) return c.json({ error: pv.loi }, pv.status);
    const kq = await tinhKy(c.env.DB, ky, null);
    const tv = kq.tien_ve.filter((t) => t.id_ktv && pv.ids.has(t.id_ktv.toLowerCase())).map((t) => ({
      so_ct: t.so_ct, dong: t.dong, id_ktv: t.id_ktv, ngay_ht: t.ngay_ht, so_tien: t.so_tien, tinh: t.tinh, loai: t.loai,
      ma_nv: t.ma_nv, ten_dt: t.ten_dt, dien_giai: t.dien_giai, sua_tay: !!t.sua_boi, them_tay: !!t.them_tay,
    })).sort((a, b) => a.ngay_ht.localeCompare(b.ngay_ht));
    const khoan = kq.khoan.filter((k) => pv.ids.has(k.id_ktv.toLowerCase())).map((k) => ({ id: k.id, loai: k.loai, id_ktv: k.id_ktv, so_tien: k.so_tien, ngay: k.ngay, ghi_chu: k.ghi_chu }));
    return c.json({ ky, trang_thai: kq.trang_thai, phieu: tv, khoan });
  });

  /**
   * Gui phan anh. body { loai, id_ca? (theo ca), so_ct?+dong? (theo phieu), id_ktv? + ky? (chung / GS gui thay), so_dung?, noi_dung }.
   * Pham vi chan o may chu; han phan anh theo quaHanPhanAnh; 1 phan anh dang mo / doi tuong => gui lai = BO SUNG vao phan anh cu.
   */
  r.post("/toi/phan-anh", async (c) => {
    const b = await c.req.json<{ loai: string; id_ca?: string; so_ct?: string; dong?: number; id_ktv?: string; ky?: string; so_dung?: Record<string, unknown>; noi_dung?: string; anh?: unknown[] }>();
    // anh: CHI link Drive do /toi/anh tra ve, toi da 5
    const anhMoi = (Array.isArray(b.anh) ? b.anh : []).filter(laUrlAnhDrive).slice(0, 5);
    const loai = LOAI_PA[b.loai];
    if (!loai) return c.json({ error: "LOAI_SAI" }, 400);
    const noiDung = String(b.noi_dung ?? "").trim().slice(0, 2000);
    if (noiDung.length < 3) return c.json({ error: "CAN_NOI_DUNG" }, 400);
    const pv = await phamViKtv(c);
    if (!pv) return c.json({ error: "CHI_DANH_CHO_GS_KTV" }, 403);
    const db = c.env.DB, u = c.get("user");
    let ky = "", idKtv = "", doiTuong = "";
    if (loai.nhom === "ca") {
      const ca = await db.prepare(`SELECT c.id, c.id_ktv, COALESCE(d.chuyen_ky, c.ky) AS ky, c.la_b2b, CASE WHEN c.xuat_hd = 1 OR EXISTS (SELECT 1 FROM ca_hoa_don h WHERE h.id_ca = c.id) THEN 1 ELSE 0 END AS xuat_hd, COALESCE(d.van_can_mua, 0) AS van_can_mua
        FROM ca_dvbh c LEFT JOIN ca_dieu_chinh d ON d.id_ca = c.id WHERE c.id = ?`).bind(String(b.id_ca ?? "").trim()).first<any>();
      if (!ca) return c.json({ error: "KHONG_TIM_THAY_CA" }, 404);
      if (!pv.has(String(ca.id_ktv).toLowerCase())) return c.json({ error: "NGOAI_PHAM_VI" }, 403);
      // ca khong phai mua vi B2B / co hoa don => bao sai DT khong doi tien mua (BRD: bao sai ly do thi duoc)
      if (b.loai === "sai_dt" && ((ca.la_b2b && !ca.van_can_mua) || ca.xuat_hd)) return c.json({ error: "SAI_DT_KHONG_DOI_TIEN_MUA" }, 400);
      ky = ca.ky; idKtv = ca.id_ktv; doiTuong = `ca ${ca.id}`;
    } else if (loai.nhom === "phieu") {
      const p = await db.prepare(`SELECT tv.so_ct, tv.dong, tv.ky, mk.id_ktv FROM tien_ve tv LEFT JOIN ma_ke_toan mk ON UPPER(mk.ma_kt) = UPPER(TRIM(tv.ma_nv))
        WHERE tv.so_ct = ? AND tv.dong = ?`).bind(String(b.so_ct ?? "").trim(), Number(b.dong) || 1).first<any>();
      if (!p) return c.json({ error: "KHONG_TIM_THAY_PHIEU" }, 404);
      if (!p.id_ktv || !pv.has(String(p.id_ktv).toLowerCase())) return c.json({ error: "NGOAI_PHAM_VI" }, 403);
      ky = p.ky; idKtv = p.id_ktv; doiTuong = `phiếu ${p.so_ct}#${p.dong}`;
    } else {
      if (!kyHopLe(b.ky)) return c.json({ error: "KY_SAI" }, 400);
      const ds = [...pv];
      const chon = String(b.id_ktv ?? (ds.length === 1 ? ds[0] : "")).trim().toLowerCase();
      if (!chon) return c.json({ error: "CAN_CHON_KTV" }, 400);
      if (!pv.has(chon)) return c.json({ error: "NGOAI_PHAM_VI" }, 403);
      ky = b.ky; idKtv = (await db.prepare("SELECT ma_ktv FROM lk_danh_ba WHERE LOWER(ma_ktv) = ?").bind(chon).first<{ ma_ktv: string }>())?.ma_ktv ?? chon; doiTuong = "chung";
    }
    const qh = await quaHanPhanAnh(db, ky, idKtv);
    if (qh) return c.json({ error: "QUA_HAN_PHAN_ANH", chi_tiet: qh.han.slice(0, 10) }, 409);
    const soDung = b.so_dung && typeof b.so_dung === "object" ? JSON.stringify(Object.fromEntries(Object.entries(b.so_dung).slice(0, 10).map(([k, v]) => [k.slice(0, 30), typeof v === "number" ? v : String(v).slice(0, 100)]))) : null;
    const luc = nowVN(), guiThay = u.vai_tro === "GS" ? 1 : 0;
    // da co phan anh DANG MO cung doi tuong + cung loai => bo sung (khong tao trung)
    const cu = await db.prepare(`SELECT id, noi_dung, trang_thai, anh FROM phan_anh WHERE id_ktv = ? AND loai = ? AND trang_thai IN ('P1','P2','P3')
        AND COALESCE(id_ca,'') = ? AND COALESCE(so_ct,'') = ? AND COALESCE(dong,0) = ? AND ky = ? ORDER BY id DESC LIMIT 1`)
      .bind(idKtv, b.loai, loai.nhom === "ca" ? String(b.id_ca).trim() : "", loai.nhom === "phieu" ? String(b.so_ct).trim() : "", loai.nhom === "phieu" ? Number(b.dong) || 1 : 0, ky).first<any>();
    let id: number;
    if (cu) {
      id = cu.id;
      const moi = `${cu.noi_dung}\n[Bổ sung ${luc.slice(8, 10)}/${luc.slice(5, 7)} ${luc.slice(11, 16)} · ${u.email}] ${noiDung}`;
      const anhCu: string[] = (() => { try { return JSON.parse(cu.anh ?? "[]"); } catch { return []; } })();
      const anhGop = [...new Set([...anhCu, ...anhMoi])].slice(0, 10);
      await db.batch([
        db.prepare("UPDATE phan_anh SET noi_dung = ?, so_dung = COALESCE(?, so_dung), anh = ?, cap_nhat_luc = ? WHERE id = ?").bind(moi, soDung, anhGop.length ? JSON.stringify(anhGop) : null, luc, id),
        db.prepare("INSERT INTO phan_anh_log (phan_anh_id, luc, nguoi, vai_tro, hanh_dong, sau, ghi_chu) VALUES (?, ?, ?, ?, 'Bổ sung', ?, ?)").bind(id, luc, u.email, u.vai_tro, soDung, noiDung),
      ]);
    } else {
      const han = congNgayLamViec(luc, 2);
      const rs = await db.prepare(`INSERT INTO phan_anh (ky, id_ktv, loai, id_ca, so_ct, dong, so_dung, noi_dung, nguoi_gui, vai_tro_gui, gui_thay, gui_luc, han_tra_loi, cap_nhat_luc, anh)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id`)
        .bind(ky, idKtv, b.loai, loai.nhom === "ca" ? String(b.id_ca).trim() : null, loai.nhom === "phieu" ? String(b.so_ct).trim() : null,
          loai.nhom === "phieu" ? Number(b.dong) || 1 : null, soDung, noiDung, u.email, u.vai_tro, guiThay, luc, han, luc, anhMoi.length ? JSON.stringify(anhMoi) : null).first<{ id: number }>();
      id = rs!.id;
      await db.prepare("INSERT INTO phan_anh_log (phan_anh_id, luc, nguoi, vai_tro, hanh_dong, sau, ghi_chu) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(id, luc, u.email, u.vai_tro, guiThay ? "Gửi (GS gửi thay KTV)" : "Gửi", soDung, noiDung).run();
    }
    await ghiNhatKy(db, { nguoi: u.email, hanh_dong: cu ? "Bổ sung phản ánh" : "Gửi phản ánh", doi_tuong: `PA-${id} · ${idKtv} · ${doiTuong}`, ky,
      sau: { loai: b.loai, so_dung: soDung ? JSON.parse(soDung) : null, gui_thay: !!guiThay, so_anh: anhMoi.length }, ly_do: noiDung,
      lien_quan: loai.nhom === "ca" ? { loai: "ca", ma: [String(b.id_ca).trim()] } : loai.nhom === "phieu" ? { loai: "phieu", ma: [`${String(b.so_ct).trim()}#${Number(b.dong) || 1}`] } : undefined });
    return c.json({ ok: true, id, bo_sung: !!cu });
  });

  /** Tai 1 anh kem phan anh (body = binary anh). Tra { url } (link Drive cong khai theo link) de gui kem POST /toi/phan-anh. */
  r.post("/toi/anh", async (c) => {
    const kq = await nhanAnhTaiLen(c, (ext) => `pa-${c.get("user").email.split("@")[0]}-${Date.now()}.${ext}`);
    if (kq instanceof Response) return kq;
    return c.json({ ok: true, url: kq.url });
  });

  /** Danh sach phan anh trong pham vi (?ky tuy chon, ?id_ktv loc them) */
  r.get("/toi/phan-anh", async (c) => {
    const pv = await phamVi(c);
    if ("loi" in pv) return c.json({ error: pv.loi }, pv.status);
    const ky = c.req.query("ky");
    const rs = await c.env.DB.prepare(`SELECT * FROM phan_anh WHERE LOWER(id_ktv) IN (SELECT value FROM json_each(?)) ${kyHopLe(ky) ? "AND ky = ?" : ""} ORDER BY id DESC LIMIT 500`)
      .bind(...[JSON.stringify([...pv.ids]), ...(kyHopLe(ky) ? [ky] : [])]).all();
    return c.json({ rows: rs.results, loai: LOAI_PA });
  });
  /** Chi tiet 1 phan anh + nhat ky (trong pham vi) */
  r.get("/toi/phan-anh/:id", async (c) => {
    const pv = await phamViKtv(c);
    if (!pv) return c.json({ error: "CHI_DANH_CHO_GS_KTV" }, 403);
    const id = Number(c.req.param("id"));
    const pa = await c.env.DB.prepare("SELECT * FROM phan_anh WHERE id = ?").bind(id).first<any>();
    if (!pa || !pv.has(String(pa.id_ktv).toLowerCase())) return c.json({ error: "KHONG_TIM_THAY" }, 404);
    const log = await c.env.DB.prepare("SELECT luc, nguoi, vai_tro, hanh_dong, ghi_chu FROM phan_anh_log WHERE phan_anh_id = ? ORDER BY id").bind(id).all();
    return c.json({ phan_anh: pa, log: log.results });
  });
}

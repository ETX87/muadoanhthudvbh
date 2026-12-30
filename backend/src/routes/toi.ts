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
import { kyHopLe, khoangDoanhThu, khoangTienVe } from "../lib/ky";
import { tinhKy, type DongKtv } from "../lib/tinh";

type C = Context<{ Bindings: Env }>;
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

export function dangKyToi(r: Hono<{ Bindings: Env }>) {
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
}

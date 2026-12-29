/**
 * THEO DOI SO CUA TUNG KTV THAY DOI LUC NAO, DOI CAI GI (29/12/2026) - cho danh sach gui mail biet can gui cho ai.
 * Goi sau MOI thao tac ghi du lieu (middleware trong routes/api.ts) va khi mo danh sach gui mail (tu bu neu co lan ghi bi sot).
 * Chi GHI NHAN, khong tham gia cach tinh.
 */
import { homNayVN, kyCong, nowVN } from "./ky";
import { tinhKy, type KetQuaKy } from "./tinh";

export const SO_THEO_DOI = ["du_kt", "can_mua_ca", "dieu_chinh", "tien_ve", "cat_ma", "tru_luong"] as const;
type So = Record<(typeof SO_THEO_DOI)[number], number>;
export interface ThayDoi { luc: string | null; gi: Partial<Record<keyof So, [number, number]>> }
const KHONG: So = { du_kt: 0, can_mua_ca: 0, dieu_chinh: 0, tien_ve: 0, cat_ma: 0, tru_luong: 0 };

export async function ghiThayDoi(db: D1Database, kq: KetQuaKy): Promise<Map<string, ThayDoi>> {
  const cu = new Map((await db.prepare("SELECT id_ktv, so, doi_luc, doi_gi FROM ktv_theo_doi WHERE ky = ?").bind(kq.ky).all<{ id_ktv: string; so: string; doi_luc: string | null; doi_gi: string | null }>())
    .results.map((x) => [x.id_ktv, x]));
  const lanDau = !cu.size, luc = nowVN(), ra = new Map<string, ThayDoi>(), ghi: { id: string; so: string; luc: string | null; gi: string | null }[] = [];
  // lan dau: chua co gi de so -> chi lay cac moc biet chac (khoan tay, phieu thu sua tay)
  const biet = new Map<string, string>();
  const moc = (id: string | null, l: string | null) => { if (id && l && l > (biet.get(id) ?? "")) biet.set(id, l); };
  if (lanDau) { for (const k of kq.khoan) moc(k.id_ktv, k.tao_luc); for (const t of kq.tien_ve) moc(t.id_ktv, t.sua_luc); }
  const xet = (id: string, so: So) => {
    const c = cu.get(id);
    if (lanDau) {   // khoan tay nhap dung gio do -> biet chac truoc / sau cua lan nhap
      const l = biet.get(id) ?? null, g: ThayDoi["gi"] = {};
      for (const k of kq.khoan) if (l && k.id_ktv === id && k.tao_luc === l) g[k.loai] = [Math.round((g[k.loai]?.[0] ?? so[k.loai]) - k.so_tien), so[k.loai]];
      ra.set(id, { luc: l, gi: g }); ghi.push({ id, so: JSON.stringify(so), luc: l, gi: Object.keys(g).length ? JSON.stringify(g) : null }); return;
    }
    const truoc: So = c ? { ...KHONG, ...JSON.parse(c.so) } : KHONG, gi: ThayDoi["gi"] = {};
    for (const k of SO_THEO_DOI) if (Math.abs(truoc[k] - so[k]) >= 1) gi[k] = [Math.round(truoc[k]), Math.round(so[k])];
    if (!Object.keys(gi).length) { ra.set(id, { luc: c?.doi_luc ?? null, gi: c?.doi_gi ? JSON.parse(c.doi_gi) : {} }); if (!c) ghi.push({ id, so: JSON.stringify(so), luc: null, gi: null }); return; }
    ra.set(id, { luc, gi }); ghi.push({ id, so: JSON.stringify(so), luc, gi: JSON.stringify(gi) });
  };
  const co = new Set<string>();
  for (const d of kq.ktv) { co.add(d.id_ktv); xet(d.id_ktv, Object.fromEntries(SO_THEO_DOI.map((k) => [k, Math.round(d[k])])) as So); }
  for (const id of cu.keys()) if (!co.has(id)) xet(id, KHONG);   // het so lieu trong ky (phieu / khoan bi xoa)
  if (ghi.length) await db.prepare(`INSERT INTO ktv_theo_doi (ky, id_ktv, so, doi_luc, doi_gi)
      SELECT ?, json_extract(value,'$.id'), json_extract(value,'$.so'), json_extract(value,'$.luc'), json_extract(value,'$.gi') FROM json_each(?) WHERE true
      ON CONFLICT(ky, id_ktv) DO UPDATE SET so = excluded.so, doi_luc = excluded.doi_luc, doi_gi = excluded.doi_gi`).bind(kq.ky, JSON.stringify(ghi)).run();
  return ra;
}

/** Sau 1 thao tac ghi: xet cac ky DANG MO quanh hom nay co du lieu. Loi o day khong duoc lam hong thao tac chinh (nguoi goi bat loi). */
export async function theoDoiKyMo(db: D1Database) {
  const h = homNayVN(), nay = h.slice(0, 4) + h.slice(5, 7);
  for (const ky of [kyCong(nay, -1), nay, kyCong(nay, 1)]) {
    const co = await db.prepare(`SELECT (SELECT trang_thai FROM ky WHERE ky = ?1) AS tt, EXISTS(SELECT 1 FROM ca_dvbh WHERE ky = ?1) OR EXISTS(SELECT 1 FROM tien_ve WHERE ky = ?1) OR EXISTS(SELECT 1 FROM khoan_khac WHERE ky = ?1) AS co`)
      .bind(ky).first<{ tt: string | null; co: number }>();
    if (co?.co && co.tt !== "da_chot") await ghiThayDoi(db, await tinhKy(db, ky, null));
  }
}

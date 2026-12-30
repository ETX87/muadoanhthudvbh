import type { Context, Next } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { verifySession, signSession } from "../lib/jwt";
import { nowVN } from "../lib/ky";
import type { AppUser, Env } from "../types";

export const SESSION_COOKIE = "muadt_session";
export const SESSION_TTL_SECONDS = 72 * 60 * 60;

export const cookieOpts = (c: Context) => ({
  httpOnly: true, secure: new URL(c.req.url).protocol === "https:", sameSite: "Lax" as const, maxAge: SESSION_TTL_SECONDS, path: "/",
});

export async function verifySessionMiddleware(c: Context<{ Bindings: Env }>, next: Next) {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return c.json({ error: "MISSING_TOKEN" }, 401);
  const payload = await verifySession(token, c.env.SESSION_SECRET);
  if (!payload) return c.json({ error: "INVALID_TOKEN" }, 401);
  c.set("email", payload.email);
  if (payload.exp - Math.floor(Date.now() / 1000) < SESSION_TTL_SECONDS / 2) {
    setCookie(c, SESSION_COOKIE, await signSession({ email: payload.email }, c.env.SESSION_SECRET, SESSION_TTL_SECONDS), cookieOpts(c));
  }
  await next();
}

/**
 * PHAN QUYEN - nguon dinh nghia DUY NHAT, ban sao FE: frontend/src/lib/quyen.tsx.
 *  Admin     : toan quyen (+ chot ky, danh muc, cau hinh, so du, tai khoan, dong bo danh ba Linh kien)
 *  Nhap lieu : xem + dong bo DVBH, import (MISA / ca / khoan tay), dieu chinh ca, xoa khoan tay
 *  Ke toan   : xem moi man + SUA TIEN VE (them / sua / xoa phieu thu) + import MISA            (TDH-059, 31/12/2026)
 *  Xem       : chi xem (moi GET)
 *  GS        : CHI cong KTV (/toi/*) - du lieu moi KTV thuoc khu vuc phu trach (users.khu_vuc_gs) (TDH-059)
 *  KTV       : CHI cong KTV (/toi/*) - du lieu cua minh (users.id_ktv)                         (TDH-059)
 */
export const VAI_TRO = ["Admin", "Nhap lieu", "Ke toan", "Xem", "GS", "KTV"] as const;
export const VAI_CONG_KTV = ["GS", "KTV"];
export type Quyen = "xem" | "nhap" | "quan_tri";
export function coQuyen(vaiTro: string | null | undefined, q: Quyen): boolean {
  if (vaiTro === "Admin") return true;
  if (vaiTro === "Nhap lieu") return q !== "quan_tri";
  if (vaiTro === "Xem" || vaiTro === "Ke toan") return q === "xem";
  return false;
}
/** Thao tac (khong phai GET) can quyen quan tri - con lai can quyen nhap. */
const CAN_QUAN_TRI = /^\/(danh-muc|cau-hinh|so-du-dau-ky|chot-ky|tai-khoan|nhac-nho\/|phan-hoi\/\d+\/tu-choi|dot-duyet)/;   // dot duyet EO doanh thu: Quan tri (phan 13)   // tu choi phan anh: Quan tri (BRD TDH-059)
/** Ke toan duoc ghi: sua / them / xoa phieu thu + import file MISA (da chot 30/12) + xu ly phan anh TIEN VE (phan 10 - route tu chan loai khac). */
const KE_TOAN_GHI = /^\/(tien-ve\/(sua|them|xoa)|import\/misa|phan-hoi\/(tiep-nhan|\d+\/(tham-dinh|tra-loi)))$/;
/** GS / KTV chi vao cong KTV + danh sach ky (chon ky). Moi duong khac bi chan o may chu. */
const CONG_KTV = /^\/(toi(\/|$)|ky$)/;

/** Duoc goi (method, duong dan /api da bo tien to) voi vai tro nay khong. */
export function duocGoi(vaiTro: string | null | undefined, method: string, duong: string): boolean {
  if (vaiTro && VAI_CONG_KTV.includes(vaiTro)) return CONG_KTV.test(duong);
  if (CONG_KTV.test(duong) && !/^\/ky$/.test(duong)) return false;   // cong KTV chi danh cho GS / KTV
  if (vaiTro === "Ke toan" && method !== "GET") return KE_TOAN_GHI.test(duong);
  const can: Quyen = method === "GET" ? (duong.startsWith("/tai-khoan") ? "quan_tri" : "xem") : CAN_QUAN_TRI.test(duong) ? "quan_tri" : "nhap";
  return coQuyen(vaiTro, can);
}

const docMang = (s: string | null | undefined): string[] => { try { const a = JSON.parse(s ?? "[]"); return Array.isArray(a) ? a.map(String) : []; } catch { return []; } };

/** Nguoi trong danh ba Linh kien la GS (ban sao FE: pages/TaiKhoan.tsx) */
export const laGsDanhBa = (x: { ma_ktv: string; ten: string | null }) => /^GS(\d|MN|MB)/i.test(x.ma_ktv) || /^GS\s/i.test((x.ten ?? "").trim());

/**
 * KTV tu gan theo danh ba Linh kien (da chot: tu duyet theo danh sach ETX nhan su qua app Linh kien): Gmail khop lk_danh_ba.email + ma dang lam
 * => vai KTV, id_ktv = cac ma do. Chi ap cho tai khoan CHUA co vai tro (khong doi vai van phong). Tra ve user da cap nhat hoac null.
 */
export async function tuGanKtv(db: D1Database, u: AppUser): Promise<AppUser | null> {
  if (u.vai_tro) return null;
  const dong = (await db.prepare("SELECT ma_ktv, ten FROM lk_danh_ba WHERE LOWER(email) = ? AND dang_lam = 1 ORDER BY ma_ktv").bind(u.email.toLowerCase()).all<{ ma_ktv: string; ten: string | null }>()).results;
  // GS nam chung danh ba Linh kien (ma GS01, ten "GS MN3 ...") va app do ghi vai KTV => KHONG tu gan KTV, cho Quan tri gan vai GS + khu vuc
  if (!dong.length || dong.some(laGsDanhBa)) return null;
  const ma = dong.map((x) => x.ma_ktv);
  const luc = nowVN(), idKtv = JSON.stringify(ma);
  await db.batch([
    db.prepare("UPDATE users SET vai_tro = 'KTV', trang_thai_duyet = 'Da duyet', id_ktv = ?, gan_tu_dong = 1, duyet_boi = 'tu-dong (danh ba Linh kien)', duyet_luc = ? WHERE email = ?").bind(idKtv, luc, u.email),
    db.prepare("INSERT INTO nhat_ky (luc, nguoi, hanh_dong, doi_tuong, truoc, sau, ly_do, vai_tro) VALUES (?, ?, 'Tự gắn vai KTV', ?, ?, ?, ?, 'KTV')")
      .bind(luc, u.email, u.email, JSON.stringify({ vai_tro: u.vai_tro, trang_thai_duyet: u.trang_thai_duyet }), JSON.stringify({ vai_tro: "KTV", id_ktv: ma }),
        "Gmail khớp danh bạ KTV đang làm bên app Linh kiện"),
  ]);
  return { ...u, vai_tro: "KTV", trang_thai_duyet: "Da duyet", id_ktv: idKtv };
}

/** Tai khoan da duyet + co vai tro; kiem quyen theo phuong thuc + duong dan. Tai khoan bootstrap tu thanh Admin o lan dau. */
export async function daDuyet(c: Context<{ Bindings: Env }>, next: Next) {
  const email = c.get("email");
  const db = c.env.DB;
  let row = await db.prepare("SELECT email, ten, vai_tro, trang_thai_duyet, id_ktv, khu_vuc_gs FROM users WHERE email = ?").bind(email).first<AppUser>();
  if (!row) {
    const boot = email === c.env.BOOTSTRAP_ADMIN_EMAIL;
    await db.prepare("INSERT INTO users (email, vai_tro, trang_thai_duyet) VALUES (?, ?, ?)")
      .bind(email, boot ? "Admin" : null, boot ? "Da duyet" : "Cho duyet").run();
    row = { email, ten: null, vai_tro: boot ? "Admin" : null, trang_thai_duyet: boot ? "Da duyet" : "Cho duyet", id_ktv: null, khu_vuc_gs: null };
  }
  if (row.trang_thai_duyet === "Cho duyet") row = (await tuGanKtv(db, row)) ?? row;
  if (row.trang_thai_duyet !== "Da duyet" || !VAI_TRO.includes(row.vai_tro as any)) return c.json({ error: "CHUA_DUOC_CAP_QUYEN" }, 403);
  // KTV nghi viec / bi khoa ben app Linh kien => mat quyen (lan dong bo danh ba sau)
  if (row.vai_tro === "KTV") {
    const ma = docMang(row.id_ktv);
    const con = ma.length ? (await db.prepare("SELECT COUNT(*) AS n FROM lk_danh_ba WHERE ma_ktv IN (SELECT value FROM json_each(?)) AND dang_lam = 1").bind(JSON.stringify(ma)).first<{ n: number }>())?.n ?? 0 : 0;
    if (!con) return c.json({ error: "KTV_DA_KHOA" }, 403);
  }
  c.set("user", row);
  const duong = new URL(c.req.url).pathname.replace(/^\/api/, "");
  if (!duocGoi(row.vai_tro, c.req.method, duong)) return c.json({ error: "KHONG_DU_QUYEN" }, 403);
  await next();
}

/**
 * PHAM VI DU LIEU (chan o may chu): tap ma KTV nguoi dang nhap duoc xem. null = tat ca (vai van phong).
 * KTV: ma cua minh · GS: moi KTV co lk_danh_ba.khu_vuc_ma thuoc khu vuc phu trach.
 */
export async function phamViKtv(c: Context<{ Bindings: Env }>): Promise<Set<string> | null> {
  const u = c.get("user");
  if (u.vai_tro === "KTV") return new Set(docMang(u.id_ktv).map((x) => x.toLowerCase()));
  if (u.vai_tro === "GS") {
    const kv = docMang(u.khu_vuc_gs);
    if (!kv.length) return new Set();
    const rs = await c.env.DB.prepare("SELECT ma_ktv FROM lk_danh_ba WHERE khu_vuc_ma IN (SELECT value FROM json_each(?))").bind(JSON.stringify(kv)).all<{ ma_ktv: string }>();
    return new Set(rs.results.map((x) => x.ma_ktv.toLowerCase()));
  }
  return null;
}

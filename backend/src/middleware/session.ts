import type { Context, Next } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { verifySession, signSession } from "../lib/jwt";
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
 * PHAN QUYEN (chu he thong 2026-12-14 "them chuc nang phan quyen tai khoan") - nguon dinh nghia DUY NHAT, ban sao FE: frontend/src/lib/quyen.tsx.
 *  Admin     : toan quyen (+ chot ky, danh muc, cau hinh, so du, tai khoan, dong bo danh ba Linh kien)
 *  Nhap lieu : xem + dong bo DVBH, import (MISA / ca / khoan tay), dieu chinh ca, xoa khoan tay
 *  Xem       : chi xem (moi GET)
 */
export const VAI_TRO = ["Admin", "Nhap lieu", "Xem"] as const;
export type Quyen = "xem" | "nhap" | "quan_tri";
export function coQuyen(vaiTro: string | null | undefined, q: Quyen): boolean {
  if (vaiTro === "Admin") return true;
  if (vaiTro === "Nhap lieu") return q !== "quan_tri";
  if (vaiTro === "Xem") return q === "xem";
  return false;
}
/** Thao tac (khong phai GET) can quyen quan tri - con lai can quyen nhap. */
const CAN_QUAN_TRI = /^\/(danh-muc|cau-hinh|so-du-dau-ky|chot-ky|tai-khoan|nhac-nho\/)/;

/** Tai khoan da duyet + co vai tro; kiem quyen theo phuong thuc + duong dan. Tai khoan bootstrap tu thanh Admin o lan dau. */
export async function daDuyet(c: Context<{ Bindings: Env }>, next: Next) {
  const email = c.get("email");
  let row = await c.env.DB.prepare("SELECT email, ten, vai_tro, trang_thai_duyet FROM users WHERE email = ?").bind(email).first<AppUser>();
  if (!row) {
    const boot = email === c.env.BOOTSTRAP_ADMIN_EMAIL;
    await c.env.DB.prepare("INSERT INTO users (email, vai_tro, trang_thai_duyet) VALUES (?, ?, ?)")
      .bind(email, boot ? "Admin" : null, boot ? "Da duyet" : "Cho duyet").run();
    row = { email, ten: null, vai_tro: boot ? "Admin" : null, trang_thai_duyet: boot ? "Da duyet" : "Cho duyet" };
  }
  if (row.trang_thai_duyet !== "Da duyet" || !VAI_TRO.includes(row.vai_tro as any)) return c.json({ error: "CHUA_DUOC_CAP_QUYEN" }, 403);
  c.set("user", row);
  const duong = new URL(c.req.url).pathname.replace(/^\/api/, "");
  const can: Quyen = c.req.method === "GET" ? (duong.startsWith("/tai-khoan") ? "quan_tri" : "xem") : CAN_QUAN_TRI.test(duong) ? "quan_tri" : "nhap";
  if (!coQuyen(row.vai_tro, can)) return c.json({ error: "KHONG_DU_QUYEN", can }, 403);
  await next();
}

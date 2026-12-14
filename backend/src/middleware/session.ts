import type { Context, Next } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { verifySession, signSession } from "../lib/jwt";
import type { Env } from "../types";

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

/** Chi Admin da duyet duoc dung app (SRS muc 2). Tai khoan bootstrap tu thanh Admin o lan dau. */
export async function chiAdmin(c: Context<{ Bindings: Env }>, next: Next) {
  const email = c.get("email");
  let row = await c.env.DB.prepare("SELECT email, ten, vai_tro, trang_thai_duyet FROM users WHERE email = ?").bind(email)
    .first<{ email: string; ten: string | null; vai_tro: string | null; trang_thai_duyet: string }>();
  if (!row) {
    const boot = email === c.env.BOOTSTRAP_ADMIN_EMAIL;
    await c.env.DB.prepare("INSERT INTO users (email, vai_tro, trang_thai_duyet) VALUES (?, ?, ?)")
      .bind(email, boot ? "Admin" : null, boot ? "Da duyet" : "Cho duyet").run();
    row = { email, ten: null, vai_tro: boot ? "Admin" : null, trang_thai_duyet: boot ? "Da duyet" : "Cho duyet" };
  }
  if (row.trang_thai_duyet !== "Da duyet" || row.vai_tro !== "Admin") return c.json({ error: "CHUA_DUOC_CAP_QUYEN" }, 403);
  c.set("user", row);
  await next();
}

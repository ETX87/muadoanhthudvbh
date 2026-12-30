import { Hono } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Env } from "../types";
import { signSession } from "../lib/jwt";
import { verifySessionMiddleware, SESSION_COOKIE, SESSION_TTL_SECONDS, cookieOpts, tuGanKtv } from "../middleware/session";
import type { AppUser } from "../types";

const app = new Hono<{ Bindings: Env }>();
const STATE = "muadt_oauth_state";
const VE = "muadt_ve";
/** Trang quay ve sau dang nhap (phan 14: nut trong mail mo /toi?ky=..&ktv=..). CHI nhan duong dan trong app nay; khac => trang chu (chong chuyen huong ra web la) */
export function duongVe(ve: string | undefined, goc: string): string {
  const trangChu = new URL("/", goc);
  if (!ve || ve.length > 500 || !/^\/(?![\/\\])[^\\\x00-\x1f]*$/.test(ve) || /^\/api(\/|$)/i.test(ve)) return trangChu.toString();
  try { const u = new URL(ve, goc); return u.origin === trangChu.origin ? u.toString() : trangChu.toString(); } catch { return trangChu.toString(); }
}

app.get("/login", (c) => {
  const state = crypto.randomUUID();
  setCookie(c, STATE, state, { ...cookieOpts(c), maxAge: 600 });
  const ve = c.req.query("ve");
  if (ve) setCookie(c, VE, ve.slice(0, 500), { ...cookieOpts(c), maxAge: 600 }); else deleteCookie(c, VE, { path: "/" });
  const p = new URLSearchParams({ client_id: c.env.GOOGLE_CLIENT_ID, redirect_uri: c.env.GOOGLE_REDIRECT_URI, response_type: "code",
    scope: "openid email profile", state, access_type: "online", prompt: "select_account" });
  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${p}`);
});

app.get("/callback", async (c) => {
  const code = c.req.query("code"), state = c.req.query("state"), saved = getCookie(c, STATE), ve = getCookie(c, VE);
  deleteCookie(c, STATE, { path: "/" }); deleteCookie(c, VE, { path: "/" });
  if (!code || !state || state !== saved) return c.json({ error: "INVALID_OAUTH_STATE" }, 400);
  const tok = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: c.env.GOOGLE_CLIENT_ID, client_secret: c.env.GOOGLE_CLIENT_SECRET, code, grant_type: "authorization_code", redirect_uri: c.env.GOOGLE_REDIRECT_URI }),
  });
  if (!tok.ok) return c.json({ error: "OAUTH_TOKEN_EXCHANGE_FAILED" }, 502);
  const { access_token } = (await tok.json()) as { access_token: string };
  const ui = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: `Bearer ${access_token}` } });
  if (!ui.ok) return c.json({ error: "OAUTH_USERINFO_FAILED" }, 502);
  const p = (await ui.json()) as { email: string; email_verified: boolean; name?: string };
  if (!p.email_verified) return c.json({ error: "EMAIL_NOT_VERIFIED" }, 403);
  const boot = p.email === c.env.BOOTSTRAP_ADMIN_EMAIL;
  await c.env.DB.prepare(`INSERT INTO users (email, ten, vai_tro, trang_thai_duyet) VALUES (?, ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET ten = COALESCE(users.ten, excluded.ten)`)
    .bind(p.email, p.name ?? null, boot ? "Admin" : null, boot ? "Da duyet" : "Cho duyet").run();
  await c.env.DB.prepare("INSERT INTO login_log (email, ip, user_agent) VALUES (?, ?, ?)")
    .bind(p.email, c.req.header("CF-Connecting-IP") ?? null, c.req.header("User-Agent") ?? null).run();
  setCookie(c, SESSION_COOKIE, await signSession({ email: p.email }, c.env.SESSION_SECRET, SESSION_TTL_SECONDS), cookieOpts(c));
  return c.redirect(duongVe(ve, c.env.FRONTEND_URL));
});

/** Chi chay local (.dev.vars LOCAL_DEV_BYPASS_AUTH=true): dang nhap thang bang tai khoan bootstrap.
 *  ?email=... (local, TDH-059): dang nhap bang 1 email bat ky de thu vai tro (KTV tu gan theo danh ba, GS / Ke toan do Quan tri gan). */
app.get("/dev-login", async (c) => {
  if (c.env.LOCAL_DEV_BYPASS_AUTH !== "true") return c.json({ error: "NOT_FOUND" }, 404);
  const thu = (c.req.query("email") ?? "").trim().toLowerCase();
  const email = thu && /^[^@\s]+@[^@\s]+$/.test(thu) ? thu : c.env.BOOTSTRAP_ADMIN_EMAIL;
  if (email === c.env.BOOTSTRAP_ADMIN_EMAIL) await c.env.DB.prepare("INSERT OR IGNORE INTO users (email, ten, vai_tro, trang_thai_duyet) VALUES (?, 'Admin (local)', 'Admin', 'Da duyet')").bind(email).run();
  else await c.env.DB.prepare("INSERT OR IGNORE INTO users (email, ten, vai_tro, trang_thai_duyet) VALUES (?, ?, NULL, 'Cho duyet')").bind(email, `Thử ${email}`).run();
  setCookie(c, SESSION_COOKIE, await signSession({ email }, c.env.SESSION_SECRET, SESSION_TTL_SECONDS), cookieOpts(c));
  return c.redirect(c.req.query("ve") ?? "/");
});

app.post("/logout", (c) => { deleteCookie(c, SESSION_COOKIE, { path: "/" }); return c.json({ ok: true }); });

app.get("/me", verifySessionMiddleware, async (c) => {
  let u = await c.env.DB.prepare("SELECT email, ten, vai_tro, trang_thai_duyet, id_ktv, khu_vuc_gs FROM users WHERE email = ?").bind(c.get("email")).first<AppUser>();
  // KTV mo app lan dau: tu gan vai KTV theo danh ba Linh kien ngay (khong de hien "Cho duyet") - TDH-059
  if (u && u.trang_thai_duyet === "Cho duyet") u = (await tuGanKtv(c.env.DB, u)) ?? u;
  return c.json({ user: u ?? { email: c.get("email"), ten: null, vai_tro: null, trang_thai_duyet: "Cho duyet" } });
});

export default app;

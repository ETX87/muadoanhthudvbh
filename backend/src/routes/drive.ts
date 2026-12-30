/**
 * Ket noi Google Drive luu anh (3TNV-2601401 · TDH-059 phan 8a) - chep cach app Linh kien (routes/settingsDatMua.ts "Google Drive OAuth").
 * Quan tri ket noi 1 lan: scope drive.file (chi file do app tao), tao 1 thu muc rieng, refresh_token ma hoa (secretBox).
 * Redirect URI: ${origin}/api/drive/callback - PHAI them vao OAuth Client Google dang dung.
 */
import type { Hono, Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Env } from "../types";
import { nowVN } from "../lib/ky";
import { decryptSecret, encryptSecret } from "../lib/secretBox";

type C = Context<{ Bindings: Env }>;
type GhiNhatKy = (db: D1Database, x: { nguoi: string; hanh_dong: string; doi_tuong?: string | null; sau?: unknown }) => Promise<void>;
const STATE = "muadt_drive_state";
const SCOPE = "https://www.googleapis.com/auth/drive.file openid email";

export function dangKyDrive(r: Hono<{ Bindings: Env }>, ghiNhatKy: GhiNhatKy) {
  r.get("/drive/trang-thai", async (c: C) => {
    const row = await c.env.DB.prepare("SELECT google_email, refresh_token_enc, authorized_by, authorized_at FROM google_drive_oauth WHERE id = 1").first<any>();
    if (!row) return c.json({ ket_noi: false });
    let hong = false; try { await decryptSecret(c.env, row.refresh_token_enc); } catch { hong = true; }
    return c.json({ ket_noi: !hong, can_ket_noi_lai: hong, google_email: row.google_email, ket_noi_boi: row.authorized_by, ket_noi_luc: row.authorized_at });
  });
  r.get("/drive/ket-noi", async (c: C) => {
    if (c.get("user").vai_tro !== "Admin") return c.json({ error: "KHONG_DU_QUYEN" }, 403);
    const state = crypto.randomUUID();
    setCookie(c, STATE, state, { httpOnly: true, secure: new URL(c.req.url).protocol === "https:", sameSite: "Lax", maxAge: 600, path: "/" });
    const p = new URLSearchParams({ client_id: c.env.GOOGLE_CLIENT_ID, redirect_uri: `${new URL(c.req.url).origin}/api/drive/callback`, response_type: "code",
      scope: SCOPE, state, access_type: "offline", prompt: "consent select_account" });
    return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${p}`);
  });
  r.get("/drive/callback", async (c: C) => {
    const u = c.get("user");
    if (u.vai_tro !== "Admin") return c.json({ error: "KHONG_DU_QUYEN" }, 403);
    const url = new URL(c.req.url), code = url.searchParams.get("code"), state = url.searchParams.get("state");
    const luu = getCookie(c, STATE); deleteCookie(c, STATE, { path: "/" });
    if (!code || !state || state !== luu) return c.redirect("/tai-khoan?drive=loi_state");
    const tok = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: c.env.GOOGLE_CLIENT_ID, client_secret: c.env.GOOGLE_CLIENT_SECRET, redirect_uri: `${url.origin}/api/drive/callback`, grant_type: "authorization_code" }) });
    if (!tok.ok) return c.redirect("/tai-khoan?drive=loi_token");
    const t = (await tok.json()) as { access_token: string; refresh_token?: string };
    if (!t.refresh_token) return c.redirect("/tai-khoan?drive=thieu_refresh");
    const ui = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: `Bearer ${t.access_token}` } });
    const email = ui.ok ? ((await ui.json()) as { email: string }).email : null;
    if (!email) return c.redirect("/tai-khoan?drive=loi_email");
    const fo = await fetch("https://www.googleapis.com/drive/v3/files?fields=id", { method: "POST", headers: { Authorization: `Bearer ${t.access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Mua doanh thu DVBH - Anh phan anh KTV", mimeType: "application/vnd.google-apps.folder" }) });
    if (!fo.ok) return c.redirect("/tai-khoan?drive=loi_thu_muc");
    const { id: folderId } = (await fo.json()) as { id: string };
    await c.env.DB.prepare(`INSERT INTO google_drive_oauth (id, google_email, refresh_token_enc, folder_id, authorized_by, authorized_at) VALUES (1, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET google_email = excluded.google_email, refresh_token_enc = excluded.refresh_token_enc, folder_id = excluded.folder_id,
        authorized_by = excluded.authorized_by, authorized_at = excluded.authorized_at`)
      .bind(email, await encryptSecret(c.env, t.refresh_token), folderId, u.email, nowVN()).run();
    await ghiNhatKy(c.env.DB, { nguoi: u.email, hanh_dong: "Kết nối Google Drive lưu ảnh", doi_tuong: email });
    return c.redirect("/tai-khoan?drive=ok");
  });
}

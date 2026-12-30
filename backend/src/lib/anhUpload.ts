/**
 * Nhan 1 anh tu body request (binary tho, Content-Type = mime anh) -> kiem tra -> tai len Drive. Chep tu app Linh kien (lib/anhUpload.ts),
 * TDH-059 phan 8a. Gioi han: moi anh <= 10MB; moi tai khoan / ngay VN: KTV / GS 30 anh, van phong 100, Quan tri khong gioi han.
 * Kiem NOI DUNG that la anh (chu ky dau file) - khong tin Content-Type; khong nhan SVG.
 */
import type { Context } from "hono";
import type { Env } from "../types";
import { uploadPublicImage } from "./googleDrive";
import { nowVN } from "./ky";

export const ANH_TOI_DA_BYTE = 10 * 1024 * 1024;
const LOAI_ANH = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif"]);
const HEIF = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"]);
export function laAnhThat(buf: ArrayBuffer): boolean {
  const b = new Uint8Array(buf, 0, Math.min(buf.byteLength, 16));
  if (b.length < 12) return false;
  const a = (f: number, t: number) => String.fromCharCode(...b.slice(f, t));
  return (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) || (b[0] === 0x89 && a(1, 4) === "PNG") || a(0, 4) === "GIF8"
    || (a(0, 4) === "RIFF" && a(8, 12) === "WEBP") || (a(4, 8) === "ftyp" && HEIF.has(a(8, 12).toLowerCase()));
}
async function docGioiHan(body: ReadableStream<Uint8Array> | null, max: number): Promise<ArrayBuffer | "qua_lon"> {
  if (!body) return new ArrayBuffer(0);
  const rd = body.getReader(); const parts: Uint8Array[] = []; let tong = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    tong += value.byteLength;
    if (tong > max) { await rd.cancel().catch(() => {}); return "qua_lon"; }
    parts.push(value);
  }
  const out = new Uint8Array(tong); let p = 0;
  for (const x of parts) { out.set(x, p); p += x.byteLength; }
  return out.buffer;
}
/** Link anh client gui len de luu: CHI link Drive do he thong tra ve (chan javascript:, link ngoai). */
const HOST_DRIVE = new Set(["drive.google.com", "lh3.googleusercontent.com"]);
export function laUrlAnhDrive(url: unknown): url is string {
  if (typeof url !== "string" || url.length > 500) return false;
  try { const u = new URL(url); return u.protocol === "https:" && HOST_DRIVE.has(u.hostname); } catch { return false; }
}

type Ctx = Context<{ Bindings: Env }>;
const hanMuc = (vai: string | null | undefined) => (vai === "Admin" ? null : vai === "GS" || vai === "KTV" ? 30 : 100);

export async function nhanAnhTaiLen(c: Ctx, tenFile: (ext: string) => string): Promise<{ id: string; url: string } | Response> {
  const t = (c.req.header("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (!LOAI_ANH.has(t)) return c.json({ error: "DINH_DANG_ANH_KHONG_HO_TRO" }, 400);
  if (Number(c.req.header("Content-Length") ?? 0) > ANH_TOI_DA_BYTE) return c.json({ error: "ANH_QUA_LON" }, 413);
  const bytes = await docGioiHan(c.req.raw.body, ANH_TOI_DA_BYTE);
  if (bytes === "qua_lon") return c.json({ error: "ANH_QUA_LON" }, 413);
  if (!bytes.byteLength || !laAnhThat(bytes)) return c.json({ error: "DINH_DANG_ANH_KHONG_HO_TRO" }, 400);
  const u = c.get("user"), ngay = nowVN().slice(0, 10), hm = hanMuc(u.vai_tro), db = c.env.DB;
  if (hm !== null) {
    const r = await db.prepare(`INSERT INTO anh_upload_ngay (email, ngay, so_luong) VALUES (?, ?, 1)
      ON CONFLICT(email, ngay) DO UPDATE SET so_luong = so_luong + 1 WHERE so_luong < ? RETURNING so_luong`).bind(u.email, ngay, hm).first<{ so_luong: number }>();
    if (!r) return c.json({ error: "QUA_SO_ANH_NGAY", chi_tiet: String(hm) }, 429);
  }
  try {
    const a = await uploadPublicImage(c.env, db, bytes, t, tenFile(t.split("/")[1] || "jpg"));
    return { id: a.id, url: a.thumbnailUrl };
  } catch (e) {
    if (hm !== null) await db.prepare("UPDATE anh_upload_ngay SET so_luong = so_luong - 1 WHERE email = ? AND ngay = ? AND so_luong > 0").bind(u.email, ngay).run().catch(() => {});
    const m = String((e as Error).message);
    if (m.startsWith("GOOGLE_DRIVE_CHUA_KET_NOI")) return c.json({ error: "GOOGLE_DRIVE_CHUA_KET_NOI" }, 400);
    return c.json({ error: "TAI_ANH_LOI", chi_tiet: m.slice(0, 120) }, 502);
  }
}

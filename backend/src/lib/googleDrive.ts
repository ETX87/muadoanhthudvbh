/**
 * Tai anh len Google Drive qua OAuth uy quyen 1 tai khoan Google THAT - chep tu app Linh kien (lib/googleDrive.ts, 3TNV-2601401 · TDH-059 phan 8a).
 * Sau khi tai: chia se "anyone with link" + tra link thumbnail nhung thang <img> (khong can nguoi xem dang nhap Google).
 */
import type { Env } from "../types";
import { decryptSecret } from "./secretBox";

function buildMultipartBody(metadata: Record<string, unknown>, bytes: ArrayBuffer, mimeType: string, boundary: string): Uint8Array {
  // multipart/related thu cong (Drive KHONG nhan multipart/form-data cua FormData) - RFC 2387
  const enc = new TextEncoder();
  const dau = enc.encode(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`);
  const cuoi = enc.encode(`\r\n--${boundary}--`);
  const body = new Uint8Array(dau.byteLength + bytes.byteLength + cuoi.byteLength);
  body.set(dau, 0); body.set(new Uint8Array(bytes), dau.byteLength); body.set(cuoi, dau.byteLength + bytes.byteLength);
  return body;
}

async function layAccessToken(env: Env, db: D1Database): Promise<{ accessToken: string; folderId: string }> {
  const row = await db.prepare("SELECT refresh_token_enc, folder_id FROM google_drive_oauth WHERE id = 1").first<{ refresh_token_enc: string; folder_id: string }>();
  if (!row) throw new Error("GOOGLE_DRIVE_CHUA_KET_NOI");
  let refreshToken: string;
  try { refreshToken = await decryptSecret(env, row.refresh_token_enc); } catch { throw new Error("GOOGLE_DRIVE_CHUA_KET_NOI"); }
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: refreshToken, grant_type: "refresh_token" }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`GOOGLE_DRIVE_TOKEN_${res.status}`);
  return { accessToken: ((await res.json()) as { access_token: string }).access_token, folderId: row.folder_id };
}

export async function uploadPublicImage(env: Env, db: D1Database, bytes: ArrayBuffer, mimeType: string, filename: string): Promise<{ id: string; thumbnailUrl: string }> {
  const { accessToken, folderId } = await layAccessToken(env, db);
  const boundary = `muadt-${crypto.randomUUID()}`;
  const up = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", {
    method: "POST", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": `multipart/related; boundary=${boundary}` },
    body: buildMultipartBody({ name: filename, parents: [folderId] }, bytes, mimeType, boundary), signal: AbortSignal.timeout(35_000),
  });
  if (!up.ok) throw new Error(`GOOGLE_DRIVE_UPLOAD_${up.status}`);
  const { id } = (await up.json()) as { id: string };
  const perm = await fetch(`https://www.googleapis.com/drive/v3/files/${id}/permissions`, {
    method: "POST", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ role: "reader", type: "anyone" }), signal: AbortSignal.timeout(15_000),
  });
  if (!perm.ok) throw new Error(`GOOGLE_DRIVE_PUBLIC_${perm.status}`);
  return { id, thumbnailUrl: `https://drive.google.com/thumbnail?id=${id}&sz=w1000` };
}

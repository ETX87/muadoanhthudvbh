-- 3TNV-2601401 · TDH-059 phần 8a: ảnh kèm phản ánh — lưu Google Drive qua OAuth 1 tài khoản công ty (cùng cách app Linh kiện, KHÔNG dùng R2).
CREATE TABLE google_drive_oauth (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  google_email TEXT NOT NULL,
  refresh_token_enc TEXT NOT NULL,     -- mã hoá lib/secretBox.ts (khoá dẫn xuất từ SESSION_SECRET)
  folder_id TEXT NOT NULL,             -- thư mục riêng của app trên Drive
  authorized_by TEXT, authorized_at TEXT NOT NULL
);
-- Hạn mức ảnh / người / ngày (giờ VN) — chống 1 tài khoản đẩy quá nhiều ảnh công khai
CREATE TABLE anh_upload_ngay (email TEXT NOT NULL, ngay TEXT NOT NULL, so_luong INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (email, ngay));
ALTER TABLE phan_anh ADD COLUMN anh TEXT;   -- JSON mảng link ảnh Drive (tối đa 5 / phản ánh)

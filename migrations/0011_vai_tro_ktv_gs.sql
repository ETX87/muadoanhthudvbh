-- 3TNV-2601401 · TDH-059 (BRD Cổng KTV bản 12, 31/12/2026) — phần 1: vai trò mới Kế toán / GS / KTV + phạm vi dữ liệu + vai trò trong nhật ký.
-- users.vai_tro thêm: 'Ke toan' | 'GS' | 'KTV' (cũ: 'Admin' | 'Nhap lieu' | 'Xem').
-- KTV: id_ktv = JSON mảng mã KTV của tài khoản (1 Gmail có thể gắn nhiều mã bên app Linh kiện), tự gắn theo lk_danh_ba.email khi đăng nhập.
-- GS : khu_vuc_gs = JSON mảng mã khu vực phụ trách (lk_danh_ba.khu_vuc_ma) — tự động theo app Linh kiện (khi có), Quản trị gán tay dự phòng.
ALTER TABLE users ADD COLUMN id_ktv TEXT;
ALTER TABLE users ADD COLUMN khu_vuc_gs TEXT;
ALTER TABLE users ADD COLUMN gan_tu_dong INTEGER NOT NULL DEFAULT 0;   -- 1 = vai trò / mã do app tự gắn theo danh bạ
-- Nhật ký: lưu vai trò người thao tác tại thời điểm ghi (BRD: mọi thay đổi lưu người, vai trò, lúc, trước / sau, lý do).
ALTER TABLE nhat_ky ADD COLUMN vai_tro TEXT;
CREATE INDEX IF NOT EXISTS idx_lk_danh_ba_email ON lk_danh_ba(email);
CREATE INDEX IF NOT EXISTS idx_lk_danh_ba_kv ON lk_danh_ba(khu_vuc_ma);

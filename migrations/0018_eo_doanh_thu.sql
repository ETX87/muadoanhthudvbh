-- 3TNV-2601401 · TDH-059 phần 13 làm lại theo chủ hệ thống 30/12/2026: "duyệt EO là phụ, không ảnh hưởng đến hệ thống chung".
-- Sửa DT CÓ HIỆU LỰC NGAY (ca_sua_dt); de_nghi_dt nay = SỔ THEO DÕI thay đổi DT cần duyệt EO (SDT-n), không giữ số tính:
--   'cho' + dot NULL = chưa gửi EO · 'cho' + dot = trong đợt (dot_duyet.mo = 1: đang mở lại) · 'da_duyet' = EO đã duyệt · 'tu_choi' = EO không duyệt (cần sửa lại)
--   'tra_ve' = EO không duyệt, đã sửa lại sau đó · 'huy' = thay bằng dòng mới / về số cũ.
-- goc_* = số của lần EO duyệt (hoặc gửi) gần nhất, dt_* = số đang dùng. dot_duyet.viec_eo = mã EO Quản trị điền tay sau khi được duyệt.
ALTER TABLE de_nghi_dt ADD COLUMN can_eo INTEGER NOT NULL DEFAULT 1;   -- 0 = khoản điều chỉnh không phải doanh thu (tiền về, trừ lương…): không cần EO
ALTER TABLE dot_duyet ADD COLUMN mo INTEGER NOT NULL DEFAULT 0;        -- 1 = đang mở lại để cập nhật
ALTER TABLE dot_duyet ADD COLUMN ghi_chu TEXT;
ALTER TABLE dot_duyet ADD COLUMN huy INTEGER NOT NULL DEFAULT 0;

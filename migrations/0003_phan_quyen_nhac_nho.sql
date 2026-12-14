-- 2026-12-14 (chu he thong): "them chuc nang phan quyen tai khoan" + "them cac chuc nang nhac nho voi cac du lieu chua khai bao du,
-- nhu tai khoan ktv moi, chua co ma misa (keo api tu linh kien app ve)".
-- users.vai_tro: 'Admin' | 'Nhap lieu' | 'Xem'; trang_thai_duyet: 'Cho duyet' | 'Da duyet' | 'Khoa'.
ALTER TABLE users ADD COLUMN duyet_boi TEXT;
ALTER TABLE users ADD COLUMN duyet_luc TEXT;

-- Danh ba KTV keo tu app Linh kien (GET /api/partner/v1/danh-ba-kho) - chi de goi y / nhac, khong tu ghi vao danh muc.
CREATE TABLE lk_danh_ba (
  ma_ktv TEXT PRIMARY KEY,           -- = ID DVBH (vd toannv.mb)
  ma_misa TEXT,                      -- = Ma NV tren file MISA (vd CTV0015); NULL = linh kien cung chua co
  ten TEXT, vai_tro_ktv TEXT, khu_vuc_ma TEXT, khu_vuc_ten TEXT,
  dang_lam INTEGER,
  cap_nhat_luc TEXT NOT NULL
);
CREATE INDEX idx_lk_danh_ba_misa ON lk_danh_ba(ma_misa);

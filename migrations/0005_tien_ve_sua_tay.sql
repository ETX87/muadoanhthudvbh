-- 2026-12-18 (chu he thong): "file tien ve can them chuc nang cho phep sua lai neu thang do chua chot (thay vi phai import lai ca file)".
-- Danh dau phieu thu da sua / them tay trong app. Import lai file MISA van GHI DE (file ke toan la goc) -> ket qua import bao so phieu sua tay bi ghi de.
ALTER TABLE tien_ve ADD COLUMN sua_boi TEXT;   -- email nguoi sua / them tay gan nhat (NULL = nguyen tu file)
ALTER TABLE tien_ve ADD COLUMN sua_luc TEXT;   -- gio VN
ALTER TABLE tien_ve ADD COLUMN them_tay INTEGER NOT NULL DEFAULT 0;  -- 1 = phieu them tay (khong co trong file)

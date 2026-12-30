-- 3TNV-2601401 · TDH-059 (bổ sung 30/12/2026): danh sách CA XUẤT HOÁ ĐƠN nhập tay / Excel ngay trong app (ngoài cờ kéo từ DVBH).
-- cach: 'danh_dau' = kỳ đang mở (hoặc ca chưa về): tinhKy coi ca CÓ HOÁ ĐƠN ⇒ không phải mua; để bảng riêng nên đồng bộ DVBH lại KHÔNG mất
--       'khoan'    = ca thuộc kỳ ĐÃ CHỐT: số kỳ cũ giữ nguyên, trừ bằng 1 khoản điều chỉnh ở kỳ đang mở (khoan_khac.ca_hoa_don = mã ca)
CREATE TABLE ca_hoa_don (
  id_ca TEXT PRIMARY KEY,
  cach TEXT NOT NULL CHECK (cach IN ('danh_dau', 'khoan')),
  ky TEXT,                 -- kỳ của ca lúc ghi (NULL = ca chưa có trong app)
  so_tien REAL,            -- số tiền ghi trong file (chỉ để đối chiếu với DT linh kiện)
  tien_giam REAL,          -- tiền phải mua giảm lúc ghi
  ghi_chu TEXT, ten_file TEXT,
  nguoi TEXT NOT NULL, luc TEXT NOT NULL
);
ALTER TABLE khoan_khac ADD COLUMN ca_hoa_don TEXT;
CREATE UNIQUE INDEX idx_khoan_ca_hoa_don ON khoan_khac (ca_hoa_don) WHERE ca_hoa_don IS NOT NULL;   -- 1 ca chỉ trừ 1 lần

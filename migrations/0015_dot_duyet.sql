-- 3TNV-2601401 · TDH-059 phần 12a (BRD cong-ktv bản 12 bước 5): ĐỢT DUYỆT sửa DT — nhiều đề nghị SDT = 1 tờ trình ĐD-<yymm>-<nn> = 1 việc EO (phần 13).
-- Gom: Nhập liệu / Quản trị (lịch tự gom thứ Sáu 16:00 + ngày 25 — phần 12b). Duyệt / từ chối: Quản trị. Đợt có tổng |tiền phải mua đổi| > 20.000.000đ ⇒ can_gd = 1.
CREATE TABLE dot_duyet (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma TEXT NOT NULL UNIQUE,                     -- ĐD-2612-01
  trang_thai TEXT NOT NULL DEFAULT 'cho' CHECK (trang_thai IN ('cho', 'xong')),   -- xong = mọi dòng đã duyệt / trả về / từ chối
  so_phieu INTEGER NOT NULL DEFAULT 0, tien_tang REAL NOT NULL DEFAULT 0, tien_giam REAL NOT NULL DEFAULT 0,      -- tiền phải mua đổi (+ / −)
  can_gd INTEGER NOT NULL DEFAULT 0,
  nguoi_gom TEXT NOT NULL, gom_luc TEXT NOT NULL, cach_gom TEXT NOT NULL DEFAULT 'tay',   -- tay | lich
  han_duyet TEXT,                              -- 2 ngày làm việc từ lúc trình
  nguoi_duyet TEXT, duyet_luc TEXT, ket_qua TEXT, -- JSON: duyệt / trả về / từ chối / DVBH
  viec_eo TEXT                                 -- mã việc App Nhiệm vụ EO (phần 13)
);
ALTER TABLE de_nghi_dt ADD COLUMN tien_doi REAL;   -- tiền phải mua đổi tính lúc gom (tỷ lệ × chênh DT LK; ca không cần mua = 0)

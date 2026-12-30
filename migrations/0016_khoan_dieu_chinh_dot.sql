-- 3TNV-2601401 · TDH-059 phần 12b (BRD cong-ktv bản 12, bảng "Xử lý theo loại phản ánh"): phản ánh ĐÚNG của kỳ ĐÃ CHỐT ⇒ KHOẢN ĐIỀU CHỈNH ở kỳ đang mở, cũng chờ duyệt trong đợt.
ALTER TABLE de_nghi_dt ADD COLUMN loai TEXT NOT NULL DEFAULT 'sua_dt';   -- sua_dt | khoan (khoản điều chỉnh; id_ca = '' khi không theo ca)
ALTER TABLE de_nghi_dt ADD COLUMN khoan_so REAL;          -- số khoản cho KTV phản ánh (dương = phải mua thêm, âm = giảm)
ALTER TABLE de_nghi_dt ADD COLUMN khoan_ktv_dung TEXT;    -- KTV đúng (nếu xác định được): nhận khoản ngược dấu
ALTER TABLE de_nghi_dt ADD COLUMN khoan_ky TEXT;          -- kỳ ghi khoản (kỳ đang mở lúc duyệt)
ALTER TABLE de_nghi_dt ADD COLUMN gui_goc TEXT;           -- JSON {sp,lk,dv}: số DVBH lúc duyệt (DVBH so để không ghi đè số đã đổi)
ALTER TABLE de_nghi_dt ADD COLUMN gui_dvbh_luc TEXT;      -- DVBH đã ghi số sửa
ALTER TABLE khoan_khac ADD COLUMN de_nghi_id INTEGER;     -- khoản sinh từ đề nghị SDT-n (NULL = nhập tay / import)
CREATE UNIQUE INDEX idx_khoan_de_nghi ON khoan_khac (de_nghi_id, id_ktv) WHERE de_nghi_id IS NOT NULL;   -- bấm duyệt 2 lần không sinh trùng khoản

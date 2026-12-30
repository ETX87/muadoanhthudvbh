-- 3TNV-2601401 · TDH-059 phần 11 (BRD cong-ktv bản 12): sửa DT thành ĐỀ NGHỊ CHỜ DUYỆT.
-- Văn phòng sửa DT (màn Ca DT có vấn đề) và phản ánh "Sai doanh thu" thẩm định đúng đều chỉ tạo 1 dòng đề nghị (mã SDT-<id>), CHƯA đổi số tính.
-- Đợt duyệt (phần 12) duyệt ⇒ ghi ca_sua_dt 'sua' (số app tính) + gửi DVBH; trả về / từ chối ⇒ không đổi số. Mỗi ca tối đa 1 đề nghị đang chờ.
CREATE TABLE de_nghi_dt (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_ca TEXT NOT NULL, ky TEXT NOT NULL, id_ktv TEXT,
  pa_id INTEGER,                               -- phản ánh nguồn; NULL = văn phòng tự sửa
  dt_sp REAL NOT NULL, dt_lk REAL NOT NULL, dt_dv REAL NOT NULL,   -- số đề nghị
  goc_sp REAL, goc_lk REAL, goc_dv REAL,       -- số đang tính lúc đề nghị
  ghi_chu TEXT, nguoi TEXT NOT NULL, vai_tro TEXT, luc TEXT NOT NULL,
  trang_thai TEXT NOT NULL DEFAULT 'cho' CHECK (trang_thai IN ('cho', 'da_duyet', 'tra_ve', 'tu_choi', 'huy')),
  dot TEXT,                                    -- mã đợt duyệt (phần 12)
  nguoi_xu_ly TEXT, xu_ly_luc TEXT, ly_do_xu_ly TEXT
);
CREATE INDEX idx_de_nghi_dt_tt ON de_nghi_dt (trang_thai, ky);
CREATE INDEX idx_de_nghi_dt_ca ON de_nghi_dt (id_ca);
CREATE INDEX idx_de_nghi_dt_pa ON de_nghi_dt (pa_id);

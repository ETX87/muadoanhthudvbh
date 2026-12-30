-- 3TNV-2601401 · TDH-059 phần 7 (BRD Cổng KTV bản 12): phản ánh của KTV / GS.
-- loai: theo ca  'sai_dt' | 'khong_phai_ca_toi' | 'co_hoa_don' | 'b2b' | 'khac_ca'
--       theo phiếu thu 'tien_ve_sai' | 'tien_ve_thua'
--       chung 'tien_ve_thieu' | 'sai_tru_luong' | 'khac'
-- trang_thai: 'P1' Mới · 'P2' Đang thẩm định · 'P3' Chờ duyệt · 'P4' Đã xử lý · 'P5' Từ chối
CREATE TABLE phan_anh (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ky TEXT NOT NULL,                  -- kỳ của ca / phiếu (ca chuyển kỳ = kỳ được chuyển); chung = kỳ đang xem
  id_ktv TEXT NOT NULL,              -- KTV được phản ánh (GS gửi thay = KTV đó)
  loai TEXT NOT NULL,
  id_ca TEXT,                        -- theo ca
  so_ct TEXT, dong INTEGER,          -- theo phiếu thu
  so_dung TEXT,                      -- JSON số KTV báo đúng (vd {"dt_lk":1200000} hoặc {"so_tien":500000,"ngay":"2026-12-15"})
  noi_dung TEXT NOT NULL,
  trang_thai TEXT NOT NULL DEFAULT 'P1',
  nguoi_gui TEXT NOT NULL, vai_tro_gui TEXT, gui_thay INTEGER NOT NULL DEFAULT 0,   -- GS gửi thay KTV = 1
  gui_luc TEXT NOT NULL, han_tra_loi TEXT,                                          -- 2 ngày làm việc (đã chốt)
  tra_loi TEXT, ly_do_tu_choi TEXT, nguoi_xu_ly TEXT, xu_ly_luc TEXT, cap_nhat_luc TEXT
);
CREATE INDEX idx_pa_ktv ON phan_anh(id_ktv, ky);
CREATE INDEX idx_pa_tt ON phan_anh(trang_thai, gui_luc);
CREATE INDEX idx_pa_ca ON phan_anh(id_ca);
-- Nhật ký từng phản ánh (không xoá): gửi / bổ sung / tiếp nhận / thẩm định / duyệt / trả lời / từ chối
CREATE TABLE phan_anh_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phan_anh_id INTEGER NOT NULL, luc TEXT NOT NULL, nguoi TEXT NOT NULL, vai_tro TEXT,
  hanh_dong TEXT NOT NULL, truoc TEXT, sau TEXT, ghi_chu TEXT
);
CREATE INDEX idx_pa_log ON phan_anh_log(phan_anh_id, id);

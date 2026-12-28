-- File Excel dinh kem mail (chu he thong 2026-12-28: "dinh kem 2 file excel danh sach ca CRM phat sinh doanh thu va danh sach tien ve cua KTV do").
-- Tao va CHOT luc len lich (cung luc voi noi dung mail) -> gui lai / tai lai tu Bao cao gui dung file da gui.
CREATE TABLE mail_dinh_kem (
  dot TEXT NOT NULL, id_ktv TEXT NOT NULL,
  loai TEXT NOT NULL,                    -- 'ca' | 'tien'
  ten_file TEXT NOT NULL, so_dong INTEGER NOT NULL,
  noi_dung TEXT NOT NULL,                -- file .xlsx dang base64
  PRIMARY KEY (dot, id_ktv, loai)
);
-- So file phai co khi gui: thieu thi bao loi, khong gui mail thieu file
ALTER TABLE mail_hang_doi ADD COLUMN so_dinh_kem INTEGER NOT NULL DEFAULT 0;

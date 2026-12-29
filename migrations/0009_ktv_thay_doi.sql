-- Thoi diem SO cua tung KTV trong ky thay doi gan nhat (chu he thong 2026-12-29: danh sach gui mail can cot "thoi gian cap nhat thay doi gan nhat").
-- Luu ban chup cac so thanh phan; moi lan du lieu doi thi so voi ban chup -> KTV nao khac moi ghi gio (import MISA ghi de ca file nen khong dung gio import duoc).
CREATE TABLE ktv_theo_doi (
  ky TEXT NOT NULL, id_ktv TEXT NOT NULL,
  so TEXT NOT NULL,                      -- JSON {du_kt, can_mua_ca, dieu_chinh, tien_ve, cat_ma, tru_luong}
  doi_luc TEXT,                          -- gio VN; NULL = chua thay doi tu khi bat dau theo doi
  doi_gi TEXT,                           -- JSON {<so>: [truoc, sau]} cua lan doi gan nhat
  PRIMARY KEY (ky, id_ktv)
);

-- 2026-12-14 (chu he thong): "Them nut bo qua voi 1 so ID khong thuoc DVBH" - danh sach ID (KTV / ma NV) khong nhac lai o man Nhac nho.
-- CHI an khoi Nhac nho, KHONG doi cach tinh tien (ca cua ID nay van tinh nhu cu). Khoi phuc = xoa dong.
CREATE TABLE nhac_nho_bo_qua (
  id TEXT PRIMARY KEY,               -- ID KTV DVBH hoac ma NV / ma MISA dung o cot "ID KTV / Ma NV"
  ten TEXT,
  ly_do TEXT NOT NULL,
  nguoi TEXT NOT NULL,
  luc TEXT NOT NULL
);

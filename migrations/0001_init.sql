-- App Tien mua linh kien theo doanh thu DVBH - luoc do ban dau (2026-12-13).
-- Ky = 'YYYYMM'. Doanh thu ky N: ca hoan thanh 26/(N-1) -> 25/N. Tien ve ky N: ngay hach toan trong thang N.

CREATE TABLE users (
  email TEXT PRIMARY KEY,
  ten TEXT,
  vai_tro TEXT,                       -- 'Admin' | NULL
  trang_thai_duyet TEXT NOT NULL DEFAULT 'Cho duyet',
  tao_luc TEXT NOT NULL DEFAULT (datetime('now', '+7 hours'))
);
CREATE TABLE login_log (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, ip TEXT, user_agent TEXT, luc TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')));

-- Danh ba KTV / CTV / Tram (ID = ID DVBH, vd doctv.mn2)
CREATE TABLE ktv (
  id_ktv TEXT PRIMARY KEY,
  ten TEXT,
  nhom TEXT,                          -- Tinh MN, Tinh MB, BH HCM, ... (nhom ke toan)
  tinh TEXT,
  truong_nhom TEXT,
  da_nghi INTEGER NOT NULL DEFAULT 0,
  ghi_chu TEXT,
  cap_nhat_luc TEXT
);

-- Ma ke toan (Ma NV tren MISA) -> ID KTV  (SETTINGS A:D)
CREATE TABLE ma_ke_toan (
  ma_kt TEXT PRIMARY KEY,
  id_ktv TEXT NOT NULL,
  ten_ke_toan TEXT,
  nhom TEXT
);
CREATE INDEX idx_ma_kt_id ON ma_ke_toan(id_ktv);

-- Cong ty nop thay: (Ma doi tuong -> Ma NV) duoc tinh la "Mua linh kien"  (SETTINGS J:L)
CREATE TABLE cong_ty_nop_thay (
  ma_doi_tuong TEXT NOT NULL,
  ma_nv TEXT NOT NULL,
  ten_doi_tuong TEXT,
  ghi_chu TEXT,
  PRIMARY KEY (ma_doi_tuong, ma_nv)
);

-- Vung khong can mua: ghep = "<Tinh> All" hoac "<Tinh> <Huyen>"
CREATE TABLE vung_khong_can_mua (
  ghep TEXT PRIMARY KEY,
  tinh TEXT, huyen TEXT, mien TEXT, ghi_chu TEXT
);

CREATE TABLE cau_hinh (khoa TEXT PRIMARY KEY, gia_tri TEXT NOT NULL);
INSERT INTO cau_hinh (khoa, gia_tri) VALUES
  ('ty_le_tinh', '0.555'),
  ('ty_le_hn_hcm', '0.9'),
  ('tinh_khong_mua', '["Hà Nội","Hồ Chí Minh","Bình Dương","Đồng Nai"]'),
  ('nhom_phai_mua', '["Tỉnh MN","Tỉnh MB","BH HCM","BH HN","CTV 24h"]');

-- Ky tinh
CREATE TABLE ky (
  ky TEXT PRIMARY KEY,
  trang_thai TEXT NOT NULL DEFAULT 'mo',   -- 'mo' | 'da_chot'
  chot_luc TEXT, chot_boi TEXT, ghi_chu TEXT
);

-- So du dau ky nhap tay (ky dau tien dung app). Ky sau lay tu chot_ky_ktv cua ky truoc.
CREATE TABLE so_du_dau_ky (
  ky TEXT NOT NULL, id_ktv TEXT NOT NULL, so_tien REAL NOT NULL, ghi_chu TEXT,
  PRIMARY KEY (ky, id_ktv)
);

-- Ca DVBH (chi cot can dung)
CREATE TABLE ca_dvbh (
  id TEXT PRIMARY KEY,
  ky TEXT NOT NULL,                   -- ky theo ngay hoan thanh
  id_ktv TEXT,
  ktv TEXT,
  khu_vuc TEXT,
  tinh TEXT,
  huyen TEXT,
  tiep_nhan TEXT,
  hoan_thanh TEXT NOT NULL,           -- 'YYYY-MM-DD HH:MM:SS' gio VN
  dt_sp REAL NOT NULL DEFAULT 0,
  dt_lk REAL NOT NULL DEFAULT 0,
  dt_dv REAL NOT NULL DEFAULT 0,
  la_b2b INTEGER NOT NULL DEFAULT 0,
  xuat_hd INTEGER NOT NULL DEFAULT 0,
  nguon TEXT NOT NULL DEFAULT 'api',  -- 'api' | 'excel'
  dong_bo_luc TEXT
);
CREATE INDEX idx_ca_ky ON ca_dvbh(ky, id_ktv);

-- Dieu chinh tay theo ca (giu qua cac lan dong bo)
CREATE TABLE ca_dieu_chinh (
  id_ca TEXT PRIMARY KEY,
  van_can_mua INTEGER NOT NULL DEFAULT 0,  -- ca B2B ngoai le: van tinh can mua
  chuyen_ky TEXT,                          -- tinh vao ky nay thay ky theo ngay hoan thanh
  ghi_chu TEXT, sua_boi TEXT, sua_luc TEXT
);

-- Phieu thu ke toan (So tien gui ngan hang MISA)
CREATE TABLE tien_ve (
  so_ct TEXT NOT NULL,
  dong INTEGER NOT NULL DEFAULT 1,    -- 1 chung tu MISA co the nhieu dong (vd 2 khoan thu ho) -> khoa (so_ct, dong)
  ky TEXT NOT NULL,                   -- YYYYMM theo ngay hach toan
  ngay_ht TEXT NOT NULL,              -- YYYY-MM-DD
  ngay_ct TEXT,
  dien_giai TEXT, tk_doi_ung TEXT,
  so_tien REAL NOT NULL DEFAULT 0,
  ma_dt TEXT, ten_dt TEXT, ma_nv TEXT, ten_nv TEXT,
  muc TEXT, ten_muc TEXT,
  lan_import INTEGER,
  PRIMARY KEY (so_ct, dong)
);
CREATE INDEX idx_tien_ve_ky ON tien_ve(ky, ma_nv);

-- Khoan tay theo KTV + ky: tru_luong | cat_ma (= da mua) | dieu_chinh (cong vao can mua, da nhan ty le)
CREATE TABLE khoan_khac (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loai TEXT NOT NULL CHECK (loai IN ('tru_luong', 'cat_ma', 'dieu_chinh')),
  ky TEXT NOT NULL, id_ktv TEXT NOT NULL, so_tien REAL NOT NULL,
  ngay TEXT, ghi_chu TEXT, lan_import INTEGER, tao_boi TEXT, tao_luc TEXT
);
CREATE INDEX idx_khoan_ky ON khoan_khac(ky, id_ktv);

-- Anh chup so lieu khi chot ky (khong tinh lai sau chot)
CREATE TABLE chot_ky_ktv (
  ky TEXT NOT NULL, id_ktv TEXT NOT NULL,
  du_kt REAL, dt_lk REAL, can_mua_ca REAL, dieu_chinh REAL, tong_can_mua REAL,
  tien_ve REAL, cat_ma REAL, da_mua REAL, tru_luong REAL, no_chot REAL, can_dat REAL,
  dang_hoat_dong INTEGER,
  PRIMARY KEY (ky, id_ktv)
);

-- Lich su dong bo / import
CREATE TABLE lan_chay (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loai TEXT NOT NULL,                 -- dong_bo_dvbh | import_dvbh_excel | import_misa | import_tru_luong | import_cat_ma | import_dieu_chinh
  ky TEXT, luc TEXT NOT NULL, nguoi TEXT, ten_file TEXT, so_dong INTEGER, ket_qua TEXT
);

-- Nhat ky sua (bat buoc khi sua ky da chot / danh muc)
CREATE TABLE nhat_ky (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  luc TEXT NOT NULL, nguoi TEXT, hanh_dong TEXT NOT NULL, doi_tuong TEXT, ky TEXT,
  truoc TEXT, sau TEXT, ly_do TEXT
);
CREATE INDEX idx_nhat_ky_luc ON nhat_ky(luc);

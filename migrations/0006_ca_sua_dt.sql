-- 2026-12-19 (chu he thong): "Cac ca co tien < 1000 lap danh sach vao 1 menu rieng la cac ca doanh thu co van de + cac ca co doanh thu san pham > 0,
-- doanh thu dv > 150k => vao tung phieu de sua lai dt hoac xac nhan doanh thu dung => cac doanh thu fix se gui sang dvbh de tao ds sua."
-- 1 dong / ca da xu ly. trang_thai 'sua' = dung so dt_* duoi day thay so DVBH khi tinh (giu qua cac lan dong bo); 'dung' = xac nhan so DVBH dung.
CREATE TABLE ca_sua_dt (
  id_ca TEXT PRIMARY KEY,
  trang_thai TEXT NOT NULL CHECK (trang_thai IN ('sua', 'dung')),
  dt_sp REAL, dt_lk REAL, dt_dv REAL,          -- so dung (chi khi 'sua')
  goc_sp REAL, goc_lk REAL, goc_dv REAL,       -- so DVBH luc xu ly
  ghi_chu TEXT,
  nguoi TEXT NOT NULL, luc TEXT NOT NULL,
  gui_dvbh_luc TEXT, gui_dvbh_nguoi TEXT       -- da gui DS sua sang DVBH (xuat file / API sau nay)
);

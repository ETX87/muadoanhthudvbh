-- 2026-12-14 (chu he thong: "data xin tu dvbh them cot "mo ta loi" + nhom cau + loai yeu cau"):
-- them 3 cot thong tin ca tu DVBH (chi hien thi / loc, khong dung de tinh tien).
ALTER TABLE ca_dvbh ADD COLUMN mo_ta_loi TEXT;
ALTER TABLE ca_dvbh ADD COLUMN nhom_yeu_cau TEXT;
ALTER TABLE ca_dvbh ADD COLUMN loai_yeu_cau TEXT;

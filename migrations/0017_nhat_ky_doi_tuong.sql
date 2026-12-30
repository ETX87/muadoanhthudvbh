-- TDH-059 phan 15 (BRD Cong KTV ban 12 "Luu log moi thay doi": moi phieu thu / ca co "Xem chi tiet" hien lich su sua cua chinh no).
-- nhat_ky.doi_tuong chi ghi 5-20 ma dau khi lam hang loat ("+48") -> luu DU moi ma lien quan o day. Dong cu (truoc phan 15) tra bang doi_tuong.
CREATE TABLE nhat_ky_doi_tuong (
  nhat_ky_id INTEGER NOT NULL,
  loai TEXT NOT NULL,                    -- 'ca' (ma ca) | 'phieu' (so_ct#dong)
  ma TEXT NOT NULL,
  PRIMARY KEY (loai, ma, nhat_ky_id)
) WITHOUT ROWID;
CREATE INDEX idx_nkdt_nk ON nhat_ky_doi_tuong(nhat_ky_id);

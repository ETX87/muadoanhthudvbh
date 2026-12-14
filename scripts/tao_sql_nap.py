"""Tao file SQL nap du lieu cho D1 (chay: PYTHONIOENCODING=utf-8 python scripts/tao_sql_nap.py <che_do> ...).

  danh-muc  <thu_muc_seed>                 -> <thu_muc_seed>/nap_danh_muc.sql  (ktv, ma ke toan, cong ty nop thay, vung khong can mua,
                                              so du dau ky 202612 = no chot ky T11)
  thu-202611 <file BC mua LK chot T11> <thu_muc_seed>
                                           -> <thu_muc_seed>/thu_202611.sql (ca DVBH ky 202611, so du dau ky 202611, tru luong,
                                              dieu chinh = truy thu ky truoc + truy thu rieng) - CHI de doi chieu app voi Excel.

Nap: npx wrangler d1 execute DB --local --config wrangler.jsonc --persist-to .wrangler/state --file seed/nap_danh_muc.sql
Du lieu that (ten KTV, so tien) -> seed/ nam trong .gitignore, khong day len repo.
"""
import csv, sys, os, datetime

def q(v):
    if v is None or (isinstance(v, str) and v.strip() == ""):
        return "NULL"
    if isinstance(v, (int, float)):
        return repr(round(float(v), 4))
    return "'" + str(v).strip().replace("'", "''") + "'"

def doc_csv(p):
    with open(p, encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))

def danh_muc(seed):
    ma = doc_csv(os.path.join(seed, "ma_ke_toan.csv"))
    sd = doc_csv(os.path.join(seed, "so_du_dau_ky_202612.csv"))
    nghi = {r["id_ktv"].strip() for r in doc_csv(os.path.join(seed, "da_nghi.csv"))}
    out = ["DELETE FROM ma_ke_toan;", "DELETE FROM cong_ty_nop_thay;", "DELETE FROM vung_khong_can_mua;", "DELETE FROM ktv;",
           "DELETE FROM so_du_dau_ky WHERE ky = '202612';"]
    nhom_id = {}
    for r in ma:
        nhom_id.setdefault(r["id_ktv"].strip(), r["nhom"])
        out.append(f"INSERT OR REPLACE INTO ma_ke_toan (ma_kt, id_ktv, ten_ke_toan, nhom) VALUES ({q(r['ma_kt'].upper())}, {q(r['id_ktv'])}, {q(r['ten_ke_toan'])}, {q(r['nhom'])});")
    ktv = {}
    for r in sd:
        i = r["id_ktv"].strip()
        ktv[i] = (r["ten"], nhom_id.get(i), r["tinh"], r["truong_nhom"], 1 if (r["trang_thai"] == "OFF" or i in nghi) else 0)
    for i, n in nhom_id.items():
        if i and i not in ktv:
            ktv[i] = (None, n, None, None, 1 if i in nghi else 0)
    for i, (ten, nhom, tinh, tn, dn) in ktv.items():
        out.append(f"INSERT OR REPLACE INTO ktv (id_ktv, ten, nhom, tinh, truong_nhom, da_nghi) VALUES ({q(i)}, {q(ten)}, {q(nhom)}, {q(tinh)}, {q(tn)}, {dn});")
    for r in doc_csv(os.path.join(seed, "cong_ty_nop_thay.csv")):
        out.append(f"INSERT OR REPLACE INTO cong_ty_nop_thay (ma_doi_tuong, ma_nv, ten_doi_tuong) VALUES ({q(r['ma_doi_tuong'])}, {q(r['ma_nv'])}, {q(r['ten_doi_tuong'])});")
    for r in doc_csv(os.path.join(seed, "ds_khong_can_mua.csv")):
        out.append(f"INSERT OR REPLACE INTO vung_khong_can_mua (ghep, tinh, huyen, mien, ghi_chu) VALUES ({q(r['ghep'])}, {q(r['tinh'])}, {q(r['huyen'])}, {q(r['mien_ma'])}, {q(r['ghi_chu'])});")
    for r in sd:
        v = float(r["no_chot_ky_202611"] or 0)
        if abs(v) > 0.001:
            out.append(f"INSERT INTO so_du_dau_ky (ky, id_ktv, so_tien, ghi_chu) VALUES ('202612', {q(r['id_ktv'])}, {q(v)}, 'No chot ky T11 (Excel BC mua LK update 1130)');")
    p = os.path.join(seed, "nap_danh_muc.sql")
    open(p, "w", encoding="utf-8").write("\n".join(out) + "\n")
    print(p, len(out), "lenh")

def thu_202611(bclk, seed):
    import openpyxl
    wb = openpyxl.load_workbook(bclk, read_only=True, data_only=True)
    out = ["DELETE FROM ca_dvbh WHERE ky = '202611';", "DELETE FROM so_du_dau_ky WHERE ky = '202611';", "DELETE FROM khoan_khac WHERE ky = '202611';"]
    s = lambda v: "" if v is None else str(v).strip()
    def ngay(v):
        if isinstance(v, datetime.datetime): return v.strftime("%Y-%m-%d %H:%M:%S")
        return s(v)[:19] or None
    def so(v):
        try: return float(v or 0)
        except (TypeError, ValueError): return 0.0
    n = 0
    for r in wb["BITRIX KỲ NÀY"].iter_rows(min_row=2, values_only=True):
        if not s(r[0]) or r[82] is not True:  # CE = thuoc ky
            continue
        ht = ngay(r[38])
        if not ht: continue
        la_b2b = 1 if s(r[6]) == "B2B" else 0
        xuat_hd = 0 if r[85] is True else 1  # CH = khong co hoa don do
        out.append("INSERT OR REPLACE INTO ca_dvbh (id, ky, id_ktv, ktv, khu_vuc, tinh, huyen, tiep_nhan, hoan_thanh, dt_sp, dt_lk, dt_dv, la_b2b, xuat_hd, mo_ta_loi, nhom_yeu_cau, loai_yeu_cau, nguon, dong_bo_luc) VALUES "
                   f"({q(r[0])}, '202611', {q(r[74])}, {q(r[33])}, {q(r[75])}, {q(r[9])}, {q(r[10])}, {q(ngay(r[12]))}, {q(ht)}, {q(so(r[68]))}, {q(so(r[69]))}, {q(so(r[70]))}, {la_b2b}, {xuat_hd}, "
                   f"{q(s(r[14])[:500])}, {q(s(r[19]))}, {q(s(r[20]))}, 'excel', '2026-12-14 00:00:00');")
        n += 1
    th = wb["TỔNG HỢP"]
    dc = {}
    for r in wb["BITRIX KỲ TRƯỚC"].iter_rows(min_row=2, values_only=True):
        v = so(r[87])  # CJ
        if v: dc[s(r[74])] = dc.get(s(r[74]), 0) + v
    for r in th.iter_rows(min_row=5, values_only=True):
        i = s(r[2])
        if not i: continue
        if so(r[6]): out.append(f"INSERT OR REPLACE INTO so_du_dau_ky (ky, id_ktv, so_tien, ghi_chu) VALUES ('202611', {q(i)}, {q(so(r[6]))}, 'Excel TONG HOP cot G');")
        if so(r[19]): out.append(f"INSERT INTO khoan_khac (loai, ky, id_ktv, so_tien, ghi_chu, tao_boi, tao_luc) VALUES ('tru_luong', '202611', {q(i)}, {q(so(r[19]))}, 'Excel TONG HOP cot T', 'script', '2026-12-14 00:00:00');")
        v = dc.get(i, 0) + so(r[16])  # truy thu ky truoc (CJ ky truoc) + truy thu rieng (Q)
        if abs(v) > 0.001: out.append(f"INSERT INTO khoan_khac (loai, ky, id_ktv, so_tien, ghi_chu, tao_boi, tao_luc) VALUES ('dieu_chinh', '202611', {q(i)}, {q(v)}, 'Truy thu ky truoc + truy thu rieng (Excel)', 'script', '2026-12-14 00:00:00');")
    p = os.path.join(seed, "thu_202611.sql")
    open(p, "w", encoding="utf-8").write("\n".join(out) + "\n")
    print(p, n, "ca;", len(out), "lenh")

def misa(file_misa, seed):
    """File So tien gui ngan hang MISA -> SQL tien_ve, CUNG quy tac route /api/import/misa: khoa (so_ct, dong), ky = thang ngay hach toan,
    thay toan bo phieu cua thang den ngay lon nhat cua file. Dung khi nap lich su ma khong qua giao dien."""
    import openpyxl
    rows = list(openpyxl.load_workbook(file_misa, read_only=True).worksheets[0].iter_rows(values_only=True))
    hi = next(i for i, r in enumerate(rows) if r and "Số chứng từ" in [str(x or "").strip() for x in r])
    hd = [str(x or "").strip() for x in rows[hi]]
    cot = {"Ngày hạch toán": "ngay_ht", "Ngày chứng từ": "ngay_ct", "Số chứng từ": "so_ct", "Diễn giải": "dien_giai", "TK đối ứng": "tk_doi_ung",
           "Thu": "so_tien", "Mã đối tượng": "ma_dt", "Tên đối tượng": "ten_dt", "Mã nhân viên": "ma_nv", "Tên nhân viên": "ten_nv",
           "Mục thu/chi": "muc", "Tên mục thu/chi": "ten_muc"}
    def ngay(v):
        if isinstance(v, datetime.datetime): return v.strftime("%Y-%m-%d")
        s = str(v or "").strip()
        if len(s) >= 10 and s[4] == "-": return s[:10]
        if "/" in s:
            d, m, y = s.split()[0].split("/"); return f"{y}-{m.zfill(2)}-{d.zfill(2)}"
        return None
    chu = lambda v: None if v is None or str(v).strip() == "" else (str(int(v)) if isinstance(v, float) and v.is_integer() else str(v))
    lan, ds = {}, []
    for r in rows[hi + 1:]:
        o = {cot[h]: v for h, v in zip(hd, r) if h in cot}
        so_ct = str(o.get("so_ct") or "").strip(); ht = ngay(o.get("ngay_ht"))
        if not so_ct or not ht: continue
        lan[so_ct] = lan.get(so_ct, 0) + 1
        o.update(so_ct=so_ct, dong=lan[so_ct], ngay_ht=ht, ngay_ct=ngay(o.get("ngay_ct")), ky=ht[:4] + ht[5:7])
        try: o["so_tien"] = float(str(o.get("so_tien") or 0).replace(",", ""))
        except ValueError: o["so_tien"] = 0.0
        ds.append(o)
    out = []
    for k in sorted({x["ky"] for x in ds}):
        mx = max(x["ngay_ht"] for x in ds if x["ky"] == k)
        out.append(f"DELETE FROM tien_ve WHERE ky = '{k}' AND ngay_ht <= '{mx}';")
    for x in ds:
        out.append("INSERT OR REPLACE INTO tien_ve (so_ct, dong, ky, ngay_ht, ngay_ct, dien_giai, tk_doi_ung, so_tien, ma_dt, ten_dt, ma_nv, ten_nv, muc, ten_muc) VALUES "
                   f"({q(x['so_ct'])}, {x['dong']}, {q(x['ky'])}, {q(x['ngay_ht'])}, {q(x['ngay_ct'])}, {q(x.get('dien_giai'))}, {q(chu(x.get('tk_doi_ung')))}, {q(x['so_tien'])}, "
                   f"{q(chu(x.get('ma_dt')))}, {q(x.get('ten_dt'))}, {q(chu(x.get('ma_nv')))}, {q(x.get('ten_nv'))}, {q(chu(x.get('muc')))}, {q(x.get('ten_muc'))});")
    p = os.path.join(seed, "misa.sql")
    open(p, "w", encoding="utf-8").write("\n".join(out) + "\n")
    print(p, len(ds), "dong phieu")

if __name__ == "__main__":
    if sys.argv[1] == "danh-muc": danh_muc(sys.argv[2])
    elif sys.argv[1] == "thu-202611": thu_202611(sys.argv[2], sys.argv[3])
    elif sys.argv[1] == "misa": misa(sys.argv[2], sys.argv[3])

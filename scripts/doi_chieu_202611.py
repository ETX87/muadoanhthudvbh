"""Doi chieu app (local) voi Excel chot T11.
Chay: PYTHONIOENCODING=utf-8 python scripts/doi_chieu_202611.py <file MISA .xlsx> <file BC mua LK .xlsx> [http://localhost:8787]
 1) dang nhap dev-login, 2) doc file MISA (tieu de dong 4) -> POST /api/import/misa, 3) GET /api/tong-hop?ky=202611,
 4) so tung KTV voi Excel TONG HOP: S (da mua), R (tong can mua), T (tru luong), V (no chot), U (can dat).
"""
import sys, json, urllib.request, http.cookiejar, datetime
import openpyxl

misa, bclk = sys.argv[1], sys.argv[2]
base = sys.argv[3] if len(sys.argv) > 3 else "http://localhost:8787"
cj = http.cookiejar.CookieJar()
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
op.open(base + "/api/auth/dev-login?ve=/api/auth/me").read()

def goi(path, body=None):
    req = urllib.request.Request(base + path, data=None if body is None else json.dumps(body, default=str).encode(), method="POST" if body is not None else "GET",
                                 headers={"Content-Type": "application/json"})
    with op.open(req, timeout=300) as r:
        return json.loads(r.read())

# --- doc file MISA giong trinh duyet: tim dong tieu de co "Số chứng từ"
ws = openpyxl.load_workbook(misa, read_only=True).worksheets[0]
rows = list(ws.iter_rows(values_only=True))
hi = next(i for i, r in enumerate(rows) if r and "Số chứng từ" in [str(x or "").strip() for x in r])
hd = [str(x or "").strip() for x in rows[hi]]
cot = {"Ngày hạch toán": "ngay_ht", "Ngày chứng từ": "ngay_ct", "Số chứng từ": "so_ct", "Diễn giải": "dien_giai", "TK đối ứng": "tk_doi_ung",
       "Thu": "so_tien", "Mã đối tượng": "ma_dt", "Tên đối tượng": "ten_dt", "Mã nhân viên": "ma_nv", "Tên nhân viên": "ten_nv",
       "Mục thu/chi": "muc", "Tên mục thu/chi": "ten_muc"}
ds = []
for r in rows[hi + 1:]:
    o = {cot[h]: (v.strftime("%Y-%m-%d") if isinstance(v, datetime.datetime) else v) for h, v in zip(hd, r) if h in cot}
    if o.get("so_ct"): ds.append(o)
print("Import MISA:", goi("/api/import/misa", {"rows": ds, "ten_file": "So_tien_gui_ngan_hang 261130.xlsx", "ly_do": "doi chieu voi Excel T11"}))

th = goi("/api/tong-hop?ky=202611")
app = {d["id_ktv"]: d for d in th["ktv"]}
wb = openpyxl.load_workbook(bclk, read_only=True, data_only=True)
lech = []; tong = {"S": [0, 0], "R": [0, 0], "V": [0, 0], "U": [0, 0]}
for r in wb["TỔNG HỢP"].iter_rows(min_row=5, values_only=True):
    i = str(r[2] or "").strip()
    if not i: continue
    a = app.get(i, {})
    on = r[22] == "ON"
    ex = {"S": r[18] or 0, "R": r[17] or 0, "V": r[21] or 0, "U": r[20] or 0}
    ap = {"S": a.get("da_mua", 0), "R": a.get("tong_can_mua", 0), "V": a.get("no_chot", 0), "U": a.get("can_dat", 0)}
    for k in tong:
        if k == "U" or k == "V":
            if not on: continue
        tong[k][0] += ex[k]; tong[k][1] += ap[k]
    for k in ex:
        if abs(ex[k] - ap[k]) > 1: lech.append((i, k, round(ex[k]), round(ap[k])))
print("Tong (Excel | App):")
for k, (e, a) in tong.items(): print(f"  {k}: {e:,.0f} | {a:,.0f} | lech {a - e:,.0f}")
print("So dong lech > 1d:", len(lech))
for x in lech[:40]: print("  ", x)
print("Dem ca:", th["dem_ca"]); print("Tien ve:", th["dem_tien_ve"])

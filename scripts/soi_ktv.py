import sys, openpyxl
bclk = sys.argv[1]; ids = sys.argv[2:]
wb = openpyxl.load_workbook(bclk, read_only=True, data_only=True)
for name, cols in (("BITRIX KỲ NÀY", None), ("BITRIX KỲ TRƯỚC", None)):
    for r in wb[name].iter_rows(min_row=2, values_only=True):
        if str(r[74] or "").strip() in ids:
            print(name, r[0], "ktv=", r[74], "tinh=", r[9], r[10], "BR=", r[69], "CE=", r[82], "CF=", r[83], "CG=", r[84], "CH=", r[85], "CI=", r[86], "CJ=", r[87], "CK=", r[88])
for r in wb["TỔNG HỢP"].iter_rows(min_row=5, values_only=True):
    if str(r[2] or "").strip() in ids: print("TONG HOP", r[1:23])

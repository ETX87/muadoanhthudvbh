# Spec BRD "Cổng KTV" (TDH-059) — dựng: python ~/.claude/mau-BRD/dung_brd.py thiet-ke/cong-ktv.spec.py thiet-ke/cong-ktv.html
# Bản 11 (30/12/2026): chủ hệ thống thêm vai trò — GS (như KTV nhưng toàn bộ KTV khu vực), Chỉ xem, KTV (đơn + tiền về của mình, báo tiền về sai / thiếu / thừa,
#   báo sai DT), Kế toán (xem tổng + sửa tiền về); mọi chỉnh sửa đều lưu log. 4 câu còn cần chốt. Bản 10: thiet-ke/cong-ktv-v10.html.
# Bản 10 (26/12/2026): chủ hệ thống "Đồng ý cả 4" — chốt hạn phản ánh B, GS thẩm định / Quản trị duyệt, ngưỡng GĐ 20 triệu / đợt, gom 16:00 thứ Sáu + ngày 25.
#   Đã chốt đủ, chờ mã MAY + khoá Cổng nhiệm vụ EO. Bản 9: thiet-ke/cong-ktv-v9.html.
# Bản 9 (26/12/2026): chủ hệ thống chốt "EO sẽ chỉ tổng hợp 1 lượt và xin 1 lần cho nhiều đơn chứ không gửi lẻ tẻ" — thẩm định gom 1 việc / người,
#   duyệt theo ĐỢT (1 tờ trình nhiều phiếu = 1 việc EO). Bản 8: thiet-ke/cong-ktv-v8.html.
# Bản 8 (26/12/2026): Giám đốc trả về — làm rõ (1) khi nào KTV được phản ánh DT, (2) luồng duyệt sửa DT đều chảy qua App Nhiệm vụ eOffice (EO),
#   lưu vết song song log app chủ. Thêm bước 5 "Duyệt sửa DT trên EO", 2 mục thêm, 3 câu còn cần chốt. Bản 7: thiet-ke/cong-ktv-v7.html.
# Bản 7 (24/12/2026): chốt hạn trả lời phản ánh = 2 ngày làm việc — đã chốt đủ, chờ mã MAY để triển khai. Bản 6: thiet-ke/cong-ktv-v6.html.
# Bản 6 (24/12/2026): chốt "Ca không phải của tôi" = B (báo DVBH đổi KTV phụ trách). Còn 1 câu: hạn trả lời. Bản 5: thiet-ke/cong-ktv-v5.html.
# Bản 5 (24/12/2026): chốt thêm — mọi KTV đều vào (không có ca ⇒ "Bạn không có ca nào"), đăng nhập dùng chung OAuth Google của app Linh kiện.
#   Còn 2 câu: ca không phải của tôi, hạn trả lời. Bản 4: thiet-ke/cong-ktv-v4.html.
# Bản 4 (24/12/2026): chủ hệ thống chốt câu 1–4 (tự duyệt theo ETX nhân sự, xem kỳ đang mở, kỳ chốt điều chỉnh ở kỳ mở, mail có đường dẫn riêng);
#   còn 3 câu: ai được vào, ca không phải của tôi, hạn trả lời. Bản 3: thiet-ke/cong-ktv-v3.html.
# Bản 3 (24/12/2026): sửa số liệu theo D1 thật, mock đúng khung app (menu Số liệu · Nhập liệu · Danh mục, mã ca SC…, phiếu NTTK…),
# đủ màn hình máy tính + điện thoại từng bước, thêm bảng xử lý theo loại phản ánh, câu chốt 6 – 7. Bản 2: thiet-ke/cong-ktv-v2.html.
KPI = lambda cells: ('<div class="kv4" style="display:grid;grid-template-columns:repeat(4,1fr)">'
                     + "".join(f"<div><small>{a}</small><b>{b}</b></div>" for a, b in cells) + "</div>")
KPI_KTV = KPI([("Còn thiếu kỳ trước", "1.250.000"), ("Phải mua theo ca", "3.108.000"), ("Đã mua", "2.000.000"), ("Cần đặt hàng", "2.358.000")])
ON = ' class="on"'

# ---- khung app văn phòng (menu thật: Số liệu · Nhập liệu · Danh mục + mục mới Phản hồi KTV)
RAIL = lambda on: ('<div class="rail"><div class="lg"></div>' + "".join(
    f'<div class="it{" on" if x == on else ""}">{x}</div>' for x in ["Số liệu", "Nhập liệu", "Danh mục", "Phản hồi KTV"]) + '</div>')
# ---- khung cổng KTV trên máy tính: 1 mục thanh trái, 4 mục menu phụ
RAIL_KTV = '<div class="rail"><div class="lg"></div><div class="it on">Cổng KTV</div></div>'
MENU_KTV = lambda on: ('<div class="menu2"><h4>Cổng KTV</h4><div class="mo-ta">KTV Hà Tĩnh 01 · hatinh01.mb</div>' + "".join(
    f'<div class="m sub{" on" if x == on else ""}">{x}{n}</div>' for x, n in
    [("Của tôi", ""), ("Ca", ' <span class="n">23</span>'), ("Phiếu thu", ' <span class="n">2</span>'), ("Phản ánh", ' <span class="n">1</span>')]) + '</div>')
FT_KTV = lambda on: '<div class="ft">' + "".join(f'<span{ON if x == on else ""}>{x}</span>' for x in ["Của tôi", "Ca", "Phiếu thu", "Phản ánh"]) + '</div>'

# Bước 1
MK_LOGIN = ('<div class="mk" style="grid-template-columns:1fr"><div class="main" style="display:flex;align-items:center;justify-content:center;min-height:220px">'
            '<div class="pop" style="max-width:340px;width:100%"><div class="ph"><b>Mua doanh thu DVBH</b></div><div class="pb">'
            '<p class="lu">Tiền mua linh kiện theo doanh thu DVBH</p><div class="in">Đăng nhập bằng Google — dùng chung đăng nhập app Linh kiện (cùng Gmail, cùng màn đồng ý)</div>'
            '<p class="lu">Gmail khớp danh bạ + mã KTV đang làm ⇒ vào thẳng <b>Của tôi</b>.</p></div>'
            '<div class="pf"><span></span><span class="btn p">Đăng nhập bằng Google</span></div></div></div></div>')
MB_CHO = ('<div class="mb"><div class="top"><span>Mua doanh thu DVBH</span><span></span></div><div style="padding:12px">'
          '<div class="dg"><span><b>Tài khoản đang chờ duyệt</b><br><small>Gmail chưa khớp danh bạ KTV bên app Linh kiện</small></span><span class="st toi">Chờ duyệt</span></div>'
          '<div class="log">Nhờ văn phòng gán mã KTV, hoặc cập nhật Gmail bên app Linh kiện rồi đăng nhập lại.</div></div>'
          '<div class="ft"><span class="on">Đăng nhập</span></div></div>')

# Bước 2
CA_ROWS = ('<tr><td>SC2612100457</td><td>10/12</td><td>Hà Tĩnh · Kỳ Anh</td><td class="r">2.400.000</td><td class="r">1.332.000</td><td><span class="st toi">Phải mua</span></td></tr>'
           '<tr><td>SC2612120981</td><td>12/12</td><td>Nghệ An · Vinh</td><td class="r">850.000</td><td class="r">0</td><td><span class="st chua">Có hoá đơn</span></td></tr>'
           '<tr><td>SC2612150213</td><td>15/12</td><td>Hà Tĩnh · Hồng Lĩnh</td><td class="r">1.200.000</td><td class="r">666.000</td><td><span class="st toi">Phải mua</span></td></tr>')
MK_KTV = ('<div class="mk">' + RAIL_KTV + MENU_KTV("Của tôi") + '<div class="main">'
          '<div class="hdr"><h2>Của tôi · kỳ 12/2026 <span class="st dang">tạm tính đến 24/12</span></h2><div><span class="chip">Kỳ 12/2026 ▾</span><span class="btn">Excel</span></div></div>'
          + KPI_KTV + '<table class="lon"><tr><th>Mã ca</th><th>Hoàn thành</th><th>Tỉnh · huyện</th><th class="r">DT linh kiện</th><th class="r">Phải mua</th><th>Lý do</th></tr>'
          + CA_ROWS + '</table><div class="bar"><span>23 ca · bấm 1 ca để xem chi tiết / báo sai</span><span></span></div></div></div>')
MB_KTV = ('<div class="mb"><div class="top"><span>Kỳ 12/2026 · tạm tính</span><span class="chip">Kỳ ▾</span></div><div style="padding:8px">' + KPI_KTV
          + '<div class="dg"><span><b>Ca SC2612100457</b> · Hà Tĩnh<br><small>DT LK 2.400.000 · phải mua 1.332.000</small></span><span class="st toi">Phải mua</span></div>'
          '<div class="dg"><span><b>Ca SC2612120981</b> · Nghệ An<br><small>Có hoá đơn</small></span><span class="st chua">Không phải mua</span></div>'
          '<div class="dg"><span><b>Phiếu thu NTTK135673/26BN</b><br><small>15/12 · tính là đã mua</small></span><span class="st da">2.000.000</span></div></div>'
          + FT_KTV("Của tôi") + '</div>')

MB_TRONG = ('<div class="mb"><div class="top"><span>Kỳ 12/2026 · tạm tính</span><span class="chip">Kỳ ▾</span></div>'
            '<div style="padding:28px 12px;text-align:center"><b>Bạn không có ca nào</b><br><small>trong kỳ 12/2026 · đổi kỳ ở góc trên, hoặc gửi phản ánh chung ở mục Phản ánh</small></div>'
            + FT_KTV("Của tôi") + '</div>')

# Bước 3
MK_PA = ('<div class="fs"><div class="pop"><div class="ph"><b>Báo sai ca SC2612100457</b><span class="tom"><span>Hà Tĩnh · Kỳ Anh</span><span>hoàn thành 10/12</span></span><span>×</span></div>'
         '<div class="pb">' + KPI([("DT linh kiện (DVBH)", "2.400.000"), ("Phải mua đang tính", "1.332.000"), ("Lý do", "Phải mua"), ("Kỳ", "12/2026 · đang mở")])
         + '<label>Loại</label><div><span class="chip on">Sai doanh thu</span><span class="chip">Ca không phải của tôi</span><span class="chip">Ca có hoá đơn</span>'
         '<span class="chip">Ca B2B</span><span class="chip">Khác</span></div>'
         '<label>DT linh kiện đúng</label><div class="in">1.200.000</div><label>Ghi chú</label><div class="in ta">Thay 1 bo mạch, không thay quạt</div>'
         '<label>Ảnh / tệp</label><div class="in">＋ 1 ảnh phiếu sửa chữa</div></div>'
         '<div class="pf"><span class="btn">Huỷ</span><span class="btn p">Gửi phản ánh</span></div></div></div>')
MB_PA = ('<div class="mb"><div class="top"><span>‹ Ca SC2612100457</span><span>⋯</span></div><div style="background:#8e8e93"><div class="sheet2">'
         '<div class="ph"><b>Báo sai ca này</b><span>×</span></div><div class="pb">'
         '<div class="dg"><span>Loại</span><span class="chip on">Sai doanh thu ▾</span></div>'
         '<div class="dg"><span>DT linh kiện đúng</span><span><b>1.200.000</b></span></div>'
         '<div class="dg"><span>Ghi chú</span><span><small>Thay 1 bo mạch, không thay quạt</small></span></div>'
         '<div class="dg"><span>Ảnh / tệp</span><span><small>＋ 1 ảnh phiếu sửa chữa</small></span></div></div>'
         '<div class="pf"><span class="btn">Huỷ</span><span class="btn p">Gửi phản ánh</span></div></div></div>' + FT_KTV("Ca") + '</div>')

# Bước 4
VP = ('<div class="mk">' + RAIL("Phản hồi KTV") + '<div class="menu2"><h4>Phản hồi KTV</h4><div class="mo-ta">Phản ánh KTV gửi từ app</div><div class="nh">Trạng thái</div>'
      '<div class="m sub on">P1 Mới <span class="n">6</span></div><div class="m sub">P2 Đang xử lý <span class="n">3</span></div><div class="m sub">P3 Đã xử lý <span class="n">21</span></div>'
      '<div class="m sub">P4 Từ chối <span class="n">2</span></div></div><div class="main">'
      '<div class="hdr"><h2>Phản hồi KTV · kỳ 12/2026</h2><div><span class="chip on">Trạng thái: P1 Mới ×</span><span class="chip">KTV ▾</span><span class="chip">Loại ▾</span><span class="btn">Excel</span></div></div>'
      '<table class="lon"><tr><th></th><th>Gửi lúc</th><th>KTV</th><th>Ca</th><th>Loại</th><th class="r">Số KTV báo</th><th>Hạn</th><th>Trạng thái</th></tr>'
      '<tr><td>☑</td><td>22/12 08:41</td><td>KTV Hà Tĩnh 01</td><td>SC2612100457</td><td>Sai doanh thu</td><td class="r">1.200.000</td><td>24/12</td><td><span class="st toi">P1 Mới</span></td></tr>'
      '<tr><td>☑</td><td>21/12 17:05</td><td>KTV Nghệ An 03</td><td>—</td><td>Thiếu phiếu thu tiền về</td><td class="r">500.000</td><td>23/12</td><td><span class="st qua">Quá hạn</span></td></tr>'
      '<tr><td>☐</td><td>21/12 10:12</td><td>CTV 24h Vinh</td><td>SC2612030112</td><td>Ca B2B</td><td class="r">—</td><td>23/12</td><td><span class="st qua">Quá hạn</span></td></tr></table>'
      '<div class="bar"><span><span class="bt">Đã chọn 2</span> &nbsp;Bấm dòng để mở chi tiết</span><span class="btn p">Tiếp nhận đã tick</span></div></div></div>')
POP_XL = ('<div class="fs"><div class="pop"><div class="ph"><b>Phản ánh · Ca SC2612100457 · Sai doanh thu</b><span class="tom"><span>KTV Hà Tĩnh 01</span><span>kỳ 12/2026 (đang mở)</span></span><span>×</span></div>'
          '<div class="pb"><div class="tl" style="display:flex;gap:6px;margin-bottom:8px"><span class="st da">✓ Gửi 22/12 08:41</span><span class="st da">✓ Tiếp nhận 22/12 09:10</span>'
          '<span class="st toi">● Xử lý</span><span class="st chua">Trả lời</span></div>'
          + KPI([("DT LK trong app", "2.400.000"), ("KTV báo đúng", "1.200.000"), ("Phải mua đang tính", "1.332.000"), ("Nếu sửa ⇒ phải mua", "666.000")])
          + '<div class="log">KTV: “Thay 1 bo mạch, không thay quạt” · 1 ảnh phiếu sửa chữa</div><label>Trả lời KTV</label>'
          '<div class="in ta">Đã sửa DT linh kiện ca này theo phiếu sửa chữa, tiền phải mua giảm 666.000.</div><p class="lu">▾ Xem chi tiết (nhật ký từng bước)</p></div>'
          '<div class="pf"><span><span class="btn">Đóng</span> <span class="btn">Từ chối…</span></span><span><span class="btn">Sửa DT ca này</span> <span class="btn">＋ Khoản điều chỉnh</span> '
          '<span class="btn p">Trả lời KTV &amp; đóng</span></span></div></div></div>')
MB_VP = ('<div class="mb"><div class="top"><span>Phản hồi KTV · P1 Mới</span><span class="chip on">KTV ▾</span></div><div style="padding:8px">'
         '<div class="dg"><span><b>KTV Hà Tĩnh 01</b> · Sai doanh thu<br><small>SC2612100457 · báo 1.200.000 · 22/12 08:41</small></span><span class="st toi">Mới</span></div>'
         '<div class="dg"><span><b>KTV Nghệ An 03</b> · Thiếu phiếu thu<br><small>báo 500.000 · 21/12 17:05</small></span><span class="st qua">Quá hạn</span></div>'
         '<div class="dg"><span><b>CTV 24h Vinh</b> · Ca B2B<br><small>SC2612030112 · 21/12 10:12</small></span><span class="st qua">Quá hạn</span></div></div>'
         '<div class="ft"><span>Số liệu</span><span>Nhập liệu</span><span>Danh mục</span><span class="on">Phản hồi</span></div></div>')

# Bước 5
MK_TL = ('<div class="mk">' + RAIL_KTV + MENU_KTV("Phản ánh") + '<div class="main">'
         '<div class="hdr"><h2>Phản ánh của tôi</h2><div><span class="chip">Trạng thái ▾</span><span class="chip">Kỳ ▾</span></div></div>'
         '<table class="lon"><tr><th>Gửi lúc</th><th>Ca</th><th>Loại</th><th>Trạng thái</th><th>Văn phòng trả lời</th></tr>'
         '<tr><td>22/12 08:41</td><td>SC2612100457</td><td>Sai doanh thu</td><td><span class="st da">P3 Đã xử lý</span></td><td>Đã sửa DT linh kiện theo phiếu sửa chữa, phải mua giảm 666.000.</td></tr>'
         '<tr><td>18/12 14:20</td><td>SC2612050077</td><td>Ca có hoá đơn</td><td><span class="st chua">P4 Từ chối</span></td><td>Không có đơn hoá đơn của ca này trên DVBH.</td></tr></table>'
         '<div class="bar"><span>Cần đặt hàng kỳ 12 (tạm tính): <b>1.692.000</b> — đã trừ phần văn phòng sửa</span><span class="btn">＋ Phản ánh chung</span></div></div></div>')
MB_TL = ('<div class="mb"><div class="top"><span>‹ Phản ánh</span><span></span></div><div style="padding:8px">'
         '<div class="dg"><span><b>SC2612100457</b> · Sai doanh thu<br><small>Gửi 22/12 08:41 · xử lý 22/12 10:05</small></span><span class="st da">Đã xử lý</span></div>'
         '<div class="log">Văn phòng: “Đã sửa DT linh kiện theo phiếu sửa chữa, phải mua giảm 666.000.”</div>'
         '<div class="dg"><span>Cần đặt hàng (tạm tính)</span><span><b>1.692.000</b></span></div></div>' + FT_KTV("Phản ánh") + '</div>')

# Bước 5 — App Nhiệm vụ eOffice (EO), tab Liên kết, khối "Mua doanh thu DVBH"
MK_EO = ('<div class="mk" style="grid-template-columns:1fr"><div class="main">'
         '<div class="hdr"><h2>App Nhiệm vụ · Liên kết · Mua doanh thu DVBH <span class="st toi">1</span></h2><div><span class="chip">eOffice</span></div></div>'
         '<table class="lon"><tr><th>Việc</th><th>Loại</th><th>Hạn</th><th></th></tr>'
         '<tr><td><b>Đợt duyệt sửa DT ĐD-2612-03</b> · 14 phiếu (9 phản ánh KTV + 5 văn phòng sửa) · tiền phải mua đổi −2.104.500 / +3.881.000</td><td>Duyệt đợt</td><td>30/12</td><td><span class="btn p">Mở</span></td></tr></table>'
         '<div class="bar"><span>Mỗi đợt chỉ 1 dòng · bấm Mở ⇒ app mở đúng tờ trình đợt, duyệt cả đợt (bỏ tick dòng nào không duyệt) ⇒ dòng tự biến mất</span><span></span></div></div></div>')
MK_DUYET = ('<div class="fs"><div class="pop"><div class="ph"><b>Tờ trình đợt ĐD-2612-03 · duyệt sửa doanh thu</b><span class="tom"><span>14 phiếu</span><span>lập 29/12 16:00</span></span><span>×</span></div>'
            '<div class="pb"><div class="tl" style="display:flex;gap:6px;margin-bottom:8px"><span class="st da">✓ Gom đợt 29/12</span><span class="st toi">● Duyệt đợt</span><span class="st chua">Ghi DVBH</span><span class="st chua">Trả lời KTV</span></div>'
            + KPI([("Số phiếu", "14"), ("Phải mua giảm", "−2.104.500"), ("Phải mua tăng", "+3.881.000"), ("Đã bỏ tick", "1")])
            + '<table class="lon"><tr><th>☑</th><th>Phiếu</th><th>Ca · KTV</th><th class="r">DT LK cũ ⇒ mới</th><th class="r">Phải mua đổi</th><th>Thẩm định</th></tr>'
            '<tr><td>☑</td><td>PA-12</td><td>SC2612100457 · KTV Hà Tĩnh 01</td><td class="r">2.400.000 ⇒ 1.200.000</td><td class="r">−666.000</td><td>GS MB2 · đúng</td></tr>'
            '<tr><td>☑</td><td>SDT-31</td><td>SC2612220096 · CTV Cà Mau</td><td class="r">0 ⇒ 1.510.000</td><td class="r">+838.050</td><td>Văn phòng sửa</td></tr>'
            '<tr><td>☐</td><td>PA-15</td><td>SC2612140088 · KTV Nghệ An 03</td><td class="r">1.800.000 ⇒ 900.000</td><td class="r">−499.500</td><td>GS MB2 · đúng</td></tr></table>'
            '<p class="lu">▾ Xem chi tiết (nhật ký app · việc EO · log DVBH từng phiếu)</p></div>'
            '<div class="pf"><span><span class="btn">Đóng</span> <span class="btn">Trả về dòng đã bỏ tick</span></span>'
            '<span class="btn p">Duyệt 13 phiếu đã tick ⇒ ghi DVBH</span></div></div></div>')

BRD = {
    "ten": "Cổng KTV — tự xem số liệu tiền linh kiện & phản ánh từng ca",
    "ban": 11, "ngay": "30/12/2026", "lan": "đầy đủ", "ma_may": "TDH-059", "thay": "Thay bản 10", "trang_thai": "Thêm vai trò GS · Kế toán · KTV báo tiền về · log mọi thay đổi · chờ chốt 4 câu",
    "phu": "App Mua doanh thu DVBH. Mỗi bước: thẻ đầu (ai · ở đâu · khi nào · trạng thái · app ghi), thao tác theo thứ tự, màn hình máy tính và điện thoại. "
           "Mã ca, tên KTV, số tiền trong màn hình là minh hoạ kỳ 12/2026; số ở Hiện trạng là số thật lấy từ D1 ngày 24/12/2026.",
    "hien_trang": [
        "App đã gửi mail thật cho KTV / CTV / Trạm: <b>88 mail “Nhắc cần đặt hàng”</b> (kỳ 12 đang mở) + 1 thư thử. <b>Chưa gửi mail “Báo cáo kỳ”</b> nào; "
        "kỳ 11/2026 đã chốt cho 373 KTV, 47 KTV còn cần đặt hàng.",
        "KTV <b>không tự tra được</b> ca nào bị tính tiền phải mua, phiếu thu nào đã được tính là đã mua ⇒ hỏi lại văn phòng nhiều lần.",
        "KTV phản hồi rải rác qua trả lời mail, Zalo, điện thoại ⇒ khó tổng hợp, dễ sót, không biết phản ánh nào đã xử lý, không có bằng chứng.",
        "Danh bạ KTV đồng bộ từ app Linh kiện: 1.365 KTV, 1.299 có Gmail (không trùng), <b>1.160 đang làm + có Gmail</b>; trong đó <b>255 người thuộc nhóm phải mua</b> "
        "(Tỉnh MN, Tỉnh MB, BH HCM, BH HN, CTV 24h) và không nằm trong danh sách Bỏ qua.",
        "Kỳ 12 có 202 KTV có ca, <b>10 KTV chưa có Gmail</b> trong danh bạ ⇒ chưa tự đăng nhập được (văn phòng gán tay hoặc bổ sung Gmail bên app Linh kiện).",
        "<b>Sửa doanh thu hiện nay không có bước duyệt</b>: Nhập liệu / Quản trị sửa ở màn Ca DT có vấn đề là app tính ngay, bấm Gửi DVBH là DVBH ghi luôn "
        "(vd 25/12: 5 ca theo form fix dt + 7 ca văn phòng tự sửa). Việc chờ xử lý <b>không hiện ở App Nhiệm vụ EO</b> ⇒ người duyệt phải tự vào từng app, dễ quên.",
        "<b>Giám đốc trả về 26/12</b>: làm rõ (1) <b>khi nào KTV được khiếu nại doanh thu</b> (vd ca chưa xử lý tiền mua hàng, hoặc quá bao nhiêu ngày); "
        "(2) <b>luồng duyệt sửa doanh thu đều phải chảy qua EO</b> — gom thẩm định / phê duyệt về 1 chỗ, không quên việc, lưu toàn bộ thay đổi mạch lạc, song song với log của app chủ.",
    ],
    "khung_chung": "<b>Khung chung — 6 vai trò</b> (bảng “Vai trò &amp; phạm vi dữ liệu” bên dưới): <b>Quản trị · Nhập liệu · Chỉ xem</b> (đang có) + <b>Kế toán · GS · KTV</b> (mới). "
                   "<b>Mọi chỉnh sửa, thay đổi đều lưu log</b> (người, vai trò, lúc, số trước ⇒ sau, lý do) — kể cả đăng nhập lần đầu, đổi vai trò, sửa tiền về.<br>"
                   "<b>KTV</b> — chỉ thấy 4 mục của mình (<b>Của tôi · Ca · Phiếu thu · Phản ánh</b>), mọi màn khác của văn phòng bị chặn ở máy chủ. "
                   "Điện thoại là chính (thanh đáy 4 mục, tấm trượt), máy tính dùng khung 3 cột như hiện nay (thanh trái 1 mục <b>Cổng KTV</b>). "
                   "Văn phòng thêm 1 mục thanh trái <b>Phản hồi KTV</b> cạnh Số liệu · Nhập liệu · Danh mục.<br>"
                   "<b>Số liệu đọc lại đúng cách tính đang chạy</b> (phải mua · đã mua · nợ chốt · cần đặt); kỳ đang mở ghi rõ <b>“tạm tính đến hôm nay”</b>, kỳ đã chốt là số chính thức. "
                   "Kỳ đã chốt không sửa — phản ánh đúng thì điều chỉnh ở kỳ đang mở.<br>"
                   "Phản ánh có trạng thái <b>P1 Mới ⇒ P2 Đang thẩm định ⇒ P3 Chờ duyệt ⇒ P4 Đã xử lý</b> (hoặc <b>P5 Từ chối</b>, bắt buộc lý do); mọi bước ghi nhật ký (người, lúc, trước / sau).<br>"
                   "<b>Việc chờ người xử lý đẩy lên App Nhiệm vụ EO theo lượt gom, không gửi lẻ từng phiếu</b> (đã chốt): thẩm định = 1 dòng / người thẩm định (“Thẩm định N phản ánh”); "
                   "duyệt = <b>1 tờ trình đợt nhiều phiếu = 1 việc EO</b>; bấm dòng ở EO mở đúng danh sách / tờ trình trong app, xong tự biến mất. "
                   "<b>Sửa DT chỉ có hiệu lực sau khi đợt được duyệt</b> — app chỉ tính số mới và ghi sang DVBH ở bước duyệt. "
                   "Bảng nhiều dòng phân trang 50 / 100 / 200, điện thoại cuộn tự tải thêm.",
    "buoc": [
        {"so": 1, "ten": "KTV đăng nhập", "mo_ta": "Gmail khớp danh bạ ⇒ tự vào vai KTV",
         "ai": "<b>KTV / CTV / Trạm</b>", "o_dau_ngan": "nút trong mail · mở app", "han": "bất kỳ lúc nào",
         "o_dau": "Nút <kbd>Xem chi tiết &amp; phản ánh</kbd> trong mail · hoặc mở app ⇒ <kbd>Đăng nhập bằng Google</kbd>", "khi_nao": "Bấm đường dẫn riêng trong mail Nhắc đặt hàng / Báo cáo kỳ, hoặc bất kỳ lúc nào",
         "trang_thai": "Đã vào vai KTV", "app_ghi": "Liên kết tài khoản ↔ mã KTV · lúc đăng nhập",
         "thao_tac": ["Bấm nút trong mail (hoặc mở app) ⇒ <kbd>Đăng nhập bằng Google</kbd> bằng Gmail đang dùng ở app Linh kiện — <b>dùng chung OAuth Google của app Linh kiện</b> (đã chốt).",
                      "<b>Tự duyệt theo danh sách ETX nhân sự</b> (đã chốt, cùng cách app Linh kiện): nhân sự đang làm, chức danh KTV / CTV, có Gmail ⇒ app Linh kiện tự tạo mã KTV + gắn Gmail; "
                      "app này đọc danh bạ đó ⇒ Gmail khớp + mã đang làm ⇒ vào thẳng màn <b>Của tôi</b>, không chờ duyệt — <b>mọi KTV đều được vào</b> (đã chốt), không lọc theo nhóm phải mua.",
                      "Gmail chưa có trong danh bạ đã kéo ⇒ app hỏi lại app Linh kiện ngay lúc đăng nhập (người mới vào ETX không phải chờ lần đồng bộ sau). "
                      "Gmail đang có vai trò văn phòng (Giám sát, Kho, Kế toán…) không bị biến thành KTV — giống app Linh kiện.",
                      "Gmail không khớp (vd 10 KTV có ca kỳ 12 chưa có Gmail) ⇒ màn <b>Chờ duyệt</b>; Quản trị gán tay mã KTV ở Danh mục › Tài khoản & phân quyền.",
                      "Nghỉ việc trên ETX ⇒ app Linh kiện tự khoá ⇒ mất quyền ở lần đồng bộ danh bạ sau (ETX đồng bộ 0h thứ Hai + nút Đồng bộ ngay bên Linh kiện)."],
         "ghi_lai": ["Tài khoản ↔ mã KTV (tự động theo email danh bạ, hoặc Quản trị gán tay).",
                     "Log: “KTV Hà Tĩnh 01 đăng nhập lần đầu · tự gắn mã KTV hatinh01.mb theo danh sách ETX nhân sự (qua app Linh kiện)”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 1 — máy tính", "html": MK_LOGIN, "chu_thich": "Trang đăng nhập dùng chung OAuth Google của app Linh kiện: KTV thấy đúng màn đồng ý quen thuộc, Google nhớ sẵn tài khoản nên bấm 1 lần là vào."},
                      {"tieu_de": "Màn hình bước 1 — điện thoại (Gmail chưa khớp)", "html": MB_CHO, "chu_thich": "Gmail lạ ⇒ chờ duyệt, nói rõ cách xử lý."}]},
        {"so": 2, "ten": "KTV / GS xem số liệu", "mo_ta": "KTV: của mình · GS: mọi KTV khu vực",
         "ai": "<b>KTV</b> · <b>GS</b> (toàn bộ KTV khu vực phụ trách)", "o_dau_ngan": "Của tôi · Ca · Phiếu thu (GS thêm ô chọn KTV)", "han": "trong kỳ / sau chốt kỳ",
         "o_dau": "<b>Của tôi</b> (tổng quan kỳ) · <b>Ca</b> · <b>Phiếu thu</b>", "khi_nao": "Trước khi mua bù linh kiện; khi nhận mail nhắc",
         "trang_thai": "Đã xem", "app_ghi": "Không ghi dữ liệu (chỉ đọc)",
         "thao_tac": ["<b>GS</b> thấy cùng các màn nhưng có thêm <b>bảng tổng khu vực</b> (mỗi KTV 1 dòng: phải mua · đã mua · cần đặt · số phản ánh) và ô <b>chọn KTV</b> (chọn nhiều) để xem chi tiết từng người; "
                      "chỉ KTV thuộc khu vực GS phụ trách — chặn ở máy chủ.",
                      "<b>Của tôi:</b> còn thiếu kỳ trước · phải mua theo ca · điều chỉnh · đã mua · trừ lương · nợ chốt · cần đặt hàng; chọn được kỳ cũ.",
                      "<b>Ca:</b> mã ca, ngày hoàn thành, tỉnh / huyện, DT linh kiện, tiền phải mua, lý do không phải mua (B2B, có hoá đơn, vùng không cần mua…); "
                      "máy tính là bảng lọc / sắp xếp kiểu Excel, điện thoại là thẻ.",
                      "<b>Phiếu thu:</b> ngày, số chứng từ, số tiền được tính là đã mua.",
                      "Bấm 1 ca ⇒ chi tiết ca + nút <kbd>Báo sai ca này</kbd> (bước 3).",
                      "Tài khoản <b>không có ca nào</b> trong kỳ đang chọn (vd nhóm không phải mua) ⇒ màn trống + thông báo <b>“Bạn không có ca nào”</b>; vẫn đổi được kỳ, vẫn gửi được phản ánh chung."],
         "ghi_lai": ["Không thêm dữ liệu. Số kỳ đã chốt lấy đúng số đã chốt (khớp mail Báo cáo kỳ)."],
         "man_hinh": [{"tieu_de": "Màn hình bước 2 — máy tính", "html": MK_KTV,
                       "chu_thich": "Khung 3 cột: thanh trái 1 mục Cổng KTV, menu phụ 4 mục; 4 thẻ số + bảng ca kiểu Excel; kỳ đang mở ghi “tạm tính”."},
                      {"tieu_de": "Màn hình bước 2 — điện thoại", "html": MB_KTV,
                       "chu_thich": "4 thẻ số trên cùng, ca / phiếu thu dạng thẻ, thanh đáy 4 mục."},
                      {"tieu_de": "Màn hình bước 2 — điện thoại (không có ca)", "html": MB_TRONG,
                       "chu_thich": "Tài khoản không có ca trong kỳ: màn trống, thông báo “Bạn không có ca nào”."}]},
        {"so": 3, "ten": "KTV gửi phản ánh", "mo_ta": "báo sai trên đúng ca hoặc phản ánh chung",
         "ai": "<b>KTV</b> (GS gửi thay: chờ chốt câu 2)", "o_dau_ngan": "chi tiết ca · chi tiết phiếu thu · Phản ánh", "han": "kỳ đang mở + 5 ngày làm việc sau mail Báo cáo kỳ (đã chốt)",
         "o_dau": "Chi tiết ca › <kbd>Báo sai ca này</kbd> · <b>Phản ánh</b> › <kbd>＋ Phản ánh chung</kbd>", "khi_nao": "Thấy ca / số tiền sai",
         "trang_thai": "P1 Mới", "app_ghi": "Kỳ · mã KTV · mã ca (có thể trống) · loại · nội dung · số đúng · ảnh",
         "thao_tac": ["Theo ca: chọn loại <b>Sai doanh thu · Ca không phải của tôi · Ca có hoá đơn · Ca B2B · Khác</b>, nhập số đúng (nếu có), ghi chú, đính ảnh.",
                      "<b>Tiền về</b> (mới): trên 1 phiếu thu ⇒ <kbd>Báo sai phiếu này</kbd> loại <b>Tiền về sai</b> (sai số tiền / sai người) hoặc <b>Tiền về thừa</b> (phiếu không phải tiền mình mua); "
                      "ở mục Phản ánh ⇒ <b>Tiền về thiếu</b> (đã chuyển tiền mà chưa thấy phiếu: nhập ngày, số tiền, nội dung chuyển khoản, ảnh biên lai).",
                      "Chung: loại <b>Sai trừ lương · Khác</b>.",
                      "Nút <kbd>Báo sai ca này</kbd> <b>chỉ hiện khi ca còn trong hạn phản ánh</b> (mục “Khi nào KTV được phản ánh doanh thu”); hết hạn ⇒ nút mờ + ghi “Đã quá hạn phản ánh (… )”.",
                      "<kbd>Gửi phản ánh</kbd> ⇒ hiện ngay ở mục Phản ánh của KTV (P1 Mới) và ở menu Phản hồi KTV của văn phòng (số đỏ)."],
         "ghi_lai": ["Phản ánh mới (P1).", "Log: “KTV Hà Tĩnh 01 gửi · ca SC2612100457 · Sai doanh thu · số đúng 1.200.000”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 3 — máy tính", "html": MK_PA,
                       "chu_thich": "Popup Báo sai ca: số đang tính của ca ở trên, chọn loại, số đúng, ghi chú, ảnh."},
                      {"tieu_de": "Màn hình bước 3 — điện thoại", "html": MB_PA,
                       "chu_thich": "Tấm trượt Báo sai ca này: chọn loại, số đúng, ghi chú, ảnh."}]},
        {"so": 4, "ten": "Thẩm định phản ánh", "mo_ta": "kiểm đúng / sai, đề nghị số đúng — việc hiện ở EO",
         "ai": "<b>GS khu vực của KTV</b> (người thẩm định, đã chốt)", "o_dau_ngan": "EO ⇒ menu Phản hồi KTV", "han": "2 ngày làm việc (đã chốt)",
         "o_dau": "<b>App Nhiệm vụ EO</b> (việc “Thẩm định”) ⇒ bấm mở ⇒ menu <b>Phản hồi KTV</b> › popup chi tiết", "khi_nao": "KTV vừa gửi phản ánh",
         "trang_thai": "P2 Đang thẩm định ⇒ P3 Chờ duyệt", "app_ghi": "Kết luận thẩm định, số đề nghị, người, lúc · việc EO them / xong",
         "thao_tac": ["Không đẩy từng phản ánh: mỗi người thẩm định có <b>đúng 1 dòng</b> trên App Nhiệm vụ EO “<b>Thẩm định N phản ánh · Mua doanh thu DVBH</b>” (số N tự tăng / giảm, hạn = phản ánh cũ nhất, quá hạn chấm đỏ); "
                      "bấm dòng ⇒ mở danh sách phản ánh chờ thẩm định của người đó.",
                      "Bảng lọc chọn nhiều theo trạng thái, kỳ, KTV, loại; quá hạn tô đỏ; tick nhiều dòng ⇒ <kbd>Tiếp nhận đã tick</kbd>.",
                      "Mở 1 phản ánh ⇒ luồng ngang Gửi ⇒ Tiếp nhận ⇒ Xử lý ⇒ Trả lời + <kbd>▾ Xem chi tiết</kbd>; thấy số trong app cạnh số KTV báo và số phải mua nếu sửa.",
                      "Xử lý theo bảng “Xử lý theo loại phản ánh” bên dưới. Sai doanh thu ⇒ <kbd>Đề nghị sửa DT</kbd> <b>mở thẳng tấm sửa DT của đúng ca</b> (dùng chung tấm sửa của màn "
                      "Ca DT có vấn đề, kể cả ca không nằm trong danh sách “có vấn đề”) — <b>chỉ lưu đề nghị, chưa đổi số</b> ⇒ P3 Chờ duyệt (bước 5).",
                      "Ca thuộc kỳ đã chốt ⇒ đề nghị <kbd>＋ Khoản điều chỉnh</kbd> ở kỳ đang mở (điền sẵn KTV, số chênh × 55,5%, ghi chú “PA-… ca …”) — cũng chờ duyệt ở bước 5.",
                      "Thẩm định xong ⇒ phiếu vào hàng <b>Chờ gom đợt</b> (chưa gửi gì lên EO). Hết phản ánh chờ ⇒ dòng EO của người thẩm định tự biến mất. Không đúng ⇒ <kbd>Từ chối…</kbd> (lý do) ⇒ bỏ qua bước 5."],
         "ghi_lai": ["Log app: “GS MB2 thẩm định PA-12: đúng · đề nghị DT LK ca SC2612100457 2.400.000 ⇒ 1.200.000”.",
                     "EO: dòng “Thẩm định N phản ánh” của GS MB2 cập nhật số N (không tạo dòng mới cho từng phiếu)."],
         "man_hinh": [{"tieu_de": "Màn hình bước 4 — máy tính", "html": VP,
                       "chu_thich": "Văn phòng: bảng kiểu Excel lọc chọn nhiều, số mới trên menu, quá hạn tô đỏ; thanh đáy là thao tác hàng loạt."},
                      {"tieu_de": "Popup chi tiết phản ánh — máy tính", "html": POP_XL,
                       "chu_thich": "Luồng ngang 4 mốc, số trong app cạnh số KTV báo; thao tác chính ở chân popup."},
                      {"tieu_de": "Màn hình bước 4 — điện thoại", "html": MB_VP,
                       "chu_thich": "Văn phòng trên điện thoại: danh sách thẻ, bấm thẻ mở tấm trượt chi tiết (cùng thao tác như máy tính)."}]},
        {"so": 5, "ten": "Gom đợt & duyệt 1 lần trên App Nhiệm vụ EO", "mo_ta": "nhiều phiếu = 1 tờ trình = 1 việc EO",
         "ai": "<b>Nhập liệu</b> gom đợt · <b>Quản trị app</b> (người duyệt, đã chốt)", "o_dau_ngan": "Phản hồi KTV › Gom đợt ⇒ EO ⇒ tờ trình", "han": "2 ngày làm việc từ lúc trình",
         "o_dau": "Nhập liệu: <b>Phản hồi KTV</b> › <kbd>Gom đợt trình duyệt</kbd> · Người duyệt: <b>App Nhiệm vụ EO</b> › tab Liên kết › khối <b>Mua doanh thu DVBH</b> ⇒ tờ trình đợt", "khi_nao": "Có phiếu Chờ gom đợt (tự gom 16:00 thứ Sáu + ngày 25, đã chốt)",
         "trang_thai": "P4 Đã duyệt (hoặc trả về / từ chối)", "app_ghi": "Mã đợt, danh sách phiếu, người gom / duyệt, lúc · kết quả ghi DVBH từng phiếu · việc EO xong",
         "thao_tac": ["Nhập liệu bấm <kbd>Gom đợt trình duyệt</kbd> ⇒ app gom <b>mọi phiếu Chờ gom đợt</b> (phản ánh KTV đã thẩm định + văn phòng tự sửa ở Ca DT có vấn đề) thành <b>1 tờ trình đợt ĐD-…</b> ⇒ "
                      "đẩy <b>đúng 1 việc</b> “Đợt duyệt sửa DT ĐD-… · N phiếu · tiền phải mua đổi …” lên EO người duyệt. Phiếu thẩm định sau giờ gom chờ đợt sau.",
                      "Người duyệt mở việc ở EO ⇒ app mở tờ trình: luồng ngang Gom đợt ⇒ <b>Duyệt đợt</b> ⇒ Ghi DVBH ⇒ Trả lời KTV; bảng các phiếu (DT cũ ⇒ mới, tiền phải mua đổi, kết luận thẩm định), tổng tăng / giảm.",
                      "Mặc định tick tất cả; bỏ tick dòng chưa đồng ý ⇒ <kbd>Duyệt N phiếu đã tick ⇒ ghi DVBH</kbd>: app <b>mới bắt đầu tính theo số mới</b> và gửi cả đợt sang DVBH qua cổng Gửi DS sửa DT đang chạy "
                      "(DVBH tự ghi log từng ca, nguồn “App Mua LK”, giữ số CRM gốc); khoản điều chỉnh (kỳ đã chốt) tạo ở bước này. Dòng bỏ tick ⇒ <kbd>Trả về</kbd> (lý do) ⇒ về hàng chờ thẩm định / đợt sau.",
                      "Từ chối cả đợt / từng dòng (bắt buộc lý do) ⇒ P5, KTV thấy lý do. Gửi DVBH lỗi ⇒ app báo rõ lý do (v0.015), phiếu giữ “Đã duyệt · chưa ghi DVBH”, gửi lại được.",
                      "Đợt có tổng tiền phải mua đổi vượt <b>20.000.000đ</b> (tổng trị tuyệt đối tiền phải mua đổi, đã chốt) ⇒ sau khi người duyệt bấm, thêm <b>1 việc</b> cho Giám đốc trên EO cho cả đợt (không phải từng phiếu)."],
         "ghi_lai": ["Log app: “Nhập liệu A gom đợt ĐD-2612-03 · 14 phiếu” · “Quản trị B duyệt ĐD-2612-03 · 13 / 14 phiếu · trả về PA-15 (thiếu ảnh) · DVBH đã ghi 13 / 13”.",
                     "DVBH (app chủ): log sửa DT từng ca, nguồn App Mua LK, người = người duyệt, lý do có mã phiếu + mã đợt ĐD-… (= mã việc EO).",
                     "EO: việc ĐD-2612-03 xong; lịch sử việc giữ ở EO."],
         "man_hinh": [{"tieu_de": "App Nhiệm vụ EO — 1 dòng cho cả đợt", "html": MK_EO,
                       "chu_thich": "Người duyệt chỉ nhận 1 việc / đợt (không gửi lẻ từng phiếu); bấm Mở vào thẳng tờ trình đợt, duyệt xong tự biến mất."},
                      {"tieu_de": "Màn hình bước 5 — tờ trình đợt (máy tính)", "html": MK_DUYET,
                       "chu_thich": "Luồng ngang 4 mốc; bảng các phiếu mặc định tick, bỏ tick dòng chưa đồng ý; nút chính Duyệt N phiếu ⇒ ghi DVBH ở chân popup; nhật ký 3 nơi ở phần xổ."}]},
        {"so": 6, "ten": "Trả lời KTV", "mo_ta": "đóng phản ánh, KTV thấy kết quả",
         "ai": "<b>Người duyệt</b> (tự động sau duyệt) · <b>Nhập liệu</b> soạn câu trả lời", "o_dau_ngan": "popup chi tiết phản ánh", "han": "cùng lúc duyệt / từ chối",
         "o_dau": "Popup chi tiết › <kbd>Trả lời KTV &amp; đóng</kbd> / <kbd>Từ chối…</kbd>", "khi_nao": "Xử lý xong hoặc thấy phản ánh không đúng",
         "trang_thai": "P4 Đã xử lý / P5 Từ chối", "app_ghi": "Câu trả lời, người, lúc · lý do từ chối",
         "thao_tac": ["Đợt duyệt xong ⇒ mỗi phiếu có câu trả lời soạn sẵn từ kết quả (số trước ⇒ sau, tiền phải mua đổi bao nhiêu), sửa được ⇒ <kbd>Trả lời KTV &amp; đóng</kbd> ⇒ P4.",
                      "Bị từ chối ở bước 4 / 5 ⇒ KTV thấy đúng lý do ⇒ P5.",
                      "KTV mở mục Phản ánh thấy trạng thái + câu trả lời; số tiền đổi hiện ngay ở Của tôi (kỳ đang mở)."],
         "ghi_lai": ["Log: “Trả lời KTV · đã sửa DT, phải mua giảm 666.000 · đóng”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 5 — máy tính (KTV)", "html": MK_TL,
                       "chu_thich": "KTV xem danh sách phản ánh của mình, trạng thái + câu trả lời; số cần đặt cập nhật ngay."},
                      {"tieu_de": "Màn hình bước 5 — điện thoại (KTV)", "html": MB_TL,
                       "chu_thich": "Chi tiết 1 phản ánh đã xử lý: câu trả lời của văn phòng và số cần đặt mới."}]},
    ],
    "muc_them": [
        {"tieu_de": "Xử lý theo loại phản ánh",
         "html": '<div class="bang"><table><tr><th>Loại</th><th>Văn phòng kiểm</th><th>Ca thuộc kỳ đang mở</th><th>Ca thuộc kỳ đã chốt</th><th>Bên DVBH / kế toán</th></tr>'
                 '<tr><td><b>Sai doanh thu</b></td><td>DT trên DVBH, phiếu sửa chữa, ảnh KTV gửi</td><td><kbd>Đề nghị sửa DT</kbd> ⇒ duyệt trên EO ⇒ app tính theo số mới</td>'
                 '<td><kbd>＋ Khoản điều chỉnh</kbd> = (DT đúng − DT cũ) × 55,5%</td><td>Ca vào DS sửa ⇒ <kbd>Gửi DVBH</kbd> như hiện nay</td></tr>'
                 '<tr><td><b>Ca không phải của tôi</b></td><td>KTV phụ trách ca trên DVBH</td><td>Báo DVBH đổi KTV phụ trách ⇒ đồng bộ lại tự chuyển ca (đã chốt, không nhập khoản trong app)</td>'
                 '<td>Khoản điều chỉnh âm cho KTV báo (+ dương cho KTV đúng nếu xác định được)</td><td>DVBH sửa KTV phụ trách (ngoài app)</td></tr>'
                 '<tr><td><b>Ca có hoá đơn</b></td><td>Đơn hoá đơn của ca</td><td>Báo DVBH đánh dấu xuất hoá đơn ⇒ đồng bộ lại tự loại (không nhập khoản, tránh trừ 2 lần)</td>'
                 '<td>Khoản điều chỉnh âm = tiền phải mua của ca</td><td>DVBH đánh dấu hoá đơn</td></tr>'
                 '<tr><td><b>Ca B2B</b></td><td>Nhóm ca trên DVBH</td><td>Báo DVBH đánh dấu B2B ⇒ đồng bộ lại tự loại (B2B mặc định không tính)</td>'
                 '<td>Khoản điều chỉnh âm = tiền phải mua của ca</td><td>DVBH đánh dấu B2B</td></tr>'
                 '<tr><td><b>Tiền về thiếu</b></td><td rowspan="3"><b>Kế toán</b>: file MISA / sao kê ngân hàng</td><td>Kế toán thêm phiếu thu ở màn Tiền về</td>'
                 '<td rowspan="3">Khoản điều chỉnh ở kỳ đang mở</td><td>Kế toán bổ sung trên MISA</td></tr>'
                 '<tr><td><b>Tiền về sai</b> (số tiền / người)</td><td>Kế toán sửa phiếu thu (số tiền, mã NV)</td><td>Kế toán sửa trên MISA</td></tr>'
                 '<tr><td><b>Tiền về thừa</b></td><td>Kế toán chuyển phiếu sang đúng người / loại khỏi tiền mua</td><td>Kế toán sửa trên MISA</td></tr>'
                 '<tr><td><b>Sai trừ lương</b></td><td>Khoản trừ lương đã nhập</td><td>Sửa / xoá khoản trừ lương (Khoản tay)</td><td>Khoản điều chỉnh ở kỳ đang mở</td><td>—</td></tr>'
                 '<tr><td><b>Khác</b></td><td>Đọc nội dung</td><td colspan="2">Trả lời hoặc Từ chối (bắt buộc lý do)</td><td>—</td></tr></table></div>'
                 '<p class="phu">Mọi thao tác sửa ghi kèm số phản ánh vào nhật ký. Sửa DT và khoản điều chỉnh chỉ có hiệu lực sau bước duyệt (bước 5). Phản ánh tiền về do <b>Kế toán</b> xử lý (cách duyệt: chờ chốt câu 1). Ca đã chốt không mở lại kỳ (luật chốt kỳ hiện nay).</p>'},
        {"tieu_de": "Vai trò & phạm vi dữ liệu (bổ sung 30/12/2026)",
         "html": '<div class="bang"><table><tr><th>Vai trò</th><th>Thấy dữ liệu của ai</th><th>Xem</th><th>Được sửa / gửi</th><th>Vào app thế nào</th></tr>'
                 '<tr><td><b>KTV</b> (mới)</td><td>Chỉ của mình</td><td>Ca (đơn) · tiền về (phiếu thu) · số kỳ · phản ánh của mình</td><td>Báo <b>tiền về sai / thiếu / thừa</b> · báo <b>sai doanh thu</b> · các loại phản ánh khác</td><td>Gmail khớp danh bạ Linh kiện ⇒ tự vào</td></tr>'
                 '<tr><td><b>GS</b> (mới)</td><td><b>Mọi KTV thuộc khu vực phụ trách</b></td><td>Như KTV, cho cả khu vực + bảng tổng khu vực</td><td>Thẩm định phản ánh DT (đã chốt) · gửi phản ánh thay KTV (chờ chốt câu 2)</td><td>Khu vực phụ trách: chờ chốt câu 3</td></tr>'
                 '<tr><td><b>Kế toán</b> (mới)</td><td>Tất cả</td><td><b>Mọi màn tổng hợp</b> (Tổng hợp KTV, Theo tuần, Ca DVBH, Tiền về, Chốt kỳ)</td><td><b>Sửa tiền về</b>: thêm / sửa / xoá phiếu thu, xử lý phản ánh tiền về (import MISA: chờ chốt câu 4)</td><td>Quản trị gán vai ở Tài khoản</td></tr>'
                 '<tr><td><b>Chỉ xem</b> (đang có)</td><td>Tất cả</td><td>Mọi màn + danh sách phản ánh</td><td>Không</td><td>Quản trị gán vai</td></tr>'
                 '<tr><td><b>Nhập liệu</b> (đang có)</td><td>Tất cả</td><td>Mọi màn</td><td>Như hiện nay + tiếp nhận phản ánh, gom đợt trình duyệt; sửa DT thành đề nghị chờ duyệt</td><td>Quản trị gán vai</td></tr>'
                 '<tr><td><b>Quản trị</b> (đang có)</td><td>Tất cả</td><td>Mọi màn</td><td>Mọi việc + duyệt đợt sửa DT, tài khoản, phân quyền</td><td>—</td></tr></table></div>'
                 '<div class="the chot"><b>Lưu log mọi thay đổi</b> (yêu cầu 30/12): mỗi thao tác ghi (thêm / sửa / xoá / gửi / duyệt / đổi vai trò / đăng nhập lần đầu) đều vào <b>Nhật ký</b>: '
                 'người, vai trò, lúc (giờ VN), đối tượng (mã ca / số phiếu / KTV), số trước ⇒ sau, lý do. Không xoá được log. Màn <b>Nhật ký</b> lọc theo người, vai trò, loại, ngày; '
                 'mỗi phiếu thu / ca / phản ánh có “▾ Xem chi tiết” hiện lịch sử sửa của chính nó. KTV / GS xem được lịch sử của phản ánh mình gửi.</div>'},
        {"tieu_de": "Khi nào KTV được phản ánh doanh thu (Giám đốc yêu cầu làm rõ)",
         "html": '<div class="bang"><table><tr><th>Ca thuộc</th><th>Tiền mua của ca</th><th>Được phản ánh?</th><th>Xử lý nếu đúng</th></tr>'
                 '<tr><td><b>Kỳ đang mở</b> (26 tháng trước ⇒ 25 tháng này, chưa chốt)</td><td>Chưa chốt — đang tạm tính</td><td><b>Được</b>, từ lúc ca hoàn thành</td><td>Sửa DT ca (sau duyệt)</td></tr>'
                 '<tr><td><b>Kỳ vừa chốt</b></td><td>Đã chốt, đã gửi mail Báo cáo kỳ</td><td><b>Được trong 5 ngày làm việc</b> kể từ ngày gửi mail Báo cáo kỳ (đã chốt)</td><td>Khoản điều chỉnh ở kỳ đang mở (sau duyệt)</td></tr>'
                 '<tr><td><b>Kỳ cũ hơn / quá hạn</b></td><td>Đã chốt, đã trừ / bù xong</td><td><b>Không</b> — nút Báo sai mờ, ghi “Đã quá hạn phản ánh”</td><td>Chỉ văn phòng sửa (vẫn qua duyệt EO)</td></tr>'
                 '<tr><td>Ca không có tiền phải mua (B2B, có hoá đơn, vùng không cần mua, nhóm không phải mua)</td><td>0</td><td>Được nếu báo <b>đã bị tính sai lý do</b>; không nhận phản ánh “Sai DT” vì không đổi tiền mua</td><td>Theo bảng xử lý theo loại</td></tr></table></div>'
                 '<p class="phu">Hạn tính theo ngày làm việc (trừ Chủ nhật, ngày lễ). Mỗi KTV gửi tối đa 1 phản ánh đang mở cho 1 ca (gửi lại = bổ sung vào phản ánh cũ).</p>'},
        {"tieu_de": "Luồng duyệt sửa doanh thu qua App Nhiệm vụ EO + lưu vết song song",
         "html": '<div class="bang"><table><tr><th>Bước</th><th>Việc hiện ở EO cho ai</th><th>Mã việc EO (cố định)</th><th>Hạn</th><th>Xong khi</th></tr>'
                 '<tr><td>Thẩm định</td><td>GS khu vực của KTV — <b>1 dòng / người</b> “Thẩm định N phản ánh”</td><td>TD-&lt;email người thẩm định&gt;</td><td>Phản ánh cũ nhất + 2 ngày làm việc</td><td>Hết phản ánh chờ thẩm định</td></tr>'
                 '<tr><td>Duyệt sửa DT</td><td>Quản trị app — <b>1 dòng / đợt</b>, gom mọi phiếu (phản ánh KTV + văn phòng tự sửa)</td><td>ĐD-&lt;kỳ&gt;-&lt;số đợt&gt;</td><td>2 ngày làm việc từ lúc trình</td><td>Đợt được duyệt / trả về / từ chối</td></tr>'
                 '<tr><td>Duyệt của Giám đốc (đợt vượt ngưỡng)</td><td>Giám đốc — 1 dòng / đợt</td><td>ĐD-…-GD</td><td>2 ngày làm việc</td><td>Giám đốc duyệt / từ chối cả đợt</td></tr></table></div>'
                 '<div class="the chot">Đã chốt 26/12: <b>EO chỉ tổng hợp 1 lượt và xin 1 lần cho nhiều đơn, không gửi lẻ tẻ</b> — không bao giờ tạo việc EO cho từng phiếu.</div>'
                 '<div class="bang"><table><tr><th>Nơi lưu vết</th><th>Ghi gì</th></tr>'
                 '<tr><td><b>App Mua doanh thu DVBH</b></td><td>Nhật ký phản ánh từng bước (người, lúc, số trước / sau, lý do) + nhật ký sửa của app</td></tr>'
                 '<tr><td><b>DVBH (app chủ của doanh thu)</b></td><td>Log sửa DT của ca: số CRM gốc, số mới, người duyệt, lý do có mã PA- / SDT- + mã việc EO — khôi phục theo CRM được</td></tr>'
                 '<tr><td><b>App Nhiệm vụ EO</b></td><td>Từng việc thẩm định / duyệt: lúc giao, người nhận, lúc xong (đẩy theo sự kiện + ảnh chụp đủ mỗi giờ để không lệch)</td></tr></table></div>'
                 '<p class="phu">Cần BOD cấp khoá Cổng nhiệm vụ cho app này (chưa có — 5 app đã có khoá: Bảo hành quản trị, CSKH khiếu nại, CCDC, Đặt linh kiện, Mua hàng); '
                 'khoá cất kho khoá trước rồi mới đặt lên Cloudflare.</p>'},
        {"tieu_de": "Mail đang gửi — thêm đường dẫn riêng của KTV",
         "html": '<div class="the chot">Đã chốt 24/12: mail <b>Nhắc cần đặt hàng</b> (đang gửi) và <b>Báo cáo kỳ</b> (khi bắt đầu gửi) giữ nguyên nội dung, thêm '
                 '<span class="btn p">Xem chi tiết &amp; phản ánh</span> = <b>đường dẫn riêng của KTV đó</b>, mở thẳng màn <b>Của tôi</b> đúng kỳ của mail. '
                 'Đường dẫn chỉ chỉ đường: mở ra vẫn phải đăng nhập đúng Gmail của KTV đó (người khác cầm đường dẫn không xem được). '
                 'Trong mail ghi rõ “Có sai sót? Bấm nút để xem và phản ánh trên app” thay cho trả lời thư — app không đọc thư KTV trả lời vào mail.</div>'},
    ],
    "phan_quyen": {"tieu_de": "Phân quyền (cài ở Danh mục › Tài khoản & phân quyền)", "cot": ["Vai", "Làm gì", "Quyền đặc biệt", "Cài thế nào"],
                   "dong": [["<b>KTV</b> (mới)", "Xem ca, tiền về, số kỳ của mình · báo tiền về sai / thiếu / thừa · báo sai DT · xem phản ánh của mình", "Chỉ dữ liệu gắn mã KTV của mình — chặn ở máy chủ",
                             "Tự duyệt theo danh sách ETX nhân sự qua danh bạ app Linh kiện (đã chốt); không khớp thì Quản trị gán tay"],
                            ["<b>GS</b> (mới)", "Như KTV cho <b>toàn bộ KTV khu vực phụ trách</b> + bảng tổng khu vực · thẩm định phản ánh DT (đã chốt)", "Chỉ KTV khu vực mình — chặn ở máy chủ; không tự đổi số", "Khu vực phụ trách: chờ chốt câu 3; nhận việc thẩm định ở EO"],
                            ["<b>Kế toán</b> (mới)", "Xem mọi màn tổng hợp · <b>sửa tiền về</b> (thêm / sửa / xoá phiếu thu) · xử lý phản ánh tiền về", "Sửa tiền về: cách duyệt chờ chốt câu 1", "Quản trị gán vai"],
                            ["<b>Quản trị</b> (người duyệt sửa DT — đã chốt)", "Mọi việc · duyệt / trả về / từ chối tờ trình đợt", "Duyệt ⇒ app tính số mới + ghi DVBH · tài khoản, phân quyền", "Không đổi"],
                            ["<b>Nhập liệu</b>", "Như hiện nay + tiếp nhận, soạn trả lời phản ánh, gom đợt trình duyệt; sửa DT thành đề nghị chờ duyệt", "—", "Không đổi"],
                            ["<b>Chỉ xem</b>", "Xem mọi màn + danh sách phản ánh", "Không sửa gì", "Không đổi"]]},
    "anh_huong": [
        ("Không thay đổi", "Cách tính phải mua / đã mua / nợ chốt / cần đặt, luật chốt kỳ, danh mục, báo cáo, nội dung mail."),
        ("Thay đổi luồng", "<b>Sửa doanh thu có thêm bước duyệt theo đợt</b> (trước đây sửa là tính ngay): số mới chỉ có hiệu lực và chỉ ghi sang DVBH sau khi đợt được duyệt trên tờ trình mở từ App Nhiệm vụ EO (1 việc / đợt)."),
        ("Hệ thống liên quan", "Đăng nhập dùng chung OAuth Google của app Linh kiện: thêm đường dẫn trả về của app này vào OAuth Client đó (người quản trị Google Cloud làm 1 lần), khoá lấy từ kho khoá có sẵn, không tạo khoá mới. Dùng danh bạ + trạng thái KTV từ app Linh kiện (đang đồng bộ sẵn, có Gmail) để cấp / thu quyền; DVBH: dùng cổng gửi DS sửa DT đang có. "
                               "<b>App Nhiệm vụ EO: dùng Cổng nhiệm vụ có sẵn — cần BOD cấp khoá cho app này.</b> "
                               "App Linh kiện: cần trả thêm <b>Gmail GS của từng khu vực</b> trong API danh bạ (nếu chốt câu 3 = A — việc nhỏ, làm ở session repo Linh kiện). Không đổi gì bên DVBH, MISA. Thêm dữ liệu: phản ánh, nhật ký phản ánh, liên kết tài khoản ↔ mã KTV."),
        ("Bảo mật", "KTV chỉ xem dữ liệu gắn mã KTV của mình, GS chỉ KTV khu vực mình — chặn ở máy chủ, không chỉ ẩn giao diện. Mọi thay đổi có log không xoá được. Không hiện tên / SĐT khách. Email danh bạ sai / trùng ⇒ không tự cấp quyền."),
        ("Chi phí", "Không phát sinh dịch vụ ngoài (đăng nhập Google, gửi mail dùng hạ tầng đang có). 1 người làm + 2 KTV thử thật + 1 Nhập liệu thử xử lý."),
        ("Thời gian", "~7,5 ngày làm việc sau khi duyệt + có khoá EO: 1 vai KTV + chặn quyền · 1 vai GS (khu vực) + Kế toán · 1,5 màn KTV / GS · 1,5 màn Phản hồi KTV (thẩm định, xử lý theo loại, tiền về) · "
                      "1,5 luồng duyệt sửa DT + nối EO (đẩy việc, ảnh chụp đủ mỗi giờ) · 0,5 log mọi thay đổi + màn Nhật ký lọc · 0,5 thử người thật, triển khai, tài liệu."),
        ("Cách kiểm", "Số KTV thấy = màn Tổng hợp KTV của văn phòng (kỳ chốt = số đã chốt) · 2 tài khoản KTV thử chéo không xem được của nhau, gõ thẳng đường dẫn màn văn phòng bị chặn · "
                      "email lạ ⇒ Chờ duyệt, KTV bị khoá bên Linh kiện ⇒ mất quyền · gửi ⇒ văn phòng thấy ngay ⇒ trả lời ⇒ KTV thấy, nhật ký đủ · "
                      "Sửa DT ca này mở đúng ca kể cả ca không nằm trong danh sách “có vấn đề” · KTV không có ca ⇒ “Bạn không có ca nào” · đăng nhập qua OAuth app Linh kiện không hỏi đồng ý lại · kỳ đã chốt giữ nguyên, khoản điều chỉnh ở kỳ đang mở · "
                      "nút trong mail mở đúng kỳ · điện thoại 375px không tràn ngang · "
                      "GS thấy đủ KTV khu vực mình, gõ mã KTV khu vực khác bị chặn · Kế toán sửa 1 phiếu thu ⇒ số đã mua KTV đổi + Nhật ký có số trước / sau · KTV báo tiền về thừa ⇒ Kế toán thấy, xử lý, KTV thấy trả lời · "
                      "3 phản ánh cùng GS ⇒ EO chỉ 1 dòng “Thẩm định 3 phản ánh” · gom đợt 10 phiếu ⇒ người duyệt chỉ có 1 việc EO · bỏ tick 1 dòng ⇒ duyệt 9, dòng kia trả về · DVBH có log sửa ghi mã phiếu + mã đợt · "
                      "chưa duyệt thì tiền phải mua chưa đổi · ca quá hạn phản ánh ⇒ nút Báo sai mờ."),
    ],
    "da_chot": {"ngay": "24/12 – 26/12/2026", "y": [
        "<b>Cấp quyền KTV:</b> tự duyệt theo <b>danh sách ETX nhân sự</b> (tham khảo app Linh kiện) — không duyệt tay từng người; Gmail lạ mới chờ Quản trị gán.",
        "<b>KTV xem cả kỳ đang mở</b>, ghi rõ “tạm tính đến hôm nay”; kỳ đã chốt là số chính thức.",
        "<b>Phản ánh đúng ở kỳ đã chốt:</b> điều chỉnh ở kỳ đang mở bằng khoản điều chỉnh, không mở lại kỳ đã chốt.",
        "<b>Thư KTV trả lời vào mail:</b> không đọc; thay bằng <b>đường dẫn riêng</b> trong mail dẫn tới trang thông tin của chính KTV đó (đăng nhập đúng Gmail).",
        "<b>Ai được vào:</b> mọi KTV đang làm có Gmail theo ETX (1.160 người), không lọc nhóm phải mua; tài khoản không có ca ⇒ màn trống + “Bạn không có ca nào”.",
        "<b>Thông tin đăng nhập</b> dùng chung OAuth Google của app Linh kiện.",
        "<b>Ca không phải của tôi</b> (kỳ đang mở): <b>báo DVBH đổi KTV phụ trách</b> ⇒ đồng bộ lại, ca tự chuyển sang đúng KTV; chỉ ca thuộc kỳ đã chốt mới dùng khoản điều chỉnh.",
        "<b>Hạn văn phòng trả lời phản ánh:</b> 2 ngày làm việc kể từ lúc KTV gửi; quá hạn tô đỏ trên menu Phản hồi KTV.",
        "<b>EO gom theo đợt</b> (26/12): EO chỉ tổng hợp 1 lượt và xin 1 lần cho nhiều đơn — 1 dòng thẩm định / người, 1 việc duyệt / đợt, không gửi lẻ từng phiếu.",
        "<b>Hạn phản ánh</b> (26/12, B): ca kỳ đang mở được phản ánh; kỳ vừa chốt được thêm <b>5 ngày làm việc</b> kể từ ngày gửi mail Báo cáo kỳ; quá hạn khoá nút Báo sai.",
        "<b>Người xử lý</b> (26/12): <b>GS khu vực của KTV thẩm định</b>, <b>Quản trị app duyệt</b>; <b>mọi sửa DT, kể cả văn phòng tự sửa ở Ca DT có vấn đề, đều qua đợt duyệt EO</b>.",
        "<b>Giám đốc duyệt thêm</b> (26/12): đợt có tổng tiền phải mua thay đổi (trị tuyệt đối) <b>trên 20.000.000đ</b> ⇒ 1 việc EO cho Giám đốc cho cả đợt.",
        "<b>Lịch gom đợt</b> (26/12, B): app tự gom <b>16:00 thứ Sáu hằng tuần</b> và <b>ngày 25</b> (trước chốt kỳ); Nhập liệu vẫn bấm gom thêm khi gấp.",
    ]},
    "xin_chot": [
        "<b>1. Kế toán sửa tiền về có cần duyệt không?</b>" +
        '<div class="bang"><table><tr><th>A · Sửa trực tiếp, có log</th><th>B · Qua đợt duyệt EO như sửa DT</th></tr>'
        '<tr><td>Kế toán sửa là app tính ngay (như Nhập liệu đang sửa phiếu thu hiện nay); mọi lần sửa có log số trước / sau, lý do bắt buộc. Import MISA lại vẫn ghi đè (file kế toán là gốc).</td>'
        '<td>Sửa tiền về thành đề nghị, gom vào tờ trình đợt cùng sửa DT, Quản trị duyệt.</td></tr>'
        '<tr><td>Kế toán là nguồn số tiền về nên không cần người khác duyệt; nhanh.</td><td>Thêm 1 lớp kiểm, nhưng chậm và Quản trị duyệt việc của kế toán.</td></tr></table></div>'
        "Em đề xuất <b>A</b>. Chị chọn A hay B?",
        "<b>2. GS có được gửi phản ánh thay KTV khu vực không?</b> Em đề xuất <b>Có</b> — nhiều KTV ít vào app; phản ánh ghi rõ “GS … gửi thay KTV …”, KTV vẫn thấy trong mục Phản ánh của mình. Chị đồng ý?",
        "<b>3. Khu vực phụ trách của GS lấy từ đâu?</b>" +
        '<div class="bang"><table><tr><th>A · Tự động theo app Linh kiện</th><th>B · Quản trị gán tay</th></tr>'
        '<tr><td>App Linh kiện đã có Gmail GS của từng khu vực; trả thêm qua API danh bạ ⇒ GS đăng nhập là thấy đúng khu vực, đổi GS bên Linh kiện là đổi theo.</td>'
        '<td>Quản trị chọn khu vực cho từng GS ở Tài khoản & phân quyền.</td></tr>'
        '<tr><td>Một nguồn, không phải nhập lại; cần sửa nhỏ app Linh kiện.</td><td>Không phụ thuộc app khác, nhưng dễ lệch khi đổi GS.</td></tr></table></div>'
        "Em đề xuất <b>A</b> (B làm dự phòng khi GS chưa có trên app Linh kiện). Chị chọn A hay B?",
        "<b>4. Kế toán có được Import file MISA (đang do Nhập liệu làm) không?</b> Em đề xuất <b>Có</b> — kế toán là người có file MISA; Nhập liệu vẫn import được như hiện nay. Chị đồng ý?",
    ],
    "ban_cu": ['<a href="cong-ktv-v10.html">bản 10</a> (HTML, 26/12/2026 — chưa có vai trò GS / Kế toán)', '<a href="cong-ktv-v9.html">bản 9</a> (HTML, 26/12/2026 — chờ chốt 4 câu)', '<a href="cong-ktv-v8.html">bản 8</a> (HTML, 26/12/2026 — việc EO từng phiếu)', '<a href="cong-ktv-v7.html">bản 7</a> (HTML, 24/12/2026 — trước khi Giám đốc trả về)', '<a href="cong-ktv-v6.html">bản 6</a> (HTML, 24/12/2026)', '<a href="cong-ktv-v5.html">bản 5</a> (HTML, 24/12/2026)', '<a href="cong-ktv-v4.html">bản 4</a> (HTML, 24/12/2026)', '<a href="cong-ktv-v3.html">bản 3</a> (HTML, 24/12/2026)', '<a href="cong-ktv-v2.html">bản 2</a> (HTML, 23/12/2026)',
               'bản 1 (dạng chữ, 23/12/2026 — file de_xuat_may/BRD_Cong_KTV_xem_so_lieu_va_phan_anh.md, xem lịch sử Git commit bcbae55)'],
}

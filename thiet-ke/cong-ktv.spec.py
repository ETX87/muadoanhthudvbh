# Spec BRD "Cổng KTV" — dựng: python ~/.claude/mau-BRD/dung_brd.py thiet-ke/cong-ktv.spec.py thiet-ke/cong-ktv.html
KPI = lambda cells: ('<div class="kv4" style="display:grid;grid-template-columns:repeat(4,1fr)">'
                     + "".join(f"<div><small>{a}</small><b>{b}</b></div>" for a, b in cells) + "</div>")

MB_KTV = ('<div class="mb"><div class="top"><span>Kỳ 12/2026 · tạm tính</span><span class="chip">Kỳ ▾</span></div><div style="padding:8px">'
          + KPI([("Còn thiếu kỳ trước", "1.250.000"), ("Phải mua theo ca", "3.108.000"), ("Đã mua", "2.000.000"), ("Cần đặt hàng", "2.358.000")])
          + '<div class="dg"><span><b>Ca 261210-0457</b> · Hà Tĩnh<br><small>DT LK 2.400.000 · phải mua 1.332.000</small></span><span class="st toi">Phải mua</span></div>'
          '<div class="dg"><span><b>Ca 261212-0981</b> · Nghệ An<br><small>Có hoá đơn</small></span><span class="st chua">Không phải mua</span></div>'
          '<div class="dg"><span><b>Phiếu thu PT-2612-044</b><br><small>15/12 · tính là đã mua</small></span><span class="st da">2.000.000</span></div></div>'
          '<div class="ft"><span class="on">Của tôi</span><span>Ca</span><span>Phiếu thu</span><span>Phản ánh</span></div></div>')

MB_PA = ('<div class="mb"><div class="top"><span>‹ Ca 261210-0457</span><span>⋯</span></div><div style="background:#8e8e93"><div class="sheet2">'
         '<div class="ph"><b>Báo sai ca này</b><span>×</span></div><div class="pb">'
         '<div class="dg"><span>Loại</span><span class="chip on">Sai doanh thu ▾</span></div>'
         '<div class="dg"><span>DT linh kiện đúng</span><span><b>1.200.000</b></span></div>'
         '<div class="dg"><span>Ghi chú</span><span><small>Thay 1 bo mạch, không thay quạt</small></span></div>'
         '<div class="dg"><span>Ảnh / tệp</span><span><small>＋ 1 ảnh phiếu sửa chữa</small></span></div></div>'
         '<div class="pf"><span class="btn">Huỷ</span><span class="btn p">Gửi phản ánh</span></div></div></div>'
         '<div class="ft"><span>Của tôi</span><span class="on">Ca</span><span>Phiếu thu</span><span>Phản ánh</span></div></div>')

RAIL = lambda on: ('<div class="rail"><div class="lg"></div>' + "".join(
    f'<div class="it{" on" if x == on else ""}">{x}</div>' for x in ["Tổng quan", "Số liệu", "Nhập liệu", "Phản hồi KTV", "Quản trị"]) + '</div>')

VP = ('<div class="mk">' + RAIL("Phản hồi KTV") + '<div class="menu2"><h4>Phản hồi KTV</h4><div class="mo-ta">Phản ánh KTV gửi từ app</div><div class="nh">Trạng thái</div>'
      '<div class="m sub on">Mới <span class="n">6</span></div><div class="m sub">Đang xử lý <span class="n">3</span></div><div class="m sub">Đã xử lý <span class="n">21</span></div>'
      '<div class="m sub">Từ chối <span class="n">2</span></div></div><div class="main">'
      '<div class="hdr"><h2>Phản hồi KTV · kỳ 12/2026</h2><div><span class="chip on">Trạng thái: Mới ×</span><span class="chip">KTV ▾</span><span class="chip">Loại ▾</span><span class="btn">Excel</span></div></div>'
      '<table class="lon"><tr><th>Gửi lúc</th><th>KTV</th><th>Ca</th><th>Loại</th><th class="r">Số KTV báo</th><th>Trạng thái</th></tr>'
      '<tr><td>22/12 08:41</td><td>KTV Hà Tĩnh 01</td><td>261210-0457</td><td>Sai doanh thu</td><td class="r">1.200.000</td><td><span class="st toi">Mới</span></td></tr>'
      '<tr><td>21/12 17:05</td><td>KTV Nghệ An 03</td><td>—</td><td>Thiếu phiếu thu tiền về</td><td class="r">500.000</td><td><span class="st toi">Mới</span></td></tr>'
      '<tr><td>21/12 10:12</td><td>CTV 24h Vinh</td><td>261203-0112</td><td>Ca B2B</td><td class="r">—</td><td><span class="st toi">Mới</span></td></tr></table>'
      '<div class="bar"><span><span class="bt">6 phản ánh mới</span> &nbsp;Bấm dòng để mở chi tiết</span><span class="btn p">Tiếp nhận đã tick</span></div></div></div>')

POP_XL = ('<div class="fs"><div class="pop"><div class="ph"><b>Phản ánh · Ca 261210-0457 · Sai doanh thu</b><span class="tom"><span>KTV Hà Tĩnh 01</span><span>kỳ 12/2026 (đang mở)</span></span><span>×</span></div>'
          '<div class="pb"><div class="tl" style="display:flex;gap:6px;margin-bottom:8px"><span class="st da">✓ Gửi 22/12 08:41</span><span class="st da">✓ Tiếp nhận 22/12 09:10</span>'
          '<span class="st toi">● Xử lý</span><span class="st chua">Trả lời</span></div>'
          + KPI([("DT LK trong app", "2.400.000"), ("KTV báo đúng", "1.200.000"), ("Phải mua đang tính", "1.332.000"), ("Nếu sửa ⇒ phải mua", "666.000")])
          + '<div class="log">KTV: “Thay 1 bo mạch, không thay quạt” · 1 ảnh phiếu sửa chữa</div><label>Trả lời KTV</label>'
          '<div class="in ta">Đã sửa DT linh kiện ca này theo phiếu sửa chữa, tiền phải mua giảm 666.000.</div><p class="lu">▾ Xem chi tiết (nhật ký từng bước)</p></div>'
          '<div class="pf"><span><span class="btn">Đóng</span> <span class="btn">Từ chối…</span></span><span><span class="btn">Sửa DT ca ›</span> <span class="btn">＋ Khoản điều chỉnh</span> '
          '<span class="btn p">Trả lời KTV &amp; đóng</span></span></div></div></div>')

BRD = {
    "ten": "Cổng KTV — tự xem số liệu tiền linh kiện & phản ánh từng ca",
    "ban": 2, "ngay": "23/12/2026", "lan": "đầy đủ", "ma_may": "TDH-059", "thay": "Thay bản 1 (chữ)", "trang_thai": "Chờ Giám đốc duyệt · chưa có mã MAY",
    "phu": "App Mua doanh thu DVBH. Mỗi bước: thẻ đầu (ai · ở đâu · khi nào · trạng thái · app ghi), thao tác theo thứ tự, màn hình máy tính và điện thoại. "
           "Mã ca, tên KTV, số tiền là minh hoạ kỳ 12/2026; số tổng ở Hiện trạng là số thật ngày 23/12/2026.",
    "hien_trang": [
        "App gửi mail cho KTV / CTV / Trạm: <b>Báo cáo kỳ</b> (kỳ đã chốt) và <b>Nhắc cần đặt hàng</b> (kỳ đang mở) — đã gửi 89 mail thật; kỳ 11/2026 đã chốt cho 373 KTV.",
        "KTV <b>không tự tra được</b> ca nào bị tính tiền phải mua, phiếu thu nào đã được tính là đã mua ⇒ hỏi lại văn phòng nhiều lần.",
        "KTV phản hồi rải rác qua trả lời mail, Zalo, điện thoại ⇒ khó tổng hợp, dễ sót, không biết phản ánh nào đã xử lý, không có bằng chứng.",
        "Danh bạ KTV đồng bộ từ app Linh kiện: 1.365 KTV, <b>1.299 KTV đã có Gmail</b> dùng được để đăng nhập.",
    ],
    "khung_chung": "<b>Khung chung:</b> thêm vai <b>KTV</b> — chỉ thấy 4 mục của mình (<b>Của tôi · Ca · Phiếu thu · Phản ánh</b>), mọi màn khác của văn phòng bị chặn ở máy chủ. "
                   "Điện thoại là chính (thanh đáy 4 mục, tấm trượt), máy tính dùng khung 3 cột như hiện nay.<br>"
                   "<b>Số liệu đọc lại đúng cách tính đang chạy</b> (phải mua · đã mua · nợ chốt · cần đặt); kỳ đang mở ghi rõ <b>“tạm tính đến hôm nay”</b>, kỳ đã chốt là số chính thức. "
                   "Kỳ đã chốt không sửa — phản ánh đúng thì điều chỉnh ở kỳ đang mở.<br>"
                   "Phản ánh có trạng thái <b>P1 Mới ⇒ P2 Đang xử lý ⇒ P3 Đã xử lý</b> (hoặc <b>P4 Từ chối</b>, bắt buộc lý do); mọi bước ghi nhật ký (người, lúc, trước / sau).",
    "buoc": [
        {"so": 1, "ten": "KTV đăng nhập", "mo_ta": "Gmail khớp danh bạ ⇒ tự vào vai KTV",
         "ai": "<b>KTV / CTV / Trạm</b>", "o_dau_ngan": "nút trong mail · mở app", "han": "bất kỳ lúc nào",
         "o_dau": "Nút <kbd>Xem chi tiết &amp; phản ánh</kbd> trong mail · hoặc mở app ⇒ <kbd>Đăng nhập Google</kbd>", "khi_nao": "Sau khi nhận mail Báo cáo kỳ / Nhắc đặt hàng, hoặc bất kỳ lúc nào",
         "trang_thai": "Đã vào vai KTV", "app_ghi": "Liên kết tài khoản ↔ mã KTV · lúc đăng nhập",
         "thao_tac": ["Bấm nút trong mail (hoặc mở app) ⇒ <kbd>Đăng nhập Google</kbd> bằng Gmail đang dùng ở app Linh kiện.",
                      "Email khớp danh bạ + mã KTV đang hoạt động ⇒ vào thẳng màn <b>Của tôi</b>, không chờ duyệt.",
                      "Email không khớp ⇒ “Chờ duyệt” như hiện nay (Quản trị gán tay mã KTV). Mã KTV nghỉ / khoá bên app Linh kiện ⇒ mất quyền ở lần đồng bộ danh bạ sau."],
         "ghi_lai": ["Tài khoản ↔ mã KTV (tự động theo email danh bạ, hoặc Quản trị gán tay).",
                     "Log: “KTV Hà Tĩnh 01 đăng nhập lần đầu · tự gắn mã KTV theo email danh bạ”."]},
        {"so": 2, "ten": "KTV xem số liệu của mình", "mo_ta": "tổng quan kỳ, từng ca, phiếu thu đã mua",
         "ai": "<b>KTV</b>", "o_dau_ngan": "Của tôi · Ca · Phiếu thu", "han": "trong kỳ / sau chốt kỳ",
         "o_dau": "<b>Của tôi</b> (tổng quan kỳ) · <b>Ca</b> · <b>Phiếu thu</b>", "khi_nao": "Trước khi mua bù linh kiện; khi nhận mail nhắc",
         "trang_thai": "Đã xem", "app_ghi": "Không ghi dữ liệu (chỉ đọc)",
         "thao_tac": ["<b>Của tôi:</b> còn thiếu kỳ trước · phải mua theo ca · điều chỉnh · đã mua · trừ lương · nợ chốt · cần đặt hàng; chọn được kỳ cũ.",
                      "<b>Ca:</b> mã ca, ngày hoàn thành, tỉnh / huyện, DT linh kiện, tiền phải mua, lý do không phải mua (B2B, có hoá đơn, vùng không cần mua…); "
                      "máy tính là bảng lọc / sắp xếp kiểu Excel, điện thoại là thẻ.",
                      "<b>Phiếu thu:</b> ngày, số chứng từ, số tiền được tính là đã mua.",
                      "Bấm 1 ca ⇒ chi tiết ca + nút <kbd>Báo sai ca này</kbd> (bước 3)."],
         "ghi_lai": ["Không thêm dữ liệu. Số kỳ đã chốt lấy đúng số đã chốt (khớp mail Báo cáo kỳ)."],
         "man_hinh": [{"tieu_de": "Màn hình bước 2 — điện thoại", "html": MB_KTV,
                       "chu_thich": "KTV: 4 thẻ số trên cùng, danh sách ca / phiếu thu dạng thẻ; kỳ đang mở ghi “tạm tính”."}]},
        {"so": 3, "ten": "KTV gửi phản ánh", "mo_ta": "báo sai trên đúng ca hoặc phản ánh chung",
         "ai": "<b>KTV</b>", "o_dau_ngan": "chi tiết ca · Phản ánh", "han": "kỳ đang mở hoặc kỳ đã chốt",
         "o_dau": "Chi tiết ca › <kbd>Báo sai ca này</kbd> · <b>Phản ánh</b> › <kbd>＋ Phản ánh chung</kbd>", "khi_nao": "Thấy ca / số tiền sai",
         "trang_thai": "P1 Mới", "app_ghi": "Kỳ · mã KTV · mã ca (có thể trống) · loại · nội dung · số đúng · ảnh",
         "thao_tac": ["Theo ca: chọn loại <b>Sai doanh thu · Ca không phải của tôi · Ca có hoá đơn · Ca B2B · Khác</b>, nhập số đúng (nếu có), ghi chú, đính ảnh.",
                      "Chung: loại <b>Thiếu phiếu thu tiền về · Sai trừ lương · Khác</b>.",
                      "<kbd>Gửi phản ánh</kbd> ⇒ hiện ngay ở mục Phản ánh của KTV (P1 Mới) và ở menu Phản hồi KTV của văn phòng (số đỏ)."],
         "ghi_lai": ["Phản ánh mới (P1).", "Log: “KTV Hà Tĩnh 01 gửi · ca 261210-0457 · Sai doanh thu · số đúng 1.200.000”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 3 — điện thoại", "html": MB_PA,
                       "chu_thich": "Tấm trượt Báo sai ca này: chọn loại, số đúng, ghi chú, ảnh."}]},
        {"so": 4, "ten": "Văn phòng tiếp nhận & xử lý", "mo_ta": "1 màn tập trung, sửa DT ca hoặc thêm khoản điều chỉnh",
         "ai": "<b>Nhập liệu · Quản trị</b>", "o_dau_ngan": "menu Phản hồi KTV", "han": "đề xuất 2 ngày làm việc (chờ chốt câu 5)",
         "o_dau": "Menu <b>Phản hồi KTV</b> › bảng › popup chi tiết", "khi_nao": "Có số đỏ trên menu",
         "trang_thai": "P2 Đang xử lý", "app_ghi": "Người tiếp nhận, lúc · thao tác sửa (trước / sau)",
         "thao_tac": ["Bảng lọc chọn nhiều theo trạng thái, kỳ, KTV, loại; tick nhiều dòng ⇒ <kbd>Tiếp nhận đã tick</kbd>.",
                      "Mở 1 phản ánh ⇒ luồng ngang Gửi ⇒ Tiếp nhận ⇒ Xử lý ⇒ Trả lời + <kbd>▾ Xem chi tiết</kbd>; thấy số trong app cạnh số KTV báo và số phải mua nếu sửa.",
                      "Xử lý: <kbd>Sửa DT ca ›</kbd> (sang màn Ca DT có vấn đề như hiện nay, chỉ kỳ chưa chốt) hoặc <kbd>＋ Khoản điều chỉnh</kbd> ở kỳ đang mở (khi ca thuộc kỳ đã chốt)."],
         "ghi_lai": ["Log: “Nhập liệu A tiếp nhận”, “Sửa DT LK ca 261210-0457: 2.400.000 ⇒ 1.200.000”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 4 — máy tính", "html": VP,
                       "chu_thich": "Văn phòng: bảng kiểu Excel lọc chọn nhiều, số mới trên menu; thanh đáy là thao tác hàng loạt."},
                      {"tieu_de": "Popup chi tiết phản ánh — máy tính", "html": POP_XL,
                       "chu_thich": "Luồng ngang 4 mốc, số trong app cạnh số KTV báo; thao tác chính ở thanh đáy popup."}]},
        {"so": 5, "ten": "Trả lời KTV", "mo_ta": "đóng phản ánh, KTV thấy kết quả",
         "ai": "<b>Nhập liệu · Quản trị</b> (Từ chối: Quản trị)", "o_dau_ngan": "popup chi tiết phản ánh", "han": "cùng lúc xử lý xong",
         "o_dau": "Popup chi tiết › <kbd>Trả lời KTV &amp; đóng</kbd> / <kbd>Từ chối…</kbd>", "khi_nao": "Xử lý xong hoặc thấy phản ánh không đúng",
         "trang_thai": "P3 Đã xử lý / P4 Từ chối", "app_ghi": "Câu trả lời, người, lúc · lý do từ chối",
         "thao_tac": ["Gõ câu trả lời ⇒ <kbd>Trả lời KTV &amp; đóng</kbd> ⇒ P3.",
                      "Không đúng ⇒ <kbd>Từ chối…</kbd> (bắt buộc lý do) ⇒ P4.",
                      "KTV mở mục Phản ánh thấy trạng thái + câu trả lời; số tiền đổi hiện ngay ở Của tôi (kỳ đang mở)."],
         "ghi_lai": ["Log: “Trả lời KTV · đã sửa DT, phải mua giảm 666.000 · đóng”."]},
    ],
    "muc_them": [{"tieu_de": "Mail đang gửi — thêm nút vào app",
                  "html": '<div class="the chot">Mail <b>Báo cáo kỳ</b> và <b>Nhắc cần đặt hàng</b> giữ nguyên nội dung, thêm 1 nút <span class="btn p">Xem chi tiết &amp; phản ánh</span> '
                          'mở app đúng kỳ. Giai đoạn 1 <b>không đọc</b> thư KTV trả lời trực tiếp vào mail (cần thêm quyền đọc hộp thư) — xem câu 4.</div>'}],
    "phan_quyen": {"tieu_de": "Phân quyền (cài ở Quản trị › Tài khoản)", "cot": ["Vai", "Làm gì", "Cài thế nào"],
                   "dong": [["<b>KTV</b> (mới)", "Xem số liệu của mình · gửi / xem phản ánh của mình", "Tự động theo email danh bạ app Linh kiện; không khớp thì Quản trị gán tay"],
                            ["<b>Nhập liệu</b>", "Như hiện nay + xem, tiếp nhận, xử lý, trả lời phản ánh", "Không đổi"],
                            ["<b>Quản trị</b>", "Như Nhập liệu + từ chối phản ánh, gán tay mã KTV", "Không đổi"],
                            ["<b>Chỉ xem</b>", "Như hiện nay + xem danh sách phản ánh", "Không đổi"]]},
    "anh_huong": [
        ("Không thay đổi", "Cách tính phải mua / đã mua / nợ chốt / cần đặt, luật chốt kỳ, quyền Quản trị / Nhập liệu / Chỉ xem, danh mục, báo cáo, nội dung mail."),
        ("Hệ thống liên quan", "Dùng danh bạ + trạng thái KTV từ app Linh kiện (đang đồng bộ sẵn) để cấp / thu quyền; không đổi gì bên Linh kiện, DVBH, MISA. "
                               "Thêm dữ liệu: phản ánh, nhật ký phản ánh, liên kết tài khoản ↔ mã KTV."),
        ("Bảo mật", "KTV chỉ xem dữ liệu gắn mã KTV của mình — chặn ở máy chủ, không chỉ ẩn giao diện. Không hiện tên / SĐT khách. Email danh bạ sai / trùng ⇒ không tự cấp quyền."),
        ("Chi phí", "Không phát sinh dịch vụ ngoài (đăng nhập Google, gửi mail dùng hạ tầng đang có). 1 người làm + 2 KTV thử thật + 1 Nhập liệu thử xử lý."),
        ("Thời gian", "~4 ngày làm việc sau khi duyệt: 1 vai KTV + chặn quyền · 1,5 màn KTV · 1 màn Phản hồi KTV · 0,5 thử người thật, triển khai, tài liệu."),
        ("Cách kiểm", "Số KTV thấy = màn Tổng hợp KTV của văn phòng (kỳ chốt = số đã chốt) · 2 tài khoản KTV thử chéo không xem được của nhau, gõ thẳng đường dẫn màn văn phòng bị chặn · "
                      "email lạ ⇒ Chờ duyệt, KTV bị khoá bên Linh kiện ⇒ mất quyền · gửi ⇒ văn phòng thấy ngay ⇒ trả lời ⇒ KTV thấy, nhật ký đủ · kỳ đã chốt giữ nguyên, khoản điều chỉnh ở kỳ đang mở · "
                      "nút trong mail mở đúng kỳ · điện thoại 375px không tràn ngang."),
    ],
    "xin_chot": [
        "<b>Cấp quyền KTV</b> thế nào?" + ab("A · Quản trị duyệt từng người", "1.299 KTV đăng nhập ⇒ 1.299 tài khoản “Chờ duyệt”, Quản trị bấm duyệt + chọn mã KTV từng người.",
                                             "Chậm, dễ gán nhầm mã; KTV phải chờ mới xem được.",
                                             "B · Tự cấp theo email danh bạ", "Gmail khớp danh bạ Linh kiện + mã đang hoạt động ⇒ vào thẳng; email lạ mới chờ duyệt.",
                                             "Không phải duyệt tay; nghỉ việc bên Linh kiện thì tự mất quyền.")
        + "Em đề xuất <b>B</b>. Chị chọn A hay B?",
        "<b>KTV xem kỳ đang mở</b> (số tạm tính) hay chỉ kỳ đã chốt? Em đề xuất xem cả kỳ đang mở, ghi rõ “tạm tính” — để KTV mua bù sớm, khớp mail Nhắc đặt hàng.",
        "<b>Phản ánh đúng ở kỳ đã chốt</b>: điều chỉnh ở kỳ đang mở bằng khoản điều chỉnh, không mở lại kỳ đã chốt — giữ đúng luật chốt kỳ hiện nay. Chị đồng ý?",
        "<b>Đọc thư KTV trả lời thẳng vào mail</b>? Em đề xuất giai đoạn 1 chưa làm (cần thêm quyền đọc hộp thư); làm giai đoạn 2 nếu còn nhiều KTV trả lời mail.",
        "<b>Hạn văn phòng trả lời phản ánh</b>: em đề xuất 2 ngày làm việc, quá hạn tô đỏ trên menu Phản hồi KTV. Chị chốt mốc nào?",
    ],
    "ban_cu": ['bản 1 (dạng chữ, 23/12/2026 — file de_xuat_may/BRD_Cong_KTV_xem_so_lieu_va_phan_anh.md, xem lịch sử Git commit bcbae55)'],
}

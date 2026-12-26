# Bản 2 (26/12/2026): đã lên bản thật + gửi thật 25/12; chuyển 2 câu sang Đã chốt. Bản 1: thiet-ke/gui-sua-dt-api-v1.html.
# Spec BRD "Gửi DS sửa DT sang DVBH qua API" — dựng: python ~/.claude/mau-BRD/dung_brd.py thiet-ke/gui-sua-dt-api.spec.py thiet-ke/gui-sua-dt-api.html
RAIL = ('<div class="rail"><div class="lg"></div>' + "".join(
    f'<div class="it{" on" if x == "Số liệu" else ""}">{x}</div>' for x in ["Số liệu", "Nhập liệu", "Danh mục"]) + '</div>')

MENU = ('<div class="menu2"><h4>Số liệu</h4><div class="mo-ta">Kỳ 12/2026 · đang mở</div>'
        '<div class="m sub">Nhắc nhở</div><div class="m sub">Tổng hợp KTV</div><div class="m sub">Ca DVBH</div>'
        '<div class="m sub on">Ca DT có vấn đề</div><div class="m sub">Tiền về</div></div>')

BANG = ('<table class="lon"><tr><th>Mã ca</th><th>Trạng thái</th><th>Vấn đề</th><th class="r">DT LK (DVBH)</th><th class="r">DT LK đúng</th></tr>'
        '<tr><td>SC2612-0457</td><td><span class="st toi">Đã sửa · chưa gửi</span></td><td>DT dịch vụ &gt; 150k</td><td class="r">1.390.000</td><td class="r">1.300.000</td></tr>'
        '<tr><td>SC2612-0981</td><td><span class="st toi">Đã sửa · chưa gửi</span></td><td>Tiền &lt; 1.000đ</td><td class="r">500</td><td class="r">500.000</td></tr>'
        '<tr><td>SC2612-1102</td><td><span class="st da">Đã gửi DVBH</span></td><td>Có DT sản phẩm</td><td class="r">0</td><td class="r">0</td></tr>'
        '<tr><td>SC2612-1240</td><td><span class="st chua">Chờ xử lý</span></td><td>DT dịch vụ &gt; 150k</td><td class="r">0</td><td class="r">—</td></tr></table>')

TOAST = lambda chu, mau: (f'<div style="margin:8px auto 0;max-width:92%;background:{mau};color:#fff;border-radius:12px;padding:8px 12px;font-size:12px;'
                          f'box-shadow:0 6px 20px rgba(0,0,0,.18)">{chu}</div>')

def vp(toast):
    return ('<div class="mk">' + RAIL + MENU + '<div class="main">'
            '<div class="hdr"><h2>Ca doanh thu có vấn đề</h2><div><span class="chip">Kỳ 12/2026 ▾</span><span class="chip on">Trạng thái: Đã sửa ×</span>'
            '<span class="chip">Tìm mã ca…</span><span class="btn">Excel</span></div></div>' + BANG + toast +
            '<div class="bar"><span><span class="bt">Soát doanh thu</span></span><span><span class="btn p">Gửi DVBH (2 ca đã sửa)</span> '
            '<span class="btn">Xuất DS sửa (Excel)</span> <span class="btn">Đánh dấu đã gửi DVBH (không qua API)</span></span></div></div></div>')

VP_OK = vp(TOAST("DVBH đã ghi 2 ca", "#34c759"))
VP_404 = vp(TOAST("DVBH chưa có cổng nhận DS sửa DT (DVBH trả 404) — chưa ca nào được đánh dấu. Tạm gửi bằng “Xuất DS sửa (Excel)” rồi "
                  "“Đánh dấu đã gửi DVBH (không qua API)”.", "#ff3b30"))

MB = ('<div class="mb"><div class="top"><span>Ca DT có vấn đề · 12/2026</span><span class="chip">Lọc ▾</span></div><div style="padding:8px">'
      '<div class="dg"><span><b>SC2612-0457</b><br><small>DT LK 1.390.000 ⇒ 1.300.000</small></span><span class="st toi">Chưa gửi</span></div>'
      '<div class="dg"><span><b>SC2612-0981</b><br><small>DT LK 500 ⇒ 500.000</small></span><span class="st toi">Chưa gửi</span></div>'
      '<div class="dg"><span><b>SC2612-1102</b><br><small>DT SP 0 · đã gửi 22/12</small></span><span class="st da">Đã gửi</span></div></div>'
      + TOAST("DVBH từ chối khoá API — Quản trị kiểm khoá. Chưa ca nào được đánh dấu; tạm dùng “Xuất DS sửa (Excel)”.", "#ff3b30") +
      '<div class="ft"><span class="on">Gửi DVBH (2)</span><span>Xuất Excel</span><span>⋯</span></div></div>')

LOI = ('<table class="lon"><tr><th>Khi nào</th><th>App báo (nguyên câu, rút gọn)</th><th>Ca có bị đánh dấu không</th></tr>'
       '<tr><td>DVBH nhận đủ</td><td>“DVBH đã ghi n ca”</td><td>Có — chuyển <b>Đã gửi DVBH</b></td></tr>'
       '<tr><td>DVBH nhận một phần (lệch số gốc / không tìm thấy ca)</td><td>“DVBH đã ghi n ca · m ca CHƯA ghi (… lệch số gốc, … không tìm thấy)”</td><td>Chỉ ca đã ghi</td></tr>'
       '<tr><td>DVBH chưa có cổng nhận (404)</td><td>“DVBH chưa có cổng nhận DS sửa DT … Tạm gửi bằng Xuất DS sửa (Excel) …” <b>(mới)</b></td><td>Không ca nào</td></tr>'
       '<tr><td>DVBH từ chối khoá (401 / 403)</td><td>“DVBH từ chối khoá API … Quản trị kiểm khoá …” <b>(mới)</b></td><td>Không ca nào</td></tr>'
       '<tr><td>App chưa có khoá DVBH</td><td>“Chưa có khoá API DVBH.”</td><td>Không ca nào</td></tr>'
       '<tr><td>Lỗi khác (mạng, DVBH lỗi)</td><td>“Không gửi được sang DVBH — chưa ca nào được đánh dấu. Thử lại sau, hoặc dùng Xuất DS sửa (Excel) …” <b>(rõ hơn)</b></td><td>Không ca nào</td></tr></table>')

BRD = {
    "ten": "Gửi DS sửa doanh thu sang DVBH qua API — báo lỗi rõ & dự phòng gửi file",
    "ban": 2, "ngay": "26/12/2026", "lan": "nhanh", "ma_may": "TDH-064", "thay": "Thay bản 1",
    "trang_thai": "Đã lên bản thật v0.015 (24/12/2026) · đã gửi thật 25/12: 5/5 + 7/7 ca",
    "tieu_de_phu": "4 bước: ai làm · ở đâu · bấm gì · app ghi gì",
    "phu": "App Mua doanh thu DVBH, màn Số liệu › Ca DT có vấn đề. Mỗi bước: thẻ đầu (ai · ở đâu · khi nào · trạng thái · app ghi), thao tác theo thứ tự, màn hình. "
           "Mã ca, số tiền trong hình là minh hoạ kỳ 12/2026.",
    "hien_trang": [
        "Từ v0.009 (19/12/2026, đã lên bản thật cả 2 bên) nút <b>Gửi DVBH</b> gửi thẳng DS ca đã sửa DT sang DVBH qua API; DVBH ghi thẳng số sửa vào doanh thu ca.",
        "Khi gửi <b>không được</b> (DVBH chưa có cổng nhận, khoá API sai / đã đổi, mạng lỗi) app chỉ báo chung <b>“Không gửi được sang DVBH.”</b> "
        "⇒ người dùng không biết lý do, không biết phải chuyển sang cách gửi file dự phòng.",
        "Tài liệu kỹ thuật mới ghi cách kéo ca từ DVBH, <b>chưa ghi đủ hợp đồng gửi DS sửa</b> ⇒ bên DVBH khó đối chiếu khi sửa / làm lại cổng nhận.",
        "Việc đã làm ở bản v0.015 và <b>lên bản thật 24/12/2026</b> (Worker a1cac939). Ngày 25/12 bấm Gửi DVBH 2 lần trên bản thật: DVBH ghi <b>5 / 5</b> ca "
        "(đợt sửa DT theo file fix dt, TDH-066) và <b>7 / 7</b> ca — không lệch gốc, không lỗi.",
    ],
    "khung_chung": "<b>Khung chung:</b> chỉ sửa màn <b>Số liệu › Ca DT có vấn đề</b> (bảng kiểu Excel, thanh việc đáy), không thêm màn mới. "
                   "Trạng thái ca: <b>S1 Đã sửa · chưa gửi ⇒ S2 Đã gửi DVBH ⇒ S3 DVBH đã sửa</b>; gửi lỗi thì ca <b>giữ S1</b>, không bị đánh dấu sai. "
                   "Không đổi cách tính tiền, không đổi luồng duyệt.",
    "buoc": [
        {"so": 1, "ten": "Sửa doanh thu ca", "mo_ta": "như hiện nay, không đổi",
         "ai": "<b>Nhập liệu · Quản trị</b>", "o_dau_ngan": "Ca DT có vấn đề", "han": "kỳ chưa chốt",
         "o_dau": "Số liệu › <b>Ca DT có vấn đề</b> › bấm 1 ca › <kbd>Sửa DT</kbd>", "khi_nao": "Ca có tiền &lt; 1.000đ, có DT sản phẩm, hoặc DT dịch vụ &gt; 150k",
         "trang_thai": "S1 Đã sửa · chưa gửi", "app_ghi": "Số đúng, số DVBH lúc sửa, ghi chú, người, lúc",
         "thao_tac": ["Bấm ca ⇒ nhập DT SP / LK / DV đúng + ghi chú ⇒ <kbd>Lưu</kbd>.",
                      "App dùng ngay số đúng khi tính tiền phải mua (như sheet FIX DT cũ)."],
         "ghi_lai": ["Dòng sửa DT của ca (giữ qua các lần đồng bộ DVBH).", "Log: “Sửa DT ca SC2612-0457 · DT LK 1.390.000 ⇒ 1.300.000”."]},
        {"so": 2, "ten": "Bấm Gửi DVBH", "mo_ta": "app gửi thẳng sang DVBH, báo kết quả rõ ràng",
         "ai": "<b>Nhập liệu · Quản trị</b>", "o_dau_ngan": "thanh việc đáy", "han": "trước chốt kỳ",
         "o_dau": "Thanh việc đáy › <kbd>Gửi DVBH (n ca đã sửa)</kbd> · tick ca ⇒ <kbd>Gửi DVBH các ca đã tick</kbd>", "khi_nao": "Sau khi sửa xong 1 hoặc nhiều ca",
         "trang_thai": "S2 Đã gửi DVBH", "app_ghi": "Lúc gửi, người gửi “(API)”, kết quả từng ca",
         "thao_tac": ["Không tick ⇒ gửi mọi ca đã sửa chưa gửi của kỳ; có tick ⇒ chỉ các ca đã tick (tối đa 2.000 ca / lần).",
                      "DVBH ghi xong (hoặc số DVBH đã đúng sẵn) ⇒ ca chuyển <b>Đã gửi DVBH</b>.",
                      "Ca DVBH vừa sửa số khác (lệch số gốc) / không tìm thấy ⇒ giữ <b>chưa gửi</b>, thông báo nêu số ca để mở xem lại.",
                      "<b>Mới:</b> gửi không được ⇒ thông báo đỏ nói rõ lý do (DVBH chưa có cổng · khoá bị từ chối · chưa có khoá · lỗi khác) và chỉ sang bước 3; không ca nào bị đánh dấu."],
         "ghi_lai": ["Log: “Gửi DS sửa DT sang DVBH (API) · đã ghi 2 · lệch gốc 0 · không tìm thấy 0”.", "Gửi lỗi: không ghi gì vào ca."],
         "man_hinh": [{"tieu_de": "Màn hình bước 2 — máy tính (gửi được)", "html": VP_OK,
                       "chu_thich": "Gửi xong: thông báo xanh, ca chuyển Đã gửi DVBH."},
                      {"tieu_de": "Màn hình bước 2 — máy tính (DVBH chưa có cổng nhận)", "html": VP_404,
                       "chu_thich": "Thông báo đỏ nói rõ lý do và cách gửi dự phòng; ca vẫn Đã sửa · chưa gửi."},
                      {"tieu_de": "Màn hình bước 2 — điện thoại (khoá bị từ chối)", "html": MB,
                       "chu_thich": "Điện thoại: danh sách thẻ, cùng nút Gửi DVBH, cùng câu báo lỗi."}]},
        {"so": 3, "ten": "Dự phòng khi gửi lỗi", "mo_ta": "gửi file Excel + đánh dấu tay (như cũ)",
         "ai": "<b>Nhập liệu · Quản trị</b>", "o_dau_ngan": "thanh việc đáy", "han": "khi bước 2 báo lỗi",
         "o_dau": "Thanh việc đáy › <kbd>Xuất DS sửa (Excel)</kbd> ⇒ <kbd>Đánh dấu đã gửi DVBH (không qua API)</kbd>", "khi_nao": "Bước 2 báo lỗi và cần gửi ngay",
         "trang_thai": "S2 Đã gửi DVBH", "app_ghi": "Lúc đánh dấu, người đánh dấu",
         "thao_tac": ["<kbd>Xuất DS sửa (Excel)</kbd> ⇒ gửi file cho bên DVBH sửa tay.",
                      "<kbd>Đánh dấu đã gửi DVBH (không qua API)</kbd> ⇒ ca chuyển Đã gửi DVBH. Đánh nhầm ⇒ tick ⇒ <kbd>Bỏ đánh dấu gửi</kbd>."],
         "ghi_lai": ["Log: “Đánh dấu đã gửi DVBH (DS sửa DT) · 2 ca”."]},
        {"so": 4, "ten": "App tự nhận DVBH đã sửa", "mo_ta": "không ai phải bấm",
         "ai": "<b>App</b> (tự động)", "o_dau_ngan": "lần Đồng bộ DVBH sau", "han": "lần đồng bộ kế tiếp",
         "o_dau": "Nút <kbd>Đồng bộ DVBH</kbd> / đồng bộ tự động", "khi_nao": "Số DVBH hiện tại trùng số đã sửa",
         "trang_thai": "S3 DVBH đã sửa", "app_ghi": "Không ghi thêm (tính lúc xem)",
         "thao_tac": ["Đồng bộ DVBH xong ⇒ ca có số DVBH = số đã sửa tự hiện <b>DVBH đã sửa</b> (đủ cả khi gửi API hay gửi file)."],
         "ghi_lai": ["Không thêm dữ liệu."]},
    ],
    "muc_them": [
        {"tieu_de": "Các câu báo sau khi bấm Gửi DVBH", "html": LOI},
        {"tieu_de": "Hợp đồng API với DVBH (đã ghi vào tài liệu kỹ thuật CLAUDE-full.md)",
         "html": '<div class="the chot">App gửi DVBH danh sách ca: mã ca, <b>số đúng</b> (DT SP · LK · DV), <b>số DVBH lúc sửa</b>, lý do “Mua LK: …”, người sửa. '
                 'DVBH trả 5 nhóm: <b>đã ghi · đã đúng sẵn · không tìm thấy · lệch số gốc</b> (DVBH vừa sửa khác ⇒ không ghi đè) · <b>lỗi số</b>. '
                 'Gửi lại cùng ca là an toàn (lần 2 rơi vào “đã đúng sẵn”). Bên DVBH <b>không phải sửa gì</b> — cổng nhận đã chạy từ 19/12/2026.</div>'},
    ],
    "phan_quyen": {"tieu_de": "Phân quyền (không đổi)", "cot": ["Vai", "Làm gì", "Cài thế nào"],
                   "dong": [["<b>Quản trị</b>", "Sửa DT ca · Gửi DVBH · xuất file · đánh dấu / bỏ đánh dấu", "Không đổi"],
                            ["<b>Nhập liệu</b>", "Như Quản trị", "Không đổi"],
                            ["<b>Chỉ xem</b>", "Xem danh sách, trạng thái gửi", "Không đổi"]]},
    "anh_huong": [
        ("Không thay đổi", "Cách tính tiền phải mua / đã mua / cần đặt, luật chốt kỳ, quyền, dữ liệu, giao diện nút (chỉ đổi câu thông báo). Không thêm bảng dữ liệu."),
        ("Hệ thống liên quan", "DVBH: không sửa (cổng nhận có từ v1.814). Không thêm khoá, không thêm tài nguyên Cloudflare (dùng lại khoá DVBH đang có)."),
        ("Chi phí", "Không phát sinh. Đã làm ~0,5 ngày (sửa câu báo lỗi + tài liệu hợp đồng API)."),
        ("Thời gian", "Đã lên bản thật 24/12/2026 (deploy + kiểm ~15 phút)."),
        ("Cách kiểm", "Đã thử local với DVBH giả lập: gửi được ⇒ ca Đã gửi DVBH, người gửi “(API)”; gửi lại ⇒ “Không có ca nào đã sửa cần gửi”; "
                      "DVBH trả 404 ⇒ hiện đúng câu báo mới, ca giữ chưa gửi. Bản thật (đã kiểm): bundle có 0.015 + 2 mã lỗi mới; 25/12 gửi thật 5 / 5 và 7 / 7 ca, ca chuyển Đã gửi DVBH, người gửi “(API)”."),
    ],
    "da_chot": {"ngay": "24/12/2026", "y": [
        "<b>Khi gửi DVBH lỗi:</b> chọn <b>B · báo rõ lý do + chỉ cách gửi dự phòng</b> (DVBH chưa có cổng 404 / từ chối khoá / thiếu khoá / lỗi khác — chưa ca nào bị đánh dấu).",
        "<b>Lên bản thật v0.015:</b> chủ hệ thống duyệt “Deploy v0.015 ngay” — đã lên 24/12/2026 (Worker a1cac939).",
    ]},
    "ban_cu": ['<a href="gui-sua-dt-api-v1.html">bản 1</a> (HTML, 24/12/2026 — chờ duyệt lên bản thật)'],
}

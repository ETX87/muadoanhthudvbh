**Làn:** đầy đủ — thêm vai trò đăng nhập mới cho toàn bộ KTV / CTV / Trạm và luồng xử lý phản ánh liên quan tiền mua linh kiện.

# BẢN NHÁP YÊU CẦU NGHIỆP VỤ (BRD)
**Dự án:** Cổng KTV trên app Mua doanh thu DVBH — tự xem số liệu tiền linh kiện & phản ánh từng ca

---

## 1. Hiện trạng
- App Mua doanh thu DVBH gửi mail cho KTV / CTV / Trạm: **Báo cáo kỳ** (kỳ đã chốt) và **Nhắc cần đặt hàng** (kỳ đang mở). Đã gửi 89 mail thật; kỳ 11/2026 đã chốt
  cho 373 KTV.
- KTV **không tự tra được** ca nào đang bị tính tiền phải mua, phiếu thu nào đã được ghi nhận là đã mua → hỏi lại văn phòng nhiều lần.
- KTV phản hồi rải rác qua trả lời mail, Zalo, điện thoại → khó tổng hợp, dễ sót, không biết phản ánh nào đã xử lý, không có bằng chứng.
- Danh bạ KTV đồng bộ từ app Linh kiện: 1.365 KTV, **1.299 KTV đã có Gmail** (dùng được để đăng nhập).
- Làn triển khai: Đầy đủ — thêm vai trò đăng nhập mới cho toàn bộ KTV / CTV / Trạm và luồng xử lý phản ánh liên quan tiền mua linh kiện.

## 2. Cách làm
- **Các bước kỹ thuật & vận hành:**
  1. Thêm vai trò **KTV**: đăng nhập bằng Gmail KTV đang dùng ở app Linh kiện. Email khớp danh bạ + mã KTV đang hoạt động → tự vào vai trò KTV, gắn đúng mã KTV đó
     (không cần Quản trị duyệt từng người). Email không khớp → "Chờ duyệt" như hiện nay. Mã KTV nghỉ việc / bị khoá bên app Linh kiện → tự mất quyền.
  2. Màn cho KTV (ưu tiên điện thoại, giao diện chuẩn Apple):
     - **Tổng quan kỳ:** còn thiếu kỳ trước, phải mua theo ca, điều chỉnh, đã mua, trừ lương, nợ chốt, cần đặt hàng; chọn được kỳ cũ.
     - **Ca của tôi:** mã ca, ngày hoàn thành, tỉnh / huyện, doanh thu linh kiện, tiền phải mua, lý do không phải mua (B2B, có hoá đơn, vùng không cần mua…);
       bảng lọc / sắp xếp kiểu Excel, điện thoại hiện dạng thẻ.
     - **Chi tiết 1 ca:** thông tin ca + nút **"Báo sai ca này"**.
     - **Phiếu thu đã mua:** ngày, số chứng từ, số tiền được tính là đã mua.
     - **Phản ánh của tôi:** danh sách đã gửi, trạng thái, câu trả lời của văn phòng.
  3. Phía văn phòng: menu mới **"Phản hồi KTV"** — bảng lọc chọn nhiều theo trạng thái (Mới / Đang xử lý / Đã xử lý / Từ chối), kỳ, KTV, loại; số phản ánh mới
     hiện trên menu. Chi tiết phản ánh có luồng ngang Gửi → Tiếp nhận → Xử lý → Trả lời + nút "Xem chi tiết". Thao tác ở thanh hành động đáy: Tiếp nhận ·
     Sửa doanh thu ca (sang màn Ca DT có vấn đề) · Thêm khoản điều chỉnh · Trả lời KTV · Từ chối (bắt buộc lý do).
  4. Mail "Báo cáo kỳ" và "Nhắc đặt hàng" thêm nút **"Xem chi tiết & phản ánh"** dẫn thẳng vào app.
  5. Kế thừa đúng cách tính tiền phải mua / đã mua / nợ chốt và luật chốt kỳ đang chạy — cổng KTV chỉ đọc lại số, không tính theo cách khác.
  6. Mọi thao tác xử lý phản ánh ghi nhật ký (người, lúc, trước / sau).
- **Quy tắc phân công và đối tượng:**
  - KTV / CTV / Trạm: chỉ xem số liệu của chính mình; gửi và xem phản ánh của mình.
  - Phản ánh **theo ca** — loại: Sai doanh thu · Ca không phải của tôi · Ca có hoá đơn · Ca B2B · Khác; nhập số đúng (nếu có) + ghi chú.
  - Phản ánh **chung** — loại: Thiếu phiếu thu tiền về · Sai trừ lương · Khác.
  - Nhập liệu: xem, tiếp nhận, xử lý, trả lời phản ánh. Quản trị: như Nhập liệu + từ chối, cấu hình. Chỉ xem: xem danh sách phản ánh.
  - Kỳ đã chốt vẫn nhận phản ánh; nếu KTV đúng → điều chỉnh ở **kỳ đang mở** bằng khoản điều chỉnh, không mở lại kỳ đã chốt.
- **Thời điểm kích hoạt cập nhật:**
  - Cập nhật tức thời: phản ánh mới → hiện ngay ở menu "Phản hồi KTV" kèm số đếm; văn phòng trả lời / đổi trạng thái → KTV thấy ngay khi mở app.
  - Theo lịch đang có: số liệu KTV đổi theo các lần đồng bộ ca / nhập tiền về của văn phòng; kỳ đang mở ghi rõ "tạm tính đến hôm nay", kỳ đã chốt là số chính thức.
- **Vị trí hiển thị:** App Mua doanh thu DVBH (điện thoại hoặc máy tính) — KTV vào từ nút trong mail hoặc mở app rồi đăng nhập Gmail; văn phòng ở menu "Phản hồi KTV".
- **Yêu cầu bảo mật:** KTV chỉ xem được dữ liệu gắn với mã KTV của chính mình — chặn ở máy chủ, không chỉ ẩn trên giao diện; mọi màn / chức năng khác của văn phòng bị chặn.
  Không hiện tên / số điện thoại khách. Email danh bạ sai / trùng → không tự cấp quyền, Quản trị gán tay.
- **Nội dung xin ý kiến Giám đốc chốt:**
  1. KTV có email khớp danh bạ được tự cấp quyền, hay Quản trị duyệt từng người? (Đề xuất: Tự cấp quyền — 1.299 KTV, duyệt tay không xuể; email không khớp vẫn chờ duyệt.)
  2. KTV có được xem kỳ đang mở (số tạm tính) hay chỉ kỳ đã chốt? (Đề xuất: Xem cả kỳ đang mở, ghi rõ "tạm tính" — để KTV mua bù sớm, khớp mail Nhắc đặt hàng.)
  3. Phản ánh đúng ở kỳ đã chốt xử lý thế nào? (Đề xuất: Điều chỉnh ở kỳ đang mở bằng khoản điều chỉnh, không mở lại kỳ đã chốt — giữ đúng luật chốt kỳ hiện nay.)
  4. Có đọc thư KTV trả lời trực tiếp vào mail không? (Đề xuất: Giai đoạn 1 không — cần thêm quyền đọc hộp thư; giai đoạn 2 làm nếu vẫn còn nhiều KTV trả lời mail.)

## 3. Ảnh hưởng
- **Phạm vi không can thiệp/không thay đổi:** Cách tính phải mua / đã mua / nợ chốt / cần đặt hàng, luật chốt kỳ, quyền của Quản trị / Nhập liệu / Chỉ xem hiện có,
  danh mục, báo cáo và mail đang gửi (chỉ thêm nút dẫn vào app).
- **Hệ thống liên quan:** Dùng danh bạ + trạng thái KTV từ app Linh kiện (đang đồng bộ sẵn) để cấp / thu quyền; không đổi gì bên app Linh kiện, DVBH, MISA.
  Thêm dữ liệu mới: phản ánh, nhật ký xử lý phản ánh, liên kết tài khoản đăng nhập ↔ mã KTV.

## 4. Chi phí
- Không phát sinh chi phí dịch vụ ngoài (đăng nhập Google và gửi mail dùng hạ tầng đang có); 1 người làm (Chuyên gia AI) + 2 KTV thử thật + 1 Nhập liệu thử xử lý.
- Thời gian dự kiến: ~4 ngày làm việc sau khi Giám đốc duyệt (1 ngày vai trò KTV + chặn quyền, 1,5 ngày màn KTV, 1 ngày màn Phản hồi KTV, 0,5 ngày thử với người thật, triển khai, tài liệu).

## 5. Cách kiểm
- Kiểm tra đối soát số liệu: KTV đăng nhập thấy đúng số của mình, khớp màn Tổng hợp KTV của văn phòng (kỳ đã chốt khớp số đã chốt).
- Kiểm tra chặn quyền: dùng 2 tài khoản KTV thử chéo — không xem được ca, số liệu, phản ánh của người kia, không mở được màn của văn phòng kể cả gõ thẳng đường dẫn.
- Kiểm tra cấp / thu quyền: email khớp danh bạ → vào thẳng vai trò KTV; email lạ → Chờ duyệt; KTV bị khoá bên app Linh kiện → mất quyền sau lần đồng bộ danh bạ.
- Kiểm tra luồng phản ánh: KTV gửi "Báo sai ca này" → văn phòng thấy ngay, tiếp nhận, xử lý, trả lời → KTV thấy câu trả lời; nhật ký ghi đủ từng bước.
- Kiểm tra kỳ đã chốt: phản ánh đúng ở kỳ đã chốt → số kỳ cũ giữ nguyên, khoản điều chỉnh hiện ở kỳ đang mở.
- Kiểm tra mail: bấm "Xem chi tiết & phản ánh" trong mail mở đúng app, đúng kỳ; giao diện điện thoại không tràn ngang.

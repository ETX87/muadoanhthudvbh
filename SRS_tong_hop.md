# SRS TỔNG HỢP — App Tiền mua linh kiện theo doanh thu DVBH

> Trạng thái: **bản 2 (2026-12-14)** — đã chốt với chủ hệ thống, cài đủ các màn mục 7 · bổ sung 2026-12-19 (v0.008, đã lên bản thật): màn Ca DT có vấn đề, ID bỏ qua không tính tiền, số dư lấy nợ chốt kỳ trước.

## 1. Mục tiêu

Thay file Excel "BC mua LK" làm tay hằng tháng. Admin chỉ cần **(1) bấm Đồng bộ DVBH** và **(2) tải file Sổ tiền gửi ngân hàng (MISA)**
mỗi thứ 6 → app tự tính cho từng KTV/CTV/Trạm: tiền linh kiện **cần mua** theo doanh thu, **đã mua**, **còn thiếu cần đặt hàng**,
chốt đến thời điểm làm báo cáo.

## 2. Vai trò

| Vai trò | Quyền |
|---|---|
| Quản trị | Toàn quyền: đồng bộ, import, danh mục, cấu hình, chốt kỳ, tài khoản & phân quyền, nhắc nhở (kéo / áp dụng) |
| Nhập liệu | Xem + đồng bộ DVBH, import MISA / ca / khoản tay, điều chỉnh ca |
| Kế toán (TDH-059) | Xem mọi màn + thêm / sửa / xoá phiếu thu tiền về (bắt buộc lý do, có log) + import MISA (màn Đồng bộ & Import chỉ hiện mục MISA) |
| Chỉ xem | Xem mọi báo cáo, xuất Excel |
| GS (TDH-059) | Cổng KTV cho mọi KTV khu vực phụ trách; thẩm định phản ánh DT; gửi phản ánh thay KTV |
| KTV (TDH-059) | Cổng KTV: ca, tiền về, số kỳ của mình; báo tiền về sai / thiếu / thừa, báo sai DT. Tự vào theo Gmail danh bạ app Linh kiện |

Đăng nhập Google; tài khoản mới = Chờ duyệt tới khi Quản trị cấp vai trò (2026-12-14) — trừ KTV có Gmail khớp danh bạ Linh kiện: tự vào vai KTV (TDH-059).
Mọi chỉnh sửa, thay đổi đều lưu nhật ký (người, vai trò, lúc, trước / sau, lý do).

## 3. Kỳ tính

| | Quy tắc |
|---|---|
| Kỳ N — doanh thu DVBH | Ca **hoàn thành** từ 26/(N-1) 00:00 đến hết 25/N (giờ VN) |
| Kỳ N — tiền đã mua | Phiếu thu có **ngày hạch toán** 1/N → hết ngày cuối tháng N (KTV có thêm 5–6 ngày sau ngày 25 để mua) |
| Báo cáo tuần | Số **cộng dồn từ đầu kỳ đến thời điểm làm báo cáo**. Thường làm thứ 6 với dữ liệu đến hết thứ 5 |
| Kỳ đang mở | Từ 26 đến cuối tháng có 2 kỳ chạy song song: kỳ N (doanh thu đã đủ, tiền còn về) và kỳ N+1 (doanh thu bắt đầu). Màn chính mặc định hiện kỳ N cho tới khi chốt |
| Chốt kỳ | Sau khi có file MISA đủ tháng N → Admin bấm **Chốt kỳ N** → "Nợ chốt kỳ" từng KTV thành "Còn thiếu kỳ trước" của kỳ N+1 (số âm = mua dư, vẫn cộng dồn sang kỳ sau) |
| Sửa sau chốt | Kỳ đã chốt **không tính lại**. Sai sót phát hiện sau → điều chỉnh ở kỳ đang mở. Riêng kỳ vừa chốt vẫn mở sửa được cho tới khi kỳ kế tiếp chốt, **mọi lần sửa đều lưu nhật ký** (ai, lúc nào, trước/sau, lý do) |

## 4. Nguồn dữ liệu

### 4.1 DVBH (nút "Đồng bộ DVBH", không chạy theo lịch)
Kéo ca hoàn thành trong kỳ từ app DVBH (`dvbh.dichvu3t.workers.dev`), chỉ các cột cần:

| Trường | Dùng để |
|---|---|
| ID ca | Khoá |
| KTV (ID trong ngoặc) | Gán người |
| Khu vực, Tỉnh, Quận/Huyện/Xã | Lọc vùng không cần mua, nhóm báo cáo |
| Thời gian tiếp nhận, Thời gian hoàn thành | Xác định kỳ, tuần |
| DT sản phẩm, DT linh kiện, DT dịch vụ | DT đã gồm số **sửa doanh thu** trên DVBH (module "Sửa DT · HĐ · BH") |
| Nhóm ca (B2B / ĐMX / KRF / Nước khác) | B2B mặc định không cần mua |
| Có xuất hoá đơn | Đơn linh kiện có hoá đơn của ca, **không phải hoá đơn xuất cho Trạm** (DVBH đã kéo từ app Linh kiện) |
| Mô tả lỗi, Nhóm yêu cầu, Loại yêu cầu | Hiển thị / lọc ở màn Ca DVBH và chi tiết KTV (không dùng để tính tiền) — thêm 2026-12-14 |
| Trạng thái huỷ / lưu trữ | Bỏ ca huỷ |

Đồng bộ lại nhiều lần trong kỳ: ghi đè theo ID ca. Kỳ đã chốt không đồng bộ lại.

### 4.2 File kế toán — "Sổ tiền gửi ngân hàng" MISA (tải lên mỗi thứ 6)
Mẫu: `So_tien_gui_ngan_hang 261130.xlsx` — tiêu đề ở dòng 4, 12 cột: Ngày hạch toán, Ngày chứng từ, Số chứng từ, Diễn giải,
TK đối ứng, Thu, Mã đối tượng, Tên đối tượng, Mã nhân viên, Tên nhân viên, Mục thu/chi, Tên mục thu/chi. Bỏ dòng "Số dư đầu kỳ", "Tổng cộng".
- Mỗi file là luỹ kế từ ngày 1 của tháng → tải lại ghi đè theo **Số chứng từ** (không cộng trùng).
- Phân loại phiếu theo logic sheet **"A3. DATA TIEN VE"** (file "Báo cáo tiền 3T tháng 261130"):
  - Mã NV trống → không phải tiền của KTV.
  - Mã NV = Mã đối tượng, **hoặc** Tên đối tượng = Tên NV, **hoặc** cặp (Mã đối tượng → Mã NV) có trong bảng **Công ty nộp thay**
    → **Mua linh kiện**.
  - Còn lại → **Xuất hoá đơn** (không tính).
- ID KTV = tra **Mã NV** trong bảng **Mã kế toán ↔ ID** (SETTINGS A:B); Nhóm = nhóm của ID (SETTINGS D).
- Được tính là **đã mua** khi: "Mua linh kiện" + có ID + nhóm thuộc nhóm phải mua (Tỉnh MN, Tỉnh MB, BH HCM, BH HN, CTV 24h — đúng tập
  Excel cũ đang tính). Không tính nhóm Dịch vụ HN/HCM, Dịch vụ B2B, DRS, PBH, KDTT, QL, TN, Khác.
- Phiếu "Mua linh kiện" mà Mã NV **không có trong bảng mã** → danh sách "Chưa gán KTV" để Admin gán (lưu vào bảng, lần sau tự khớp).
- Kiểm với dữ liệu thật tháng 11/2026: xem `TONG_HOP_LOGIC.md` mục 5.
- **Sửa từng phiếu thu** (chủ hệ thống 2026-12-18: "cho phép sửa lại nếu tháng đó chưa chốt (thay vì phải import lại cả file)"): màn Tiền về,
  bấm 1 phiếu → tấm sửa (Lưu / Xoá phiếu), thanh đáy "＋ Thêm phiếu thu". Chỉ kỳ chưa chốt, vai trò Nhập liệu / Quản trị. Xoá bắt buộc lý do.
  Cột "Sửa tay" đánh dấu phiếu đã sửa / thêm tay. Import lại file ghi đè phiếu sửa tay và báo số phiếu bị ghi đè.

### 4.3 Import tay khác (Admin)
| Import | Cột tối thiểu | Ý nghĩa |
|---|---|---|
| Tiền trừ lương | Kỳ, ID KTV, Số tiền trừ | Trừ vào nợ (như "Tiền đã giữ") |
| Tiền cắt mã | Kỳ, ID KTV, Số tiền | Tính như **tiền đã mua** (giống phiếu thu kế toán) |

## 5. Quy tắc tính (mỗi ca)

```
Thuộc kỳ           = hoàn thành trong kỳ, hoặc ca được Admin chuyển kỳ
Cần mua?           = KTV KHÔNG nằm trong danh sách Bỏ qua (kỳ chưa chốt)
                     VÀ KHÔNG B2B (mặc định loại, trừ khi bật "Vẫn cần mua" cho từng ca)
                     VÀ khu vực không thuộc DS không cần mua (tỉnh "All" hoặc tỉnh + huyện)
                     VÀ tỉnh không phải Hà Nội / HCM / Bình Dương / Đồng Nai
                     VÀ ca không có xuất hoá đơn
Tỷ lệ              = 55,5% (tỉnh) — 90% HN/HCM giữ trong cấu hình nhưng hiện không dùng
Tiền phải mua      = Cần mua ? Tỷ lệ × DT linh kiện : 0
```

## 6. Quy tắc tính (mỗi KTV, mỗi kỳ)

```
Tổng cần mua      = Σ tiền phải mua các ca + Điều chỉnh (truy thu / truy lĩnh tay, × tỷ lệ)
Đã mua            = Σ phiếu thu kế toán hợp lệ + Σ tiền cắt mã
Nợ chốt kỳ        = Tổng cần mua + Còn thiếu kỳ trước − Đã mua − Tiền trừ lương
Cần đặt hàng      = Nợ chốt kỳ > 0 và KTV đang hoạt động ? Nợ chốt kỳ : 0
```
"Còn thiếu kỳ trước" **mặc định = Nợ chốt kỳ của kỳ trước đã chốt** (chủ hệ thống 2026-12-19: "tháng sau sẽ lấy theo số chốt của kỳ trước
(mặc định) => tháng 12 sẽ lấy theo số cuối tháng 11"). Số dư nhập tay chỉ dùng khi kỳ trước chưa chốt trong app (kỳ đầu tiên).
Doanh thu DVBH của KTV chưa có mã MISA vẫn tính cần mua; mã MISA bổ sung sau (chỉ cần để đối chiếu tiền về).

Danh mục khởi tạo từ sheet **SETTINGS** file "Báo cáo tiền 3T tháng 261130": A:D (922 mã kế toán → ID, tên kế toán, nhóm),
F:H (tỉnh → nhóm dịch vụ), J:L (công ty nộp thay: mã đối tượng → mã NV).

## 7. Màn hình (khung 3 cột, phong cách Apple, bảng kiểu Excel)

| Màn | Nội dung chính |
|---|---|
| Tổng hợp KTV | 1 dòng / KTV: khu vực, tỉnh, còn thiếu kỳ trước, DT linh kiện, cần mua, đã mua, trừ lương, nợ chốt, cần đặt hàng, trạng thái. Chọn kỳ + "chốt đến ngày". Xuất Excel có định dạng, 3 sheet: Cần mua · Chi tiết ca CRM phát sinh doanh thu · Chi tiết tiền về (28/12/2026) |
| Chi tiết KTV (tấm trượt) | Luồng ngang: Còn thiếu kỳ trước → Cần mua → Đã mua → Trừ lương → Còn thiếu. "▾ Xem chi tiết": danh sách ca, phiếu thu, điều chỉnh |
| Ca DVBH | Toàn bộ ca của kỳ với cờ thuộc kỳ / cần mua / lý do không cần mua; nút "Vẫn cần mua" cho ca B2B; chuyển kỳ |
| Tiền về | Phiếu thu đã import: hợp lệ / sai mục / chưa gán KTV |
| Cổng KTV / GS (TDH-059) | Menu riêng 4 mục (+ **Phản ánh**: danh sách, "+ Phản ánh chung", chi tiết có luồng ngang + nhật ký + ảnh; "Báo sai ca này" ở chi tiết ca, bấm phiếu thu để báo tiền về sai / thừa; ≤ 5 ảnh chụp / chọn từ điện thoại). Gốc 3 mục: **Của tôi** (4 thẻ số + chi tiết kỳ / bảng KTV khu vực cho GS), **Ca** (bảng Excel, bấm xem chi tiết ca), **Phiếu thu** (phiếu + khoản tay). GS chọn nhiều KTV trên thanh trên. Điện thoại: thẻ, không tràn ngang |
| Phản hồi KTV (TDH-059, văn phòng) | Bảng phản ánh theo kỳ (Excel, cột Quá hạn), số PA mới trên menu; tick ⇒ Tiếp nhận; chi tiết luồng ngang + ca / phiếu + ảnh; nút Thẩm định đúng / không đúng, Trả lời KTV & đóng, Từ chối (chỉ Quản trị, bắt buộc lý do). GS thẩm định ngay trong cổng (nút trong chi tiết phản ánh). Sai doanh thu: 3 ô DT SP / LK / DV điền sẵn số KTV báo ⇒ "Đúng ⇒ sửa doanh thu ngay"; kỳ đã chốt ⇒ "Đúng ⇒ ghi khoản điều chỉnh". GS xác nhận đúng thì chờ văn phòng áp dụng (GS không đổi số). Phản ánh tiền về: khối "Xử lý tiền về" — Kế toán sửa / xoá phiếu được phản ánh hoặc "+ Thêm phiếu thu" (điền sẵn số tiền, ngày, mã NV), lý do điền sẵn số PA; Kế toán chỉ thao tác trên phản ánh tiền về |
| Duyệt EO doanh thu (TDH-059, chủ hệ thống 30/12/2026) | Menu Số liệu. **Phần phụ, không khoá và không đổi số.** 4 thẻ số (Chưa gửi EO · Cần duyệt lại · EO không duyệt · Đợt chờ EO); bảng "Doanh thu đã sửa, chưa duyệt EO" tick sẵn; bảng "Các đợt gửi EO". Chỉ Quản trị: Chốt đợt, Excel gửi EO, Mở lại / Chốt lại / Huỷ đợt, điền / sửa mã EO, tick ca EO không duyệt + lý do; vai văn phòng khác chỉ xem. Đang chờ EO vẫn sửa được doanh thu ⇒ nhãn "Cần duyệt lại EO" |
| Tra cứu ca (19/12/2026) | Mã ca ở các bảng ca có ↗ mở ca trên app DVBH; chi tiết ca có nút "↗ Mở ca bên DVBH" + khối "Thông tin ca từ Odoo" chỉ tải khi bấm "Đồng bộ từ Odoo" (API ca Odoo của Giám đốc: trạng thái, tiền LK / DV Odoo so với DVBH, sản phẩm, KTV, SLA, lỗi / linh kiện) — chỉ đọc, không tên khách / link ảnh |
| Ca DT có vấn đề | Ca có tiền < 1.000đ, có DT sản phẩm > 0, DT dịch vụ > 150k (số DVBH), **chỉ KTV thuộc danh sách cần mua** (nhóm phải mua — chủ hệ thống 19/12/2026), ẩn và chặn xử lý ca KTV ngoài danh sách (ca đã sửa vẫn hiện). Bấm ca → luồng ngang Phát hiện → Xử lý → Gửi DVBH → DVBH sửa + "▾ Xem chi tiết"; sửa DT (app tính theo số mới) hoặc xác nhận đúng; tick nhiều → xác nhận đúng / gửi DVBH; nút chính "Gửi DVBH" đẩy DS đã sửa sang DVBH qua API, DVBH ghi thẳng doanh thu ca (chủ hệ thống chọn 19/12/2026), không ghi đè ca bên DVBH vừa sửa khác; dự phòng "Xuất DS sửa (Excel)" + đánh dấu tay **Sửa DT có hiệu lực ngay** ("Lưu DT sửa"), cột **Duyệt EO** + dòng cảnh báo khi chưa được EO duyệt |
| Theo tuần | Mỗi tuần (thứ 6 → thứ 5): cần mua phát sinh, đã mua phát sinh, còn thiếu luỹ kế |
| Trừ lương & khoản tay (29/12/2026) | Bảng khoản trừ lương / cắt mã / điều chỉnh theo kỳ hoặc mọi kỳ; thêm, bấm dòng để sửa / xoá, tick xoá nhiều; cảnh báo trùng; kỳ đã chốt cần lý do. Nhập liệu + Quản trị sửa, Chỉ xem chỉ đọc |
| Đồng bộ & Import | Nút Đồng bộ DVBH, tải file MISA, trừ lương, cắt mã; lịch sử lần chạy |
| Danh mục | KTV (đối chiếu mã MISA, đang hoạt động / đã nghỉ), DS khu vực không cần mua, tỷ lệ, điều chỉnh tay |
| Nhắc nhở | Dữ liệu khai báo chưa đủ (KTV mới, chưa mã MISA, chưa nhóm, phiếu chưa gán KTV…) + gợi ý từ app Linh kiện, áp dụng 1 bấm. Mỗi KTV 1 dòng (không trùng cảnh báo). Nút "Bỏ qua" ID không thuộc DVBH (bắt buộc lý do, khôi phục được): ẩn nhắc nhở + kỳ chưa chốt không tính tiền ca / phiếu của ID |
| Quản lý tài khoản (menu Tài khoản, chủ hệ thống 30/12/2026) | 4 thẻ số bấm để lọc (Đã đăng nhập · 7 ngày qua · Chưa đăng nhập · Thiếu Gmail), nút **↻ Đồng bộ ngay** danh bạ Linh kiện, bảng mọi tài khoản + đăng nhập gần nhất; bấm KTV ⇒ hồ sơ. Màn **Lịch sử đăng nhập** |
| Ca xuất hoá đơn (menu Nhập liệu, chủ hệ thống 30/12/2026) | 4 thẻ số (DVBH tự kéo · Nhập trong app · Đã trừ bằng khoản · Chờ ca về), bảng mọi ca có hoá đơn; "＋ Nhập ca hoá đơn" (Excel / dán mã ca) ⇒ **Xem trước** từng ca (đánh dấu / ghi khoản điều chỉnh / chờ ca / không ghi + lý do) ⇒ Ghi; tick ⇒ Bỏ đánh dấu (lý do). Kế toán, Chỉ xem: chỉ đọc |
| Hồ sơ KTV (30/12/2026) | 4 thẻ số của kỳ; tab Các kỳ (bấm 1 kỳ để mở nhanh), Ca, Tiền về, Chi phí, Lịch sử; đổi kỳ trên thanh trên, lọc / tìm / Excel từng bảng |
| Phân quyền tài khoản | (TDH-059) 6 vai trò; cột Phạm vi (mã KTV / khu vực GS) + Tự gắn; KTV chọn mã KTV, GS chọn khu vực bằng ô chọn nhiều có tìm. Thêm / duyệt / đổi vai trò / khoá tài khoản |
| Gửi mail nhân viên (20/12/2026) | Kỳ chưa có trừ lương / chưa có khoản chỉnh doanh thu nào ⇒ cảnh báo trước khi gửi, có đường dẫn sang nơi nhập, không chặn gửi (31/12/2026). Mỗi lượt gửi có tiêu đề / lý do nội bộ, xem + sửa ở Báo cáo gửi (29/12/2026). Bảng người nhận có cột Đổi so với mail trước + Cập nhật gần nhất, khung gửi cho chọn không gửi lại người không đổi số (29/12/2026). Mail kèm 2 file Excel có định dạng của chính KTV đó (ca CRM phát sinh doanh thu, tiền về trong tháng), có ô tắt / bật khi gửi, xem trước và tải lại được (28/12/2026). Mail của người không cần mua tách 2 dòng "Còn thiếu cần đặt hàng: 0" + "Tiền lũy kế sang tháng …: số âm", không ghi "mua dư" (28/12/2026). Nội dung mail phải ghi rõ khoảng ngày của kỳ: ca CRM 26/(N−1) → hết 25/N, tiền về 1/N → hết cuối tháng N (26/12/2026). 4 menu nhánh bên trái (28/12/2026, thay tab thanh trên): Báo cáo kỳ (sau chốt) · Nhắc đặt hàng (giữa kỳ) · Báo cáo gửi (từng đợt: thành công / lỗi / chờ / huỷ / không gửi, bấm xem từng người + lý do, gửi lại mail lỗi, Excel — 28/12/2026) · Hàng đợi. Thẻ: hộp thư gửi (Quản trị bấm kết nối Gmail), chế độ Thử / Gửi thật, số email trong danh bạ (bấm kéo lại từ app Linh kiện), số mail kỳ. Bảng người nhận = đủ mọi KTV đang hoạt động có số liệu trong kỳ, cả 2 loại mail (28/12/2026) (email, lọc đã gửi / chưa gửi theo từng ngày gửi, trạng thái mail, phải mua / đã mua / cần đặt), bấm dòng xem trước mail; tick chọn người; "Gửi mail…" → chọn phạm vi (tất cả / cần đặt > 0 / có phát sinh doanh thu hoặc tiền về trong kỳ / đang tick) + hẹn giờ (tuỳ chọn) + gửi lại người đã nhận (mail nhắc mặc định bật, báo cáo kỳ mặc định tắt); khung xác nhận nêu rõ số người không gửi + lý do (28/12/2026); "Gửi thử cho tôi". Hàng đợi: xem mail, huỷ, gửi lại. Gửi thật từ 20/12/2026 (chủ hệ thống cho phép) |
| Chốt kỳ & Nhật ký | Chốt kỳ, mở sửa kỳ vừa chốt (có lý do), nhật ký sửa |

Công cụ (tìm, lọc, cột, Excel) nằm trên 1 dòng thanh trên; nút tác động (Đồng bộ, Import, Chốt kỳ) ở thanh hành động đáy.

## 8. Yêu cầu phi chức năng
- Cloudflare Workers + D1 + React (giống các app QLBH 3T khác), địa chỉ **muadoanhthudvbh**.dichvu3t.workers.dev. Giờ VN (+7).
- Kéo DVBH qua API JSON gọn mới bên DVBH, gọi bằng Service Binding + `X-API-Key`. Khoá tạo bằng `dat-khoa`: lưu bản gốc vào kho
  `etx87-khoa` trước, rồi mới đặt secret Cloudflare cho cả 2 app. Không ghi giá trị khoá vào tài liệu / git / chat.
- Đồng bộ ~20.000 ca/kỳ trong 1 lần bấm; import file MISA ~4.000 dòng.
- Kỳ đã chốt lưu ảnh chụp số liệu (không phụ thuộc dữ liệu nguồn đổi sau).

## 9. Còn mở
- API gọn phía DVBH (`GET /api/partner/mua-lk/ca`, hợp đồng ở `CLAUDE-full.md`) — chưa làm; dự phòng: tải file Excel ca DVBH.
- 7 KTV có trong "ĐÃ NGHỈ" nhưng Excel T11 để ON — app theo danh sách ĐÃ NGHỈ (chờ xác nhận).

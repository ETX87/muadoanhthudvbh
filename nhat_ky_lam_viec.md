# NHẬT KÝ LÀM VIỆC

## 31/12/2026 — 3TNV-2601401 · TDH-059 (bổ sung) · Nhắc thiếu trừ lương / chỉnh doanh thu trước khi gửi mail · v0.029

**Yêu cầu (nguyên văn):** "tôi muốn khi gửi mail 1 kỳ nào đó, nếu kỳ đó chưa có phí trừ lương, chưa có bất kỳ 1 khoản chỉnh doanh thu nào sẽ hiện 1 cảnh báo để khi chuẩn bị gửi mail người gửi biết được, vì có thể bị quên => nên cần nhắc nhở"
**Đã làm:** khung cam ở màn Gửi mail nhân viên (cả 2 loại mail) và trong khung xác nhận gửi; nút thành "Vẫn gửi N mail"; đường dẫn sang nơi nhập. Chỉ nhắc, không chặn gửi. Không migration, không đổi cách tính.
**Hiểu theo:** 2 mục xét riêng, thiếu mục nào nhắc mục đó; chỉnh doanh thu = ca đã sửa DT + khoản điều chỉnh (kể cả khoản app tự sinh từ ca hoá đơn / phản ánh).
**Kiểm thử (bản sao D1 ở máy, không gửi mail nào):** đủ dữ liệu ⇒ không nhắc; thiếu trừ lương; thiếu cả hai; chỉ có cắt mã ⇒ vẫn nhắc; "Xác nhận DT đúng" không tính là sửa; máy tính + 375px; typecheck + build. Loại Báo cáo kỳ (kỳ đã chốt) dùng chung code, chưa mở xem riêng.
**Deploy:** v0.029, commit `b3f7abe`, Worker `0dd56e52-3996-4014-86cf-42ddb0c34b97` (31/12 08:17), không migration, không gửi mail. Bản thật: trang mở được, đúng 0.029, API chưa đăng nhập 401, đăng nhập thử bị chặn (404), lịch cron giữ nguyên.
Đọc D1 thật: kỳ 11 có 17 khoản trừ lương + 19 điều chỉnh; kỳ 12 có 17 trừ lương + 15 điều chỉnh + 56 ca đã sửa DT ⇒ hiện cả 2 kỳ đều KHÔNG nhắc (đúng). Chưa kiểm màn sau đăng nhập. Quay lui: Worker `ab79ef08` (v0.028).

## 30/12/2026 — 3TNV-2601401 · TDH-059 (bổ sung) · Nhập ca xuất hoá đơn trong app · v0.028

**Yêu cầu (nguyên văn):** "danh sách ca xuất hóa đơn tôi có thể nhập ở đâu được? đã auto kéo về từ linh kiện app chưa?" → "lên kế hoạch làm luôn không cân mã BRD vì đây vẫn là trong luồng mã MAY đang làm chưa xong (dùng mã may cũ đang có)".
Trong kho chưa ghi mã `MAY-` nào của việc này nên ghi theo mã 3TNV / TDH đang có; chủ hệ thống bổ sung mã MAY nếu cần.

**Hiện trạng trước khi làm:** tự kéo đã có (Linh kiện → DVBH → app khi bấm Đồng bộ), chỉ gồm đơn có chọn hoá đơn: 12 ca kỳ 11, 13 ca kỳ 12; app chưa có chỗ nhập.
**Đã làm:** màn Nhập liệu › Ca xuất hoá đơn (Excel / dán mã ca, xem trước, ghi, bỏ đánh dấu); kỳ mở = đánh dấu, kỳ chốt = khoản điều chỉnh, ca chưa có = chờ; migration `0019`; cảnh báo ở mục tải file ca DVBH dự phòng.
**Kiểm thử (bản sao dữ liệu thật, file thật 11 ca):** 20 / 20 tình huống (8 ca kỳ 11 ⇒ khoản −2.117.880 ở kỳ 12, 3 ca chờ; 3 người bấm cùng lúc chỉ 1 lần ghi; nhập lại không trừ 2 lần; KTV khác không đổi; đồng bộ lại không mất; chặn chốt lại kỳ 11;
vai Chỉ xem / Kế toán không ghi được); trình duyệt máy tính + 375px. Kỳ 11 tính lại bằng mã mới so số đã chốt: 373 KTV, 0 lệch. `doi_chieu_202611.py` không chạy được vì file MISA gốc T11 không còn trên máy.
**Hiểu theo:** ghi chú "Tính công ca" trong file = vẫn tính công cho KTV, chỉ không phải mua linh kiện (chờ chủ hệ thống xác nhận nếu khác).
**Deploy:** v0.028, commit `9f4b060`, Worker `ab79ef08-e69b-4f84-a6a6-65e452a90dcf`; sao lưu D1 trước deploy (33 MB, để ở máy, đã nạp thử lại đủ); migration 0019 chạy sạch, số ca / khoản / mail không đổi. Bản thật: trang mở được, API chưa đăng nhập đều 401, cron chạy.
Không nhập 11 ca, không gửi mail. Chưa kiểm màn sau đăng nhập. Quay lui: Worker `1778c4bb` (v0.027).
**Kiểm bản thật (chủ hệ thống ghi 30/12 23:57, đọc lại 23:58):** 11 ca đã ghi — 8 ca kỳ 11 của 1 KTV ⇒ 8 khoản điều chỉnh −264.735 ở kỳ 12, tổng **−2.117.880**, đúng số xem trước; 3 ca (SC26102199, SC261021428, SC261008577) chờ ca về.
Không có khoản điều chỉnh nhập tay trùng; số chốt kỳ 11, 40.184 ca và 318 mail không đổi; nhật ký app có đủ 11 ca liên quan. 3 ca còn lại: chủ hệ thống báo "3 ca này là từ tháng 10" ⇒ thuộc kỳ 10, trước khi app có dữ liệu, sẽ không tự về; để "Chờ ca về" không đổi tiền.
Tra file Excel "BC mua LK 1026-1125" (sheet BITRIX KỲ TRƯỚC, chỉ đọc): cả 3 ca của cùng KTV đó, kỳ 202610, chưa ghi hoá đơn đỏ, kỳ 10 **đã tính phải mua** — DT LK 1.867.000 + 735.000 + 735.000 = 3.337.000 × 55,5% = **1.852.035**.
Nếu trừ thì nhập tay khoản điều chỉnh −1.852.035 ở kỳ 12 (cùng cách Excel cũ truy lĩnh ca có hoá đơn đỏ của kỳ trước).
**Đã ghi 31/12 00:17** theo yêu cầu "Đồng ý, em ghi giúp": 1 khoản điều chỉnh −1.852.035 ở kỳ 12 (khoản số 68, ghi thẳng D1 thật bằng SQL có chặn trùng, kèm dòng nhật ký app; người ghi "Claude (chủ hệ thống yêu cầu)").
Đọc lại: KTV đó có 9 khoản, tổng −3.969.915; cần đặt kỳ 12 từ 10.456.442 còn 6.486.527 (tính trên bản sao cùng dữ liệu, KTV khác không đổi); số ca / phiếu thu / mail không đổi.

## 30/12/2026 — 3TNV-2601401 · TDH-059 (bổ sung cho Cổng KTV) · Quản lý tài khoản, đồng bộ danh bạ, hồ sơ KTV · v0.027

**Yêu cầu (nguyên văn):** "bổ sung thêm mục quản lý danh sách người đăng nhập, thời gian đăng nhập gần nhất theo từng tài khoản. thêm nút đồng bộ thủ công danh sách tài khoản từ bên app linh kiện sang. => hiện tại ktv đăng nhập làm sao hệ thống xác định
được danh sách ca nào của ktv? => hiện thêm mục quản lý tài khoản => ấn vào sẽ có danh sách các ca trong kỳ của ktv, danh sách tiền trong kỳ của họ, bảng tóm tắt các kỳ doanh thu, lịch sử, các chi phí. có thể ấn vào để mở nhanh từng kỳ để kiểm tra, đánh giá, tìm kiếm"

**Đã làm:** menu **Tài khoản** (Quản lý tài khoản · Lịch sử đăng nhập); nút ↻ Đồng bộ ngay; màn **Hồ sơ KTV** 5 tab; không có migration.
**Sửa kèm:** (1) GS nằm trong danh bạ Linh kiện sẽ bị tự gắn thành KTV khi đăng nhập ⇒ nay chờ Quản trị gán khu vực; (2) đổi Gmail / thêm mã bên Linh kiện trước đây không cập nhật vào tài khoản đã có ⇒ nay cập nhật khi đồng bộ;
(3) danh bạ trả về rỗng trước đây sẽ xoá sạch danh bạ (khoá oan mọi KTV) ⇒ nay giữ bản cũ và báo lỗi.
**Kiểm thử (bản sao dữ liệu thật + app Linh kiện giả lập):** 15 / 15 tình huống API (hồ sơ 8 KTV × 2 kỳ khớp Tổng hợp, KTV bị chặn, đổi Gmail, thêm mã, đồng bộ 2 lần không đổi) + GS chờ duyệt + danh bạ rỗng bị chặn; trình duyệt máy tính + 375px; typecheck + build.
**Deploy:** v0.027, commit `af3e66f`, Worker `1778c4bb-4448-414a-94ce-933f30f3b6fb`, không migration, không gửi mail. Bản thật: trang mở được, 7 API mới / cũ chưa đăng nhập đều 401, đăng nhập thử bị chặn (404), lịch cron giữ nguyên. Chưa kiểm màn sau đăng nhập. Quay lui: Worker `0bdebb14` (v0.026).
**Kiểm bản thật (chủ hệ thống, 30/12 23:09):** bấm ↻ Đồng bộ ngay chạy được với app Linh kiện thật — 1.386 KTV, 1.319 có Gmail, thêm 1, bớt 1, 0 tài khoản đổi mã. Sau đồng bộ: 1.207 KTV đang làm, 1.173 có Gmail, 34 thiếu Gmail.
Còn chờ kiểm: hồ sơ KTV, gán khu vực GS, KTV đăng nhập thật (chưa có tài khoản KTV / GS nào), màn đồng ý Google đã mở cho mọi Gmail chưa, kết nối Drive.

## 30/12/2026 — 3TNV-2601401 · TDH-059 · Triển khai Cổng KTV theo BRD bản 12 (đang làm — kế hoạch chia phần; mục trước ghi nhầm ngày 31/12)

**Yêu cầu (nguyên văn):** "dùng mã này triển khai đi" (TDH-059 trên Mây: Đang làm, Giao việc EO 3TNV-2601401). Phạm vi: đúng BRD `thiet-ke/cong-ktv.html` bản 12.

**Chia phần (mỗi phần 30–45 phút, xong phần nào commit + dừng báo phần đó):**
- **A. Nền vai trò & log:** (1) migration vai trò mới Kế toán / GS / KTV, liên kết tài khoản ↔ mã KTV, khu vực GS, cột vai trò trong nhật ký; phân quyền + phạm vi dữ liệu
  phía máy chủ; KTV đăng nhập tự gắn theo Gmail danh bạ Linh kiện · (2) màn Tài khoản: vai trò mới, gán tay mã KTV / khu vực GS · (3) Kế toán: quyền tiền về + import MISA,
  lý do bắt buộc khi sửa tiền về, mọi thao tác ghi ghi kèm vai trò.
- **B. Màn KTV / GS:** (4) API "của tôi" (tổng quan kỳ, ca, phiếu thu) có phạm vi · (5) giao diện Cổng KTV máy tính + điện thoại · (6) GS: bảng tổng khu vực + chọn KTV.
- **C. Phản ánh:** (7) bảng phản ánh + nhật ký, API gửi (theo ca, theo phiếu thu, chung), hạn phản ánh · (8a) ảnh Google Drive · (8b) giao diện gửi kèm ảnh + Phản ánh của tôi (GS gửi thay) ·
  (9) menu Phản hồi KTV (tiếp nhận, GS thẩm định, từ chối, trả lời) · (10) Kế toán xử lý phản ánh tiền về.
- **D. Đợt duyệt sửa DT:** (11) sửa DT thành đề nghị chờ duyệt · (12) gom đợt (nút + lịch T6 16:00 / ngày 25) + tờ trình đợt (tick, trả về, từ chối, khoản điều chỉnh, ghi DVBH) ·
  (13) nối App Nhiệm vụ EO (cần BOD cấp khoá) — 1 dòng thẩm định / người, 1 việc / đợt, Giám đốc khi đợt > 20 triệu.
- **E. Hoàn thiện:** (14) mail thêm đường dẫn riêng "Xem chi tiết & phản ánh" · (15) Nhật ký lọc theo người / vai trò + lịch sử từng đối tượng · (16) thử người thật, deploy, hướng dẫn.

**Phần 1 — xong (30/12):** migration `0011` (vai trò mới, liên kết tài khoản ↔ mã KTV, khu vực GS, vai trò trong nhật ký); phân quyền 6 vai trò + phạm vi dữ liệu GS / KTV
chặn ở máy chủ; KTV mở app lần đầu tự gắn theo Gmail danh bạ Linh kiện (có log); Kế toán ghi được tiền về + import MISA; mọi dòng nhật ký có vai trò.
Kiểm thử: typecheck + build; local 6 tài khoản thử (`@example.test`) × 7 đường đúng ma trận; đã xoá dữ liệu thử. Chưa deploy (deploy khi đủ các phần).

**Phần 2 — xong (30/12):** màn Tài khoản & phân quyền: 6 vai trò, cột Phạm vi (mã KTV / khu vực GS) + Tự gắn; Quản trị gán tay mã KTV (1 Gmail nhiều mã) và khu vực GS
bằng ô chọn nhiều có tìm (danh bạ Linh kiện); máy chủ kiểm mã / khu vực có thật; nhật ký phân quyền ghi trước / sau đủ phạm vi. Bổ sung lại câu phân quyền vai văn phòng
trong TONG_HOP_LOGIC (bị mất ở phần 1). Kiểm thử: typecheck + build; local API (thiếu / sai khu vực, sai mã KTV ⇒ lỗi rõ; đúng ⇒ lưu + log) + mở form GS trên trình duyệt.

**Phần 3 — xong (30/12):** Kế toán sửa / thêm / xoá phiếu thu ở màn Tiền về + import MISA (màn Đồng bộ & Import chỉ hiện mục MISA); sửa / thêm phiếu bắt buộc lý do
(mọi vai trò); rà 32 thao tác ghi — bổ sung nhật ký luôn ghi cho đồng bộ DVBH, import ca DVBH, import MISA, đồng bộ danh bạ Linh kiện, gửi ngay mail.
Kiểm thử: typecheck + build; local Kế toán: sửa / thêm không lý do ⇒ lỗi rõ, xoá khoản tay ⇒ 403; màn Nhập liệu chỉ còn mục MISA. Đã xoá dữ liệu thử.

**Phần 4 — xong (30/12):** API cổng KTV / GS `routes/toi.ts` (phạm vi, tổng quan kỳ, ca, phiếu thu + khoản tay), chặn phạm vi ở máy chủ, kỳ đã chốt dùng số chốt.
Kiểm thử: typecheck; local kỳ 11 — số KTV thấy khớp màn văn phòng (120 ca, 8.504.820 / 7.808.820); GS thấy đủ 2 KTV khu vực; KTV xem mã khác, GS xem khu vực khác,
Admin gọi /toi đều bị chặn. Chưa thử kỳ đã chốt ở local. Đã xoá dữ liệu thử.

**Phần 5 — xong (30/12):** giao diện Cổng KTV: menu riêng (Của tôi · Ca · Phiếu thu), 4 thẻ số + nhãn tạm tính / chính thức, GS có bảng KTV khu vực + ô chọn KTV;
màn văn phòng không hiện với vai này; ca DT LK = 0 ghi "Không có DT LK". Kiểm thử: typecheck + build; trình duyệt local KTV + GS máy tính, Ca trên điện thoại 375px
(thẻ có ngày · tỉnh, không tràn ngang). Đã xoá dữ liệu thử.

**Phần 7 — xong (30/12):** migration `0012_phan_anh` (phản ánh + nhật ký phản ánh); API gửi phản ánh theo ca (sai DT, không phải ca của tôi, có hoá đơn, B2B, khác),
theo phiếu thu (tiền về sai / thừa), chung (tiền về thiếu, sai trừ lương, khác); GS gửi thay KTV; gửi lại cùng đối tượng = bổ sung; hạn phản ánh (kỳ mở / 5 ngày làm việc sau
mail Báo cáo kỳ); hạn trả lời 2 ngày làm việc; xem danh sách + chi tiết có nhật ký. Ngày làm việc chỉ bỏ Chủ nhật (chưa có danh mục ngày lễ). Ảnh đính kèm chưa làm
(cần nơi lưu ảnh — hỏi chủ hệ thống khi làm giao diện phần 8). Kiểm thử: typecheck; local 11 tình huống (gửi, bổ sung, ngoài phạm vi, phiếu thừa, thiếu tiền về, loại sai,
nội dung rỗng, GS gửi thay, GS chưa chọn KTV, quá hạn ⇒ 409 hạn 07/12, chưa gửi báo cáo kỳ ⇒ vẫn được). Đã xoá dữ liệu thử, trả kỳ 11 local về như cũ.

**Phần 8a — xong (30/12):** yêu cầu (nguyên văn) "có kèm ảnh, tham khảo cách thêm ảnh ở app linh kiện => dùng chung màn Oauth đăng nhập bên linh kiện app".
Ảnh lưu Google Drive như app Linh kiện (không tạo tài nguyên Cloudflare mới): migration `0013`, Quản trị kết nối Drive ở Tài khoản & phân quyền, API tải ảnh (kiểm đúng là
ảnh, ≤ 10 MB, hạn mức / ngày), phản ánh nhận tối đa 5 link Drive. Đăng nhập dùng chung OAuth app Linh kiện: kiểm thấy app này đang dùng client khác ⇒ chuyển khi deploy
(cần thêm 3 đường dẫn trả về vào OAuth Client Linh kiện + kết nối lại Gmail). Kiểm thử: typecheck + build; local: KTV không kết nối Drive được, file giả / SVG bị từ chối,
PNG thật khi chưa kết nối ⇒ báo rõ + trả lượt, link ảnh ngoài / javascript: bị loại. Chưa thử tải ảnh thật lên Drive (cần OAuth thật). Đã xoá dữ liệu thử.

**Phần 8b — xong (30/12):** giao diện phản ánh: "Báo sai ca này" (chi tiết ca), bấm phiếu thu để báo tiền về sai / thừa, mục Phản ánh (danh sách, "+ Phản ánh chung" — GS chọn KTV,
chi tiết có luồng ngang + nhật ký + ảnh), tấm gửi dùng chung có số đúng theo loại + nội dung + ≤ 5 ảnh chọn / chụp. Kiểm thử: typecheck + build; trình duyệt local KTV gửi
"Sai doanh thu" (DT LK đúng 1.200.000) ⇒ hiện PA ở mục Phản ánh, chi tiết luồng: Gửi xong · Thẩm định đang chờ (hạn 01/01/2027) · nhật ký; điện thoại 375px không tràn.
Chưa thử tải ảnh thật (cần kết nối Drive thật — phần 16). Đã xoá dữ liệu thử.

**Phần 9 — xong (30/12):** menu văn phòng **Phản hồi KTV** (Quản trị / Nhập liệu / Kế toán / Chỉ xem xem; số phản ánh mới trên menu): bảng theo kỳ (cột Quá hạn),
tick nhiều dòng ⇒ Tiếp nhận (P1 → P2); chi tiết có luồng ngang Gửi → Thẩm định → Duyệt → Trả lời + chi tiết ca / phiếu + số KTV báo + ảnh; Thẩm định đúng (⇒ P3 chờ duyệt) /
không đúng (⇒ P5, bắt buộc ghi chú), Trả lời KTV & đóng (⇒ P4), Từ chối chỉ Quản trị (bắt buộc lý do). GS thẩm định ngay trong cổng (chỉ KTV khu vực mình). Mọi bước ghi
`phan_anh_log` + nhật ký (người, vai trò). Kiểm thử local 17 tình huống API: tiếp nhận 2 PA, thẩm định đúng / sai, thẩm định lại PA đã đóng ⇒ 409, trả lời thiếu ⇒ 400,
Nhập liệu từ chối ⇒ 403 (tiếp nhận được), GS ngoài khu vực ⇒ 404, GS / KTV gọi `/phan-hoi` ⇒ 403, GS khu vực thẩm định ⇒ P3, Quản trị từ chối thiếu lý do ⇒ 400 rồi được;
KTV gửi trùng loại đang mở ⇒ bổ sung, gửi lại sau khi đóng ⇒ PA mới. Trình duyệt: số "1" trên menu, chọn kỳ 12, mở PA, ghi chú + "Thẩm định: đúng" ⇒ Chờ duyệt, số menu về 0.
Đã xoá dữ liệu thử. Lưu ý: màn mở mặc định kỳ đang xem, số trên menu đếm mọi kỳ.

**Phần 10 — xong (30/12):** Kế toán xử lý phản ánh **tiền về** (sai / thừa / thiếu) ngay trong chi tiết phản ánh ở màn Phản hồi KTV: khối "Xử lý tiền về" có
"Sửa phiếu thu này" (sai), "Sửa / xoá phiếu này" (thừa), "+ Thêm phiếu thu" (thiếu — điền sẵn số tiền, ngày, mã NV kế toán của KTV, diễn giải có số PA); lý do điền sẵn
"PA-n · loại · KTV". Lưu xong: nhật ký ghi `… · PA-n`, nhật ký phản ánh ghi ô đổi (vd số tiền 600.000 → 650.000), PA đang Mới tự sang Đang thẩm định, ô trả lời điền sẵn
→ "Trả lời KTV & đóng". Kế toán được tiếp nhận / thẩm định / trả lời chỉ phản ánh tiền về (loại khác ⇒ 403), không được từ chối. Kỳ đã chốt không sửa phiếu được ⇒ thẩm định
đúng để vào đợt duyệt (khoản điều chỉnh — phần 12). Kiểm thử local: Kế toán tiếp nhận [tiền về, khác] ⇒ chỉ nhận 1; trả lời / thẩm định PA khác ⇒ 403; từ chối ⇒ 403; sửa phiếu
kèm PA không phải tiền về ⇒ 400, kèm PA đã đóng ⇒ 409; xoá thiếu lý do ⇒ 400. Trình duyệt (Kế toán): PA-12 sửa phiếu 600.000 → 650.000 ⇒ chi tiết hiện 650.000 ⇒ trả lời
& đóng ⇒ KTV thấy Đã xử lý + câu trả lời; PA-13 thêm phiếu (điền sẵn đúng) rồi xoá qua API ⇒ nhật ký phản ánh đủ 3 dòng. Lúc dọn, lệnh trả phiếu thử về bản gốc bị lỗi
và file lưu bản gốc đã lỡ xoá ⇒ dựng lại từ nhật ký sửa (chỉ 2 ô đổi: tên đối tượng, số tiền) + phiếu cùng mã đối tượng; đã kiểm phiếu về đúng 600.000, bỏ dấu sửa tay
(chỉ D1 local). Đã xoá dữ liệu thử.

**Phần 11 — xong (30/12):** sửa DT thành **đề nghị chờ duyệt** (BRD bản 12 "Sửa DT chỉ có hiệu lực sau khi đợt được duyệt"). Migration `0014` bảng `de_nghi_dt`
(mã SDT-n; 'cho' → duyệt / trả về / từ chối ở phần 12, 'huy'). Màn Ca DT có vấn đề: "Lưu DT sửa" ⇒ "Đề nghị sửa DT" (bắt buộc ghi chú), thẻ "Đề nghị sửa · chờ duyệt",
cột DT LK đề nghị, luồng thêm mốc Duyệt; Xác nhận đúng / Bỏ xử lý bỏ qua ca đã sửa (trước đây 2 nút này đổi số ngay). Phản ánh Sai DT: 3 ô SP / LK / DV điền sẵn,
thẩm định đúng (văn phòng / GS) ⇒ SDT gắn PA; từ chối / đóng PA ⇒ huỷ SDT. `tinh.ts` không đổi. Lưu ý: từ bản này văn phòng chưa sửa DT có hiệu lực được cho tới khi có
đợt duyệt (phần 12) — chưa deploy nên không ảnh hưởng bản thật. Kiểm thử local: lập SDT-1 (ca DT LK 857.000 ⇒ 500.000) ⇒ số tính + cần mua (475.635) giữ nguyên;
trùng số ⇒ 400; lập lại ⇒ SDT-1 'huy' + SDT-2; KTV báo sai DT ca 2, thẩm định đúng không gửi số ⇒ SDT-3 lấy LK KTV báo 100.000, SP / DV đang tính; Bỏ xử lý ca 2 không
huỷ SDT của PA, ca 1 huỷ SDT-2; từ chối PA ⇒ SDT-3 huỷ; Xác nhận đúng [ca đã sửa, ca thường] ⇒ bỏ qua 1, xác nhận 1. Trình duyệt: PA-16 hiện 3 ô (LK 120.000 KTV báo,
đang tính 200.000) ⇒ thẩm định đúng ⇒ màn Ca DT có vấn đề thẻ "chờ duyệt: 1", tấm ca ở mốc Duyệt, dòng ⏳ SDT-4 (từ PA-16). Phát hiện + sửa: văn phòng lập lại đề nghị
trên ca có đề nghị từ PA làm mất liên kết PA ⇒ đề nghị mới giữ `pa_id` (kiểm: SDT-5 pa_id 16). Đã xoá dữ liệu thử.

**Phần 12a — xong (30/12):** đợt duyệt sửa DT (BRD bước 5). Migration `0015` bảng `dot_duyet` + cột `de_nghi_dt.tien_doi`. Menu Phản hồi KTV › **Đợt duyệt sửa DT**:
Nhập liệu / Quản trị "Gom đợt trình duyệt (N)" ⇒ tờ trình `ĐD-<yymm>-<nn>` (tiền phải mua đổi = tỷ lệ × chênh DT LK, ca không cần mua = 0; tổng |đổi| > 20 triệu ⇒ cờ cần
Giám đốc; hạn duyệt 2 ngày làm việc). Quản trị mở tờ trình: luồng Gom → Duyệt → Ghi DVBH → Trả lời KTV, bảng đề nghị mặc định tick; "Duyệt N dòng ⇒ ghi DVBH" — dòng tick ghi
`ca_sua_dt` 'sua' (lúc này mới đổi số tính) + gửi DVBH ngay + phản ánh P4 kèm câu trả lời; dòng bỏ tick = trả về (bắt buộc lý do: phản ánh về P2, đề nghị văn phòng về hàng
chờ đợt sau); ca thuộc kỳ đã chốt tự trả về; "Từ chối dòng đã tick" (lý do) ⇒ phản ánh P5. DVBH lỗi ⇒ báo rõ, ca giữ "Đã sửa · chưa gửi" (gửi lại ở Ca DT có vấn đề).
Kiểm thử local: gom rỗng ⇒ 400; 1 đề nghị văn phòng (857.000 ⇒ 500.000) + 1 từ PA-17 (250.000 ⇒ 100.000) ⇒ Nhập liệu gom ĐD-2612-01, giảm 281.385 (= 198.135 + 83.250);
Nhập liệu duyệt ⇒ 403; trả về thiếu lý do ⇒ 400; duyệt SDT-1 + trả về SDT-2 ⇒ ca 1 tính DT LK 500.000, cần mua 475.635 ⇒ 277.500, PA-17 về P2, DVBH báo
`CHUA_CO_KHOA_DVBH` (máy local không có khoá), đợt "xong"; duyệt lại ⇒ 409; thẩm định lại PA-17 ⇒ gom ĐD-2612-02 ⇒ từ chối thiếu lý do 400, có lý do ⇒ PA-17 P5 + lý do.
Trình duyệt: tờ trình luồng 4 mốc, bảng trạng thái dòng. Đã xoá dữ liệu thử. Còn 12b: khoản điều chỉnh kỳ đã chốt + lịch tự gom.

**Phần 12b — xong (30/12):** (1) **Khoản điều chỉnh** cho phản ánh đúng của kỳ ĐÃ CHỐT (migration `0016`): thẩm định đúng ⇒ app tự tính số, chờ duyệt trong đợt; duyệt ⇒ ghi
Khoản tay "Điều chỉnh" vào kỳ đang mở, số chốt kỳ cũ giữ nguyên, DT đúng vẫn gửi DVBH. Đủ 8 loại phản ánh, có ô "Mã KTV đúng" (nhận khoản ngược dấu). (2) **Tự gom** 16:00 thứ Sáu +
ngày 25 bằng cron mỗi phút sẵn có (không thêm tài nguyên). (3) Nút **Gửi lại DVBH** ở tờ trình. Vá lỗ hổng 12a: đề nghị văn phòng có kỳ bị chốt lúc chờ duyệt trước đây trả về hàng chờ
rồi gom lại mãi ⇒ nay thành khoản điều chỉnh. Thêm chặn tính 2 lần: 1 ca / phiếu chỉ 1 khoản; chốt lại kỳ đã có khoản điều chỉnh ⇒ chặn tới khi xoá khoản đó; 2 người duyệt cùng lúc
không sinh trùng. Kiểm thử trên BẢN SAO D1 local, DVBH giả: 33 / 33 đúng (giờ gom, mỗi ngày 1 đợt, 7 loại phản ánh kỳ đã chốt, duyệt 6 trả về 1, tổng điều chỉnh kỳ 12 khớp, gửi DVBH lỗi
rồi gửi lại, duyệt đồng thời); trình duyệt xem tờ trình + chi tiết PA kỳ đã chốt. Chưa thử: DVBH thật, cron trên Cloudflare. Còn hở: đợt > 20 triệu mới gắn cờ, CHƯA chặn chờ Giám đốc (phần 13).

**Phần 14 — xong (30/12, làm trước phần 13 vì phần 13 chờ khoá EO):** mail Nhắc đặt hàng + Báo cáo kỳ có nút **"Xem chi tiết & phản ánh"** = đường dẫn riêng từng KTV
(`/toi?ky=…&ktv=…`, mở đúng kỳ của mail), kèm câu "Có sai sót? Bấm nút để xem và phản ánh trên app…" thay cho trả lời thư. Đăng nhập Google xong quay lại đúng trang đang mở
(trước đây luôn về trang chủ); chỉ nhận đường dẫn trong app. Mở đường dẫn của người khác ⇒ báo rõ + Xem trang của tôi / Đổi tài khoản Google; Gmail lạ ⇒ hướng dẫn đăng nhập
đúng Gmail; KTV nhiều mã có ô chọn mã; vai văn phòng mở đường dẫn ⇒ Tổng hợp KTV, mở sẵn KTV đó. Sửa kèm: "Của tôi" lúc đang tải hiện 0 / "Đã đủ" ⇒ "Đang tải số liệu…";
"âm = mua dư" ⇒ "Tiền lũy kế sang tháng …" cho khớp mail. Kiểm thử trên bản sao D1 local: 2 loại mail đúng đường dẫn; 12 đường dẫn xấu (web lạ, `//`, `/api`, quá dài…) đều về trang chủ;
KTV 1 mã, KTV 2 mã, KTV mở của người khác (API 403), Gmail lạ, Quản trị; 375px không tràn. Chưa thử: đăng nhập Google thật (phần 16).

**Phần 15 — xong (30/12):** màn **Nhật ký**: ≡ Bộ lọc theo người, vai trò, hành động (chọn nhiều), từ – đến ngày, tìm mã ca / số phiếu / PA- / KTV / lý do — lọc ở máy chủ trên toàn bộ
nhật ký, hiện 1.000 dòng mới nhất + báo tổng; cột "Thay đổi" đọc thành câu (Số tiền: 601.000 → 600.000), bấm dòng xem bảng Trước / Sau. **"▾ Lịch sử sửa"** trong chi tiết ca (Ca DVBH — nay bấm dòng
mở được chi tiết, Ca DT có vấn đề) và phiếu thu (Tiền về; kỳ đã chốt / vai chỉ xem mở được bản chỉ đọc). Phản ánh đã có nhật ký riêng từ phần 8 – 9, nay ghi tên vai trò tiếng Việt. Vá 2 lỗ hổng lưu vết:
(1) thao tác hàng loạt chỉ ghi 5 – 20 mã đầu ⇒ migration `0017` `nhat_ky_doi_tuong` lưu đủ mọi mã; (2) import MISA ghi đè / xoá phiếu sửa tay không để lại dấu ở phiếu ⇒ nay ghi từng phiếu, số trước / sau.
Kiểm thử trên bản sao D1 local: 28 tình huống đúng (ca thứ 30 của lô 30 ca, dòng nhật ký cũ, mã gần giống không dính nhau, MISA ghi đè, gom / duyệt / trả về đợt, nhiều vai trò = HOẶC, ký tự lạ,
KTV gọi nhật ký ⇒ 403, không có đường xoá); trình duyệt 1440 + 375 không tràn. Giới hạn: thao tác hàng loạt TRƯỚC phần 15 chỉ tra được các mã đã ghi trong nhật ký cũ.

**Phần 13 — xong (30/12), đổi hướng theo yêu cầu (nguyên văn):** "EO chỉ dành cho trường hợp sửa doanh thu => sẽ tổng hợp thành 1 danh sách rồi gửi EO phê duyệt 1 lần. ko cần khóa, sẽ cho admin 1 giao
diện tổng những phát sinh doanh thu cần gửi EO trong đợt => admin vào chốt đợt gửi, điền mã EO sau khi được duyệt. (trong khi chờ duyệt thì doanh thu được sửa vẫn tính bt, chỉ là hiện nhắc nhở, doanh thu chưa duyệt EO
thôi - không ảnh hưởng cả luồng) => khi đợt chờ duyệt EO chưa duyệt thì các đơn đang chờ duyệt sẽ vẫn cho sửa doanh thu, chỉ là hiện lại trạng thái cảnh báo doanh thu cần duyệt lại EO => admin có thể mở lại đợt chờ
duyệt EO để cập nhật lại hoặc chờ EO đó được duyệt rồi lại tạo lại đợt duyệt EO mới => như vậy duyệt EO là phụ, không ảnh hưởng đến hệ thống chung".
- **13a — xong, phần máy chủ:** sửa DT ghi số NGAY (thay "chờ duyệt mới đổi số" của phần 11 – 12); sổ theo dõi EO `lib/eoDt.ts`, migration `0018`; đợt EO: chốt / mở lại / chốt lại / huỷ / điền mã EO / đánh dấu dòng EO không duyệt;
  bỏ tự gom theo lịch, bỏ nối App Nhiệm vụ. GS thẩm định đúng ⇒ văn phòng bấm áp dụng mới đổi số. Kiểm thử bản sao D1 local 30 tình huống đúng (có 3 người bấm cùng lúc).
- **13b — xong, giao diện:** màn **Số liệu › Duyệt EO doanh thu** (chốt đợt, Excel gửi EO, mở lại / chốt lại / huỷ, điền mã EO, ca EO không duyệt); cột + cảnh báo Duyệt EO ở Ca DT có vấn đề; dòng nhắc ở Tổng hợp KTV;
  Phản hồi KTV áp dụng số ngay; sửa thanh việc đáy bị nút chính đè lên nhãn ở màn hẹp. BRD `thiet-ke/cong-ktv.html` lên **bản 13** (bản 12 giữ ở `cong-ktv-v12.html`).
  Kiểm thử trình duyệt (dữ liệu tạm ở máy): sửa 4 ca ⇒ chốt đợt ⇒ Excel đúng 4 ca + tổng ⇒ sửa tiếp 1 ca (Cần duyệt lại EO) ⇒ mở lại (số mới vào đợt) ⇒ chốt lại ⇒ điền mã EO, 1 ca EO không duyệt ⇒ số giữ + cảnh báo;
  phản ánh GS đã xác nhận ⇒ văn phòng áp dụng ⇒ số đổi, PA Đã xử lý, ca vào danh sách EO; máy tính + điện thoại 375px không tràn trang. Typecheck + build sạch. Chưa deploy, migration 0011 – 0018 chưa chạy trên D1 thật.
- Lưu ý: ca đã sửa DT trên bản thật trước khi có tính năng này không tự vào danh sách EO. Hướng này thay ý "đều phải chảy qua EO" Giám đốc nêu 26/12, theo quyết định của chủ hệ thống 30/12.

**Phần 16 — đã deploy v0.026 (30/12), chờ người thật thử:** chuẩn bị + deploy + hướng dẫn. Sao lưu D1 thật (33 MB, để ở máy, không commit), nạp lại được đủ số dòng; chạy 0011 – 0018 trên bản sao: sạch.
So v0.025 với v0.026 trên cùng bản sao dữ liệu thật, kỳ 11 + 12 × 6 màn (Tổng hợp, Ca, Tiền về, Ca vấn đề, Nhắc nhở, Theo tuần): **0 chỗ lệch**. Đóng vai 12 KTV thật trên bản sao: số khớp màn văn phòng 12 / 12,
không lọt ca người khác, 9 đường dẫn văn phòng / mã người khác đều 403. Hướng dẫn 5W1H có hình: `huong-dan/cong-ktv.html` (dữ liệu mẫu).
- **Deploy:** commit `192932f`, Worker `0bdebb14-5369-4a30-8b9b-ed3697553952`; migration 0011 – 0018 đã chạy trên D1 thật (0013 báo ECONNRESET nhưng đã chạy đủ, kiểm lại cột rồi chạy tiếp); số dòng ca / tiền về / khoản tay giữ nguyên;
  cập nhật lịch cron lỗi mạng 2 lần, chạy lại được, đã thấy cron chạy "ok". Bản thật: trang mở được, API chưa đăng nhập đều 401, đường đăng nhập thử bị chặn (404). Không gửi mail nào.
- **Chưa kiểm trên bản thật:** mọi màn sau đăng nhập, ảnh kèm phản ánh (chưa kết nối Drive).
- **Kịch bản người thật thử:** (1) Quản trị: Tổng hợp KTV kỳ 12 mở bình thường, Duyệt EO doanh thu trống; (2) 2 KTV đăng nhập Gmail của mình ⇒ vào thẳng Của tôi, số khớp Tổng hợp KTV, không thấy ca của nhau;
  (3) 1 KTV gửi "Sai doanh thu" ⇒ menu Phản hồi KTV hiện số đỏ; (4) Quản trị gán 1 GS ⇒ GS thẩm định ⇒ văn phòng áp dụng ⇒ KTV thấy trả lời; (5) chốt 1 đợt EO, tải Excel, điền mã.
- **Việc cài đặt còn lại (chủ hệ thống làm):** kết nối Google Drive (thêm đường dẫn `/api/drive/callback` vào OAuth Client trước); gán khu vực GS, vai Kế toán; kiểm màn đồng ý Google đã mở cho mọi Gmail.
  Đăng nhập hiện vẫn dùng OAuth Client riêng của app, chưa chuyển sang client của app Linh kiện như BRD (cần khoá + thêm đường dẫn trả về; đổi client phải kết nối lại Gmail gửi thư).
- **Quay lui nếu cần:** deploy lại phiên bản Worker `62ebd2b3` (v0.025); migration chỉ thêm cột / bảng nên bản cũ vẫn chạy được.

**Phụ thuộc ngoài app:** (phần 13 không cần nữa) khoá Cổng nhiệm vụ EO (BOD cấp, cần trước phần 13); app Linh kiện trả Gmail GS khu vực (session repo Linh kiện, trước khi GS tự nhận khu vực —
trong lúc chờ dùng gán tay ở phần 2); đăng nhập dùng chung OAuth app Linh kiện (thêm đường dẫn trả về vào OAuth Client đó — làm khi deploy).

## 30/12/2026 — TDH-059 · BRD "Cổng KTV" bản 12: chốt đủ 4 câu vai trò — chờ mã MAY + khoá EO

**Yêu cầu (nguyên văn):** "Đồng ý cả 4".

**Đã làm** (`thiet-ke/cong-ktv.html` + `.spec.py`; bản 11 giữ ở `thiet-ke/cong-ktv-v11.html`): Đã chốt (30/12) — 6 vai trò, lưu log mọi thay đổi, Kế toán sửa tiền về trực tiếp
(bắt buộc lý do + log, import MISA vẫn ghi đè), GS gửi phản ánh thay KTV, khu vực GS tự động theo Gmail GS khu vực bên app Linh kiện (Quản trị gán tay dự phòng),
Kế toán import MISA. Bỏ mục "Còn cần chốt". Nhãn "Đã chốt đủ (6 vai trò + log mọi thay đổi) · chờ mã MAY + khoá EO". Chưa sửa code.
Việc liên quan app khác: app Linh kiện trả thêm Gmail GS khu vực qua API danh bạ — làm ở session repo Linh kiện khi triển khai.

## 30/12/2026 — TDH-059 · BRD "Cổng KTV" bản 11: thêm vai trò GS · Kế toán · KTV báo tiền về · log mọi thay đổi

**Yêu cầu (nguyên văn):** "Thêm vai trò GS (tương tự ktv nhưng cho toàn bộ ktv khu vực), view, KTV (xem được các đơn, tiền về của bản thân - báo tiền về sai,
thiếu, thừa , báo sai doanh thu,), Kế toán xem tổng + có thể sửa tiền về. tất cả chỉnh sửa, thay đổi đều phải có lưu log."

**Đã làm** (`thiet-ke/cong-ktv.html` + `.spec.py`; bản 10 giữ ở `thiet-ke/cong-ktv-v10.html`): 6 vai trò (Quản trị · Nhập liệu · Chỉ xem đang có + Kế toán · GS · KTV mới),
mục mới **"Vai trò & phạm vi dữ liệu"** (ai thấy dữ liệu của ai, xem gì, sửa gì, vào app thế nào) + khối **lưu log mọi thay đổi** (người, vai trò, lúc, trước ⇒ sau, lý do,
không xoá được; Nhật ký lọc theo người / vai trò / loại / ngày; lịch sử từng phiếu / ca / phản ánh). Bước 2 thêm GS (bảng tổng khu vực + chọn KTV); bước 3 thêm
phản ánh **tiền về sai / thiếu / thừa**; bảng xử lý theo loại: tiền về do Kế toán xử lý. Bảng phân quyền viết lại; thời gian ~7,5 ngày.
**Còn cần chốt 4 câu**: (1) Kế toán sửa tiền về — đề xuất A sửa trực tiếp có log; (2) GS gửi phản ánh thay KTV — đề xuất Có; (3) khu vực GS — đề xuất A tự động
theo app Linh kiện (cần app Linh kiện trả thêm Gmail GS khu vực — session repo Linh kiện); (4) Kế toán import MISA — đề xuất Có. Chưa sửa code.

## 29/12/2026 — TDH-064 (chủ hệ thống đồng ý ghi chung mã 29/12) · v0.025 (không cần mã Mây: thêm ô ghi chú nội bộ, không đổi luồng, quy trình, cách tính) · Tiêu đề / lý do cho từng lượt gửi mail

**Yêu cầu (nguyên văn):** "bổ sung thêm tiêu đề cho các lượt gửi, để khi gửi có thể thêm tại sao lại gửi để sau này dễ xác định tại sao lại gửi lúc đó".

**Đã làm:** ô "Tiêu đề / lý do gửi lượt này" trong khung gửi + 5 gợi ý bấm nhanh; cột "Tiêu đề / lý do" ở Báo cáo gửi (lọc, Excel); mở lượt gửi để đặt / sửa, kể cả lượt cũ. Thêm bảng `mail_dot` (migration 0010).

**Kiểm thử:** typecheck + build sạch; D1 tạm dữ liệu giả, chế độ thử: gửi có tiêu đề, đặt tiêu đề lượt cũ, tiêu đề không có trong mail, nhật ký ghi đủ; màn 1440 không tràn.

**Deploy:** 29/12/2026, commit `951013e`, migration 0010 chạy trên D1 thật trước, Worker version `62ebd2b3-9920-4f76-9753-b28e6dccf115`. Không gửi mail nào khi deploy.

## 29/12/2026 — TDH-064 (chủ hệ thống đồng ý ghi chung mã 29/12) · v0.024 (không cần mã Mây: thêm cột xem + lựa chọn khi gửi, không đổi luồng, quy trình, cách tính) · Cột "Cập nhật gần nhất" + "Đổi so với mail trước"

**Yêu cầu (nguyên văn):** "ở danh sách gửi mail cho KTV, tôi cần thêm 1 cột thời gian cập nhật thay đổi gần nhất (ví dụ KTV nào mới được cập nhật lại tiền về, mới cập nhật tiền trừ lương) thêm 1 cột tiền cần mua
thay đổi so với lần gửi mail gần nhất tôi người gửi mail biết được cần gửi cho ktv nào, ktv không đổi thì có thể lựa chọn không gửi lại".

**Đã làm:** 2 cột trên (lọc được; rê chuột xem số trước → sau), cột ẩn "Nội dung cập nhật"; ô "Không gửi lại N người có tiền cần đặt không đổi" trong khung gửi (mặc định tắt); Báo cáo gửi ghi tên người bị bỏ vì không đổi.
Cột Cần đặt đưa lên cạnh tên; "Gửi lần cuối" ẩn mặc định (cột Mail đã có giờ gửi). Thêm bảng `ktv_theo_doi` (migration 0009).

**Kiểm thử:** typecheck + build sạch; bản sao dữ liệu thật ở máy, chế độ thử: gửi 202 người → nhập trừ lương 1 người + thêm phiếu thu 1 người → đúng 2 người báo Giảm đúng số, bật bỏ người không đổi → chỉ 2 mail, 200 người bỏ có tên;
màn 1440 và 375 không tràn.

**Deploy:** 29/12/2026, commit `c2de4db`, migration 0009 chạy trên D1 thật trước, Worker version `af05053c-c667-44f4-9002-db3ac6f528e4`. Không gửi mail nào khi deploy.

## 29/12/2026 — TDH-064 (chủ hệ thống đồng ý ghi chung mã 29/12) · v0.023 (không cần mã Mây: thêm màn xem / sửa khoản đã có, không đổi luồng, quy trình, cách tính) · Màn quản lý Trừ lương & khoản tay

**Yêu cầu (nguyên văn):** "tiền trừ lương của kỳ trước (áp dụng cho kỳ này tôi thêm ở đâu?)" → "chỉ thấy công cụ import, vậy công cụ để quản lý, tìm và sửa, thay đổi... ở đâu?"

**Đã làm:** màn Nhập liệu → Trừ lương & khoản tay: bảng lọc theo kỳ / mọi kỳ, thêm từng khoản (tìm KTV theo ID / tên / mã kế toán, hiện nợ hiện tại), sửa, xoá 1 hoặc nhiều, cảnh báo trùng, Excel.
**Sửa lỗi import khoản tay:** số dạng "1.500.000" trước đây bị bỏ qua mà không báo; ID sai chữ hoa / thường tạo KTV lạ; file hỏng + "Thay toàn bộ" xoá hết khoản cũ.

**Kiểm thử:** typecheck + build sạch; bản sao dữ liệu kỳ 11 ở máy: thêm / sửa / xoá đổi đúng Nợ chốt + Cần đặt, trùng, số âm, KTV lạ, kỳ đã chốt, import hỏng; màn 1440 và 375 không tràn.

**Deploy:** 29/12/2026, commit `aa7349e`, Worker version `50277c1f-b472-4b39-a3a7-6163a75f2bdc`. Không gửi mail nào khi deploy.

## 28/12/2026 — TDH-064 (chủ hệ thống đồng ý ghi chung mã 28/12) · v0.022 (không cần mã Mây: thêm file kèm mail, không đổi luồng, quy trình, cách tính) · Đính kèm 2 file Excel vào mail từng KTV

**Yêu cầu (nguyên văn):** "khi gửi mail có thể đính kèm 2 file excel danh sách ca CRM phát sinh doanh thu và danh sách tiền về trong tháng của KTV đó không?" → "Làm theo đề xuất · Kèm 2 file, bỏ Diễn giải,
thử ở máy; chưa commit hay deploy" · "2 file gửi kèm cũng cần làm mẫu đẹp".

**Đã làm:** mỗi mail kèm file `ca-CRM-<ID>-<kỳ>.xlsx` và `tien-ve-<ID>-<kỳ>.xlsx`, cùng mẫu với file 3 sheet; khung gửi có ô "Đính kèm chi tiết Excel" (mặc định bật); xem trước mail và Báo cáo gửi tải được file;
mail ghi tên file + số dòng, không có dữ liệu ghi "không phát sinh". Thêm bảng `mail_dinh_kem` (migration 0008). Không đưa diễn giải chuyển khoản vào file.

**Kiểm thử:** typecheck + build sạch; bản sao dữ liệu kỳ 11, chế độ thử: 202 mail · 312 file, 0 file lệch số với app; dựng thư Gmail rồi đọc ngược lại file khớp từng byte; mở bằng Excel thật; mất file → báo lỗi, không gửi.

**Deploy:** 28/12/2026, commit `467ca07`, migration 0008 chạy trên D1 thật trước, Worker version `10cc1332-6d3d-4208-8406-8bc1de676e7f`. Không gửi mail nào khi deploy.

**Còn dở:** chưa gửi thử mail có file kèm qua Gmail thật (chủ hệ thống gửi thử 1 người trước).

## 28/12/2026 — TDH-064 (chủ hệ thống đồng ý ghi chung mã 28/12) · v0.021 (không cần mã Mây: chỉ sửa chữ trong mail, không đổi luồng, quy trình, cách tính) · Mail bỏ chữ "mua dư", tách 2 dòng

**Yêu cầu (nguyên văn):** "các tài khoản không cần mua không để là "mua dư" => vẫn tách thành 2: Còn thiếu cần đặt hàng: 0 · Tiền lũy kế sang tháng: -14xxxxxx" (kèm ảnh mail vietnv.hn).

**Đã làm:** cả 2 mẫu mail (nhắc đặt hàng, báo cáo kỳ) dùng chung 2 dòng kết: "Còn thiếu cần đặt hàng" và "Tiền lũy kế sang tháng <kỳ sau>" (giữ dấu âm); lời cuối mail bỏ chữ "mua dư".

**Kiểm thử:** typecheck + build sạch; xem mail trên D1 tạm dữ liệu giả: người không cần mua, người còn thiếu, báo cáo kỳ đã chốt.

**Deploy:** 28/12/2026, commit `fc121dc`, Worker version `3eed40c5-faa7-44c0-aa31-20a85992d778`. Không gửi mail nào khi deploy.

## 28/12/2026 — TDH-064 (chủ hệ thống đồng ý ghi chung mã 28/12) · v0.020 (không cần mã Mây: định dạng file xuất, không đổi luồng, quy trình, cách tính) · File Excel cần mua 3 sheet + menu nhánh Gửi mail

**Yêu cầu (nguyên văn):** "file excel danh sách cần mua, tạo cho tôi giao diện excel đẹp khi tải về, kèm 2 sheet, chi tiết ca CRM phát sinh dt + tiền về chi tiết" · "sao tôi vào mục báo cáo kỳ tải excel về vẫn chưa có"
· "Các tab top chuyển thành menu nhánh thay vì đẩy lên top (bị thiếu)".

**Đã làm:** nút ↓ Excel ở Tổng hợp KTV + Nhắc đặt hàng + Báo cáo kỳ tải file 3 sheet có định dạng (tiêu đề, dòng cộng đổi theo lọc, cố định tiêu đề + 2 cột đầu, lọc sẵn, số thiếu đỏ / dư xanh, in ngang A4):
Cần mua · Chi tiết ca CRM · Chi tiết tiền về. File chỉ gồm KTV đang lọc trên bảng. Thêm thư viện `exceljs`.
4 tab của màn Gửi mail chuyển thành menu nhánh dưới "Gửi mail nhân viên" (trước đây hàng tab đẩy khuất nút ↓ Excel trên thanh trên); mỗi mục có đường dẫn riêng, tải lại trang vẫn ở đúng mục.

**Kiểm thử:** typecheck + build sạch; bản sao dữ liệu kỳ 11 ở máy: 373 KTV · 5.406 ca · 1.921 dòng tiền về, 0 KTV lệch giữa 3 sheet, tổng khớp API; lọc 47 KTV cần đặt cũng 0 lệch; mở bằng Excel thật. Menu nhánh: 1440 · 1100 · 375 không tràn, nút ↓ Excel hiện đủ ở cả 4 mục.

**Deploy:** 28/12/2026, commit `0e39f69`, Worker version `493b69fc-a1e1-4f29-8431-aef80874cf3a`. Không gửi mail nào khi deploy.

## 28/12/2026 — TDH-064 (ghi chung, sửa tiếp màn Gửi mail) · v0.019 (không cần mã Mây: sửa bộ lọc, không đổi luồng, quy trình) · Lọc đã gửi / chưa gửi theo từng ngày gửi

**Yêu cầu (nguyên văn):** "làm sao tôi lọc được danh sách đã gửi 28/12 và danh sách chưa gửi để gửi bù" → "không đúng, tôi lọc chưa gửi nó tính cả các ca gửi này 21/12 (ví dụ namth đã gửi 21/12 nhưng 28 chưa gửi)".

**Nguyên nhân:** cột Mail chỉ có Đã gửi / Chưa gửi tính cho cả kỳ, người nhận 21/12 bị coi là đã gửi dù không có trong đợt 28/12.

**Đã làm:** cột Mail lọc theo từng ngày gửi ("Đã gửi 28/12", "Chưa gửi 28/12", "Chưa gửi lần nào trong kỳ", "Chờ gửi", "Lỗi"); người chỉ nhận đợt trước hiện nhãn cam "Chưa gửi 28/12 · đã gửi 21/12";
thêm cột "Gửi lần cuối" (lọc ngày); ô lọc Email gõ được "thiếu". Máy chủ trả `mail.ngay_gui`. Chữ "chưa gửi" ở thanh dưới / khung gửi ghi rõ "lần nào trong kỳ".

**Kiểm thử:** typecheck + build sạch; D1 tạm dữ liệu giả, chế độ thử: người chỉ nhận 21/12 nằm trong "Chưa gửi 28/12"; lọc → tick hết → gửi bù đúng những người đó, không gửi lại người đã nhận 28/12.

**Deploy:** 28/12/2026, commit `060aab6`, Worker version `97e4a0d2-5bff-4d97-b7f7-595ab73ef931`. Không gửi mail nào khi deploy.

## 28/12/2026 — TDH-064 (ghi chung, sửa tiếp màn Gửi mail) · v0.018 (không cần mã Mây: sửa danh sách hiển thị, không đổi luồng, quy trình) · Danh sách Nhắc đặt hàng đủ mọi KTV

**Yêu cầu (nguyên văn):** "sao tháng 12 ko thấy kTV "namth.mb2"" · "trong danh sách cần gửi mail" → "sai rồi, tổng ds phải có đủ hết, còn việc có gửi hay không đã có nút lựa chọn khi ấn gửi mail rồi".

**Nguyên nhân:** máy chủ lọc sẵn chỉ người Cần đặt > 0; namth.mb2 đã mua dư nên bị loại, 4 lựa chọn phạm vi mất tác dụng.

**Đã làm:** tab Nhắc đặt hàng hiện mọi KTV đang hoạt động có số liệu trong kỳ; khung gửi mặc định "Chỉ người còn cần đặt > 0" (đổi được); người đã mua đủ mà được chọn gửi thì mail ghi
"đã mua đủ" / số mua dư, không giục mua. Cách tính tiền không đổi.
Mã đợt gửi thêm đuôi ngẫu nhiên (2 đợt cùng giây không bị gộp trong Báo cáo gửi).

**Kiểm thử:** typecheck + build sạch; D1 tạm dữ liệu giả, chế độ thử: người mua dư có trong danh sách, "cần đặt > 0" không gửi cho họ, "gửi tất cả" có gửi; người đã nghỉ không hiện.

**Deploy:** 28/12/2026, commit `e7a0ee1`, Worker version `8a21eaa2-fbf9-418f-8cd3-e5b4aa961990`. Không gửi mail nào khi deploy.

## 28/12/2026 — TDH-064 (chủ hệ thống chỉ định ghi chung mã 28/12) · v0.017 (không cần mã Mây: thêm màn xem báo cáo, không đổi luồng, quy trình) · Báo cáo từng đợt gửi mail

**Yêu cầu (nguyên văn):** "danh sách gửi của từng đợt không có mục báo cáo để tôi theo dõi, để xem mail nào đã gửi thành công, mail nào bị lỗi, gửi bao nhiêu...?"

**Đã làm:** tab **Báo cáo gửi** ở màn Gửi mail nhân viên: 1 dòng / đợt (số mail, thành công, lỗi, chờ, huỷ, không gửi, tổng cần đặt, người gửi); bấm đợt → thẻ số bấm để lọc +
bảng từng người (kết quả, lý do lỗi, giờ gửi, email, số tiền), nút gửi lại mail lỗi, Excel, bấm dòng xem mail. Từ v0.017 lưu tên người không gửi + lý do. Gửi xong tự mở tab này.
**Sửa lỗi có sẵn:** hàng tab trên thanh trên bị co về 0 ở máy tính (không thấy tab Hàng đợi), chữ tab đang chọn trắng trên trắng, nhãn Lỗi / Thiếu email màu xám → đỏ.
Ô "chốt đến ngày" ẩn ở màn Gửi mail (không có tác dụng ở màn này).

**Kiểm thử:** typecheck + build sạch; D1 tạm dữ liệu giả, chế độ thử, có mail lỗi / chờ / không gửi; giao diện 1920 · 1440 · 1100 · 375 không tràn ngang. Câu đếm chạy trên D1 thật (chỉ đọc):
21/12 88/88 · 26/12 2/2 · 28/12 10:13 87/87 thành công, 0 lỗi.

**Deploy:** 28/12/2026, commit `a561bce`, Worker version `646e47e3-869a-4d62-8073-49387a4e1182`.

## 28/12/2026 — TDH-064 (chủ hệ thống chỉ định ghi chung mã 28/12) · v0.016 (không cần mã Mây: chủ hệ thống xác nhận 28/12) · Sửa mail nhắc đặt hàng tự bỏ qua người đã nhận

**Yêu cầu (nguyên văn):** "ngày 26/12 tôi đã gửi ds cần mua 1 loạt sao mail này lại không thấy trong danh sách gửi? thuntmctv" → "fix lỗi. không cần mã mây. => sao lại có vụ tự bỏ qua không gửi?"

**Nguyên nhân (D1 thật, chỉ đọc):** đợt 21/12 gửi 88 mail; đợt 26/12 16:48 chọn "Gửi tất cả" chỉ gửi 2, bỏ qua 85 người đã nhận hôm 21/12 (có thuntmctv), 2 người thiếu email.
Quy tắc chống gửi trùng tính theo cả kỳ cho mọi loại mail; mail nhắc cần gửi nhiều lần / kỳ nên không hợp. Màn hình chỉ báo số bỏ qua bằng chữ nhỏ.

**Đã làm:** mail nhắc mặc định gửi cả người đã nhận; báo cáo kỳ giữ 1 lần / kỳ; người đang có mail chờ luôn bỏ qua (tránh 2 thư cùng lúc). Khung xác nhận ghi "Sẽ gửi n / tổng"
và chữ đỏ số người không gửi + lý do. Cột Mail hiện số lần đã gửi. Cách tính tiền không đổi.

**Kiểm thử:** typecheck + build sạch; chạy trên D1 tạm dữ liệu giả, chế độ thử (không gửi mail thật): mặc định gửi cả người đã nhận, bỏ người đang chờ + thiếu email;
`gui_lai=false` vẫn bỏ người đã nhận; báo cáo kỳ chưa chốt vẫn bị chặn.

**Còn dở:** 85 người chưa nhận số mới — chủ hệ thống gửi lại từ màn Gửi mail.

**Deploy:** 28/12/2026, commit `3818fa1`, Worker version `56732931-8218-4750-8650-594e82957ad4`.

## 26/12/2026 — TDH-064 (chủ hệ thống chỉ định ghi chung mã 28/12) · v0.016 (không cần mã Mây: chỉ sửa chữ, không đổi luồng, quy trình) · Ghi rõ khoảng ngày của kỳ trong mail + Tổng hợp

**Yêu cầu (nguyên văn):** "kỳ mua là chốt từ 26 tháng N-1 đến hết 25 tháng N (mới ca CRM) còn tiền về tính từ 1 đến ngày cuối tháng. cần viết rõ để không hiểu
lầm và xác định đúng khoảng dữ liệu cần xử lý cho mỗi kỳ" (kèm ảnh mail thungoc.mn ghi "đến 26/12/2026").

**Kiểm dữ liệu D1 thật 26/12:** đúng khoảng — kỳ 12 có 22.719 ca, 26/11 → 25/12, 0 ca ngoài khoảng; 2.893 phiếu thu, 01/12 → 25/12, 0 phiếu ngoài tháng. Chỉ chữ trong mail sai
(lấy "hôm nay" làm mốc cho cả ca và tiền về). Cách tính không đổi.

**Đã làm:**
- 2 mẫu mail thêm khối "Kỳ N tính như sau": ca CRM 26 → hết 25, tiền về 1 → hết cuối tháng.
- Mail nhắc: "Phải mua theo n ca CRM (từ – đến)", "Đã mua (tiền về từ – đến)" theo ngày dữ liệu mới nhất; điều chỉnh tách dòng riêng (trước gộp vào "Phải mua theo ca");
  hạn mua "trước khi chốt kỳ (ngày 25)" → "trước hết ngày cuối tháng"; báo khoản chuyển sau ngày file kế toán chưa có trong mail.
- Tổng hợp KTV: thẻ Tổng cần mua / Đã mua ghi khoảng ngày; rê chuột ô chọn kỳ thấy đủ 2 khoảng.

**Kiểm thử:** typecheck + build sạch; mở mail nhắc kỳ 12 + báo cáo kỳ 11 của thungoc.mn và màn Tổng hợp trên bản sao dữ liệu thật ngày 19/12, số cộng khớp.

## 26/12/2026 — TDH-059 · BRD "Cổng KTV" bản 10: chốt đủ 4 câu — chờ mã MAY + khoá EO

**Yêu cầu (nguyên văn):** "Đồng ý cả 4".

**Đã làm** (`thiet-ke/cong-ktv.html` + `.spec.py`; bản 9 giữ ở `thiet-ke/cong-ktv-v9.html`): chuyển 4 câu sang **Đã chốt (26/12)** — hạn phản ánh: kỳ đang mở + 5 ngày
làm việc sau mail Báo cáo kỳ; GS khu vực thẩm định, Quản trị app duyệt, mọi sửa DT (kể cả văn phòng tự sửa) qua đợt duyệt EO; đợt > 20.000.000đ thêm 1 việc
Giám đốc; tự gom 16:00 thứ Sáu + ngày 25. Bỏ mục "Còn cần chốt", thay mọi chữ "chờ chốt" trong các bước / phân quyền bằng giá trị đã chốt.
Nhãn "Đã chốt đủ (gồm 2 ý Giám đốc trả về) · chờ mã MAY + khoá EO". Chưa sửa code.

## 26/12/2026 — TDH-059 · BRD "Cổng KTV" bản 9: EO gom theo đợt, không gửi lẻ từng phiếu

**Yêu cầu (nguyên văn):** "EO sẽ chỉ tổng hợp 1 lượt và xin 1 lần cho nhiều đơn chứ không gửi lẻ te".

**Đã làm** (`thiet-ke/cong-ktv.html` + `.spec.py`; bản 8 giữ ở `thiet-ke/cong-ktv-v8.html`): Đã chốt — không bao giờ tạo việc EO cho từng phiếu.
Thẩm định: 1 dòng EO / người thẩm định "Thẩm định N phản ánh" (N tự cập nhật). Bước 5 đổi thành **Gom đợt & duyệt 1 lần**: Nhập liệu bấm "Gom đợt trình duyệt"
⇒ 1 tờ trình ĐD-<kỳ>-<số> gồm mọi phiếu chờ (phản ánh KTV đã thẩm định + văn phòng tự sửa) ⇒ đúng 1 việc EO cho người duyệt; tờ trình mặc định tick tất cả,
bỏ tick dòng chưa đồng ý ⇒ duyệt N phiếu ⇒ ghi DVBH cả đợt, dòng bỏ tick trả về. Giám đốc (nếu vượt ngưỡng) cũng 1 việc / đợt. Mock EO + tờ trình đợt mới.
Còn cần chốt 4 câu: hạn phản ánh (đề xuất B), người thẩm định / duyệt, ngưỡng Giám đốc theo đợt (đề xuất > 20.000.000đ), lịch gom đợt (đề xuất B: 16:00 thứ Sáu + ngày 25).

## 26/12/2026 — TDH-059 · BRD "Cổng KTV" bản 8: Giám đốc trả về — điều kiện phản ánh + luồng duyệt sửa DT qua App Nhiệm vụ EO

**Yêu cầu (nguyên văn Giám đốc trả về trên Mây):** "Làm rõ: - Khi nào KTV báo khiếu nại Doanh thu đc. VD: ca đó chưa đc xử lý tiền nong mua hàng hoặc quá bao
nhiêu ngày. - Làm rõ luồng duyệt sửa doanh thu và đều phải chảy qua EO hết để + Gom luồng thẩm định phê duyệt cho mn đỡ phải vào nhiều app, bị quên việc
+ Lưu trữ toàn bộ việc thay đổi mạch lạc, song song với log của app chủ".

**Đã làm** (`thiet-ke/cong-ktv.html` + `.spec.py`; bản 7 giữ ở `thiet-ke/cong-ktv-v7.html` — nhãn trong file đó ghi nhầm "Bản 5" do spec cũ để `ban: 5`, nội dung là bản 7):
- Thêm mục **"Khi nào KTV được phản ánh doanh thu"**: kỳ đang mở được; kỳ vừa chốt được trong hạn (chờ chốt); kỳ cũ / quá hạn không (nút Báo sai mờ); ca không có tiền mua chỉ nhận báo sai lý do.
- Luồng mới 6 bước: thêm bước 4 **Thẩm định** và bước 5 **Duyệt sửa DT trên App Nhiệm vụ EO** — sửa DT / khoản điều chỉnh chỉ có hiệu lực + ghi DVBH sau duyệt;
  mọi việc chờ đẩy lên EO qua Cổng nhiệm vụ có sẵn (mã việc cố định PA-…-TD / -DUYET / SDT-…-DUYET / -GD); trạng thái P1 → P5.
- Thêm mục **lưu vết song song 3 nơi**: nhật ký app · log sửa DT của DVBH (app chủ, ghi mã PA + mã việc EO) · lịch sử việc EO. Cần BOD cấp khoá Cổng nhiệm vụ cho app này.
- **Còn cần chốt 3 câu**: (1) hạn phản ánh — đề xuất B: kỳ đang mở + 5 ngày làm việc sau mail Báo cáo kỳ; (2) thẩm định = GS khu vực, duyệt = Quản trị app,
  mọi sửa DT kể cả văn phòng tự sửa đều qua duyệt EO; (3) ngưỡng thêm việc Giám đốc duyệt — đề xuất > 5.000.000đ / phiếu.
- Thời gian ước ~6 ngày làm việc (thêm 1,5 ngày luồng duyệt + nối EO). Chưa sửa code — chờ chốt 3 câu + mã MAY.

## 26/12/2026 — TDH-064 (không cần mã Mây: chỉ tài liệu, không đổi luồng, quy trình) · BRD "Gửi DS sửa DT sang DVBH qua API" bản 2

**Yêu cầu (nguyên văn):** "dự án đã xong chưa?" (TDH-064 trên Mây: Đang làm) → "Cập nhật BRD".

**Đã làm** (`thiet-ke/gui-sua-dt-api.html` + `.spec.py`; bản 1 giữ ở `thiet-ke/gui-sua-dt-api-v1.html`): nhãn "Đã lên bản thật v0.015 (24/12/2026) · đã gửi thật
25/12: 5/5 + 7/7 ca"; hiện trạng + ảnh hưởng ghi theo thực tế; 2 câu "Còn cần chốt" chuyển sang **Đã chốt** (B · báo rõ lý do + dự phòng gửi file; duyệt
"Deploy v0.015 ngay"). Kết luận: TDH-064 đã xong (code v0.015 đang chạy, đã dùng thật 25/12) — chủ hệ thống chuyển trạng thái trên Mây.

## 25/12/2026 — TDH-066 (không cần mã Mây: fix dữ liệu theo form, không đổi luồng, quy trình) · Sửa DT theo file "fix dt"

**Yêu cầu (nguyên văn):** "sửa doanh thu theo data này" (file `fix dt.xlsx` — form sửa DT, 18 dòng) → chủ hệ thống tạo việc trên Mây: "TDH-066 Sửa doanh thu ca
theo file "fix dt" (đợt 25/12/2026) — app Mua doanh thu DVBH" (Chờ Giám đốc duyệt), rồi "ok commit và deploy luôn".

**Đã làm:** đối chiếu 18 dòng với D1 thật (chỉ đọc) và chốt cách làm với chủ hệ thống (kỳ 11 đã chốt → khoản điều chỉnh kỳ 12; kỳ 12 sửa xong gửi DVBH):
- Kỳ 12 (đang mở) — sửa DT 5 ca bằng "Sửa DT" (`ca_sua_dt`) rồi "Gửi DVBH": SC2612220096 (LK 0 → 1.510.000), SC2611270674 (LK 0 → 735.000),
  SC2612170415 (LK 750.000 → 1.150.000), SC2612230371 (LK 56.000 → 0), SC2612210333 (LK 0 → 10.000, DV 0 → 150.000).
- Kỳ 11 (đã chốt) — 4 ca SC2611170368, SC2611150097, SC2611150079, SC2611120434 (DT LK thêm 3.665.000): giữ số chốt, nhập khoản điều chỉnh kỳ 12
  = 55,5% × DT LK thêm cho 2 KTV (tổng khoảng 2.034.075).
- Không xử lý ở app này: 7 dòng DT trên app đã đúng (không tính thưởng / lương, "như báo cáo" — thưởng / lương thuộc app tính lương), 1 ca kỳ 10
  (SC261006289, app không có kỳ 10), SC2611070176 chỉ thêm DT dịch vụ.

**Chủ hệ thống chốt (nguyên văn):** "không cần, đây là fix dữ liệu chứ không sửa luồng hay thay đổi quy trình, thao tác" → làm không cần mã Mây.

**Đã ghi D1 thật** (25/12/2026 14:45 giờ VN, người ghi "fix dt (TDH-066)", có nhật ký app 2 dòng):
- `ca_sua_dt` 5 dòng 'sua' (số DVBH gốc lưu ở goc_*), trạng thái "Đã sửa · chưa gửi DVBH".
- `khoan_khac` 2 khoản điều chỉnh kỳ 202612 (id 41, 42), tổng 2.034.075 = 3.665.000 × 55,5% (không ca nào thuộc vùng không cần mua / B2B / có HĐ).
- Không có code mới ⇒ không deploy. Không có ca đã sửa nào khác đang chờ gửi ⇒ lần "Gửi DVBH" tới chỉ gửi đúng 5 ca này.

**Gửi DVBH:** chủ hệ thống bấm 14:51:56 → DVBH ghi đủ 5 / 5 ca (không lệch gốc, không lỗi); 5 dòng `ca_sua_dt` có `gui_dvbh_luc`. Số trong `ca_dvbh`
vẫn là bản đồng bộ 14:29 (trước khi gửi) — lần "Đồng bộ DVBH" sau sẽ nhận số mới, ca chuyển "DVBH đã sửa"; tiền phải mua đã tính theo số sửa ngay từ 14:45.
(Lúc 14:53–14:54 chủ hệ thống tự sửa thêm 7 ca kỳ 12 trên màn Ca DT có vấn đề và gửi DVBH 14:54:27, DVBH ghi 7 / 7 — ngoài phạm vi file fix dt.)

## 24/12/2026 — TDH-059 · BRD "Cổng KTV" bản 7: chốt đủ, chờ mã MAY

**Yêu cầu (nguyên văn):** "2 ngày làm việc" (hạn văn phòng trả lời phản ánh).

**Đã làm** (`thiet-ke/cong-ktv.html` + `.spec.py`; bản 6 giữ ở `thiet-ke/cong-ktv-v6.html`): Đã chốt ý 8 — hạn trả lời 2 ngày làm việc kể từ lúc KTV gửi, quá hạn
tô đỏ menu Phản hồi KTV. Bỏ mục "Còn cần chốt" (hết câu). Nhãn "Đã chốt đủ 8 ý · chờ mã MAY để triển khai". Chưa sửa code — chờ "MAY-xxxxx · TDH-059".

## 24/12/2026 — TDH-059 · BRD "Cổng KTV" bản 6: chốt "Ca không phải của tôi" = B

**Yêu cầu (nguyên văn):** "B · Báo DVBH đổi KTV".

**Đã làm** (`thiet-ke/cong-ktv.html` + `.spec.py`; bản 5 giữ ở `thiet-ke/cong-ktv-v5.html`): Đã chốt thêm — ca không phải của tôi ở kỳ đang mở: báo DVBH đổi
KTV phụ trách, đồng bộ lại ca tự chuyển (không nhập khoản trong app); kỳ đã chốt mới dùng khoản điều chỉnh. Còn cần chốt 1 câu: hạn văn phòng trả lời phản ánh.

## 24/12/2026 — TDH-059 · BRD "Cổng KTV" bản 5: chốt ai được vào + đăng nhập dùng chung OAuth app Linh kiện

**Yêu cầu (nguyên văn):** "đều cho phép vào nhưng không có trong ca tương ứng với tài khoản thì chỉ thây trống không và thông báo \"Bạn không có ca nào\"
=> thông tin đăng nhập sẽ sử dụng chung với Oauth của app linh kiện".

**Đã làm** (`thiet-ke/cong-ktv.html` + `.spec.py`; bản 4 giữ ở `thiet-ke/cong-ktv-v4.html`): Đã chốt thêm 2 ý — mọi KTV đang làm có Gmail theo ETX (1.160) đều vào,
không có ca ⇒ màn trống "Bạn không có ca nào" (thêm mock điện thoại); đăng nhập dùng chung OAuth Client Google của app Linh kiện (app Linh kiện không có
đăng nhập một lần cho app khác ⇒ hiểu là cùng OAuth Client: cùng màn đồng ý, cần thêm đường dẫn trả về của app này vào OAuth Client đó, không tạo khoá mới).
Còn cần chốt 2 câu: ca không phải của tôi (A / B), hạn trả lời phản ánh.

## 24/12/2026 — TDH-059 · BRD "Cổng KTV" bản 4: chủ hệ thống chốt 4 câu, còn 3 câu

**Yêu cầu (nguyên văn, trả lời các câu bản 3):** "1. … => auto duyệt theo danh sách ETX nhân sự (tham khảo app linh kiện) · 2. … => ok ·
3. … => đồng ý · 4. … => thêm đường dẫn dẫn đến link có thông tin của ktv đó" (câu 5, 6, 7 chưa trả lời). Nguyên tắc mới cùng ngày: chủ hệ thống là người
chốt BRD, câu không tự chốt được mới xin Giám đốc.

**Đã làm** (`thiet-ke/cong-ktv.html` + `.spec.py`; bản 3 giữ ở `thiet-ke/cong-ktv-v3.html`): mục **Đã chốt (24/12/2026)** 4 ý; bước 1 viết lại theo cách app
Linh kiện tự tạo KTV + duyệt từ ETX nhân sự (đang làm + chức danh KTV/CTV + Gmail; nghỉ việc tự khoá; Gmail vai trò văn phòng không thành KTV), app này đọc
danh bạ Linh kiện, Gmail chưa có thì hỏi lại Linh kiện ngay lúc đăng nhập; mục mail: đường dẫn riêng mở Của tôi đúng kỳ, vẫn phải đăng nhập đúng Gmail.
**Còn cần chốt** 3 câu: ai được vào (A 1.160 / B 255), ca không phải của tôi (A trong app / B DVBH), hạn trả lời. Nhãn "Đã chốt 4 câu · còn chốt 3 câu".

## 24/12/2026 — TDH-059 · BRD "Cổng KTV" bản 3 (chờ Giám đốc duyệt, chưa có mã MAY)

**Yêu cầu (nguyên văn):** "Làm bản 3" (sau khi rà bản 2).

**Đã làm** (`thiet-ke/cong-ktv.html` + `.spec.py`; bản 2 giữ ở `thiet-ke/cong-ktv-v2.html`):
- Hiện trạng theo D1 thật 24/12: 88 mail Nhắc cần đặt hàng + 1 thư thử (chưa gửi Báo cáo kỳ); 1.160 KTV đang làm có Gmail, 255 thuộc nhóm phải mua
  (không trong DS Bỏ qua); 10 KTV có ca kỳ 12 chưa có Gmail; kỳ 11 chốt 373 KTV, 47 còn cần đặt.
- Mock đúng khung app: menu Số liệu · Nhập liệu · Danh mục + mục mới Phản hồi KTV; cổng KTV trên máy tính 1 mục thanh trái + 4 mục menu phụ; mã ca dạng SC…, phiếu thu NTTK….
- Đủ màn hình máy tính + điện thoại cho cả 5 bước (thêm: đăng nhập / chờ duyệt, Của tôi máy tính, popup Báo sai máy tính, Phản hồi KTV điện thoại, Phản ánh của tôi).
- Bước 4: "Sửa DT ca này" mở thẳng tấm sửa DT của đúng ca (không phụ thuộc danh sách "có vấn đề"). Mục mới **Xử lý theo loại phản ánh** (7 loại × kỳ mở / kỳ chốt / bên DVBH, kế toán).
- Phân quyền thêm cột Quyền đặc biệt; thời gian ~4,5 ngày; câu chốt mới 6 (Ca không phải của tôi: A sửa trong app / B báo DVBH) và 7 (ai được vào: A 1.160 người / B 255 người thuộc nhóm phải mua).

**Kiểm:** dựng lại bằng `dung_brd.py`, mở trình duyệt xem các khung màn hình (sửa khung đăng nhập máy tính bị bóp cột).

## 24/12/2026 — TDH-059 · Gắn mã vào BRD "Cổng KTV" (bản 2) + rà soát

**Yêu cầu (nguyên văn):** "kiểm tra brd của nhiệm vụ này \"TDH-059 Cổng KTV trên app Mua doanh thu DVBH: tự xem số liệu tiền linh kiện & phản ánh từng ca\"".

**Đã làm:** gắn mã `TDH-059` vào nhãn BRD `thiet-ke/cong-ktv.html` (spec `ma_may`), bản 2 giữ nguyên nội dung. Rà soát theo mẫu BRD chuẩn + số liệu D1 thật
24/12: 1.365 KTV danh bạ, 1.299 có Gmail (không trùng), **1.160 đang làm + có Gmail**; mail thật đã gửi = 88 "Nhắc cần đặt hàng" + 1 thư thử, **chưa gửi Báo cáo kỳ**
(BRD ghi "89 mail Báo cáo kỳ + Nhắc"); 202 KTV có ca kỳ 12, 10 KTV chưa có Gmail. Điểm cần sửa nếu làm bản 3: báo lại chủ hệ thống (chưa sửa nội dung).

## 24/12/2026 — TDH-064 · BRD "Gửi DS sửa doanh thu sang DVBH qua API" (bản 1, chờ duyệt lên bản thật)

**Yêu cầu (nguyên văn):** "tạo yêu cầu dạng BRD để tôi gửi MAY" → chủ hệ thống tạo việc trên Mây: "TDH-064 Gửi DS sửa doanh thu sang DVBH qua API".

**Đã làm:** BRD mẫu chuẩn HTML `thiet-ke/gui-sua-dt-api.html` (+ `.spec.py`): làn nhanh, 4 bước (sửa DT ca · bấm Gửi DVBH · dự phòng gửi file · app tự nhận
DVBH đã sửa), hình máy tính / điện thoại cho 3 trường hợp gửi (được · DVBH 404 · khoá bị từ chối), bảng 6 câu báo, tóm tắt hợp đồng API, 2 câu xin chốt
(A/B cách báo lỗi — đề xuất B; cho lên bản thật v0.015). Ghi mã TDH-064 vào mục v0.015 bên dưới (commit `9b55f37` làm trước khi có mã).

**Kiểm thử:** dựng HTML, mở xem các màn hình bước 2 (không vỡ khung). Không đổi code.

**Còn dở:** không — v0.015 đã lên bản thật 24/12 (xem mục bên dưới).

## 24/12/2026 — TDH-064 · v0.015 · Gửi DS sửa DT qua API: báo lỗi rõ khi DVBH chưa có cổng (404) + ghi đủ hợp đồng API

**Yêu cầu (phiên khác giao):** "thay gửi file Excel + Đánh dấu đã gửi bằng gửi thẳng qua API … Khi DVBH chưa có endpoint (404) thì báo lỗi tiếng Việt rõ ràng
và giữ nguyên cách gửi bằng file … Ghi hợp đồng vào CLAUDE-full.md, mục Hợp đồng API phía DVBH". Mã việc trên Mây: **TDH-064** "Gửi DS sửa doanh thu
sang DVBH qua API" (có sau khi đã commit `9b55f37` — commit đó chưa ghi mã, mục BRD bên trên nối lại).

**Hiện trạng khi nhận việc:** route `POST /ca-van-de/gui-dvbh-api`, `guiSuaDtDvbh()`, nút "Gửi DVBH" ở thanh việc đáy và cổng DVBH `sua-dt` **đã có từ v0.009**
(19/12, đã lên bản thật cả hai bên). Chỉ còn thiếu: lỗi 404 / sai khoá chỉ báo chung "Không gửi được sang DVBH", và mục "Hợp đồng API phía DVBH" vẫn ghi
"CHƯA làm", chưa có hợp đồng `sua-dt`.

**Đã làm:**
- `api.ts` route gửi API: DVBH 404 → 502 `DVBH_CHUA_CO_CONG_SUA_DT`; 401/403 → 502 `DVBH_TU_CHOI_KHOA`; thiếu khoá → 503 `CHUA_CO_KHOA_DVBH`; khác → `GUI_DVBH_LOI`.
  Lỗi thì không đánh dấu ca nào (như trước).
- `client.ts`: thông báo tiếng Việt cho từng mã, chỉ sang dự phòng "Xuất DS sửa (Excel)" + "Đánh dấu đã gửi DVBH (không qua API)".
- `CLAUDE-full.md`: mục Hợp đồng API phía DVBH tách 2 phần (kéo ca · gửi DS sửa DT: body, kết quả, mã lỗi, gửi lại an toàn). `TONG_HOP_LOGIC.md`: thêm câu xử lý lỗi.

**5W1H:** Ai — Quản trị / Nhập liệu bấm gửi. Khi nào — sau khi sửa DT ca, trước chốt kỳ. Ở đâu — Số liệu › Ca DT có vấn đề, nút "Gửi DVBH" thanh việc đáy.
Làm gì — gửi DS sửa sang DVBH; lỗi thì nói rõ lý do (DVBH chưa có cổng / sai khoá / thiếu khoá) và không đánh dấu ca nào. Tại sao — trước đây lỗi chỉ hiện
"Không gửi được", người dùng không biết phải chuyển sang gửi file. Thế nào — bấm "Gửi DVBH"; nếu báo lỗi thì bấm "Xuất DS sửa (Excel)" gửi DVBH rồi
"Đánh dấu đã gửi DVBH (không qua API)".

**Kiểm thử:** typecheck + build xanh. Local: 1 lệnh `wrangler dev` chạy cả app + Worker giả tên `dvbh` (2 tiến trình riêng thì binding báo "Network connection
lost" — chạy chung 1 tiến trình mới ổn). Giả lập 200 → ca chuyển "Đã gửi DVBH", người gửi "(API)", gửi lại → `KHONG_CO_CA_DA_SUA`. Giả lập 404 → 502
`DVBH_CHUA_CO_CONG_SUA_DT`, ca giữ "chưa gửi", trên màn hình hiện đúng câu báo mới. Đã xoá dòng thử trong D1 local. Chưa deploy.

**Đã lên bản thật** 24/12/2026 (chủ hệ thống: "Deploy v0.015 ngay"): commit `9b55f37` + `0247a8d`, Worker `a1cac939`, không migration. Kiểm: bundle có
0.015 + 2 mã lỗi mới (`DVBH_CHUA_CO_CONG_SUA_DT`, `DVBH_TU_CHOI_KHOA`); `/api/ca-van-de/gui-dvbh-api` chưa đăng nhập → 401; DVBH `sua-dt` không khoá → 401
(cổng có, không phải 404). Chưa bấm gửi thật trên bản thật.

## 23/12/2026 — BRD chuyển sang MẪU CHUẨN HTML (bản 2, chờ duyệt, chưa sửa code)

**Yêu cầu (nguyên văn):** "kiểm tra mẫu BRD này: rồi tiến hành thay đổi format BRD theo mẫu chuẩn và lưu lại sau này tất cả BRD theo mẫu chuẩn" + mẫu https://du-lieu-kho-ktv.web.app/thiet-ke/kiem-ke-kho.html

**Đã làm:** viết lại BRD Cổng KTV (xem số liệu tiền linh kiện & phản ánh từng ca) thành trang HTML theo mẫu chuẩn (nhãn Bản · Làn · Thay bản → bảng các bước → từng bước: ai · ở đâu · hạn · trạng thái · app ghi, thao tác bấm gì, màn hình máy tính + điện thoại → phân quyền → ảnh hưởng · chi phí · nghiệm thu → còn xin Giám đốc chốt kiểu A / B). File `thiet-ke/cong-ktv.html` (+ `.spec.py` để dựng lại bằng `~/.claude/mau-BRD/dung_brd.py`). Gỡ bản chữ cũ `de_xuat_may/BRD_Cong_KTV_xem_so_lieu_va_phan_anh.md` (còn trong lịch sử Git). Nội dung, số liệu, câu hỏi giữ như bản 1.

**Kiểm thử:** dựng HTML, mở xem từng màn hình (không vỡ khung). Không đổi code / dữ liệu.

**Còn dở:** chờ Giám đốc duyệt; đưa lên Mây xin mã MAY.

## 23/12/2026 — BRD Cổng KTV viết lại theo mẫu chuẩn (chờ duyệt, chưa sửa code)

**Yêu cầu (nguyên văn):** "viết lại BRD theo đúng chuẩn: \"Cổng KTV trên app Mua doanh thu DVBH: tự xem số liệu tiền linh kiện & phản ánh từng ca\""

**Đã làm:** viết lại bản nháp `de_xuat_may/BRD_Cong_KTV_xem_so_lieu_va_phan_anh.txt` (21/12) thành `de_xuat_may/BRD_Cong_KTV_xem_so_lieu_va_phan_anh.md` theo mẫu
"BẢN NHÁP YÊU CẦU NGHIỆP VỤ (BRD)" (Hiện trạng · Cách làm · Ảnh hưởng · Chi phí · Cách kiểm), giữ nguyên phạm vi bản nháp; thêm 4 câu xin Giám đốc chốt
(tự cấp quyền KTV, xem kỳ đang mở, phản ánh kỳ đã chốt, đọc thư trả lời), chi phí ~4 ngày, cập nhật số liệu thật.

**Kiểm thử:** chỉ truy vấn đọc D1 thật (danh bạ 1.365 KTV, 1.299 có Gmail; kỳ 202611 chốt 373 KTV; 89 mail đã gửi). Không đổi code / dữ liệu.

**Còn dở:** đưa BRD lên Mây xin mã MAY + Giám đốc duyệt.

## 2026-12-20 — v0.014 · Gửi mail: 4 phạm vi gửi + chuyển sang gửi thật

**Yêu cầu nguyên văn:** "đã thêm redirect URI, chuyển sang gửi thật, ấn gửi có 4 lựa chọn, gửi tất cả hoặc chỉ gửi những người tiền cần mua dương, hoặc gửi những người
có phát sinh doanh thu (hoặc tiền về) trong kỳ, hoặc chỉ gửi những người trong danh sách đang tích chọn"

**Đã làm:** nút "Gửi mail…" mở tấm chọn 4 phạm vi (Gửi tất cả · Chỉ người còn cần đặt > 0 · Người có phát sinh trong kỳ = có ca doanh thu hoặc tiền về / cắt mã ·
Chỉ người đang tick), mỗi lựa chọn hiện số người, chưa gửi, đã gửi, thiếu email; "đang tick" khoá khi chưa tick ai. Backend `pham_vi` + `CHUA_CHON_NGUOI`.
`MAIL_CHE_DO` đổi "that" (gửi thật) theo cho phép của chủ hệ thống.

**5W1H:** Ai — Quản trị / Nhập liệu gửi. Khi nào — mỗi lần gửi báo cáo kỳ / nhắc đặt hàng. Ở đâu — Nhập liệu › Gửi mail nhân viên › "Gửi mail…". Làm gì — chọn đúng
nhóm người nhận. Tại sao — không gửi cho người không liên quan (không phát sinh, không còn thiếu). Thế nào — chọn phạm vi → xem số người → (hẹn giờ / gửi lại) → Gửi.

**Kiểm thử:** typecheck + build. Local kỳ 11 (email giả): "đang tick" không tick → `CHUA_CHON_NGUOI`; tick namctv → 1 thư; "có phát sinh" → 32 người (2 thư mới,
1 bỏ qua đã gửi, 29 thiếu email); phạm vi sai → 400. Tấm chọn trên trình duyệt hiện đủ 4 lựa chọn + số đếm. Đã xoá dữ liệu thử.

**Đã lên bản thật** 20/12/2026 · v0.014 · commit `f073b76` · Worker `d5cedaaa`, không migration, `MAIL_CHE_DO = that`. Kiểm: bundle có 0.014 + "Người có phát sinh
trong kỳ". Lúc deploy: hàng đợi 0 thư, CHƯA kết nối hộp thư gửi, danh bạ CHƯA có email → chưa thư nào gửi đi.

## 2026-12-20 — v0.013 · Gửi mail nhân viên

**Yêu cầu nguyên văn:** "thêm tính năng gửi mail cho nhân viên (tham khảo app tính lương)". Chủ hệ thống chọn: nội dung **Báo cáo kỳ sau chốt + Nhắc cần đặt hàng
giữa kỳ**; email **"kéo từ app đặt hàng"**; hộp thư **Gmail API, kết nối riêng**.

**Đã làm:**
- App Linh kiện (repo `linh-kien-app`, commit `606d0df`): API danh bạ `danh-ba-kho` trả thêm email KTV (Gmail đăng nhập).
- App này: migration `0007_mail.sql`; kéo email cùng danh bạ Linh kiện; menu Nhập liệu › **Gửi mail nhân viên** (3 tab: Báo cáo kỳ · Nhắc đặt hàng · Hàng đợi);
  2 mẫu mail kiểu Apple (bảng số + bảng ca + phiếu thu, nút mở app đặt linh kiện); Gmail API + hàng đợi + cron mỗi phút; mặc định **chế độ thử**.

**5W1H:** Ai — Quản trị kết nối hộp thư; Quản trị / Nhập liệu bấm gửi; KTV / CTV / Trạm nhận mail. Khi nào — Báo cáo kỳ: sau khi chốt kỳ; Nhắc đặt hàng: giữa kỳ
(vd sau mỗi lần import MISA). Ở đâu — Nhập liệu › Gửi mail nhân viên. Làm gì — mỗi người 1 mail số tiền linh kiện phải mua / đã mua / cần đặt + danh sách ca.
Tại sao — thay việc nhắn tay từng KTV, KTV biết số cần đặt trước khi chốt. Thế nào — chọn tab → xem trước (bấm dòng) → tick người (hoặc để trống = tất cả)
→ "Gửi mail" → hẹn giờ (tuỳ chọn) → theo dõi ở tab Hàng đợi (lỗi → gửi lại). Cảnh báo: thiếu email (kéo lại danh bạ), kỳ chưa chốt (báo cáo kỳ bị chặn),
người đã gửi (bỏ qua trừ khi tick gửi lại), chưa kết nối hộp thư / hết quyền.

**Kiểm thử:** typecheck + build 2 repo. Local (email giả): xếp 2 mail nhắc, 45 thiếu email bỏ qua; xếp lại không trùng; báo cáo kỳ bị chặn khi kỳ chưa chốt;
chế độ thử không gọi Gmail; mail thử OK; xem trước 2 mẫu trên trình duyệt, tab Hàng đợi. Đã xoá dữ liệu thử local.

**Đã lên bản thật** 20/12/2026 (chủ hệ thống duyệt: "Deploy cả hai"): app Linh kiện v1.639 trước (commit `a9b0a2c`, Worker `1d300384`), rồi app này v0.013
(commit `dadc71c`, Worker `7235fa87`), D1 thật chạy migration `0007_mail.sql`, cron `* * * * *` bật, `MAIL_CHE_DO = thu`. Kiểm: bundle có 0.013 + menu "Gửi mail nhân viên";
`/api/gmail/trang-thai` → 401 khi chưa đăng nhập; bảng `mail_hang_doi` rỗng; `lk_danh_ba` 1.346 dòng, chưa có email (cần Quản trị bấm kéo lại danh bạ).
Khoá: đối chiếu tên secret Cloudflare của Worker với kho `etx87-khoa` — đủ 6/6 (DVBH_MUA_LK_API_KEY, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, LINHKIEN_API_KEY,
ODOO_CA_API_KEY, SESSION_SECRET). Token Gmail không phải secret Worker — lưu mã hoá trong D1 khi Quản trị kết nối.

**Còn dở / cần chủ hệ thống:** (1) ~~deploy app Linh kiện~~ xong; (2) thêm `https://muadoanhthudvbh.dichvu3t.workers.dev/api/gmail/callback` vào
Authorized redirect URIs của OAuth Client Google; (3) ~~deploy app này~~ xong; (3b) Quản trị bấm thẻ "Email trong danh bạ" để kéo email; (4) Quản trị kết nối hộp thư gửi; (5) cho phép đổi
`MAIL_CHE_DO` sang gửi thật.

## 2026-12-19 — v0.012 · Thông tin Odoo chỉ tải khi bấm "Đồng bộ từ Odoo"

**Yêu cầu nguyên văn:** "ca nào cần check sẽ ấn nút đồng bộ dữ liệu về, còn không thì ko cần load"

**Đã làm:** khối "Thông tin ca từ Odoo" trong chi tiết ca không tự gọi API khi mở ca; hiện nút "⟳ Đồng bộ từ Odoo" + 1 dòng hướng dẫn. Bấm → tải và hiện thông tin,
nút thành "⟳ Đồng bộ lại". Ca đã tải trong phiên làm việc thì mở lại hiện luôn (không gọi lại). Tiết kiệm lượt API bên cấp (3.000 lượt/ngày).

**5W1H:** Ai — người soát DT. Khi nào — mở chi tiết 1 ca thấy cần kiểm. Ở đâu — Số liệu › Ca DT có vấn đề › bấm ca › khối Thông tin ca từ Odoo. Làm gì — chỉ lấy dữ liệu
Odoo cho ca cần kiểm. Tại sao — không tốn lượt API / thời gian chờ cho ca không cần. Thế nào — bấm "Đồng bộ từ Odoo"; lỗi / quá giới hạn hiện thông báo trong khối.

**Kiểm thử:** typecheck + build. Trình duyệt local: mở ca SC261024528 → không có lượt gọi `/api/ca-odoo` nào, chỉ hiện nút; bấm nút → 1 lượt 200, hiện đủ thông tin
(Completed, LK 0 / DV 400.000 khớp DVBH, lỗi linh kiện, phiếu BH).

**Đã lên bản thật** 20/12/2026 (chủ hệ thống duyệt: "Lên bản thật") · v0.012 · commit `d71068a` · Worker `f571fc15`, không migration.
Kiểm: bundle có 0.012 + nút "Đồng bộ từ Odoo".

## 2026-12-19 — v0.011 · Mở nhanh ca bên DVBH + thông tin ca từ API Odoo

**Yêu cầu nguyên văn:** "khi xem ca chi tiết, hiện 1 nút mở nhanh ca đó bên dvbh để tra cứu thông tin (hoặc load thông tin cơ bản từ app api của giám đốc)";
gửi kèm địa chỉ + khoá "API ca bảo hành CRM Odoo (Karofi + 3T)".

**Đã làm:** (1) Nút "↗ Mở ca bên DVBH" ở tấm chi tiết ca + mũi tên ↗ cạnh Mã ca ở bảng Ca DVBH, Ca DT có vấn đề, ca trong chi tiết KTV — dùng link sẵn có của
DVBH `?ca=<mã>`. (2) Khối "Thông tin ca từ Odoo" trong tấm chi tiết ca, đọc API ca Odoo qua Worker (đệm 30 phút), so tiền LK / DV Odoo với DT DVBH.
Khoá `ODOO_CA_API_KEY` đặt bằng `dat-khoa`: kho `etx87-khoa` trước, Cloudflare sau; không ghi vào code / tài liệu.

**5W1H:** Ai — mọi vai trò đã duyệt (xem); Quản trị / Nhập liệu dùng khi soát DT. Khi nào — lúc mở chi tiết 1 ca cần tra thêm (DT lạ, hiện tượng, linh kiện).
Ở đâu — Số liệu › Ca DT có vấn đề (bấm 1 ca); mũi tên ↗ ở cột Mã ca các bảng ca. Làm gì — mở ca trên DVBH ở tab mới, hoặc xem ngay thông tin Odoo không rời app.
Tại sao — trước phải mở DVBH và tìm mã ca bằng tay; số tiền Odoo giúp quyết định sửa DT hay xác nhận đúng. Thế nào — bấm ca → đọc khối Odoo (nhãn "Khác DVBH"
khi tiền khác) → cần xem ảnh / lịch sử thì bấm "↗ Mở ca bên DVBH". Lỗi: Odoo không có ca → báo; quá giới hạn lượt → báo thử lại sau.

**Kiểm thử:** typecheck + build. Local (khoá truyền qua tham số lệnh): API trả ca thật SC261020328; mã không có → `ca: null`; mã sai dạng → 400. Trình duyệt:
mở ca SC261026286 → khối Odoo hiện Completed, LK 0 / DV 250.000 khớp DVBH, giờ VN, lỗi linh kiện; link ↗ đúng `?ca=` mở tab mới. Kho + Cloudflare đã có khoá.

**Đã lên bản thật** 19/12/2026 (chủ hệ thống duyệt: "Lên bản thật") · v0.011 · commit `14d580d` · Worker `1b9ec11d`, không migration.
Kiểm: bundle có 0.011 + "Thông tin ca từ Odoo" + "Mở ca bên DVBH"; `/api/ca-odoo/...` → 401 khi chưa đăng nhập (route có); secret `ODOO_CA_API_KEY` có trên Worker.
Chưa mở thử chi tiết ca trên bản thật khi đăng nhập (đã thử local với cùng khoá).

## 2026-12-19 — v0.010 · Ca DT có vấn đề chỉ xét KTV thuộc danh sách cần mua

**Yêu cầu nguyên văn:** "1. mục doanh thu có vấn đề, chỉ xử lý các ID ktv thuộc danh sách cần mua"

**Đã làm:** "Danh sách cần mua" = danh bạ KTV có nhóm thuộc cấu hình "nhóm phải mua" (Tỉnh MN, Tỉnh MB, BH HCM, BH HN, CTV 24h — cùng tập dùng để tính tiền về).
Màn Số liệu › Ca DT có vấn đề chỉ liệt kê ca của các KTV này, ghi chú số ca đã ẩn; API sửa / xác nhận chặn ca KTV ngoài danh sách. Ca đã sửa DT trước đó vẫn hiện
(số sửa vẫn đang dùng khi tính) để bỏ xử lý hoặc gửi DVBH. Không đổi cách tính tiền.

**5W1H:** Ai — Quản trị / Nhập liệu soát doanh thu. Khi nào — trong kỳ chưa chốt. Ở đâu — Số liệu › Ca DT có vấn đề. Làm gì — bớt ca không cần soát (KTV không phải
mua linh kiện thì sai DT không ảnh hưởng tiền phải mua). Tại sao — tập trung vào ca ảnh hưởng tiền. Thế nào — mở màn như cũ; ca ngoài danh sách không hiện; nếu cần
xử lý ca của KTV mới → thêm KTV vào danh bạ với nhóm phải mua ở Danh mục.

**Kiểm thử:** typecheck + build. Local kỳ 11: 157 ca hiện, 19 ca ngoài danh sách bị ẩn; xác nhận đúng 1 ca ngoài danh sách → bị chặn với thông báo rõ.
Ghi nhận: danh bạ có 1 KTV nhóm "CTV 24H" (viết hoa H) không khớp "CTV 24h" → bị coi ngoài danh sách (giống tính tiền về hiện nay).

**Đã lên bản thật** 19/12/2026 (chủ hệ thống duyệt: "Lên bản thật") · v0.010 · commit `0e7a00e` · Worker `b2849a70`, không migration.
Kiểm: bundle có 0.010 + câu "ngoài danh sách". Đếm trên D1 thật kỳ 12 (SQL chỉ đọc, theo số DVBH gốc): 337 ca có vấn đề → **151 ca** KTV trong danh sách
cần mua còn hiện, 186 ca KTV ngoài danh sách bị ẩn.

## 2026-12-19 — v0.009 · API đẩy DS sửa doanh thu sang DVBH

**Yêu cầu nguyên văn:** "làm API đẩy DS sửa doanh thu sang DVBH". Hỏi DVBH nhận thế nào → chủ hệ thống chọn **"Ghi thẳng doanh thu"** (không qua DS chờ duyệt).

**Đã làm:**
- Repo DVBH (`cloudflare smarttrade base`, commit `19057c5`, nhánh `docs/module-sua-chua-bao-hanh-plan`): `POST /api/partner/mua-lk/sua-dt` ghi thẳng `dt_*`
  như import Excel module "Sửa DT · HĐ · BH" (giữ CRM gốc, nhật ký nguồn "App Mua LK"), không ghi đè khi số gốc lệch.
- App này: `POST /ca-van-de/gui-dvbh-api` + `guiSuaDtDvbh()` (`lib/dvbh.ts`); màn Ca DT có vấn đề: nút chính "Gửi DVBH (n ca đã sửa)", tick → "Gửi DVBH các ca
  đã tick"; giữ xuất Excel + đánh dấu tay làm dự phòng. Không có migration, không khoá mới (dùng lại `DVBH_MUA_LK_API_KEY`).

**5W1H:** Ai — Quản trị / Nhập liệu (kỳ chưa chốt) bấm gửi; GS / báo cáo DVBH thấy doanh thu đã sửa. Khi nào — sau khi sửa DT ca ở Ca DT có vấn đề, trước chốt kỳ.
Ở đâu — Số liệu › Ca DT có vấn đề, thanh việc đáy. Làm gì — DVBH ghi số sửa vào doanh thu ca, ca chuyển "Đã gửi DVBH", lần đồng bộ sau thành "DVBH đã sửa".
Tại sao — bỏ bước gửi file + sửa tay bên DVBH, hai bên cùng một số. Thế nào — bấm "Gửi DVBH"; thông báo nêu số ca đã ghi, ca lệch gốc (bên DVBH vừa sửa khác
→ mở ca xem lại rồi sửa + gửi lại), ca không tìm thấy.

**Kiểm thử:** typecheck + build cả 2 repo. Local: 2 Worker (khoá thử), gửi 2 ca → 1 ghi (DVBH giữ CRM gốc, nguồn mua-lk), 1 lệch gốc giữ "chưa gửi"; nhật ký ghi
đủ. Gọi thẳng API DVBH: khoá sai 401, gửi lại → không đổi, số âm → lỗi. Đã trả dữ liệu local 2 bên như cũ. Chưa xem giao diện trên trình duyệt.

**Đã lên bản thật** 19/12/2026 (chủ hệ thống duyệt: "Deploy cả hai"): DVBH v1.814 trước (commit `c1afe0a`, Worker `70798a42`, không migration), rồi app này
v0.009 (commit `3587311`, Worker `5af968d8`, không migration). Kiểm: DVBH `POST /api/partner/mua-lk/sua-dt` không khoá → 401 `MISSING_API_KEY` (route có);
bundle app có 0.009 + nút "Gửi DVBH các ca đã tick"; `/api/ca-van-de/gui-dvbh-api` → 401 khi chưa đăng nhập. Chưa bấm gửi thật lần nào (chưa có ca đã sửa
nào trên bản thật được gửi) — lần bấm đầu xem thông báo số ca đã ghi.

## 2026-12-19 — v0.008 · Số dư lấy chốt kỳ trước · ID bỏ qua không tính tiền · Ca doanh thu có vấn đề

**Yêu cầu nguyên văn:** "1. tháng sau sẽ lấy theo số chốt của kỳ trước (mặc định) => tháng 12 sẽ lấy theo số cuối tháng11
2. ktv3t.ptdv-vn, bhptdv.mn có bỏ qua 3. Nếu trong ds bỏ qua thì kỳ đang tính sẽ không tính 4. Doanh thu trong DVBH có mà chưa có mã misa thì vẫn tính
tiền cần mua. mã mISA sẽ bổ sung sau được (misa chỉ quan trọng khi có tiền về để đối chiếu họ đã mua) 5. b2b mặc định bị loại (ngoại trừ trường hợp và bật
lên để tính) 6. Các ca có tiền < 1000 lập danh sách vào 1 menu riêng là các ca doanh thu có vấn đề. + các ca có doanh thu sản phẩm >0.doanh thu dv > 150k =>
vào từng phiếu để sửa lại dt hoặc xác nhận doanh thu đúng. => các doanh thu fix sẽ gửi sang dvbh để tạo ds sửa."

**Đã làm:**
1. `tinhKy`: "Còn thiếu kỳ trước" ưu tiên nợ chốt kỳ trước đã chốt; nhập tay chỉ khi kỳ trước chưa chốt. Kỳ 12 hết lệch ngoctt.ns-3801 (dư 1.339.215 → 2.215,
   cần đặt 1.366.965 → 29.965) và thaobhctv (−3.918.644 → −2.581.644).
2–3. Danh sách Bỏ qua (đã có ktv3t.ptdv-vn, bhptdv.mn): kỳ chưa chốt → ca "Bỏ qua (không thuộc DVBH)" cần mua 0, phiếu mua LK của ID → "ID bỏ qua" không tính.
   Kỳ đã chốt không áp. Chữ ở hộp Bỏ qua (Nhắc nhở) sửa theo.
4–5. Đã đúng sẵn trong app (ca tính theo ID KTV, không cần mã MISA; B2B loại trừ khi bật "Vẫn cần mua" ở Ca DVBH) — ghi rõ vào tài liệu.
6. Menu mới Số liệu › **Ca DT có vấn đề** (`CaVanDe.tsx`), API `/ca-van-de*`, migration `0006_ca_sua_dt.sql`. Gửi DVBH bằng file Excel + đánh dấu đã gửi
   (DVBH chưa có API nhận DS sửa).

**Kiểm thử:** bản sao D1 thật (19/12 tối): kỳ 11 đã chốt vẫn 0 dòng lệch với file Excel chốt; kỳ 12 tổng cần mua 815.971.224 → 799.963.914, cần đặt
524.636.959 → 507.292.649 — chỉ đổi 4 KTV: ktv3t.ptdv-vn (−15.195.900), bhptdv.mn (cần mua 811.410 → 0; còn cần đặt 853.035 = nợ chốt T11), ngoctt.ns-3801,
thaobhctv. 337 ca DT có vấn đề (211 có DT SP, 116 DT DV > 150k, 27 tiền < 1.000đ). Local kỳ 11: sửa DT LK 922.000 → 800.000 → cần mua 444.000, trạng thái
"Đã sửa · chưa gửi"; xác nhận đúng 2 ca; sửa nhiều ca 1 lần → `SUA_DT_TUNG_CA`; đánh dấu gửi chỉ nhận ca đã sửa; Bỏ xử lý về Chờ. Typecheck + build sạch.

**Đã lên bản thật** 19/12/2026 (giờ VN, chủ hệ thống duyệt: "Lên bản thật") · v0.008 · code commit `531f0cc` · Worker version `ea90ae65`.
D1 thật: chạy migration `0006_ca_sua_dt.sql` (chỉ tạo bảng `ca_sua_dt`, rỗng, không đổi dữ liệu cũ). Không tạo / đổi khoá API nào.
Kiểm sau deploy: trang chủ 200, bundle có `0.008` + menu "Ca DT có vấn đề", `/api/ca-van-de` trả 401 khi chưa đăng nhập (route có, không 404),
bảng `ca_sua_dt` có trên D1 thật. Chưa đăng nhập để xem số kỳ 12 trên giao diện thật (số đã kiểm trên bản sao D1 thật ở trên).

**Còn dở:** API đẩy DS sửa thẳng sang DVBH: cần làm bên repo DVBH.

## 2026-12-19 — v0.007 · Đối soát kỳ 11 với file chốt Excel · sửa so tên Hoà/Hòa

**Yêu cầu nguyên văn:** "đây là file chốt mua doanh thu kỳ 11. hãy đối soát với kỳ trên web để xác định các điểm lệch => từ đó xác định nguyên nhân" ·
"Sửa lỗi Hoà/Hòa" · "ok, sửa lại bản chốt kỳ theo file excel rồi chốt kỳ, tháng 12 sẽ fix lại các doanh thu sai, hoàn lại các khoản tính sau".

**Đối soát** (bản sao D1 thật, file `BC mua LK 1026-1125 (update 1130) - fix ngoctt.ns-3801.xlsx`): số dư, đã mua, trừ lương khớp 100%;
cần mua web +17.869.902 ở 21 KTV vì kỳ 11 bị Đồng bộ DVBH đè (18/12 16:14, 19/12 18:44) — 22.579 ca thay 17.465 ca Excel. 8 nhóm nguyên nhân
ghi ở `CLAUDE-full.md` mục "Đối soát kỳ 11".

**Đã làm:**
- Sửa app: so tên tỉnh / huyện với danh sách vùng không cần mua, tỉnh không mua không phụ thuộc vị trí dấu thanh (`khoaSoTen` trong `tinh.ts`):
  "Tỉnh Hoà Bình" (DVBH) nay khớp "Hòa Bình All". Ảnh hưởng kỳ 12 trở đi.
- Thử trên bản sao D1 thật: nạp lại 17.465 ca kỳ 11 từ file Excel + 2 khoản điều chỉnh (linhnn.mb +721.500, binhanhb.mb +1.332.000) bù 4 ca Hoà Bình
  Excel tính cần mua → dư đầu kỳ, DT LK, tổng cần mua, đã mua, trừ lương, nợ chốt, cần đặt đều 0 dòng lệch so với sheet TỔNG HỢP.

**Đã lên bản thật** 19/12/2026 (giờ VN, chủ hệ thống duyệt) · v0.007 · commit `5cd203f` · Worker version `9fb286e4`.
D1 thật: xoá 22.579 ca kỳ 202611 (bộ đồng bộ DVBH), nạp 17.465 ca từ file Excel chốt; thêm 2 khoản điều chỉnh kỳ 202611 (người tạo "doi-soat T11").
Kiểm: số ca, DT LK 2.685.256.221, khoản tay (36 dòng), phiếu thu, số dư, danh mục, cấu hình trên D1 thật trùng bản sao đã đối soát 0 lệch
→ số web kỳ 11 = file Excel (cần đặt 62.010.090, nợ chốt −2.608.306.744).

**Chốt kỳ 11:** meomeo3101@gmail.com chốt lúc 19/12/2026 20:58. Bảng `chot_ky_ktv` kỳ 11 (373 KTV) khớp tổng sheet TỔNG HỢP:
tổng cần mua 980.636.369, đã mua 995.224.204, trừ lương 58.408.327, nợ chốt −2.608.306.744, cần đặt 62.010.091 (lệch 1đ do làm tròn).
Các mã ca trùng trong Excel được nạp thành 2 dòng ("1331768" và "1331768.0") nên web cũng tính 2 lần như Excel.

**Trả lại KTV ở kỳ 12** (yêu cầu: "thêm các khoản bị sai này vào khoản trả lại ktv trong kỳ tháng 12"): 4 khoản điều chỉnh âm kỳ 202612 trên D1 thật
(người tạo "doi-soat T11", có ghi chú): minhtrang.mn −846.930 và phudd.dvkh −160.395 (ca Excel tính trùng 1331768, 1356244); linhnn.mb −721.500
và binhanhb.mb −1.332.000 (hoàn khoản điều chỉnh Hoà Bình T11). Tổng −3.060.825. Các nhóm còn chờ quyết (FIX DT bỏ sót, hoá đơn đỏ, B2B,
`ktv3t.ptdv-vn`) chưa nhập.

**Việc kỳ 12 (chủ hệ thống tự xử lý):** hoàn 2 khoản Hoà Bình; doanh thu FIX DT Excel bỏ sót (nhóm 2); ca Excel trùng (nhóm 6); quyết định `ktv3t.ptdv-vn`,
định nghĩa B2B, nguồn hoá đơn đỏ.

## 2026-12-18 — v0.006 · Sửa / thêm / xoá từng phiếu thu khi kỳ chưa chốt

**Yêu cầu nguyên văn:** "file tiền về cần thêm chức năng cho phép sửa lại nếu tháng đó chưa chốt (thay vì phải import lại cả file)" (kèm ảnh phiếu NTTK129711/26BN).

**Đã làm:**
- Màn Tiền về: kỳ chưa chốt + vai trò Nhập liệu / Quản trị → bấm 1 phiếu mở tấm sửa (ngày HT / CT, số tiền, TK đối ứng, mã / tên đối tượng, mã / tên NV,
  mục, diễn giải) + nút "Xoá phiếu" (bắt buộc lý do); thanh đáy thêm "＋ Thêm phiếu thu". Kỳ đã chốt: không mở tấm sửa, máy chủ trả `KY_DA_CHOT_KHONG_SUA_PHIEU`.
- Đổi ngày HT sang tháng khác = chuyển kỳ (kỳ đích cũng phải chưa chốt), tấm sửa cảnh báo trước khi lưu.
- Cột mới "Sửa tay" (✎ Đã sửa / ＋ Thêm tay, rê chuột xem người + giờ). Mọi thao tác ghi nhật ký (trước / sau).
- Import lại file MISA vẫn ghi đè (file kế toán là gốc); kết quả import báo "⚠ N phiếu đã sửa / thêm tay bị file ghi đè".
- API `POST /tien-ve/sua|them|xoa`, migration `0005_tien_ve_sua_tay.sql` (cột `sua_boi`, `sua_luc`, `them_tay`). Cách phân loại / tính tiền không đổi.

**Kiểm thử (local, kỳ 11 đang mở):** sửa số tiền NTTK129711/26BN qua giao diện → "Đã lưu (1 ô thay đổi)", bảng cập nhật; thêm phiếu TEST/01 → phân loại "mua",
`them_tay=1`; xoá thiếu lý do → `CAN_LY_DO_XOA`, có lý do → xoá; đổi ngày sang 30/10 → chuyển kỳ 202610; đánh dấu 202610 đã chốt → sửa / xoá / thêm đều 409.
Đã trả dữ liệu local về như cũ. Typecheck + build sạch.

**Đã lên bản thật** 18/12/2026 (giờ VN) · v0.006 · commit `32e4dfc` · Worker version `a73ffa49` · migration 0005 đã chạy trên D1 thật
(6.026 phiếu, 3 cột mới có, chưa phiếu nào sửa tay). Trang mở được, API yêu cầu đăng nhập như cũ; chưa bấm thử sửa trên bản thật (cần tài khoản đăng nhập).

## 2026-12-14 — v0.005 · Nhắc nhở: gộp cảnh báo trùng + nút Bỏ qua ID không thuộc DVBH

**Yêu cầu nguyên văn:** "1. bị trùng cảnh báo 2. Thêm nút bỏ qua với 1 số ID không thuộc DVBH" (kèm ảnh: ktv3t.ptdv-vn, quannv hiện 2 dòng).

**Đã làm:**
- KTV mới chưa có mã MISA → 1 dòng "KTV mới · chưa có mã MISA" (trước là 2 dòng "KTV mới" + "Chưa có mã MISA").
- Nút "Bỏ qua (không thuộc DVBH)…" ở thanh việc đáy khi tick dòng: nhập lý do (bắt buộc) → ID ẩn khỏi Nhắc nhở mọi kỳ. Chỉ ẩn nhắc nhở, không đổi cách tính tiền.
  Thẻ số "Đã bỏ qua" mở bảng (lọc / sắp xếp kiểu Excel) xem lý do, người, lúc, số ca / cần mua kỳ này; tick → Khôi phục. Ghi nhật ký cả 2 chiều. Migration `0004_nhac_nho_bo_qua.sql`.
- Cùng đợt (ngoài code app này): DVBH v1.795 bỏ ca Philippines khỏi cổng mua-lk, đồng bộ lại kỳ 12 (13.431 ca); cấp khoá `LINHKIEN_API_KEY`, kéo danh bạ Linh kiện (1.337 KTV),
  áp 5 mã MISA (CTV0410, CTV0407, CTV0411, CTV0403, TRAM0090). Chưa áp KTV0440 / KTV0451 (đang thuộc dòng danh mục tên "KTV PTDV HCM - …", chờ quyết).

**Kiểm thử (local):** kỳ 11 — 25 việc, không ID nào lặp; bỏ qua thiếu lý do → `CAN_LY_DO`; bỏ qua 2 ID → ẩn, `bo_qua` có số ca; khôi phục → hiện lại. Typecheck sạch.

**Đã lên bản thật** 14/12/2026 (giờ VN) · v0.005 · commit `2773b40` · Worker version `aac44f11` · migration 0004 đã chạy trên D1 thật. Kiểm bản thật kỳ 12: Cần xử lý 9 → 8 (gộp dòng), không ID lặp, thẻ "Đã bỏ qua" + hộp Bỏ qua hiển thị đúng (mở thử, không lưu).

## 2026-12-14 — v0.004 · Nạp dữ liệu kỳ 11 lên bản thật · Phân quyền tài khoản · Nhắc nhở dữ liệu chưa đủ

**Yêu cầu nguyên văn:** "sao không thấy dữ liệu chốt tháng 11" · "2. thêm chức năng phân quyền tài khoản" ·
"3. thêm các chức năng nhắc nhở với các dữ liệu chưa khai báo đủ, như tài khoản ktv mới, chưa có mã misa (kéo api từ linh kiện app về)..."

**Đã làm:**
- Kỳ 202611 lên bản thật: 17.465 ca, 3.995 dòng phiếu MISA T11, 34 khoản tay, số dư đầu kỳ 11 (script `tao_sql_nap.py` thêm chế độ `misa`
  cùng quy tắc với import trên giao diện; đã chạy thử local ra đúng số Excel trước khi nạp).
- Phân quyền: 3 vai trò Quản trị / Nhập liệu / Chỉ xem, trạng thái Chờ duyệt / Đang dùng / Đã khoá; máy chủ chặn theo phương thức + đường dẫn
  (`middleware/session.ts` `daDuyet`); màn Danh mục › Tài khoản & phân quyền (thêm trước email, duyệt nhanh, đổi vai trò, khoá; không tự hạ quyền,
  luôn còn ≥ 1 Quản trị; ghi nhật ký); giao diện ẩn nút thao tác theo vai trò.
- Nhắc nhở (Số liệu › Nhắc nhở, số trên menu): KTV mới chưa có trong danh mục, KTV có ca nhưng chưa có mã MISA, KTV chưa có nhóm, phiếu mua LK
  mã NV chưa gán KTV, ca không rõ KTV, mã MISA mới / KTV nghỉ bên app Linh kiện, tài khoản chờ duyệt. Nút "Kéo từ Linh kiện" lấy danh bạ KTV + mã MISA
  (`GET linhkien /api/partner/v1/danh-ba-kho` qua Service Binding) để gợi ý; "Áp dụng gợi ý" ghi KTV + mã kế toán + nhóm sau khi Quản trị kiểm.
- Migration `0003_phan_quyen_nhac_nho.sql`.

**Kiểm thử (local):** Chỉ xem: xem được, sửa ca / danh mục / chốt / tài khoản → 403; Nhập liệu: sửa ca được, danh mục / chốt / tài khoản → 403;
tự hạ quyền → chặn; nhắc nhở kỳ 11 ra 26 việc (5 cần xử lý); typecheck sạch.

**Còn dở:** khoá `LINHKIEN_API_KEY` chưa có — Quản trị app Linh kiện cấp khoá đối tác rồi đặt qua `dat-khoa muadoanhthudvbh LINHKIEN_API_KEY`.
Kỳ 11 trên bản thật đang "Đang mở" — bấm Chốt kỳ để chốt.

**Đã lên bản thật** 14/12/2026 (giờ VN) · v0.004 · commit `63cb511` · Worker version `21410fe3` · migration 0003 đã chạy trên D1 thật.

## 2026-12-14 — v0.003 · Lên bản thật lần đầu

**Yêu cầu nguyên văn:** "key đã thêm trong file .env" · "Đồng ý, làm hết"

**Đã làm:** chặn `.env` khỏi git; thêm `muadoanhthudvbh` vào danh sách worker của công cụ `dat-khoa` (bản sao lưu cũ giữ trên máy);
tạo D1 thật `muadoanhthudvbh-db` (APAC) + migration 0001–0002; nạp danh mục (986 KTV, 922 mã KT, 7 công ty nộp thay, 166 vùng) và số dư đầu kỳ
202612 (345 KTV, tổng −2.608.306.744 = nợ chốt Excel T11); deploy Worker; đặt khoá GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / SESSION_SECRET /
DVBH_MUA_LK_API_KEY qua `dat-khoa` (kho etx87-khoa trước, Cloudflare sau).

**Đã lên bản thật** 14/12/2026 12:25 (giờ VN) · v0.003 · commit `69fdd3f` · Worker version `7b0f56e4`.
Kiểm: trang chủ 200, `/api/auth/me` chưa đăng nhập → 401, `/api/auth/login` chuyển sang Google đúng redirect URI; 4 khoá có ở cả kho và Worker.

**Còn dở:** chủ hệ thống đăng nhập Google lần đầu (tài khoản bootstrap tự thành Admin) → bấm Đồng bộ DVBH kỳ 202612 → import file MISA tháng 12.
Xoá file `.env` trên máy sau khi xác nhận đăng nhập chạy (bản gốc khoá đã ở kho).

## 2026-12-14 — v0.002 · Thêm cột Mô tả lỗi, Nhóm yêu cầu, Loại yêu cầu từ DVBH

**Yêu cầu nguyên văn:** "data xin từ dvbh thêm cột "mô tả lỗi" + nhóm cầu + loại yêu cầu"

**Đã làm:** migration `0002_ca_mo_ta_loi.sql` (3 cột `ca_dvbh`); nhận 3 trường từ API DVBH (`mo_ta_loi`, `nhom_yeu_cau`, `loai_yeu_cau`)
và từ file Excel dự phòng (tiêu đề "Mô tả lỗi" / "Mô tả tình trạng lỗi của sản phẩm", "Nhóm yêu cầu", "Loại yêu cầu"); hiện + lọc ở màn Ca DVBH
và bảng ca trong chi tiết KTV; cập nhật hợp đồng API (đã báo phiên đang làm API phía DVBH).

**Kiểm thử (local):** dữ liệu thử 202611 có đủ 3 cột (vd "XLSC chung" / "Rò nước"); đối chiếu Excel vẫn 0 KTV lệch; typecheck sạch.

**Còn dở:** phía DVBH chưa có API (phiên riêng đang làm); chưa deploy.

## 2026-12-14 — v0.001 · Dựng app lần đầu (chạy local, chưa lên bản thật)

**Yêu cầu nguyên văn:** "Dựng trước, repo sau" · repo: "https://github.com/ETX87/muadoanhthudvbh"

**Đã làm:**
- Worker Hono + D1 (`migrations/0001_init.sql`), đăng nhập Google (chỉ Admin), tính toán ở `backend/src/lib/tinh.ts`.
- Màn: Tổng hợp KTV (+ tấm chi tiết KTV luồng ngang + ▾ Xem chi tiết), Theo tuần, Ca DVBH (tick → Vẫn cần mua / chuyển kỳ / ghi chú),
  Tiền về + khoản tay, Đồng bộ & Import (DVBH, MISA, trừ lương / cắt mã / điều chỉnh, file mẫu), Chốt kỳ, Nhật ký, Danh mục (KTV, mã KT,
  công ty nộp thay, vùng không cần mua, cấu hình). Khung 3 cột kiểu Apple, màu xanh; bảng Excel dùng chung; ô chọn kỳ + "chốt đến ngày" trên thanh trên.
- Script `scripts/tao_sql_nap.py` (nạp danh mục + số dư 202612; dữ liệu thử 202611), `scripts/doi_chieu_202611.py` (so với Excel).

**Kiểm thử (local):** kỳ 202611 khớp Excel 0 KTV lệch (đã mua 995.224.204 · cần mua 980.636.369 · nợ chốt −2.624.358.299 · cần đặt 63.347.090);
số ca theo tuần khớp CHECK TUẦN; import MISA 2 lần không trùng; chốt kỳ → kỳ 202612 lấy số dư; sửa kỳ đã chốt không lý do bị chặn;
điện thoại 375px không tràn ngang. Lỗi sửa trong lúc kiểm: so vùng không phân biệt hoa thường; chứng từ MISA nhiều dòng.

**Việc còn dở:**
- Phía DVBH chưa có API `GET /api/partner/mua-lk/ca` (hợp đồng ở `CLAUDE-full.md`) → nút Đồng bộ chưa chạy thật; tạm dùng tải file Excel ca DVBH.
- Chưa tạo D1 thật, chưa đặt secret (qua `dat-khoa`, kho etx87-khoa trước), chưa thêm redirect URI Google OAuth → chưa deploy.
- 7 KTV "ĐÃ NGHỈ" nhưng Excel T11 để ON (xem `TONG_HOP_LOGIC.md` mục 0) — chờ chủ hệ thống xác nhận.

## 2026-12-13 (lần 3) — Chốt logic tiền về theo A3 + bảng SETTINGS

**Yêu cầu nguyên văn:** "1. Cách tính các khoản tiền được tính theo logic trong báo cáo "Báo cáo tiền 3T tháng 261130" sheet "A3. DATA TIEN VE"
2. đặt link "muadoanhthudvbh" 3. OK. nhưng phải đẩy đầy đủ key lên kho etx87. 4. Lấy từ file "Báo cáo tiền 3T tháng 261130" sheet "settings"
5. Bản này là bản chốt kỳ T11"

**Đã làm:** đọc file `Báo cáo tiền 3T tháng 261130.xlsm` (sheet A3, SETTINGS 922 mã, A4 trích lương); mô phỏng logic A3 trên dữ liệu
tháng 11 → 921,3 tr, lệch 73,95 tr (12 phiếu công ty nộp thay) so với Excel mua LK cũ 995,2 tr; ghi vào `TONG_HOP_LOGIC.md` 5b; cập nhật SRS.

**Còn chờ:** xử lý 12 phiếu công ty nộp thay; repo GitHub cho app mới; duyệt kế hoạch dựng.

**Bổ sung cùng ngày — "Bổ sung vào bảng":** thêm 5 cặp công ty nộp thay; xuất 6 file dữ liệu khởi tạo vào `seed/`; kiểm luật mới trên
file MISA 30/11 = 421 phiếu / 995.224.204 đ, khớp Excel chốt T11. Còn chờ: tên repo GitHub (remote etx87) để bắt đầu dựng app.

## 2026-12-13 (lần 2) — Chốt yêu cầu, viết SRS nháp

**Yêu cầu (tóm tắt trả lời của chủ hệ thống):** B2B mặc định không cần mua + nút "vẫn cần mua"; lệch kỳ DVBH 26→25 / tiền về 1→31 là đúng;
số âm luỹ kế; DVBH chỉ kéo cột cần khi bấm Đồng bộ; mẫu kế toán = file `So_tien_gui_ngan_hang 261130.xlsx`; trừ lương do người dùng import;
hoá đơn từ app Linh kiện (không tính HĐ xuất cho trạm); báo cáo cộng dồn từ đầu kỳ tới lúc làm; kỳ đã chốt không sửa lại (kỳ vừa chốt
sửa được có log tới khi kỳ sau chốt); tiền cắt mã = đã mua; chỉ Admin dùng; FIX DT đồng bộ từ DVBH.

**Đã làm:** đọc file MISA mẫu; khảo sát app DVBH (API `/api/partner/cases`, module Sửa DT · HĐ · BH, phân loại B2B `phanLoaiCa.ts`) và
app Linh kiện (`ktv_lien_he.ma_misa`); đối chiếu file MISA với Excel → KTV nhận theo Mã nhân viên; viết `SRS_tong_hop.md`, cập nhật `TONG_HOP_LOGIC.md`.

**Câu hỏi còn lại:** (1) mục thu/chi nào tính "đã mua"; (2) app riêng hay module; (3) thêm API gọn phía DVBH; (4) nguồn bảng mã MISA ↔ ID KTV;
(5) số dư đầu kỳ 202612 lấy từ Excel 202611.

## 2026-12-13 — Phân tích báo cáo Excel mua linh kiện (chưa có phiên bản app)

**Yêu cầu nguyên văn:** "đây là 1 báo cáo chi phí mua linh kiện của công ty: Dữ liệu lấy hàng tháng từ data dvbh: từ 26 (tháng n-1)
đến hết 25 tháng N. tiền mua lấy từ báo cáo kế toán chốt hết tháng. => từ đó tính toán tự động chi phí cần mua => so sánh với tiền
đã mua thực tế => đẩy ra số tiền còn thiếu cần mua. => phân tích báo cáo, chỗ nào thiếu hỏi tôi. tôi cần xây dựng 1 app tự động 100%
dữ liệu, chỉ cần đẩy data kế toán vào ngày thứ 6 là sẽ có số chốt đến hết tuần (từ tính thứ 6 tuần trước -hết thứ 5)"
+ "dữ liệu dvbh chúng ta ko cần full cột, chỉ cần 1 số cột chính như ID, tỉnh, xã, ktv, ngày tiếp nhận, ngày hoàn thành, doanh thu...."

**Đã làm:** đọc 18 sheet + công thức file `BC mua LK 1026-1125 (update 1130).xlsx`, dựng `TONG_HOP_LOGIC.md` theo hiện trạng Excel.

**Việc còn dở:** chờ trả lời các câu hỏi (nguồn dữ liệu, cách chốt tuần, B2B, mapping mã kế toán ↔ ID KTV, nguồn hoá đơn đỏ / trừ lương,
nền tảng app) → viết `SRS_tong_hop.md` → dựng app.

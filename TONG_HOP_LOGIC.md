# TỔNG HỢP LOGIC — App tính tiền mua linh kiện (DVBH)

> Hiện trạng (2026-12-19, v0.008, đã lên bản thật muadoanhthudvbh.dichvu3t.workers.dev): app đã cài đúng logic dưới đây, kỳ 202611 đã chốt khớp file Excel chốt 0 lệch.
> Mục 0 = logic app (nguồn sự thật: `backend/src/lib/tinh.ts`, `lib/ky.ts`). Mục 1–7 = logic Excel cũ làm chuẩn đối chiếu.

## 0. Logic app đang chạy

**Kỳ**: doanh thu = ca hoàn thành 26/(N-1) → 25/N; tiền về = ngày hạch toán 1/N → cuối tháng N; tuần thứ 6 → thứ 5.
Báo cáo = cộng dồn từ đầu kỳ đến ngày chọn ("Chốt đến ngày"); bỏ trống = cả kỳ.

**Dữ liệu ca DVBH** lưu: mã ca, KTV, khu vực, tỉnh, huyện, tiếp nhận, hoàn thành, DT SP / LK / DV, nhóm ca (B2B), xuất hoá đơn,
mô tả lỗi, nhóm yêu cầu, loại yêu cầu (3 cột cuối chỉ để xem / lọc).

**Mỗi ca** (theo thứ tự, gặp điều kiện đầu tiên thì dừng): KTV nằm trong danh sách **Bỏ qua** và kỳ chưa chốt → không mua (v0.008) · B2B (`nhom_ca` = B2B) và chưa bật "Vẫn cần mua" → không mua ·
tỉnh thuộc "tỉnh không mua" (Hà Nội, Hồ Chí Minh, Bình Dương, Đồng Nai) → không mua · `Tỉnh All` / `Tỉnh Huyện` trong vùng không cần mua
(bỏ tiền tố Tỉnh/Thành phố/Huyện/Quận/Thị xã, so không phân biệt hoa thường và **không phụ thuộc vị trí dấu thanh**: "Hoà Bình" = "Hòa Bình",
"Thanh Hoá" = "Thanh Hóa" — `khoaSoTen()` trong `tinh.ts`, từ v0.007) → không mua · có xuất hoá đơn → không mua.
Ca có DVBH mà KTV chưa có mã MISA vẫn tính cần mua (mã MISA chỉ dùng để khớp tiền về).
Còn lại: **phải mua = tỷ lệ × DT linh kiện** (55,5%; HN/HCM 90% — hiện không dùng). Ca chuyển kỳ tính vào kỳ được chuyển.

**Mỗi phiếu thu MISA** (logic sheet A3): Mã NV trống → không tính · Mã NV = Mã đối tượng, hoặc Tên đối tượng = Tên NV, hoặc cặp
(Mã đối tượng, Mã NV) trong "Công ty nộp thay" → Mua linh kiện, ngược lại Xuất hoá đơn · Mua LK + Mã NV có trong "Mã kế toán" + nhóm thuộc
"nhóm phải mua" (Tỉnh MN, Tỉnh MB, BH HCM, BH HN, CTV 24h) → **tính đã mua**. Mua LK chưa có mã → cảnh báo "chưa có mã KT".
1 số chứng từ có thể nhiều dòng (khoá số CT + thứ tự dòng). Import lại file (luỹ kế) = thay toàn bộ phiếu của tháng đến ngày cuối file.
**Sửa từng phiếu** (v0.006, màn Tiền về, vai trò Nhập liệu / Quản trị): chỉ khi kỳ của phiếu **chưa chốt** (khác khoản tay — kỳ đã chốt không sửa
phiếu, sai sót nhập khoản tay ở kỳ đang mở). Sửa được ngày HT / CT, số tiền, TK đối ứng, mã / tên đối tượng, mã / tên NV, mục, diễn giải; khoá
(số CT, dòng) giữ nguyên; đổi ngày HT sang tháng khác = chuyển kỳ (kỳ mới cũng phải chưa chốt). Thêm phiếu tay (dòng = số dòng lớn nhất của số CT + 1),
xoá phiếu (bắt buộc lý do). Phân loại tự tính lại. Phiếu sửa / thêm tay đánh dấu `sua_boi`, `sua_luc`, `them_tay`; mọi thao tác ghi nhật ký (trước / sau).
Import lại file MISA vẫn **ghi đè** phiếu sửa tay (file kế toán là gốc) — kết quả import báo số phiếu sửa tay bị ghi đè.

**Mỗi KTV**: Tổng cần mua = Σ phải mua + điều chỉnh tay · Đã mua = tiền về hợp lệ + tiền cắt mã ·
Nợ chốt = Tổng cần mua + Còn thiếu kỳ trước − Đã mua − Trừ lương · Cần đặt hàng = Nợ chốt nếu > 0 và KTV không trong danh sách đã nghỉ.
Còn thiếu kỳ trước = **Nợ chốt của kỳ trước đã chốt trong app** (mặc định, từ v0.008); chỉ khi kỳ trước chưa chốt trong app mới dùng số dư nhập tay
(kỳ đầu tiên, vd kỳ 202611 lấy cột G Excel). Kỳ 202612 lấy nợ chốt kỳ 11 đã chốt (bảng nhập tay 202612 không còn dùng).

**Chốt kỳ**: lưu ảnh số từng KTV (`chot_ky_ktv`). Kỳ đã chốt: mọi sửa (đồng bộ, import, điều chỉnh ca, khoản tay, chốt lại) cần lý do + ghi nhật ký,
chỉ được khi kỳ kế tiếp chưa chốt. Kỳ kế tiếp đã chốt → khoá hẳn (sai sót điều chỉnh ở kỳ đang mở).

**Phân quyền** (6 vai trò, `middleware/session.ts` `duocGoi`): **Quản trị** (toàn quyền) · **Nhập liệu** (xem + đồng bộ, import, điều chỉnh ca, khoản tay) ·
**Kế toán** (xem mọi màn + chỉ ghi được: thêm / sửa / xoá phiếu thu, import MISA — TDH-059) · **Chỉ xem** · **GS** và **KTV** (TDH-059): CHỈ vào cổng KTV
(`/api/toi/*`) + danh sách kỳ, mọi màn văn phòng bị chặn ở máy chủ. Phạm vi dữ liệu (`phamViKtv`): KTV = các mã KTV gắn với tài khoản (`users.id_ktv`); GS = mọi
KTV có khu vực (`lk_danh_ba.khu_vuc_ma`) thuộc khu vực phụ trách (`users.khu_vuc_gs`). **KTV tự gắn**: tài khoản chưa có vai trò mà Gmail khớp
`lk_danh_ba.email` của mã đang làm ⇒ tự thành KTV (1 Gmail nhiều mã ⇒ gắn đủ), ghi nhật ký "Tự gắn vai KTV"; mã nghỉ / khoá bên app Linh kiện ⇒ mất quyền
(lỗi `KTV_DA_KHOA`). Vai trò văn phòng không bị đổi thành KTV. **Nhật ký** ghi kèm vai trò người thao tác lúc ghi (`nhat_ky.vai_tro`).
Vai văn phòng: mọi GET = xem; thao tác khác = nhập; danh mục / cấu hình / số dư / chốt kỳ / tài khoản / nhắc nhở (kéo, áp dụng) = quản trị.
Tài khoản khác đăng nhập lần đầu = Chờ duyệt. **Gán tay** (Tài khoản › Quản lý tài khoản): vai KTV bắt buộc chọn ≥ 1 mã KTV có trong danh bạ Linh kiện,
vai GS bắt buộc chọn ≥ 1 khu vực có trong danh bạ (dự phòng khi app Linh kiện chưa trả Gmail GS); Quản trị sửa tay thì bỏ cờ "tự gắn".
Nhật ký phân quyền ghi trước / sau gồm vai trò, trạng thái, mã KTV, khu vực.
**Log mọi thay đổi** (TDH-059): mọi thao tác ghi đều vào nhật ký kèm vai trò — kể cả đồng bộ DVBH, import ca DVBH, import MISA, đồng bộ danh bạ Linh kiện,
gửi ngay mail đến hạn (trước đây chỉ ghi khi kỳ đã chốt / chỉ ở lịch sử chạy). **Sửa / thêm phiếu thu bắt buộc lý do** (mọi vai trò được sửa: Quản trị, Nhập liệu,
Kế toán; lỗi `CAN_LY_DO_SUA_TIEN_VE`), xoá phiếu vẫn bắt buộc lý do. Kế toán: màn Tiền về sửa / thêm / xoá phiếu (kỳ đang mở), màn Đồng bộ & Import chỉ hiện mục MISA.
**Số liệu cổng KTV / GS** (`routes/toi.ts`): chỉ trả dữ liệu trong phạm vi; lọc thêm `?id_ktv=a|b` phải nằm trong phạm vi (ngoài ⇒ `NGOAI_PHAM_VI`). Tổng quan kỳ:
kỳ đang mở = tính lại (tạm tính đến hôm nay), kỳ đã chốt = số chính thức `chot_ky_ktv` (khớp mail Báo cáo kỳ); mỗi KTV 1 dòng + tổng (GS = cả khu vực).
Ca: mã ca, ngày, nơi, DT, tiền phải mua, lý do không mua. Phiếu thu: mọi phiếu gắn mã KTV (loại "mua" mới tính đã mua) + khoản tay của KTV.
**Giao diện cổng** (`pages/CongKtv.tsx`): GS / KTV chỉ thấy menu **Cổng KTV** (Của tôi · Ca · Phiếu thu); mọi đường khác chuyển về `/toi`. Của tôi: 4 thẻ số (còn thiếu
kỳ trước, phải mua, đã mua, cần đặt) + nhãn "Tạm tính đến hôm nay" / "Số chính thức (đã chốt)"; KTV thấy bảng chi tiết như mail, GS thấy bảng KTV khu vực (bấm 1 dòng ⇒ Ca
của KTV đó). GS chọn KTV (chọn nhiều) trên thanh trên, giữ qua các màn (`?ktv=`). Không có số liệu ⇒ "Bạn không có ca nào". Ca DT LK = 0 ghi "Không có DT LK".
**Phản ánh** (TDH-059, `phan_anh` + `phan_anh_log`): theo ca (sai DT · không phải ca của tôi · có hoá đơn · B2B · khác), theo phiếu thu (tiền về sai · thừa), chung
(tiền về thiếu · sai trừ lương · khác). KTV gửi cho mình; GS gửi thay KTV khu vực (ghi "GS gửi thay"). Đối tượng phải trong phạm vi. **Hạn phản ánh**: kỳ đang mở được;
kỳ đã chốt được tới hết 5 ngày làm việc kể từ lần đầu gửi mail Báo cáo kỳ cho KTV đó (chưa gửi ⇒ vẫn được); quá hạn ⇒ `QUA_HAN_PHAN_ANH`. Sai DT trên ca B2B /
có hoá đơn không nhận (không đổi tiền mua). Cùng đối tượng + loại đang mở ⇒ gửi lại là **bổ sung** vào phản ánh cũ. Trạng thái P1 Mới → P2 Đang thẩm định →
P3 Chờ văn phòng xử lý → P4 Đã xử lý / P5 Từ chối; hạn văn phòng trả lời = 2 ngày làm việc. Ngày làm việc hiện chỉ bỏ Chủ nhật.
**Xử lý phản ánh** (menu văn phòng "Phản hồi KTV", số trên menu = PA mới P1 mọi kỳ): Tiếp nhận P1 → P2 (tick nhiều); văn phòng xác nhận đúng: "Sai doanh thu" ⇒ **sửa DT ngay** (3 số SP / LK / DV), kỳ đã chốt ⇒ **ghi khoản điều chỉnh ngay**, PA sang P4 kèm câu trả lời; loại khác ⇒ P3. GS xác nhận đúng ⇒ P3, **GS không đổi số** — văn phòng bấm áp dụng;
không đúng ⇒ P5 (bắt buộc ghi chú); Trả lời KTV & đóng ⇒ P4 (bắt buộc câu trả lời, dùng cho loại không cần đổi số trong app); Từ chối chỉ Quản trị (bắt buộc lý do) ⇒ P5.
Chỉ đổi được PA đang mở (P1–P3), khác ⇒ `TRANG_THAI_KHONG_HOP_LE`. GS thẩm định trong cổng, chỉ PA của KTV khu vực mình. Mỗi bước ghi `phan_anh_log` + nhật ký.
**Phản ánh tiền về** (sai / thừa / thiếu) do **Kế toán** xử lý (Quản trị, Nhập liệu cũng làm được): sửa / xoá phiếu được phản ánh hoặc thêm phiếu thu ngay trong chi tiết PA —
cùng luật sửa tiền về (kỳ đang mở, bắt buộc lý do), nhật ký ghi kèm `PA-n`, nhật ký phản ánh ghi ô đổi; PA Mới ⇒ tự sang Đang thẩm định; xong thì "Trả lời KTV & đóng".
Kế toán chỉ tiếp nhận / thẩm định / trả lời PA tiền về, không từ chối. Kỳ đã chốt: không sửa phiếu ⇒ khoản điều chỉnh ở kỳ đang mở (văn phòng áp dụng).
**Ảnh kèm phản ánh** (cùng cách app Linh kiện, không dùng R2): lưu Google Drive của 1 tài khoản công ty Quản trị kết nối (Tài khoản & phân quyền › Kho ảnh Google Drive;
quyền chỉ file app tạo, thư mục riêng, chia sẻ theo link). Tải từng ảnh `POST /api/toi/anh` (≤ 10 MB, kiểm nội dung đúng là ảnh JPG / PNG / WEBP / GIF / HEIC, không SVG;
KTV / GS ≤ 30 ảnh / ngày, văn phòng 100, Quản trị không giới hạn; lỗi thì trả lượt). Phản ánh lưu tối đa 5 link (bổ sung gộp tối đa 10), chỉ nhận link Drive.
**Giao diện phản ánh** (cổng KTV / GS): màn Ca › chi tiết › "Báo sai ca này"; màn Phiếu thu › bấm phiếu (tiền về sai / thừa); mục **Phản ánh** (menu cổng) › "+ Phản ánh chung"
(tiền về thiếu kèm ngày chuyển, sai trừ lương, khác; GS chọn KTV). Tấm gửi dùng chung `components/PhanAnh.tsx`: chọn loại, số đúng theo loại, nội dung bắt buộc, chọn / chụp
≤ 5 ảnh (tải từng ảnh trước khi gửi). Chi tiết phản ánh: luồng ngang Gửi → Thẩm định → Áp dụng → Trả lời (mốc đang chờ cam + hạn) + "▾ Xem chi tiết" (nhật ký), ảnh bấm mở to.

**Ca xuất hoá đơn** (menu Nhập liệu › Ca xuất hoá đơn, bảng `ca_hoa_don`): ca có hoá đơn ⇒ KTV không phải mua linh kiện. Hai nguồn: (1) **tự kéo** — Kế toán chốt phiếu xuất có hoá đơn ở app Linh kiện → DVBH đánh dấu ca
(trừ hoá đơn "xuất cho Trạm") → app nhận khi bấm Đồng bộ DVBH; (2) **nhập trong app** — Excel (cột Mã phiếu / Mã ca / ID ca; Xuất hoá đơn Có / Không; Số tiền; Ghi chú) hoặc dán mã ca, luôn xem trước rồi mới ghi (Nhập liệu / Quản trị).
Nhập trong app: kỳ của ca **đang mở** ⇒ đánh dấu, tính lại ngay, đồng bộ DVBH lại không mất · kỳ **đã chốt** ⇒ số kỳ cũ giữ nguyên, ghi khoản điều chỉnh = − tiền phải mua của ca vào kỳ đang mở (1 ca chỉ trừ 1 lần; ca đã có khoản theo phản ánh thì bỏ qua) ·
ca **chưa có trong app** ⇒ lưu chờ, ca về là tự áp dụng. Số tiền trong file chỉ để đối chiếu với DT linh kiện (lệch thì nhắc), không dùng để tính. Có khoản điều chỉnh giảm nhập tay của KTV đó ⇒ nhắc kiểm trùng.
Bỏ đánh dấu: bắt buộc lý do; kỳ đang trừ đã chốt ⇒ không bỏ được (`HOA_DON_KY_DA_CHOT`). Chốt lại kỳ có ca đã trừ bằng khoản ⇒ `KY_CO_KHOAN_DIEU_CHINH`.

**Quản lý tài khoản** (menu Tài khoản, chỉ Quản trị): danh sách = tài khoản đã có + KTV đang làm trong danh bạ Linh kiện chưa có tài khoản ("Chưa đăng nhập" / "Thiếu Gmail"), lần đăng nhập gần nhất,
số lần; màn **Lịch sử đăng nhập** (lúc, thiết bị, IP). **App biết ca nào của KTV nào:** Gmail đăng nhập ⇒ mã KTV có Gmail đó trong danh bạ Linh kiện (`lk_danh_ba`) ⇒ ca DVBH có `id_ktv` đúng mã đó (không phân biệt hoa thường); 1 Gmail nhiều mã ⇒ thấy ca của mọi mã.
**↻ Đồng bộ ngay** (Quản trị bấm tay): kéo lại danh bạ; tài khoản KTV **tự gắn** được cập nhật mã theo Gmail mới (đổi Gmail ⇒ Gmail cũ mất quyền), tài khoản gán tay giữ nguyên, có nhật ký. Danh bạ trả về rỗng / mất quá nửa Gmail ⇒ không ghi (`DANH_BA_BAT_THUONG`).
**GS trong danh bạ** (mã GS01 / GSMN…, tên "GS …") không tự thành KTV: ở trạng thái Chờ duyệt, Quản trị gán vai GS + khu vực ("Cấp vai trò" điền sẵn khu vực).
**Hồ sơ KTV** (`/ho-so`, mọi vai văn phòng, chỉ đọc; mở từ Quản lý tài khoản hoặc "Hồ sơ mọi kỳ" ở chi tiết KTV): 5 tab Các kỳ · Ca · Tiền về · Chi phí (trừ lương, cắt mã, điều chỉnh) · Lịch sử (sửa đổi, phản ánh, mail; Quản trị thấy thêm đăng nhập). Kỳ đã chốt = số chốt, kỳ mở = tính lại.

**Nhắc nhở** (theo kỳ đang chọn): KTV có ca mà chưa có trong danh mục (cao) · chưa có mã MISA (cao nếu có tiền phải mua) · chưa có nhóm ·
phiếu mua LK mã NV chưa gán KTV (cao) · ca không rõ KTV · mã MISA mới / KTV nghỉ bên app Linh kiện (tham khảo) · tài khoản chờ duyệt.
Gợi ý lấy từ danh bạ app Linh kiện (`ma_ktv` = ID DVBH, `ma_misa`); chỉ ghi vào danh mục khi Quản trị bấm Áp dụng.
Mỗi KTV chỉ 1 dòng: KTV mới chưa có mã MISA gộp thành "KTV mới · chưa có mã MISA" (v0.005). **Bỏ qua** (Quản trị, bắt buộc lý do, ghi nhật ký):
ID không thuộc DVBH (GS, tài khoản nhận ca, ktv3t.ptdv-vn, bhptdv.mn…) lưu ở `nhac_nho_bo_qua`, ẩn khỏi Nhắc nhở mọi kỳ và **từ v0.008 không tính tiền
ở kỳ chưa chốt**: ca của ID → "Bỏ qua (không thuộc DVBH)", cần mua 0; phiếu mua LK có ID KTV / mã NV trong danh sách → loại "ID bỏ qua", không tính đã mua.
Kỳ đã chốt tính như lúc chốt (không áp danh sách). Số dư kỳ trước, khoản tay của ID vẫn giữ. Thẻ "Đã bỏ qua" xem lại và Khôi phục.

**Ca doanh thu có vấn đề** (v0.008, menu Số liệu › Ca DT có vấn đề): ca của kỳ có số DVBH gốc **tiền < 1.000đ** (DT SP / LK / DV > 0 và < 1.000, hoặc âm),
**có DT sản phẩm > 0**, hoặc **DT dịch vụ > 150.000đ** — **chỉ KTV thuộc danh sách cần mua** (danh bạ KTV có nhóm thuộc cấu hình "nhóm phải mua":
Tỉnh MN, Tỉnh MB, BH HCM, BH HN, CTV 24h; so khớp đúng tên nhóm như khi tính tiền về; KTV chưa có trong danh bạ / chưa có nhóm = ngoài danh sách). Ca của KTV
ngoài danh sách bị ẩn (màn ghi số ca đã ẩn), sửa / xác nhận bị chặn (`KTV_NGOAI_DS_CAN_MUA`); ca **đã sửa** DT vẫn hiện để gửi DVBH. Mỗi ca: **Sửa DT** (ghi
`ca_sua_dt` 'sua', **app tính số mới ngay**, giữ qua các lần đồng bộ, như sheet FIX DT Excel cũ) hoặc **Xác nhận DT đúng** ('dung' — giữ số DVBH); "Bỏ xử lý" về số DVBH. Chỉ khi kỳ của ca chưa chốt.
Số sửa trùng số đang tính ⇒ `DT_KHONG_DOI`. Ca đã sửa luôn hiện trên màn (kể cả không "có vấn đề").
**Duyệt EO doanh thu** (menu Số liệu › Duyệt EO doanh thu, `lib/eoDt.ts` + `routes/dotDuyet.ts`) là **lớp theo dõi phụ**: chỉ cho sửa doanh thu, **không chặn và không đổi số nào** (tính tiền, gửi DVBH, gửi mail, chốt kỳ).
Mỗi lần sửa DT tự ghi 1 dòng sổ EO `de_nghi_dt` (`SDT-n`); sửa nhiều lần trước khi gửi = 1 dòng, số gốc ⇒ số mới nhất; sửa về đúng số gốc ⇒ hết dòng. Nhãn: Chưa duyệt EO · Đang chờ EO · Cần duyệt lại EO
(sửa tiếp khi đợt cũ đang chờ) · Đợt EO đang mở · EO đã duyệt · EO không duyệt. Nhắc ở: số trên menu, dòng cảnh báo Tổng hợp KTV, cột Duyệt EO ở Ca DT có vấn đề.
**Chỉ Quản trị**: tick ca ⇒ Chốt đợt `ĐD-<yymm>-<nn>` ⇒ tải Excel trình EO ⇒ EO duyệt thì điền **mã EO** (không trùng đợt khác). EO không duyệt một số ca ⇒ tick + lý do: số giữ nguyên, cảnh báo tới khi sửa lại.
Ca đang chờ ở đợt này không gom được vào đợt khác (`CA_DANG_CHO_EO`): **Mở lại đợt** (tự lấy số mới nhất, thêm / bớt ca) ⇒ Chốt lại, hoặc chờ duyệt rồi gửi đợt mới; đợt đang mở huỷ được (ca về Chưa duyệt EO).
Tiền phải mua đổi = tỷ lệ × (DT LK mới − cũ), ca không cần mua = 0; tổng tăng + |giảm| > 20.000.000đ ⇒ nhãn "Trên 20 triệu" (chỉ nhắc). Không tự gom theo lịch, không nối App Nhiệm vụ EO.
Ca sửa DT trước khi có tính năng này không tự vào danh sách EO.
**Khoản điều chỉnh kỳ đã chốt** (`lib/khoanDieuChinh.ts`): văn phòng xác nhận phản ánh đúng mà kỳ đã chốt ⇒ **ghi ngay** `khoan_khac` 'dieu_chinh' vào kỳ đang mở gần nhất
(dương = phải mua thêm). Sai DT = tỷ lệ × (DT LK đúng − đã tính); B2B / có hoá đơn / không phải ca của tôi = − tiền phải mua của ca; tiền về thiếu = − số thiếu; tiền về thừa = + tiền phiếu
đã tính; tiền về sai = đã tính − đúng; sai trừ lương = đã nhập − đúng. KTV đúng (ca / phiếu của người khác, nếu biết) nhận khoản ngược dấu. Chỉ khoản của loại "Sai doanh thu" mới vào danh sách duyệt EO. Không ghi `ca_sua_dt`, số chốt kỳ cũ giữ nguyên. Chống tính 2 lần: 1 ca / phiếu / kỳ trừ lương chỉ 1 khoản còn hiệu lực; chốt lại kỳ đang có khoản điều
chỉnh ⇒ `KY_CO_KHOAN_DIEU_CHINH` (xoá khoản ở Khoản tay trước). Khoản tính ra 0đ ⇒ không lập, trả lời & đóng.
DS đã sửa → nút **"Gửi DVBH"** (thanh việc đáy; không tick = mọi ca đã sửa chưa gửi của kỳ, có tick = các ca đã tick, tối đa 2.000) gọi
`POST /api/partner/mua-lk/sua-dt` bên DVBH qua service binding (cùng khoá `DVBH_MUA_LK_API_KEY`). DVBH **ghi thẳng** số sửa vào doanh thu ca (như import
Excel ở "Sửa DT · HĐ · BH", nguồn "App Mua LK", giữ bản CRM gốc). Gửi kèm số DVBH lúc sửa (`goc_*`): DVBH thấy số hiện tại khác → **không ghi đè**
(lệch gốc). Ca DVBH ghi xong hoặc đã trùng số → "Đã gửi DVBH" (người gửi ghi kèm "(API)"); lệch gốc / không tìm thấy / lỗi → giữ "Đã sửa · chưa gửi",
báo số ca trong thông báo + nhật ký. Gọi DVBH lỗi (DVBH chưa có cổng — 404, từ chối khoá, thiếu khoá, lỗi mạng) → không đánh dấu ca nào,
thông báo tiếng Việt nêu lý do và chỉ sang dự phòng. Dự phòng: "Xuất DS sửa (Excel)" + "Đánh dấu đã gửi DVBH (không qua API)". Khi lần đồng bộ sau thấy số DVBH trùng
số đã sửa → "DVBH đã sửa". Luồng: Phát hiện → Xử lý → Gửi DVBH → DVBH sửa.

**Tra cứu 1 ca** (19/12/2026): ô Mã ca ở bảng Ca DVBH, Ca DT có vấn đề, danh sách ca trong chi tiết KTV có mũi tên ↗ mở ca đó trên app DVBH
(`https://dvbh.dichvu3t.workers.dev/?ca=<mã ca>`, tab mới, người xem cần tài khoản DVBH). Tấm chi tiết ca (Ca DT có vấn đề) có nút "↗ Mở ca bên DVBH" và khối
**Thông tin ca từ Odoo** — **không tự tải khi mở ca**, chỉ khi bấm "⟳ Đồng bộ từ Odoo" (ca nào cần kiểm mới tải; đã tải trong phiên thì mở lại hiện luôn,
"⟳ Đồng bộ lại" để tải lại) — đọc từ API ca bảo hành CRM Odoo của Giám đốc (`GET /api/ca-odoo/:ma` → `{ODOO_CA_API_BASE}/ca/{mã}`, khoá `ODOO_CA_API_KEY`,
đệm 30 phút / ca vì bên cấp giới hạn 60 lượt/phút, 3.000 lượt/ngày): trạng thái, tiền LK / DV Odoo đặt cạnh DT DVBH (khác → nhãn "Khác DVBH"), đã thu, loại DV,
sản phẩm, hiện tượng, mô tả, KTV / nơi xử lý, khu vực, tiếp nhận → xong (giờ VN), SLA, lỗi / linh kiện, phiếu bảo hành LK. Không hiện tên khách, link ảnh
(link công khai). Odoo không có ca → báo "Odoo không có ca"; chỉ đọc, không ảnh hưởng cách tính.

**Gửi mail nhân viên** (20/12/2026, menu Nhập liệu › Gửi mail nhân viên, `routes/mail.ts`): 2 loại —
**Báo cáo kỳ** (chỉ kỳ ĐÃ chốt; số chính thức lấy bảng `chot_ky_ktv`: còn thiếu kỳ trước, DT LK, phải mua theo ca, điều chỉnh, tổng phải mua, đã mua, trừ lương,
nợ chốt, cần đặt + bảng ca có tiền phải mua và phiếu thu đã mua; người nhận = KTV đang hoạt động có số liệu trong kỳ) và **Nhắc cần đặt hàng** (chỉ kỳ ĐANG mở;
số tạm tính đến ngày có dữ liệu mới nhất; danh sách = MỌI KTV đang hoạt động có số liệu trong kỳ, kể cả đã mua đủ (v0.018); gửi cho ai chọn lúc bấm gửi, mặc định "Chỉ người còn cần đặt > 0"; người đã mua đủ nhận lời báo "đã mua đủ", không giục mua). Email = Gmail đăng nhập của mã KTV bên app Linh kiện (`lk_danh_ba.email`, kéo cùng
danh bạ — nút "Đồng bộ danh bạ Linh kiện" / thẻ "Email trong danh bạ"); thiếu / sai email → không xếp, đếm "thiếu email". Gửi qua Gmail API từ 1 hộp thư
công ty Quản trị kết nối (OAuth quyền chỉ gửi, refresh token mã hoá trong D1). Bấm gửi → nội dung CHỐT lúc xếp vào hàng đợi `mail_hang_doi` (hẹn giờ
được), cron mỗi phút gửi tối đa 20 thư / lần, tối đa 400 thư thật / ngày, lỗi tự thử lại 3 lần. **Gửi lặp trong kỳ** (28/12/2026): mail **nhắc đặt hàng**
gửi được nhiều lần / kỳ, mặc định gửi cả người đã nhận trước đó; **báo cáo kỳ** mặc định 1 lần / kỳ (tick "Gửi lại" để gửi lại). Người đang có mail chờ luôn bị bỏ qua
(huỷ mail chờ trước nếu muốn gửi số mới). Khung xác nhận ghi rõ sẽ gửi bao nhiêu / tổng, và số người KHÔNG gửi kèm lý do (đã nhận, đang chờ, thiếu email). Bấm "Gửi mail…" chọn **1 trong 4 phạm vi**: gửi tất cả · chỉ người còn **cần đặt > 0** ·
người **có phát sinh trong kỳ** (có ca doanh thu hoặc tiền về / cắt mã) · chỉ người **đang tick** (mỗi lựa chọn hiện số người / chưa gửi / đã gửi / thiếu email).
**Chế độ gửi**: từ 20/12/2026 `MAIL_CHE_DO = "that"` (gửi thật, chủ hệ thống cho phép); "thu" = chỉ ghi hàng đợi, không gửi tới ai.
**Tiêu đề / lý do lượt gửi** (v0.025): nhập khi bấm gửi (không bắt buộc, có gợi ý bấm nhanh), hiện ở cột "Tiêu đề / lý do" của Báo cáo gửi; đặt / sửa lại được cho mọi lượt, kể cả lượt cũ.
Chỉ dùng nội bộ, không hiện trong mail gửi KTV. Mỗi lần đặt / sửa ghi nhật ký.
**Nhắc thiếu số liệu trước khi gửi mail** (31/12/2026): kỳ đang gửi chưa có khoản trừ lương nào, hoặc chưa có khoản chỉnh doanh thu nào (ca đã sửa DT + khoản điều chỉnh đều bằng 0) ⇒ khung cam ở màn gửi và khung
xác nhận, nút thành "Vẫn gửi N mail". Hai mục xét riêng, tính trên cả kỳ (không theo từng KTV). Chỉ nhắc, không chặn.
**Biết cần gửi mail cho ai** (v0.024): danh sách gửi mail có cột *Đổi so với mail trước* (Cần đặt hiện tại − Cần đặt trong mail đã gửi gần nhất cùng kỳ, cùng loại: Tăng / Giảm / Không đổi / Chưa gửi lần nào)
và *Cập nhật gần nhất* (giờ + nội dung: tiền về, trừ lương, ca CRM, cắt mã, điều chỉnh, nợ kỳ trước; cam đậm = đổi sau lần gửi mail gần nhất). Giờ ghi theo từng KTV khi số của KTV đó thật sự đổi,
không theo giờ import file. Khung gửi có ô "Không gửi lại N người có tiền cần đặt không đổi" (mặc định tắt); người bị bỏ có tên trong Báo cáo gửi. "Không đổi" chỉ xét Cần đặt, không xét lũy kế âm.
**Quản lý khoản tay** (v0.023, Nhập liệu → Trừ lương & khoản tay): tìm / lọc theo kỳ hoặc mọi kỳ, thêm, sửa, xoá 1 hay nhiều khoản trừ lương / cắt mã / điều chỉnh. Trừ lương, cắt mã phải là số dương;
KTV phải có trong danh mục; đã có khoản cùng loại trong kỳ → cảnh báo trùng, xác nhận mới thêm. Kỳ đã chốt cần lý do + Chốt lại; kỳ sau đã chốt thì khoá. Mọi thao tác ghi nhật ký.
Import khoản tay: đọc được "1.500.000", ID không phân biệt hoa / thường, dòng bị bỏ qua được báo ra; file không có dòng hợp lệ → không ghi, không xoá khoản cũ.
**File Excel đính kèm mail** (v0.022): mỗi KTV nhận tối đa 2 file của chính mình — ca CRM có doanh thu khác 0, và tiền về trong tháng (phiếu thu + cắt mã / trừ lương / điều chỉnh).
Ô "Đính kèm chi tiết Excel" trong khung gửi, mặc định bật. File chốt lúc bấm gửi, lưu ở `mail_dinh_kem`; gửi lại / tải lại là đúng file đó. Không có dữ liệu → không kèm file trống, mail ghi "không phát sinh".
Không đưa diễn giải chuyển khoản, đối tượng, ghi chú nội bộ vào file. Lúc gửi mà thiếu file → báo lỗi, không gửi mail thiếu file.
**Nhật ký & lịch sử sửa** (TDH-059 phần 15, chưa lên bản thật): mọi thao tác ghi lưu người, vai trò, lúc, đối tượng, trước / sau, lý do; chỉ xem, không ai sửa / xoá được. Lọc theo người, vai trò, hành động, ngày.
Mỗi ca / phiếu thu có "Lịch sử sửa" của chính nó (vai văn phòng); mỗi phản ánh có nhật ký riêng (KTV / GS xem được của mình). File MISA ghi đè phiếu sửa tay cũng vào lịch sử phiếu.
**Đường dẫn riêng trong mail** (TDH-059 phần 14, chưa lên bản thật): nút "Xem chi tiết & phản ánh" mở màn Của tôi đúng kỳ của mail; vẫn phải đăng nhập đúng Gmail, đường dẫn không cấp quyền.
Đăng nhập xong quay lại đúng trang đang mở. Thư trả lời vào mail không có người đọc, KTV phản ánh trên app.
**2 dòng kết của mail** (v0.021): "Còn thiếu cần đặt hàng" (Cần đặt, 0 nếu đã đủ) và "Tiền lũy kế sang tháng MM/YYYY" (= Nợ chốt kỳ, số âm giữ dấu trừ); không dùng chữ "mua dư".
Báo cáo kỳ luôn có cả 2 dòng; mail nhắc cho người còn thiếu chỉ có dòng đầu.
**File Excel cần mua** (v0.020): nút ↓ Excel ở Tổng hợp KTV, Gửi mail → Nhắc đặt hàng và Báo cáo kỳ tải 1 file 3 sheet, đúng các KTV đang lọc trên bảng: *Cần mua* (1 dòng / KTV) · *Chi tiết ca CRM*
(ca có doanh thu khác 0, kèm Phải mua + lý do không phải mua) · *Chi tiết tiền về* (phiếu thu gắn được KTV + cắt mã / trừ lương / điều chỉnh, cột "Tính vào đã mua").
Cộng theo KTV ở sheet 2, 3 khớp sheet 1. Phiếu chưa gắn được KTV không nằm trong file (xem màn Tiền về). Lấy số từ app, không tính lại trong Excel.
**Lọc người chưa nhận để gửi bù** (v0.019): cột Mail lọc theo từng ngày đã gửi trong kỳ ("Đã gửi 28/12", "Chưa gửi 28/12", "Chưa gửi lần nào trong kỳ"…); người chỉ nhận đợt trước tính là chưa gửi
ở ngày sau. Tick hết dòng đang lọc → Gửi mail… → "Chỉ người đang tick chọn".
**Báo cáo gửi** (v0.017): mỗi lần bấm gửi = 1 đợt; bảng đợt ghi số mail · thành công · lỗi · chờ · huỷ · không gửi · tổng cần đặt · người gửi. Bấm 1 đợt xem từng người, kể cả
người KHÔNG gửi + lý do (đã nhận trước đó / đang có mail chờ / thiếu email; đợt trước v0.017 chỉ có số, không có tên), gửi lại mail lỗi, xuất Excel. "Thành công" = Gmail đã nhận gửi;
thư bị trả lại (địa chỉ sai, hộp thư đầy) nằm ở hộp thư gửi, app không đọc được (quyền chỉ gửi). Không tính "Gửi thử cho tôi".
Hàng đợi: xem từng mail, huỷ mail chờ, gửi lại mail lỗi. Mọi lần xếp / huỷ / gửi lại / kết nối hộp thư ghi nhật ký.
Mỗi mail ghi rõ **khoảng ngày của kỳ** (v0.016): ca CRM hoàn thành từ 26 tháng trước đến hết 25 tháng này; tiền mua = tiền về từ ngày 1 đến hết ngày cuối tháng.
Mail nhắc ghi thêm số đang tính **đến ngày có dữ liệu mới nhất** của từng nguồn (ca CRM / phiếu thu trong kỳ), không lấy "hôm nay"; điều chỉnh tách dòng riêng.

**Khác Excel cũ (đã biết)**: 7 KTV có trong sheet "ĐÃ NGHỈ" nhưng Excel T11 vẫn để "ON" (tiennv.mb, hiepmch.mb, longdh.mn, nghiepnq.mn,
truongphatservice.mb, daivietdtdl.mb, phudatdv.mb — đều đang mua dư). App coi là đã nghỉ → Cần đặt hàng không đổi; tổng "Nợ chốt (đang hoạt động)"
thấp hơn Excel 24,4 tr.

## 1. Kỳ tính

| Khái niệm | Quy tắc |
|---|---|
| Kỳ N (vd 202611) | Ca DVBH có **thời gian hoàn thành** từ 26/(N-1) 00:00 đến hết 25/N |
| Tiền về kỳ N | Phiếu thu kế toán có **ngày hạch toán** trong tháng N (1 → cuối tháng N) |
| Tuần | Thứ 6 → hết thứ 5 (Tuần 44 = 26/10–29/10, Tuần 45 = 30/10–05/11 …); tuần đầu/cuối kỳ bị cắt theo mốc 26 và 25 |

## 2. Doanh thu cần mua (từ dữ liệu DVBH)

Cột DVBH thực sự dùng: Mã yêu cầu, Tỉnh, Quận/Huyện, KTV (ID trong ngoặc), Thời gian hoàn thành,
Doanh thu linh kiện (`XLSC Doanh thu linh kiện`), Doanh thu sản phẩm, Doanh thu dịch vụ, Km/phí di chuyển, Nhóm (quản lý khu vực).

Mỗi ca:
- **DT linh kiện** = giá trị trong `FIX DT` (sửa tay theo mã ca) nếu có, không thì `XLSC Doanh thu linh kiện`.
- **Thuộc kỳ** = mã ca nằm trong `Chuyển kỳ Bitrix` → theo kỳ được chuyển; không thì theo thời gian hoàn thành.
- **Khu vực cần mua** = KHÔNG phải B2B, KHÔNG nằm trong `DS KHÔNG CẦN MUA` (Tỉnh + " All" hoặc Tỉnh + " " + Huyện),
  và KHÔNG thuộc Hà Nội / HCM / Bình Dương / Đồng Nai (HN, HCM chỉ còn tính với ca hoàn thành trước 16/12/2024).
- **Không có hoá đơn đỏ** = mã ca không nằm trong sheet `HÓA ĐƠN ĐỎ`.
- **Tỷ lệ** = 55,5% (tỉnh); 90% (HN/HCM).
- **Tiền phải mua** = Tỷ lệ × DT linh kiện, nếu đủ 3 điều kiện (thuộc kỳ, khu vực cần mua, không hoá đơn đỏ); ngược lại 0.

**Truy thu / truy lĩnh kỳ trước**: nạp lại dữ liệu DVBH kỳ trước, so DT linh kiện mới (sau FIX / DS không cần mua) với DT đã tính
→ chênh lệch × tỷ lệ cộng vào kỳ này. Ca có hoá đơn đỏ xuất sau → trừ lại phần đã tính.

**Truy thu riêng** (sheet `TRUY THU`): khoản tay theo KTV + kỳ, × 55,5%.

## 3. Tiền đã mua (từ kế toán)

Phiếu thu (`TIEN VE`) được tính cho KTV khi:
- Kỳ = tháng ngày hạch toán, hoặc kỳ ghi đè trong `ĐỔI KỲ TIỀN VỀ` (theo số chứng từ, có thể đổi luôn KTV + số tiền).
- Nhóm KHÔNG phải: Sửa BH HN/HCM, Dịch vụ HN/HCM, TN, trống.
- Và (mã đối tượng = mã nhân viên — tức KTV tự nộp) hoặc tên đối tượng có trong danh sách tính tiền về (`SETTINGS` cột I).
- Gán KTV theo cột ID (kế toán lập sẵn); một số ID gộp cố định (phint.mn2→longnt.mn, truongvh.mn2→thobd.mb, bảng chuyển ID ở SETTINGS K:L).

## 4. Tổng hợp theo KTV (sheet `TỔNG HỢP`)

```
Tổng cần mua (R)  = Tiền phải mua kỳ này + Truy thu kỳ trước + Truy thu riêng
Nợ chốt kỳ (V)    = R + Còn thiếu kỳ trước (G) − Đã mua trong kỳ (S) − Tiền đã giữ/trừ lương (T)
Cần đặt hàng (U)  = V nếu V > 0 và KTV đang hoạt động (không trong ĐÃ NGHỈ), ngược lại 0
```
- `G` lấy từ sheet `KỲ TRƯỚC` (số còn thiếu chốt kỳ trước, có thể âm = mua dư).
- `T` lấy từ `TRU LUONG` (số tiền đã trừ vào lương, theo kỳ xem trừ lương).
- Dòng kiểm tra đầu bảng đối chiếu tổng từng cột với tổng sheet nguồn.

## 5. Đối chiếu file MISA mới với Excel kỳ 202611 (kiểm 2026-12-13)

File `So_tien_gui_ngan_hang 261130.xlsx` (4.000 dòng, tháng 11/2026), so theo Số chứng từ với sheet `TIEN VE`:
- Tổng tiền về được tính trong Excel = **995.224.204 đ**. Hầu hết là "Thu từ linh kiện MĐBĐ" có Mã đối tượng = Mã NV (381 phiếu, 824,7 tr).
- 26 phiếu (150,8 tr) Mã đối tượng là công ty / mã số thuế nộp thay nhưng **Mã nhân viên là mã KTV** → Excel vẫn tính (qua danh sách tên ở SETTINGS).
  ⇒ App nhận diện KTV theo **Mã nhân viên**.
- Excel còn tính lẻ: 3 phiếu "Thu từ DVBH" (0,85 tr), 4 phiếu "Thu nhận ký quỹ" (8,1 tr), 5 phiếu "Thu từ B2B", 1 "Thu từ PTDV" — vì luật cũ chỉ xét Mã đối tượng = Mã NV.
- Không tính: "Thu từ linh kiện Miền Tây" (CTV DRS), PTDV, GS — mã không có trong danh sách KTV.

### 5b. Mô phỏng logic "A3. DATA TIEN VE" (chuẩn chủ hệ thống chọn) trên cùng file tháng 11/2026

| Phân loại A3 · nhóm | Phiếu | Tiền | Excel mua LK cũ |
|---|---|---|---|
| Mua LK · Tỉnh MN | 206 | 555.827.108 | tính |
| Mua LK · Tỉnh MB | 119 | 259.727.356 | tính |
| Mua LK · BH HCM | 33 | 69.708.700 | tính |
| Mua LK · CTV 24h | 26 | 28.571.150 | tính |
| Mua LK · BH HN | 25 | 7.438.950 | tính |
| **Xuất HĐ** · Tỉnh MN + MB (công ty của KTV nộp thay, chưa có trong bảng J:L) | 12 | 73.950.940 | **tính** |
| Mua LK · DRS MN, Khác, PBH, Dịch vụ B2B/HCM, KDTT, QL | 31 | 99.288.039 | không |

→ A3 + nhóm phải mua = 921.273.264 đ; cộng 12 phiếu công ty nộp thay = **995.224.204 đ = đúng số Excel cũ**.
Bảng "Công ty nộp thay" (SETTINGS J:L) chỉ có 2 cặp (TRAM0057). **Chủ hệ thống chốt 2026-12-13: bổ sung vào bảng** 5 cặp
(0402251941→CTV0156, 2401058787→CTV0366, 1801697257→TRAM0008, B979875→CTV0224, 6001436304→CTV0214) — lưu ở `seed/cong_ty_nop_thay.csv`.
Kiểm lại: A3 + bảng đã bổ sung + nhóm phải mua = **421 phiếu, 995.224.204 đ — khớp từng đồng Excel chốt T11**; không còn phiếu
"Mua linh kiện" nào thiếu mã kế toán.

### 5c. Dữ liệu khởi tạo (`seed/`, CSV UTF-8)

| File | Nguồn | Dòng |
|---|---|---|
| `ma_ke_toan.csv` | Báo cáo tiền 3T 261130 › SETTINGS A:D | 922 |
| `tinh_nhom_dich_vu.csv` | SETTINGS G:H | 55 |
| `cong_ty_nop_thay.csv` | SETTINGS J:L + 5 cặp bổ sung | 7 |
| `so_du_dau_ky_202612.csv` | BC mua LK (chốt T11) › TỔNG HỢP cột V "Nợ chốt kỳ" + trạng thái | 445 (cần đặt hàng KTV đang hoạt động = 63.347.090 đ, khớp ô U4) |
| `ds_khong_can_mua.csv` | BC mua LK › DS KHÔNG CẦN MUA | 166 |
| `da_nghi.csv` | BC mua LK › ĐÃ NGHỈ | 253 |

## 6. Quyết định chủ hệ thống cho app (2026-12-13)

- Tiền đã mua tính theo logic sheet "A3. DATA TIEN VE"; bảng mã lấy từ sheet "SETTINGS" (file "Báo cáo tiền 3T tháng 261130").
- Địa chỉ app: `muadoanhthudvbh`. API DVBH mới: được làm, khoá phải lưu đủ vào kho etx87-khoa.
- File `BC mua LK 1026-1125 (update 1130).xlsx` là bản chốt kỳ T11 → số dư đầu kỳ 202612.

- Ca **B2B** (theo phân loại sẵn có của DVBH) mặc định **không cần mua**; Admin có nút "Vẫn cần mua" cho ngoại lệ.
- Lệch kỳ là cố ý: DVBH 26 → 25, tiền về 1 → cuối tháng (KTV có 5–6 ngày để mua).
- Số âm (mua dư) luỹ kế sang các kỳ sau.
- Báo cáo = cộng dồn từ đầu kỳ đến thời điểm làm báo cáo.
- Kỳ đã chốt không quay lại sửa; sai thì điều chỉnh kỳ sau. Kỳ vừa chốt vẫn sửa được (có nhật ký) tới khi kỳ kế tiếp chốt.
- Tiền cắt mã = 1 khoản **đã mua**. Tiền trừ lương do Admin import.
- Hoá đơn đỏ lấy từ app Linh kiện (đơn có hoá đơn của ca, không phải hoá đơn xuất cho Trạm) — DVBH đã có sẵn cờ này.
- FIX DT lấy từ DVBH (số sửa doanh thu đã ghi thẳng vào DT của ca). Chỉ Admin dùng app.

## 7. Bảng danh mục / điều chỉnh tay (Excel cũ)

`SETTINGS` (KTV → khu vực, tỉnh, trưởng nhóm, danh sách tính tiền về, chuyển ID), `DS KTV` (ID ↔ tên kế toán),
`ĐÃ NGHỈ`, `DS KHÔNG CẦN MUA`, `FIX DT`, `Chuyển kỳ Bitrix`, `ĐỔI KỲ TIỀN VỀ`, `TRUY THU`, `HÓA ĐƠN ĐỎ`, `TRU LUONG`, `GHI CHÚ`.

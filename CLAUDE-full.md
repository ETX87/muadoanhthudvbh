# CLAUDE-full.md — Mua doanh thu DVBH (chi tiết)

## Kiến trúc

- `backend/src/index.ts` — Hono: `/api/auth/*` (Google OAuth, `dev-login` chỉ local), `/api/*` (routes/api.ts, middleware `verifySessionMiddleware` + `chiAdmin`).
- `migrations/0001_init.sql` — bảng: users, login_log, ktv, ma_ke_toan, cong_ty_nop_thay, vung_khong_can_mua, cau_hinh, ky, so_du_dau_ky,
  ca_dvbh, ca_dieu_chinh, tien_ve (khoá `so_ct, dong`), khoan_khac, chot_ky_ktv, lan_chay, nhat_ky.
- `frontend/` — React 18 + react-router + react-query; bộ khung 3T (skill `khung-giao-dien-3t`), `theme.css` đổi thương hiệu sang xanh.

## API (`/api`, chỉ Admin)

| Route | Việc |
|---|---|
| `GET /ky` | danh sách kỳ + trạng thái + kỳ mặc định (kỳ cũ nhất chưa chốt) |
| `GET /tong-hop?ky&den` | số theo KTV + đếm ca / phiếu + lần chạy gần nhất |
| `GET /ktv/:id?ky&den` | chi tiết KTV: ca, phiếu thu, khoản tay |
| `GET /ca`, `GET /tien-ve`, `GET /theo-tuan` | bảng ca / phiếu / tuần |
| `PUT /ca/dieu-chinh` | `{ids, van_can_mua?, chuyen_ky?, ghi_chu?, ly_do?}` |
| `POST /dong-bo-dvbh` | `{ky}` kéo ca qua Service Binding `DVBH_SERVICE` |
| `POST /import/dvbh` | dự phòng: file Excel ca DVBH (trình duyệt đọc → JSON) |
| `POST /import/misa` | file Sổ tiền gửi ngân hàng (luỹ kế) → thay phiếu của tháng đến ngày cuối file |
| `POST /tien-ve/sua` · `/tien-ve/them` · `/tien-ve/xoa` | v0.006: sửa `{so_ct, dong, phieu}` / thêm `{so_ct, phieu}` / xoá `{so_ct, dong, ly_do}` 1 phiếu thu; chỉ kỳ chưa chốt (`KY_DA_CHOT_KHONG_SUA_PHIEU`); số CT có "/" nên truyền trong body; cột `sua_boi/sua_luc/them_tay` (migration 0005) |
| `GET /ca-van-de?ky` · `POST /ca-van-de/xu-ly` · `POST /ca-van-de/gui-dvbh` | v0.008 ca DT có vấn đề: `{ids, hanh_dong: sua|dung|bo, dt_sp, dt_lk, dt_dv, ghi_chu}` (sửa 1 ca / lần, chỉ kỳ chưa chốt `KY_DA_CHOT_KHONG_SUA_DT`); `{ids, huy?}` đánh dấu đã gửi DVBH. Bảng `ca_sua_dt` (migration 0006), `tinhKy` LEFT JOIN dùng DT sửa |
| `GET /ca-odoo/:ma` | `lib/odoo.ts docCaOdoo()`: GET `{ODOO_CA_API_BASE}/ca/{mã}` header `X-Api-Key` = secret `ODOO_CA_API_KEY` (kho `muadoanhthudvbh__ODOO_CA_API_KEY`, đặt bằng `dat-khoa` 19/12/2026). Rút gọn còn trường vận hành (`rutGon`, bỏ `partner_id_ten`, `media_share_urls`, `survey_url`), đệm Cache API 30 phút (khoá giả `cache.muadoanhthudvbh.local/odoo-ca/<mã>`, cả kết quả null). 404 → `{ca:null}`, 429 → 502 `ODOO_QUA_GIOI_HAN`, thiếu khoá → 503. Mã ca kiểm `^[A-Z0-9._-]{3,40}$`. FE `components/ThongTinOdoo.tsx` (giờ ISO UTC → giờ VN; `useQuery enabled` chỉ bật khi bấm nút "Đồng bộ từ Odoo" hoặc ca đã có trong bộ nhớ React Query của phiên; "Đồng bộ lại" = refetch — server vẫn đệm 30 phút), `components/MoCaDvbh.tsx` (`linkCaDvbh`, `NutMoCaDvbh`, `MaCaDvbh`). Tài liệu bên cấp: tro-ly-may.web.app/huong-dan/api-ca-odoo.md |
| `dsKtvCanMua()` (api.ts) | Tập `id_ktv` trong bảng `ktv` có `nhom` (NFC, trim) thuộc `cau_hinh.nhom_phai_mua`. `GET /ca-van-de` chỉ trả ca có vấn đề của tập này (+ ca 'sua'), kèm `so_ca_ngoai_ds`; `POST /ca-van-de/xu-ly` sua/dung → 400 `KTV_NGOAI_DS_CAN_MUA` nếu có ca ngoài tập (bo vẫn được). Local kỳ 11: 157 ca hiện, 19 ẩn. Lưu ý danh bạ có nhóm "CTV 24H" (1 KTV) ≠ "CTV 24h" → ngoài DS, giống cách tính tiền về |
| `POST /ca-van-de/gui-dvbh-api` | `{ids}` hoặc `{ky}` (mọi ca 'sua' chưa gửi của kỳ) → `guiSuaDtDvbh()` (`lib/dvbh.ts`) POST DVBH `/api/partner/mua-lk/sua-dt` qua `DVBH_SERVICE`, gửi `dt_*` + `goc_*` + `ly_do` "Mua LK: <ghi chú>" + `nguoi`. `da_ghi` + `khong_doi` → `gui_dvbh_luc`, `gui_dvbh_nguoi` "<email> (API)"; còn lại giữ chưa gửi. Lỗi gọi → xem "Hợp đồng API phía DVBH" mục 2 (404 → `DVBH_CHUA_CO_CONG_SUA_DT`). Thử local 19/12: 2 wrangler dev (DVBH `--name dvbh`, khoá thử bằng `--var`) — 1 ca ghi, 1 ca lệch gốc giữ chưa gửi |
| `POST /import/khoan` | `{loai: tru_luong|cat_ma|dieu_chinh, ky, rows, thay_the}` |
| `GET/POST /danh-muc/:bang`, `POST /danh-muc/:bang/xoa` | ktv, ma-ke-toan, cong-ty-nop-thay, vung-khong-can-mua |
| `GET/PUT /cau-hinh` | tỷ lệ, tỉnh không mua, nhóm phải mua |
| `POST /so-du-dau-ky` | số dư đầu kỳ nhập tay |
| `POST /chot-ky` | chốt / chốt lại (lưu `chot_ky_ktv`) |
| `GET /nhat-ky`, `GET /lan-chay`, `GET /tim-nhanh?q` | |
| `GET/POST /tai-khoan`, `PUT /tai-khoan/:email` | phân quyền (routes/quanTri.ts) |
| `GET /nhac-nho?ky`, `POST /nhac-nho/dong-bo-linh-kien`, `POST /nhac-nho/ap-dung` | nhắc nhở + danh bạ Linh kiện (bảng `lk_danh_ba`) |

Quyền: `middleware/session.ts` `daDuyet` + `coQuyen` (bản sao FE `frontend/src/lib/quyen.tsx`). Service Binding `LINHKIEN_SERVICE` → Worker `linhkien`,
khoá `LINHKIEN_API_KEY` (khoá đối tác id 6 "Mua doanh thu DVBH" bên app Linh kiện, chỉ tra cứu; bản gốc `muadoanhthudvbh__LINHKIEN_API_KEY` kho etx87-khoa — cấp 14/12/2026).
Bỏ qua nhắc nhở (v0.005): `POST /nhac-nho/bo-qua` {rows:[{id,ten}], ly_do} · `POST /nhac-nho/bo-qua/khoi-phuc` {ids} (đường `/nhac-nho/` = quản trị),
bảng `nhac_nho_bo_qua` (migration 0004); `GET /nhac-nho` lọc bỏ ID trong bảng, trả thêm `bo_qua[]` (so_ca, so_tien của kỳ).

## Cổng KTV — 3TNV-2601401 · TDH-059 (triển khai từ 30/12/2026, BRD `thiet-ke/cong-ktv.html` bản 12)

- Phần 1 (30/12): migration `0011_vai_tro_ktv_gs.sql` — `users.id_ktv` (JSON mã KTV), `users.khu_vuc_gs` (JSON mã khu vực), `users.gan_tu_dong`, `nhat_ky.vai_tro`,
  index `lk_danh_ba(email)`, `(khu_vuc_ma)`. `session.ts`: `VAI_TRO` 6 vai, `duocGoi(vai, method, duong)` (GS / KTV chỉ `^/(toi(/|$)|ky$)`; `/toi/*` cấm vai văn phòng;
  Kế toán ghi chỉ `^/(tien-ve/(sua|them|xoa)|import/misa)$`), `tuGanKtv()` (gọi ở `daDuyet` + `/auth/me`), `phamViKtv(c)` (Set mã KTV chữ thường, null = tất cả).
  ghiNhatKy (api.ts, quanTri.ts) chèn `vai_tro` bằng truy vấn con theo email người ghi. `/auth/dev-login?email=` (CHỈ local) để thử vai trò.
  FE `quyen.tsx`: `TEN_VAI_TRO`, `laCongKtv`, `useQuyen().suaTienVe`; App: GS / KTV tạm thấy màn "Cổng KTV đang được xây dựng".
  Thử local: ma trận 7 đường × 6 tài khoản đúng (KTV / GS 403 ở màn văn phòng, Kế toán ghi được tiền về + MISA, Xem không ghi, email lạ + KTV nghỉ 403); KTV tự gắn ở lần /me đầu.
- Phần 2 (30/12): `quanTri.ts` `phamViVaiTro(db, vai, idKtv, khuVuc)` (KTV cần mã có trong `lk_danh_ba` → `MA_KTV_KHONG_CO` / `CAN_MA_KTV`; GS cần khu vực có trong danh bạ →
  `KHU_VUC_KHONG_CO` / `CAN_KHU_VUC`; vai khác xoá cả 2), `GET /tai-khoan/danh-ba` (mã KTV + khu vực có số KTV đang làm), POST / PUT `/tai-khoan` nhận `id_ktv[]`, `khu_vuc_gs[]`
  (PUT không gửi = giữ nếu cùng vai), sửa tay đặt `gan_tu_dong = 0`, nhật ký trước / sau đủ phạm vi. FE `TaiKhoan.tsx`: cột Phạm vi + Tự gắn, ô `ChonNhieu` mã KTV / khu vực.
- Phần 3 (30/12): `/tien-ve/sua` + `/tien-ve/them` bắt buộc `ly_do` (`CAN_LY_DO_SUA_TIEN_VE`), ghi vào nhật ký. Nhật ký luôn ghi (không chỉ kỳ đã chốt): "Đồng bộ DVBH",
  "Import ca DVBH (file)", "Import file MISA", "Đồng bộ danh bạ Linh kiện" (quanTri), "Gửi ngay mail đến hạn" (mail.ts, khi có gửi / lỗi). Rà 32 route ghi: đủ log.
  FE: `useQuyen().suaTienVe` mở sửa phiếu + thanh việc ở `TienVe.tsx` (ô Lý do bắt buộc trong tấm sửa); `NhapLieu.tsx` Kế toán chỉ thấy mục MISA; AppShell mục
  "Đồng bộ & Import" có `keToan: true`.
- Phần 4 (30/12): `routes/toi.ts` `dangKyToi(r)` (đăng ký trong api.ts): `GET /toi/pham-vi` (danh sách KTV trong phạm vi), `/toi/tong-quan?ky&id_ktv`,
  `/toi/ca?ky&id_ktv`, `/toi/phieu-thu?ky&id_ktv` — `phamVi(c)` = `phamViKtv` ∩ lọc `id_ktv` (ngoài ⇒ 403 `NGOAI_PHAM_VI`; vai văn phòng ⇒ 403 ở middleware).
  Kỳ đã chốt lấy số `chot_ky_ktv`. Thử local kỳ 11: KTV huynt.mb 120 ca / phải mua 8.504.820 / cần đặt 7.808.820 = màn `/ktv/:id` văn phòng; GS MB2 2 KTV 226 ca;
  chặn: KTV xem mã khác, GS xem KTV khu vực khác, Admin gọi /toi. Chưa thử kỳ đã chốt ở local (local kỳ 11 đang mở).
- Phần 5 (30/12): `pages/CongKtv.tsx` (`CuaToi`, `CaCuaToi`, `PhieuThuCuaToi`, hook `usePhamVi` = `/toi/pham-vi` + `?ktv=` URL + ô `ChonNhieu` cho GS ở `truoc` thanh trên);
  App.tsx: GS / KTV render AppShell với routes `/toi*`, `*` ⇒ `/toi`. AppShell: `NAV_KTV`, `MENU` theo `laCongKtv`, tắt `useNhacNho(false)` + tìm nhanh cho vai cổng.
  `nhanCa()`: ly_do hoặc "Phải mua" (can_mua > 0) / "Không có DT LK". Thử local: KTV huynt.mb kỳ 11 thẻ số khớp; GS MB2 bảng 2 KTV 226 ca; 375px không tràn ngang.
- Phần 7 (30/12): migration `0012_phan_anh.sql` (`phan_anh`: ky, id_ktv, loai, id_ca / so_ct+dong, so_dung JSON, noi_dung, trang_thai P1–P5, nguoi_gui, vai_tro_gui, gui_thay,
  gui_luc, han_tra_loi, tra_loi, ly_do_tu_choi, nguoi_xu_ly…; `phan_anh_log`). `toi.ts`: `LOAI_PA` (nhóm ca / phiếu / chung), `congNgayLamViec` (bỏ Chủ nhật),
  `quaHanPhanAnh` (kỳ đã chốt + đã có mail `bao_cao_ky` da_gui cho KTV ⇒ hạn = MIN(gui_luc) + 5 ngày làm việc), `POST /toi/phan-anh` (phạm vi; sai_dt trên ca B2B / có HĐ ⇒
  `SAI_DT_KHONG_DOI_TIEN_MUA`; phiếu: id_ktv qua `ma_ke_toan`; chung: `id_ktv` bắt buộc khi phạm vi > 1; trùng đối tượng đang mở ⇒ bổ sung), `GET /toi/phan-anh`,
  `GET /toi/phan-anh/:id` (+ log). `dangKyToi(r, ghiNhatKy)`.
- Phần 8a (30/12): ảnh Google Drive chép từ app Linh kiện — migration `0013_anh_drive.sql` (`google_drive_oauth`, `anh_upload_ngay`, `phan_anh.anh`), `lib/googleDrive.ts`
  (`uploadPublicImage`, multipart/related thủ công, permission anyone-reader, link `drive.google.com/thumbnail?id=…&sz=w1000`), `lib/anhUpload.ts` (`nhanAnhTaiLen`,
  `laAnhThat` chữ ký đầu file, `laUrlAnhDrive`, hạn mức nguyên tử INSERT … ON CONFLICT … WHERE so_luong < ? RETURNING), `routes/drive.ts` (`/drive/trang-thai`,
  `/drive/ket-noi`, `/drive/callback` — Admin; scope `drive.file openid email`; redirect `${origin}/api/drive/callback`), `POST /toi/anh`, `/toi/phan-anh` nhận `anh[]`.
  FE TaiKhoan: thẻ "Kho ảnh Google Drive". **Đăng nhập dùng chung OAuth Client app Linh kiện** (chốt): hiện app này dùng client KHÁC (so mã băm khoá trong kho);
  đổi khi deploy (phần 16): (1) thêm vào OAuth Client Linh kiện 3 redirect `…/api/auth/callback`, `…/api/gmail/callback`, `…/api/drive/callback`; (2) `dat-khoa
  muadoanhthudvbh GOOGLE_CLIENT_ID / SECRET` = giá trị của Linh kiện; (3) Quản trị kết nối lại hộp thư Gmail (refresh token gắn client cũ) + kết nối Drive.
- Phần 8b (30/12): `components/PhanAnh.tsx` (`LOAI_PA` bản FE, `TT_PA`, `TamPhanAnh` — tải ảnh `fetch POST /api/toi/anh` body = File, Content-Type theo file; gửi `/toi/phan-anh`),
  `pages/CongKtv.tsx`: nút "Báo sai ca này" trong chi tiết ca, bấm phiếu thu mở tấm báo sai, `PhanAnhCuaToi` (`/toi/phan-anh`, BangDemo + ThanhViec "+ Phản ánh chung",
  `ChiTietPhanAnh` LuongMoc: Gửi luôn done, mốc chờ = Thẩm định (P1/P2) / Duyệt (P3) với hạn trả lời; log tải khi bấm "Xem chi tiết"). Menu NAV_KTV thêm "Phản ánh".
- Phần 9 (30/12): `routes/phanHoi.ts` (`dangKyPhanHoi`): `GET /phan-hoi/dem` {moi, qua_han, dang_mo}, `GET /phan-hoi?ky`, `GET /phan-hoi/:id` (+ log, ca, phiếu),
  `POST /phan-hoi/tiep-nhan {ids}`, `/phan-hoi/:id/tham-dinh {ket_luan: dung|sai, so_de_nghi?, ghi_chu}`, `/tra-loi {tra_loi}`, `/tu-choi {ly_do}` (middleware `CAN_QUAN_TRI`),
  `POST /toi/phan-anh/:id/tham-dinh` (chỉ GS, `phamViKtv`). Hàm `chuyen()` ghi `phan_anh_log` + `nhat_ky` ("Phản ánh: …", đối tượng `PA-n · id_ktv`).
  FE `pages/PhanHoiKtv.tsx` (route `/phan-hoi`, NAV nhóm "Phản hồi KTV" `dem: "phan_hoi"`), GS thẩm định trong `ChiTietPhanAnh` (CongKtv.tsx).
- Phần 10 (30/12): `KE_TOAN_GHI` thêm `phan-hoi/(tiep-nhan|\d+/(tham-dinh|tra-loi))`; route chặn Kế toán với loại ngoài `PA_TIEN_VE` (`KE_TOAN_CHI_TIEN_VE`, tiếp nhận thì bỏ qua).
  `/tien-ve/sua|them|xoa` nhận `pa_id` tuỳ chọn: `kiemPaTienVe` (404 `KHONG_TIM_THAY_PHAN_ANH` · 400 `PA_KHONG_PHAI_TIEN_VE` · 409 PA đã đóng) trước khi ghi, `ghiPaPhieu`
  sau khi ghi (phan_anh_log + P1 → P2); nhật ký `doi_tuong` = `so_ct#dong · PA-n`. `GET /phan-hoi/:id` trả phiếu đủ cột (`SELECT *`, để tấm sửa không ghi rỗng) + `ma_kt` của KTV.
  FE: `TamSuaPhieu` (TienVe.tsx) export, thêm props `paId`, `mau`, `lyDoDau`, `onLuu`; `ChiTietPa` khối "Xử lý tiền về" (`suaTienVe`).
- Phần 11 (30/12): migration `0014_de_nghi_dt.sql`; `lib/deNghiDt.ts` (`docCaTinh` — số đang tính có tính ca_sua_dt 'sua' + kỳ chuyển, `taoDeNghiDt` — huỷ 'cho' cũ,
  giữ `pa_id` cũ khi văn phòng lập lại, `huyDeNghiDt` theo ca (chỉ văn phòng) / theo PA, `maSdt`). `/ca-van-de/xu-ly` 'sua' ⇒ đề nghị (trả `de_nghi`), 'dung' / 'bo' bỏ qua
  ca 'sua' (`bo_qua_da_sua`) + huỷ đề nghị văn phòng; `/ca-van-de` trả `de_nghi` (đang chờ) mỗi ca. `thamDinh` sai_dt + kỳ mở ⇒ tạo đề nghị từ `so_dung` ∪ `so_de_nghi`
  (`dt_sp/dt_lk/dt_dv`); `tra-loi` / `tu-choi` huỷ đề nghị của PA; `GET /phan-hoi/:id` trả `de_nghi[]`. FE `CaVanDe.tsx` (TT 'de_nghi'), `PhanHoiKtv.tsx` 3 ô DT.
- Phần 12a (30/12): migration `0015_dot_duyet.sql`; `routes/dotDuyet.ts` (`dangKyDotDuyet`, `gomDot(env, nguoi, "tay"|"lich")` export cho lịch 12b, `NGUONG_GD`):
  `GET /dot-duyet` {cho_gom, rows}, `GET /dot-duyet/:id` {dot, rows}, `POST /dot-duyet/gom`, `POST /dot-duyet/:id/duyet {ids, ly_do_tra_ve}`, `POST /dot-duyet/:id/tu-choi {ids, ly_do}`
  (2 đường cuối trong `CAN_QUAN_TRI`). Duyệt: `ca_sua_dt` ghi chú `SDT-n · ĐD-…: …`, gửi `guiSuaDtDvbh` ngay, `gui_dvbh_nguoi` = `email (ĐD-…)`; `dot_duyet.ket_qua` JSON.
  Mã lỗi `KHONG_CO_DE_NGHI_CHO_GOM`, `DOT_DA_XU_LY`, `CAN_LY_DO_TRA_VE`, `KHONG_CO_DONG_CHO`. FE `pages/DotDuyet.tsx` (route `/dot-duyet`, NAV "Đợt duyệt sửa DT").
- Phần 12b (30/12): migration `0016` (`de_nghi_dt.loai` sua_dt|khoan, `khoan_so`, `khoan_ktv_dung`, `khoan_ky`, `gui_goc`, `gui_dvbh_luc`; `khoan_khac.de_nghi_id` + chỉ mục duy nhất).
  `lib/khoanDieuChinh.ts` (`taoDeNghiKhoan`, `kyMoSau`, `chuanIdKtv`, `kyDaChot`); `thamDinh` rẽ nhánh theo kỳ của PA. `dotDuyet.ts`: `laGioTuGom` / `tuGomTheoLich` (gọi trong `scheduled` ở
  `index.ts`), `guiDvbhDot`, `POST /dot-duyet/:id/gui-dvbh`. Khoản ghi bằng `INSERT … WHERE EXISTS (đề nghị còn 'cho')`. `/chot-ky` chặn chốt lại khi còn khoản điều chỉnh.
  Mã lỗi `DA_CO_KHOAN_DIEU_CHINH`, `KHOAN_BANG_0`, `CAN_SO_DE_NGHI`, `KTV_DUNG_SAI`, `KHONG_CON_CA_CHUA_GHI`, `KY_CO_KHOAN_DIEU_CHINH`. `so_de_nghi.id_ktv_dung` = KTV đúng.
- **Phần 13 (30/12) — THAY luồng chờ duyệt của phần 11 – 12** (chủ hệ thống: "duyệt EO là phụ, không ảnh hưởng đến hệ thống chung"). Migration `0018` (`de_nghi_dt.can_eo`; `dot_duyet.mo`, `ghi_chu`, `huy`; mã EO = `dot_duyet.viec_eo`).
  `lib/eoDt.ts` thay `deNghiDt.ts`: `suaDt` ghi `ca_sua_dt` NGAY + sổ EO (`lenhGhiEo`), `EO_TT` tính nhãn, `docCaTinh`, `guiDvbhKyChot`. `lib/khoanDieuChinh.ts` `ghiKhoanDieuChinh` ghi khoản ngay, chỉ `sai_dt` có `can_eo = 1`.
  `routes/dotDuyet.ts`: `GET /dot-duyet`, `/dem`, `/:id`; `POST /dot-duyet/chot {ids, ghi_chu}`, `/:id/mo-lai`, `/:id/chot-lai {ids}`, `/:id/huy`, `/:id/ma-eo {ma_eo, khong_duyet[], ly_do}`, `/gui-dvbh` (ca kỳ đã chốt) — đều Quản trị.
  Bỏ: tự gom theo cron, `/gom`, `/duyet`, `/tu-choi` của đợt, nối App Nhiệm vụ. `/ca-van-de` trả `eo` mỗi ca, `/tong-hop` trả `eo` {chua_gui, cho_eo, khong_duyet}. `trang_thai` sổ EO: cho · da_duyet · tu_choi (EO không duyệt) · tra_ve (đã sửa lại) · huy.
  FE: `components/EoDt.tsx` (`EO_NHAN` khớp `EO_TT`, `NhanEo`, `NhacEo`), `pages/DotDuyet.tsx` (route giữ `/dot-duyet`), `taiExcelEo` (`lib/excelCanMua.ts`). Trạng thái PA P3 = "Chờ văn phòng xử lý".

## Ca xuất hoá đơn nhập trong app (30/12/2026)

- Yêu cầu (nguyên văn): "danh sách ca xuất hóa đơn tôi có thể nhập ở đâu được? đã auto kéo về từ linh kiện app chưa?" → "lên kế hoạch làm luôn không cân mã BRD vì đây vẫn là trong luồng mã MAY đang làm chưa xong".
- Migration `0019`: `ca_hoa_don` (id_ca PK, cach danh_dau | khoan, ky, so_tien, tien_giam…), `khoan_khac.ca_hoa_don` + chỉ mục duy nhất. `routes/caHoaDon.ts`: `GET /ca-hoa-don`, `POST /ca-hoa-don/xem-truoc {rows}` (không ghi), `/ghi {rows, ten_file}`, `/xoa {ids, ly_do}`.
  `tinhKy` LEFT JOIN `ca_hoa_don` cach = 'danh_dau' ⇒ `xuat_hd = 1`; cach 'khoan' KHÔNG đổi tinhKy (tránh trừ 2 lần). `toi.ts`, `phanHoi.ts` đọc cờ gộp; `ghiKhoanDieuChinh` chặn ca đã có khoản hoá đơn.
- FE `pages/CaHoaDon.tsx`. Mục "Dự phòng: tải file Excel ca DVBH" thay TOÀN BỘ ca của kỳ ⇒ đã thêm cảnh báo đỏ, không dùng cho danh sách hoá đơn.

## Quản lý tài khoản + hồ sơ KTV (30/12/2026)

- Yêu cầu (nguyên văn): "bổ sung thêm mục quản lý danh sách người đăng nhập, thời gian đăng nhập gần nhất theo từng tài khoản. thêm nút đồng bộ thủ công danh sách tài khoản từ bên app linh kiện sang … ấn vào sẽ có danh sách các ca trong kỳ của ktv,
  danh sách tiền trong kỳ của họ, bảng tóm tắt các kỳ doanh thu, lịch sử, các chi phí. có thể ấn vào để mở nhanh từng kỳ".
- Không có migration. `routes/hoSo.ts`: `GET /ho-so?ids=a|b` (danh bạ, danh mục, mã KT, mọi kỳ), `/ho-so/ky?ids&ky` (ca, tien_ve, khoan), `/ho-so/lich-su?ids` (nhat_ky, phan_anh, mail) — quyền "xem" văn phòng, GS / KTV bị `duocGoi` chặn.
  `GET /tai-khoan` thêm `chua_vao`, `dong_bo`; `GET /tai-khoan/dang-nhap?email` (Quản trị, 1.000 dòng mới nhất). `POST /nhac-nho/dong-bo-linh-kien` (dùng chung với Nhắc nhở, Gửi mail) trả thêm `them`, `bot`, `tai_khoan_doi_ma`.
- `laGsDanhBa` ở `middleware/session.ts`, bản sao `laGs` ở `pages/TaiKhoan.tsx`. FE: `pages/TaiKhoan.tsx`, `DangNhap.tsx`, `HoSoKtv.tsx`; nhóm menu "Tài khoản" trong `AppShell.tsx` (nhóm không còn mục nào được xem thì ẩn).

## Gửi mail nhân viên (2026-12-20)

- Yêu cầu: "thêm tính năng gửi mail cho nhân viên (tham khảo app tính lương)". Chốt: 2 loại (báo cáo kỳ + nhắc đặt hàng) · email "kéo từ app đặt hàng" ·
  "Gmail API, kết nối riêng". Khuôn chép app tính lương (`lib/gmail.ts`, `lib/secretBox.ts` nguyên bản; `routes/mail.ts`, `lib/mauMail.ts` viết lại).
- Migration `0007_mail.sql`: `lk_danh_ba.email`, `gmail_oauth` (id = 1), `mail_hang_doi` (loai `bao_cao_ky` | `nhac_dat_hang` | `thu`, `id_ktv`, `so_tien` = cần đặt).
- Email: app Linh kiện `GET /api/partner/v1/danh-ba-kho` trả thêm `email` (= `ktv_lien_he.email_dang_nhap`, commit `606d0df` repo linh-kien-app, cần deploy
  bên đó) → `quanTri.ts /nhac-nho/dong-bo-linh-kien` lưu `lk_danh_ba.email` (chữ thường). Khớp `id_ktv` ↔ `ma_ktv` không phân biệt hoa thường.
- `routes/mail.ts nguoiNhan(env, ky, loai)`: `tinhKy` + `chot_ky_ktv` (báo cáo kỳ dùng số chốt) + email; `chan` = báo cáo kỳ mà kỳ chưa chốt / nhắc mà kỳ đã chốt.
  API: `GET /gmail/trang-thai`, `GET /gmail/ket-noi` + `/gmail/callback` (chỉ Admin, redirect `${origin}/api/gmail/callback` — **phải thêm URI này vào OAuth
  Client Google**), `GET /mail/nguoi-nhan?ky&loai`, `GET /mail/xem-mau?ky&loai&id`, (v0.019: `mail.ngay_gui` = các ngày đã gửi, để lọc theo ngày; v0.018: `nguoiNhan` trả mọi KTV đang hoạt động có số liệu cho cả 2 loại, không lọc `can_dat`; lọc bằng `pham_vi`), `GET /mail/dot?ky` (v0.017: đếm theo đợt từ `mail_hang_doi` + `khong_gui {da_nhan, dang_cho, thieu_email}` đọc từ `nhat_ky.sau` lúc lên lịch), `GET /mail?dot=` (mail của 1 đợt), `POST /mail/len-lich {ky, loai, pham_vi?, ids?, hen_gio?, gui_lai?}` (`PHAM_VI` tat_ca | can_dat | phat_sinh | chon; thiếu pham_vi: có ids = chon, không = tat_ca; `gui_lai` thiếu → `guiLaiMacDinh`: nhắc = true, báo cáo kỳ = false; người có mail `cho` luôn bỏ qua; trả `bo_qua_da_gui` + `bo_qua_dang_cho`; `/mail/nguoi-nhan` trả `mail.so_lan_gui` + `mail.dang_cho`; `phat_sinh` = so_ca > 0 hoặc tien_ve > 0 hoặc cat_ma > 0; `/mail/nguoi-nhan` trả cờ `phat_sinh`), `POST /mail/gui-thu`,
  `GET /mail?ky`, `GET /mail/:id/xem`, `POST /mail/xu-ly-ngay | gui-lai | huy`. POST cần quyền Nhập liệu (middleware mặc định).
- `index.ts` export `{ fetch, scheduled }`; `wrangler.jsonc` `triggers.crons ["* * * * *"]`, var `MAIL_CHE_DO` — "that" từ v0.014 (20/12/2026, chủ hệ thống: "chuyển sang gửi thật").
- FE `pages/GuiMail.tsx` (route `/gui-mail`, menu Nhập liệu): xem mail = fetch HTML rồi `iframe srcDoc sandbox="allow-same-origin"` (iframe `src` bị khung trình
  duyệt chặn; sandbox rỗng không vẽ được). Tên DVBH "(id) Tên" bỏ phần "(id) " trong lời chào (`tenGon`).
- Thử local 20/12 (email giả `@example.test`): kỳ 11 đang mở → nhắc 47 người, 2 có email → xếp 2 thư (45 thiếu email); xếp lại → `KHONG_CO_THU_NAO` (không trùng);
  báo cáo kỳ → `KHONG_DUOC_GUI` (kỳ chưa chốt); chế độ thử đánh dấu đã gửi `che_do = thu`; xem trước 2 mẫu đúng số (huynt.mb cần đặt 7.808.820).

## Hợp đồng API phía DVBH (repo `cloudflare smarttrade base`)

### 1. Kéo ca — `GET /api/partner/mua-lk/ca`

```
GET /api/partner/mua-lk/ca?tu=YYYY-MM-DD&den=YYYY-MM-DD&page=1&pageSize=5000   (X-API-Key = DVBH_MUA_LK_API_KEY)
→ { total, page, pageSize, rows: [{ id, ktv, khu_vuc, tinh, quan_huyen, thoi_gian_tiep_nhan, thoi_gian_hoan_thanh,
     dt_san_pham, dt_linh_kien, dt_dich_vu, nhom_ca, xuat_hoa_don, mo_ta_loi, nhom_yeu_cau, loai_yeu_cau }] }
```
- `dt_*` = số đã sửa (module "Sửa DT · HĐ · BH" ghi thẳng vào `case_dvbh.dt_*`).
- `nhom_ca` = `nhomCaExpr` của `lib/phanLoaiCa.ts` (B2B | ĐMX | KRF). Từ DVBH v1.795 cổng chỉ trả ca Việt Nam (chủ hệ thống "bỏ qua nguồn PHI") — không còn "Nước khác".
- `xuat_hoa_don` = COALESCE(`case_hd_bh.xuat_hoa_don`, có ≥1 dòng `don_hoa_don_lk` của ca) — đơn HĐ xuất cho Trạm đã bị loại ở `lib/hoaDonLk.ts`.
- `mo_ta_loi`, `nhom_yeu_cau`, `loai_yeu_cau` (thêm 2026-12-14, migration 0002): chỉ hiển thị / lọc, không dùng để tính tiền.
- Lọc theo `thoi_gian_hoan_thanh` (giờ VN), bỏ ca huỷ / lưu trữ; `ktv` dạng "(id) Tên" hoặc id.
Khi chưa có API: nút "Đồng bộ DVBH" báo `CHUA_CO_KHOA_DVBH` → dùng mục dự phòng tải file Excel ca DVBH.

### 2. Gửi DS sửa DT — `POST /api/partner/mua-lk/sua-dt` (DVBH đã làm từ v1.814, 19/12/2026)

App này gọi qua Service Binding `DVBH_SERVICE` (`lib/dvbh.ts guiSuaDtDvbh`, route `POST /api/ca-van-de/gui-dvbh-api`). Chủ hệ thống chốt 19/12: DVBH **ghi thẳng**
(không qua DS chờ duyệt).
```
POST {DVBH_API_BASE}/api/partner/mua-lk/sua-dt
Header: X-API-Key = DVBH_MUA_LK_API_KEY (so sánh constant-time), Content-Type: application/json
Body:  { rows: [{ id,                                   // mã ca DVBH
                  dt_san_pham, dt_linh_kien, dt_dich_vu,  // số ĐÚNG app đã sửa (>= 0)
                  goc_san_pham, goc_linh_kien, goc_dich_vu, // số DVBH lúc app sửa — để DVBH phát hiện bên DVBH vừa sửa khác
                  ly_do,                                // "Mua LK: <ghi chú>" hoặc null
                  nguoi }] }                            // email người sửa bên app này; tối đa 2.000 dòng / lần
200 →  { da_ghi: [id],            // đã ghi dt_* mới (nhật ký nguồn "App Mua LK", giữ bản CRM gốc)
         khong_doi: [id],         // số DVBH đã trùng số sửa sẵn — không ghi gì
         khong_tim_thay: [id],    // không có ca / ca huỷ
         lech_goc: [{ id, hien_tai: [sp, lk, dv] }], // số DVBH hiện tại ≠ goc_* → KHÔNG ghi đè
         loi: [{ id, loi }] }     // dòng sai (số âm, không phải số…)
401 MISSING_API_KEY (thiếu khoá) / sai khoá
```
- Gửi lại cùng dòng là an toàn (lần 2 rơi vào `khong_doi`).
- App này: `da_ghi` + `khong_doi` → `ca_sua_dt.gui_dvbh_luc` / `gui_dvbh_nguoi = "<email> (API)"`; còn lại giữ "Đã sửa · chưa gửi".
- Lỗi gọi (app này, v0.015): thiếu khoá → 503 `CHUA_CO_KHOA_DVBH`; DVBH 404 (chưa có cổng / gọi nhầm bản) → 502 `DVBH_CHUA_CO_CONG_SUA_DT`;
  401/403 → 502 `DVBH_TU_CHOI_KHOA`; khác → 502 `GUI_DVBH_LOI`. Mọi lỗi: không đánh dấu ca nào, thông báo chỉ sang dự phòng
  "Xuất DS sửa (Excel)" + "Đánh dấu đã gửi DVBH (không qua API)".

## Đối soát kỳ 11 với file chốt Excel (2026-12-19)

File `BC mua LK 1026-1125 (update 1130) - fix ngoctt.ns-3801.xlsx`. Web lệch +17.869.902 cần mua vì kỳ 11 bị **Đồng bộ DVBH** đè (18/12, 19/12)
lên bộ ca nạp từ Excel. 8 nhóm lệch: (1) DVBH có thêm 5.122 ca, 22 ca có tiền của `ktv3t.ptdv-vn` +13,23tr · (2) công thức Excel BR
`=IF(BM<>"",…FIX DT…,0)` bỏ qua FIX DT khi DT gốc trống +8,06tr (Excel sai) · (3) Hoà/Hòa không khớp vùng không cần mua +1,08tr (app sai → v0.007)
· (4) B2B DVBH (`nhom_ca`) ≠ Excel (cột G) −1,45tr · (5) xuất HĐ DVBH ≠ sheet HÓA ĐƠN ĐỎ −2,38tr · (6) Excel trùng dòng 1331768, 1356244 −1,01tr
(Excel sai; nạp lại vẫn giữ trùng vì 1 dòng có mã dạng "1331768.0") · (7) DT trên DVBH sửa sau khi xuất +0,35tr · (8) ca test 8đ. Ngoài ra 375 ca đổi KTV
sang `bhptdv.mn` trên DVBH. Chủ hệ thống chốt: kỳ 11 theo đúng file Excel, sai sót sửa / hoàn ở kỳ 12.
Cách khôi phục: `tao_sql_nap.py thu-202611` → chỉ lấy lệnh `ca_dvbh` (tách lệnh theo `;\n` vì mô tả lỗi có xuống dòng) → nạp D1; + 2 khoản điều chỉnh kỳ 11
(linhnn.mb +721.500, binhanhb.mb +1.332.000) bù 4 ca Hoà Bình Excel tính cần mua (app v0.007 không tính) → đối soát 0 lệch mọi cột (đã thử trên bản sao D1 thật).

## Quyết định đã chốt (chủ hệ thống 2026-12-13)

- B2B mặc định không cần mua, có nút "Vẫn cần mua" cho ngoại lệ (`ca_dieu_chinh.van_can_mua`).
- Lệch kỳ cố ý: doanh thu 26→25, tiền về 1→31. Số âm luỹ kế. Báo cáo cộng dồn từ đầu kỳ tới ngày chọn.
- Kỳ đã chốt không tính lại; sửa được (lý do + nhật ký) tới khi kỳ kế tiếp chốt, rồi "Chốt lại".
- Tiền về theo logic sheet "A3. DATA TIEN VE" (file Báo cáo tiền 3T), bảng mã từ sheet SETTINGS; bổ sung 5 cặp công ty nộp thay.
- Tiền cắt mã = đã mua. Trừ lương do Admin import. Hoá đơn từ app Linh kiện qua DVBH.
- Số dư đầu kỳ 202612 = Nợ chốt kỳ file `BC mua LK 1026-1125 (update 1130).xlsx` (bản chốt T11).

## Bản thật

- D1 `muadoanhthudvbh-db` (id trong `wrangler.jsonc`), Worker `muadoanhthudvbh`. Nạp danh mục + số dư 202612 bằng
  `wrangler d1 execute DB --remote --file seed/nap_danh_muc.sql` (file sinh từ `scripts/tao_sql_nap.py`, không commit).
- Đang chạy: v0.014 (20/12/2026, Worker version `d5cedaaa`; gửi mail THẬT; cron mỗi phút gửi mail; cần DVBH ≥ v1.814 cho nút Gửi DVBH); migration D1 thật đã chạy tới `0007_mail.sql`.
- Khoá: `muadoanhthudvbh__GOOGLE_CLIENT_ID`, `__GOOGLE_CLIENT_SECRET`, `__SESSION_SECRET`, `__DVBH_MUA_LK_API_KEY` (dùng chung với `dvbh__MUA_LK_API_KEY`) trong kho etx87-khoa.

## Kiểm thử đã chạy (2026-12-14, local)

- Kỳ 202611 (17.465 ca từ Excel + file MISA 30/11): Đã mua 995.224.204, Tổng cần mua 980.636.369, Nợ chốt (ON) −2.624.358.299,
  Cần đặt hàng 63.347.090 — **0 KTV lệch** so với Excel. Số ca theo tuần khớp sheet CHECK TUẦN.
- Lỗi tìm ra khi đối chiếu: so vùng không cần mua phải KHÔNG phân biệt hoa thường ("Lai châu All"); 1 số chứng từ MISA có nhiều dòng → khoá (so_ct, dong).
- Import MISA lần 2 cùng file: không cộng trùng. Chốt kỳ → kỳ sau lấy số dư; sửa kỳ đã chốt không lý do → 409.
- Điện thoại 375px: 7 màn không tràn ngang.

## File Excel cần mua (v0.020, 28/12/2026)

`frontend/src/lib/excelCanMua.ts` `taiExcelCanMua(ky, den, ids)`: gọi `/tong-hop`, `/ca`, `/tien-ve` rồi dựng 3 sheet bằng `exceljs` (import động, chunk riêng ~940 KB chỉ tải khi bấm).
Menu nhánh (cấp 3): `NAV[].con[].nhanh` trong `AppShell.tsx`; màn Gửi mail dùng đường dẫn `/gui-mail/<nhac-dat-hang|bao-cao-ky|bao-cao-gui|hang-doi>`, `/gui-mail` tự chuyển theo kỳ.
`BangDemo` có prop `xuatRieng(rs)` thay nút ↓ Excel mặc định. Không dùng hàm TEXT trong công thức (chuỗi định dạng phụ thuộc vùng của Excel); dòng cộng dùng SUBTOTAL để đổi theo bộ lọc.

## File Excel đính kèm mail (v0.022, 28/12/2026)

- `backend/src/lib/xlsxNho.ts` `taoXlsx`: tạo .xlsx không dùng thư viện (XML + ZIP deflate-raw), ~200 mail / 312 file mất ~1,5 giây ở máy. `mailDinhKem.ts`: `dsTep` (danh sách file + số dòng), `taoTep`.
- Migration `0008_mail_dinh_kem.sql`: bảng `mail_dinh_kem` (khoá dot + id_ktv + loai, nội dung base64) + cột `mail_hang_doi.so_dinh_kem`. **Phải chạy migration remote TRƯỚC khi deploy v0.022.** File + mail của 1 người ghi chung 1 batch.
- API: `POST /mail/len-lich` thêm `dinh_kem?` (mặc định true); `GET /mail/xem-dinh-kem?ky&loai&id[&tep=ca|tien]` (xem trước); `GET /mail/:id/dinh-kem[?tep=]` (file đã gửi). `dungThu` có file → multipart/mixed. Lỗi `THIEU_FILE_DINH_KEM` khi số file lưu khác `so_dinh_kem`.

## Quản lý khoản tay (v0.023, 29/12/2026)

`frontend/src/pages/KhoanTay.tsx` (`/khoan-tay`). API: `GET /khoan[?ky]`, `POST /khoan`, `PUT /khoan/:id` (`{ky, loai, id_ktv, so_tien, ngay?, ghi_chu?, ly_do?, xac_nhan_trung?}`; không đổi kỳ khi sửa), `POST /khoan/xoa {ids, ly_do?}`.
Lỗi: `KHOAN_TRUNG` (409, gửi lại kèm `xac_nhan_trung`), `KHONG_CO_KTV`, `SO_TIEN_SAI`; import: `KHONG_CO_DONG_HOP_LE`, trả thêm `bo_qua[]`. `docTien()` đọc số có dấu chấm / phẩy.

## Theo dõi số KTV thay đổi (v0.024, 29/12/2026)

- `backend/src/lib/theoDoi.ts`: bảng `ktv_theo_doi` (migration 0009) giữ bản chụp 6 số / KTV / kỳ. Middleware trong `routes/api.ts` gọi `theoDoiKyMo` sau mọi request ghi thành công (trừ mail, gmail, tài khoản, gửi DVBH); `GET /mail/nguoi-nhan` cũng so lại để tự bù. Lỗi chỉ log, không chặn thao tác chính.
- Lần chạy đầu chưa có gì để so → chỉ lấy giờ nhập khoản tay / giờ sửa phiếu thu tay. **Chạy migration 0009 TRƯỚC khi deploy v0.024.**
- `/mail/nguoi-nhan` trả `lech` (null = chưa gửi) + `doi {luc, gi}`; `POST /mail/len-lich` nhận `bo_khong_doi`, trả `bo_qua_khong_doi`.

## Nhắc thiếu số liệu trước khi gửi mail (31/12/2026)

`kiemTruocGui(kq)` (`routes/mail.ts`) ⇒ `GET /mail/nguoi-nhan` trả `kiem {tru_luong{so,tien}, dieu_chinh{so,tien}, sua_dt}`; FE `NhacTruocGui` + `thieuTruocGui` (`GuiMail.tsx`), `dayDu` = khung xác nhận (hiện cả khi đủ).

## Tiêu đề lượt gửi mail (v0.025, 29/12/2026)

Bảng `mail_dot` (migration 0010, chạy TRƯỚC khi deploy). `POST /mail/len-lich` nhận `tieu_de_dot?`; `PUT /mail/dot/:dot {tieu_de}` (trống = xoá); `GET /mail/dot` trả `tieu_de`. Tối đa 200 ký tự, 1 dòng.

## Đường dẫn riêng trong mail (TDH-059 phần 14, 30/12/2026)

`mauMail.ts` `linkRieng()` = `FRONTEND_URL/toi?ky=&ktv=`. `auth.ts` `duongVe()`: `/auth/login?ve=` cất cookie `muadt_ve`, callback chỉ chuyển về đường dẫn cùng app (chặn `//`, `\`, `/api`, > 500 ký tự).
`CongKtv.tsx` `CanhPhamVi`: `?ktv` ngoài phạm vi ⇒ báo rõ (dữ liệu đã chặn ở máy chủ: 403 `NGOAI_PHAM_VI`).

## Nhật ký + lịch sử từng đối tượng (TDH-059 phần 15, 30/12/2026)

- `ghiNhatKy(..., lien_quan: {loai: "ca"|"phieu", ma[]})` ⇒ `nhat_ky_doi_tuong` (migration 0017). **Thao tác mới đụng ca / phiếu thu PHẢI truyền `lien_quan`** (phiếu = `so_ct#dong`), nếu không lịch sử thiếu.
- API: `GET /nhat-ky?nguoi|vai_tro|hanh_dong=a|b&tu&den&q` (tối đa 1.000 dòng + `tong`; vai trò trống = `-`), `GET /nhat-ky/gia-tri`, `GET /lich-su?loai=ca|phieu&ma=` (gộp cả dòng cũ chỉ có `doi_tuong`). GS / KTV bị chặn.
- `components/LichSu.tsx`: `cacThayDoi` / `cauThayDoi` (đọc JSON trước / sau), `KhoiLichSu`; `pages/NhatKy.tsx`.

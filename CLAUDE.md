# CLAUDE.md — Mua doanh thu DVBH (bản RÚT GỌN, giữ < 10 KB)

> Chi tiết đầy đủ: [`CLAUDE-full.md`](CLAUDE-full.md). Tính năng / quyết định mới → ghi vào `CLAUDE-full.md`; ở đây chỉ thêm luật chung.

## Hệ thống là gì

App Cloudflare Workers (Hono) + D1 + React tính **tiền linh kiện KTV / CTV / Trạm phải mua theo doanh thu DVBH**, so với tiền đã mua
(file kế toán MISA) → số còn thiếu cần đặt hàng. Thay file Excel "BC mua LK" làm tay. Vai trò: Quản trị / Nhập liệu / Kế toán / Chỉ xem + cổng GS / KTV (TDH-059, lên bản thật v0.026 ngày 30/12/2026).
Địa chỉ: `muadoanhthudvbh.dichvu3t.workers.dev`. Repo: `ETX87/muadoanhthudvbh` (remote `etx87`).

## Lệnh

```bash
npm run dev:worker          # wrangler dev local, port 8787 (.dev.vars: LOCAL_DEV_BYPASS_AUTH=true, SESSION_SECRET=...)
npm run dev:frontend        # vite, port 5173 (proxy /api → 8787); đăng nhập local: /api/auth/dev-login?ve=/
npm run typecheck           # backend + frontend
npm run build               # build frontend
npm run db:migrate:local    # migration D1 local
npm run deploy              # build + wrangler deploy (Worker THẬT)
python scripts/tao_sql_nap.py danh-muc seed              # SQL nạp danh mục + số dư đầu kỳ 202612
python scripts/tao_sql_nap.py thu-202611 "<BC mua LK>.xlsx" seed   # dữ liệu kỳ 202611 để đối chiếu
python scripts/doi_chieu_202611.py "<MISA>.xlsx" "<BC mua LK>.xlsx"  # so app với Excel (phải 0 dòng lệch)
```

## Luật bắt buộc

1. **Bump `APP_VERSION`** (`frontend/src/version.ts`, +0.001) trước mỗi lần deploy. **Commit trước, deploy sau**; commit xong push `etx87`.
2. Mỗi lần đổi code: cập nhật `nhat_ky_lam_viec.md` (mục mới ở ĐẦU) + `TONG_HOP_LOGIC.md` (+ `SRS_tong_hop.md` nếu yêu cầu đổi)
   + `CLAUDE-full.md` trong CÙNG commit.
3. **Không đẩy dữ liệu thật**: `*.xlsx`, `*.xlsm`, `seed/` nằm trong `.gitignore` (tên KTV, số tiền). Không ghi khoá / mật khẩu vào tài liệu.
4. Khoá bí mật (`SESSION_SECRET`, `GOOGLE_CLIENT_*`, `DVBH_MUA_LK_API_KEY`, `ODOO_CA_API_KEY`): tạo bằng `dat-khoa` — **kho `etx87-khoa` trước, Cloudflare sau**.
5. Không tự tạo tài nguyên Cloudflare mới khi chưa hỏi chủ hệ thống (D1 thật `muadoanhthudvbh-db` tạo 2026-12-14).
6. Giờ Việt Nam (+7) mọi nơi (`backend/src/lib/ky.ts` `nowVN`).
7. Mọi số liệu đối chiếu được với Excel chốt T11: sửa logic tính xong phải chạy `scripts/doi_chieu_202611.py` → 0 dòng lệch.
8. D1: danh sách dài truyền **1 bind JSON** `json_each(?)` (giới hạn 100 tham số).

## Nguồn sự thật duy nhất

| Việc | Nơi |
|---|---|
| Kỳ (26→25 doanh thu, 1→cuối tháng tiền về, tuần thứ 6→thứ 5) | `backend/src/lib/ky.ts` (bản sao FE `frontend/src/lib/ky.tsx`) |
| Cần mua mỗi ca, phân loại phiếu thu (logic sheet A3), cộng theo KTV | `backend/src/lib/tinh.ts` (`tinhKy`, `phanLoaiTienVe`) |
| Kéo / ghi ca DVBH | `backend/src/lib/dvbh.ts` |
| Khoá sửa kỳ đã chốt (cần lý do, nhật ký) | `kiemTraSua()` trong `backend/src/routes/api.ts` |
| Phân quyền 6 vai trò + phạm vi dữ liệu GS / KTV | `backend/src/middleware/session.ts` (`daDuyet`, `duocGoi`, `phamViKtv`) — bản sao FE `frontend/src/lib/quyen.tsx` |
| Nhắc nhở dữ liệu thiếu + danh bạ Linh kiện | `backend/src/routes/quanTri.ts` |
| Giao diện | bộ khung 3T (`frontend/src/gd/`, `components/`), màu xanh ở `frontend/src/theme.css` |

## Tài liệu

`TONG_HOP_LOGIC.md` (logic đang chạy) · `SRS_tong_hop.md` (yêu cầu) · `nhat_ky_lam_viec.md` (nhật ký, mới nhất ở trên) · `CLAUDE-full.md` (chi tiết kỹ thuật) · `huong-dan/cong-ktv.html` (hướng dẫn người dùng).

## Trợ lý Mây

Nhãn `may:phan-tich` = chỉ đọc, soạn BRD. `may:tu-sua` = sửa đúng phạm vi issue, `npm run build` xanh, nhánh `may/may-xxxxx`, PR vào `main`.
Đụng tiền / cách tính → làn đầy đủ (Giám đốc duyệt). Không sửa secrets, không deploy trần, không xoá dữ liệu.

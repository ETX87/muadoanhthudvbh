export class ApiLoi extends Error {
  constructor(public status: number, public ma: string, public chiTiet?: unknown) { super(ma); }
}

const THONG_DIEP: Record<string, string> = {
  KY_DA_CHOT_KHONG_SUA_PHIEU: "Kỳ này đã chốt — không sửa / thêm / xoá phiếu thu được. Sai sót hãy nhập khoản tay ở kỳ đang mở.",
  KY_DA_CHOT_KHONG_SUA_DT: "Kỳ của ca này đã chốt — không sửa / xác nhận doanh thu được. Sai sót hãy điều chỉnh ở kỳ đang mở.",
  SUA_DT_TUNG_CA: "Sửa doanh thu từng ca một (bấm vào ca để sửa).",
  THIEU_NGAY_HT: "Thiếu ngày hạch toán.",
  THIEU_SO_CT: "Thiếu số chứng từ.",
  SO_TIEN_SAI: "Số tiền không hợp lệ (trừ lương / cắt mã phải là số dương).",
  CAN_LY_DO_XOA: "Cần nhập lý do xoá (lưu nhật ký).",
  KHONG_TIM_THAY: "Không tìm thấy dữ liệu (có thể vừa bị import lại / xoá).",
  KY_DA_KHOA: "Kỳ này đã khoá (kỳ kế tiếp đã chốt). Sai sót hãy điều chỉnh ở kỳ đang mở.",
  CAN_LY_DO_SUA_KY_DA_CHOT: "Kỳ này đã chốt: cần nhập lý do sửa (sẽ lưu nhật ký).",
  KY_TRUOC_CHUA_CHOT: "Kỳ trước chưa chốt và kỳ này chưa có số dư đầu kỳ nhập tay — chốt kỳ trước trước.",
  CHUA_DUOC_CAP_QUYEN: "Tài khoản chưa được cấp quyền Admin cho app này.",
  DONG_BO_LOI: "Không kéo được dữ liệu DVBH.",
  FILE_TRONG: "File không có dòng dữ liệu.",
  KHONG_DOC_DUOC_DONG_NAO: "Không đọc được dòng nào (thiếu Số chứng từ / Ngày hạch toán).",
  KHONG_DU_QUYEN: "Vai trò của bạn không được làm thao tác này.",
  KHONG_TU_HA_QUYEN: "Không tự hạ quyền / khoá chính mình — nhờ Quản trị khác.",
  CAN_IT_NHAT_1_ADMIN: "Hệ thống phải còn ít nhất 1 Quản trị.",
  CAN_CHON_VAI_TRO: "Chọn vai trò trước khi duyệt tài khoản.",
  DA_CO_TAI_KHOAN: "Email này đã có tài khoản.",
  EMAIL_SAI: "Email không hợp lệ.",
  CHUA_CO_KHOA_LINH_KIEN: "Chưa có khoá API app Linh kiện (LINHKIEN_API_KEY) — Quản trị cần cấp khoá đối tác bên app Linh kiện.",
  LINH_KIEN_LOI: "Không kéo được danh bạ từ app Linh kiện.",
  CHUA_CO_KHOA_DVBH: "Chưa có khoá API DVBH.",
  KTV_NGOAI_DS_CAN_MUA: "Ca của KTV không thuộc danh sách cần mua (nhóm phải mua) — không cần xử lý",
  CHUA_CO_KHOA_ODOO: "Chưa cấu hình khoá API ca Odoo.",
  ODOO_QUA_GIOI_HAN: "API ca Odoo đang quá giới hạn lượt gọi — thử lại sau ít phút.",
  ODOO_LOI: "Không đọc được ca từ API Odoo.",
  CHUA_CHON_NGUOI: "Chưa tick chọn người nào.",
  CAN_LY_DO_SUA_TIEN_VE: "Cần ghi lý do khi sửa / thêm phiếu thu.",
  NGOAI_PHAM_VI: "Mã KTV này không thuộc phạm vi của bạn.",
  CHI_DANH_CHO_GS_KTV: "Màn này chỉ dành cho GS / KTV.",
  DINH_DANG_ANH_KHONG_HO_TRO: "Chỉ nhận ảnh JPG / PNG / WEBP / HEIC.",
  ANH_QUA_LON: "Ảnh quá 10 MB.",
  QUA_SO_ANH_NGAY: "Đã hết số ảnh được tải hôm nay — tối đa",
  GOOGLE_DRIVE_CHUA_KET_NOI: "Chưa kết nối kho ảnh Google Drive — nhờ Quản trị kết nối ở Tài khoản & phân quyền.",
  TAI_ANH_LOI: "Không tải được ảnh lên kho — thử lại sau.",
  CAN_LY_DO: "Cần ghi lý do.",
  KET_LUAN_SAI: "Chọn kết luận thẩm định: đúng / không đúng.",
  TRANG_THAI_KHONG_HOP_LE: "Phản ánh đã chuyển bước khác — tải lại để xem trạng thái mới",
  CAN_GHI_CHU: "Ghi nhận xét thẩm định.",
  CAN_TRA_LOI: "Ghi câu trả lời cho KTV.",
  CHI_GS_THAM_DINH: "Chỉ GS được thẩm định ở cổng KTV.",
  CHUA_CHON_DONG: "Chưa tick ca nào.", DANH_SACH_DA_DOI: "Danh sách vừa thay đổi — tải lại rồi tick lại.", CA_DANG_CHO_EO: "Ca đang chờ EO ở đợt khác — mở lại đợt đó, hoặc chờ EO xong rồi gửi",
  CAN_MA_EO: "Nhập mã EO.", MA_EO_TRUNG: "Mã EO này đã dùng cho đợt khác", DOT_DANG_MO: "Đợt đang mở lại — chốt lại đợt trước khi điền mã EO.", DOT_CHUA_MO_LAI: "Đợt chưa mở lại.", DOT_KHONG_CHO_EO: "Đợt này không còn chờ EO.",
  DA_CO_KHOAN_DIEU_CHINH: "Ca / phiếu này đã có khoản điều chỉnh — không lập thêm để tránh tính 2 lần. Cần đổi số thì sửa ở Khoản tay.",
  KHOAN_BANG_0: "Khoản điều chỉnh tính ra 0đ (không đổi tiền phải mua) — trả lời KTV & đóng.", CAN_SO_DE_NGHI: "Nhập số đúng (KTV chưa ghi số).",
  KTV_DUNG_SAI: "Mã KTV đúng không có trong danh mục hoặc trùng KTV phản ánh.", KHONG_CON_CA_CHUA_GHI: "Không còn ca nào chưa ghi sang DVBH.",
  KY_CO_KHOAN_DIEU_CHINH: "Kỳ này đã có khoản điều chỉnh ghi ở kỳ sau — chốt lại sẽ tính 2 lần. Xoá các khoản đó ở Khoản tay trước rồi chốt lại.",
  DT_KHONG_DOI: "Số nhập trùng số đang tính — không có gì để sửa.",
  KHONG_TIM_THAY_PHAN_ANH: "Không tìm thấy phản ánh.", PA_KHONG_PHAI_TIEN_VE: "Phản ánh này không phải loại tiền về.",
  KE_TOAN_CHI_TIEN_VE: "Kế toán chỉ xử lý phản ánh tiền về (sai / thừa / thiếu).",
  LOAI_SAI: "Loại phản ánh không hợp lệ.",
  CAN_NOI_DUNG: "Ghi nội dung phản ánh (ít nhất vài chữ).",
  KHONG_TIM_THAY_CA: "Không tìm thấy ca này.",
  KHONG_TIM_THAY_PHIEU: "Không tìm thấy phiếu thu này.",
  SAI_DT_KHONG_DOI_TIEN_MUA: "Ca này không phải mua (B2B / có hoá đơn) nên sửa doanh thu không đổi tiền mua — nếu lý do sai, chọn loại phù hợp.",
  CAN_CHON_KTV: "Chọn KTV cần phản ánh.",
  QUA_HAN_PHAN_ANH: "Đã quá hạn phản ánh (5 ngày làm việc sau mail Báo cáo kỳ) — hạn",
  CAN_MA_KTV: "Vai KTV cần chọn ít nhất 1 mã KTV.",
  MA_KTV_KHONG_CO: "Mã KTV không có trong danh bạ app Linh kiện",
  CAN_KHU_VUC: "Vai GS cần chọn ít nhất 1 khu vực phụ trách.",
  KHU_VUC_KHONG_CO: "Khu vực không có trong danh bạ app Linh kiện",
  KTV_DA_KHOA: "Mã KTV của bạn đã nghỉ / bị khoá bên app Linh kiện.",
  KHONG_DUOC_GUI: "Không gửi được loại mail này",
  KHONG_CO_THU_NAO: "Không có mail nào để xếp",
  HEN_GIO_QUA_KHU: "Giờ hẹn đã qua — chọn giờ sau hiện tại.",
  CHUA_KET_NOI_GMAIL: "Chưa kết nối hộp thư gửi Gmail.",
  GMAIL_HET_QUYEN: "Hộp thư gửi đã hết quyền — Quản trị kết nối lại.",
  KHONG_CO_NGUOI_NHAN: "Không có người nhận.",
  KHONG_CO_CA_DA_SUA: "Không có ca nào đã sửa DT cần gửi DVBH.",
  QUA_NHIEU_CA: "Quá 2.000 ca một lần — tick bớt rồi gửi từng đợt.",
  GUI_DVBH_LOI: "Không gửi được sang DVBH — chưa ca nào được đánh dấu. Thử lại sau, hoặc dùng \"Xuất DS sửa (Excel)\" rồi \"Đánh dấu đã gửi DVBH (không qua API)\".",
  DVBH_CHUA_CO_CONG_SUA_DT: "DVBH chưa có cổng nhận DS sửa DT (DVBH trả 404) — chưa ca nào được đánh dấu. Tạm gửi bằng \"Xuất DS sửa (Excel)\" rồi \"Đánh dấu đã gửi DVBH (không qua API)\".",
  KHONG_CO_KTV: "Không có KTV này trong danh mục",
  KHONG_CO_DONG_HOP_LE: "File không có dòng nào hợp lệ — chưa ghi, chưa xoá gì", KHOAN_TRUNG: "KTV đã có khoản cùng loại trong kỳ",
  DVBH_TU_CHOI_KHOA: "DVBH từ chối khoá API (sai hoặc đã đổi khoá) — Quản trị kiểm khoá DVBH_MUA_LK_API_KEY. Chưa ca nào được đánh dấu; tạm dùng \"Xuất DS sửa (Excel)\".",
};
export const loiVN = (e: unknown) => {
  if (e instanceof ApiLoi) return (THONG_DIEP[e.ma] ?? e.ma) + (e.chiTiet ? ` (${String((e.chiTiet as any)?.chi_tiet ?? (e.chiTiet as any)?.ky ?? "")})` : "");
  return String((e as Error)?.message ?? e);
};

async function goi<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method, credentials: "include",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiLoi(res.status, (j as any)?.error ?? `HTTP_${res.status}`, j);
  return j as T;
}
export const api = {
  get: <T>(p: string) => goi<T>("GET", p),
  post: <T>(p: string, b?: unknown) => goi<T>("POST", p, b ?? {}),
  put: <T>(p: string, b?: unknown) => goi<T>("PUT", p, b ?? {}),
  del: <T>(p: string) => goi<T>("DELETE", p),
};

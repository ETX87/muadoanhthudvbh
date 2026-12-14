export class ApiLoi extends Error {
  constructor(public status: number, public ma: string, public chiTiet?: unknown) { super(ma); }
}

const THONG_DIEP: Record<string, string> = {
  KY_DA_KHOA: "Kỳ này đã khoá (kỳ kế tiếp đã chốt). Sai sót hãy điều chỉnh ở kỳ đang mở.",
  CAN_LY_DO_SUA_KY_DA_CHOT: "Kỳ này đã chốt: cần nhập lý do sửa (sẽ lưu nhật ký).",
  KY_TRUOC_CHUA_CHOT: "Kỳ trước chưa chốt và kỳ này chưa có số dư đầu kỳ nhập tay — chốt kỳ trước trước.",
  CHUA_DUOC_CAP_QUYEN: "Tài khoản chưa được cấp quyền Admin cho app này.",
  DONG_BO_LOI: "Không kéo được dữ liệu DVBH.",
  FILE_TRONG: "File không có dòng dữ liệu.",
  KHONG_DOC_DUOC_DONG_NAO: "Không đọc được dòng nào (thiếu Số chứng từ / Ngày hạch toán).",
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

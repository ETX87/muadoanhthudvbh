/** Phan quyen phia giao dien - ban sao coQuyen() o backend/src/middleware/session.ts (doi 1 ben phai doi ben kia). Server van chan khi thieu quyen. */
import { createContext, useContext } from "react";

export interface Me { email: string; ten: string | null; vai_tro: string | null; trang_thai_duyet: string; id_ktv?: string | null; khu_vuc_gs?: string | null }
export const VAI_TRO = ["Admin", "Nhap lieu", "Ke toan", "Xem", "GS", "KTV"] as const;
export const TEN_VAI_TRO: Record<string, string> = { Admin: "Quản trị", "Nhap lieu": "Nhập liệu", "Ke toan": "Kế toán", Xem: "Chỉ xem", GS: "Giám sát (GS)", KTV: "KTV / CTV / Trạm" };
/** GS / KTV chi vao Cong KTV (TDH-059) - may chu chan moi duong khac */
export const laCongKtv = (v: string | null | undefined) => v === "GS" || v === "KTV";
export const TEN_TRANG_THAI: Record<string, string> = { "Cho duyet": "Chờ duyệt", "Da duyet": "Đang dùng", Khoa: "Đã khoá" };
export type Quyen = "xem" | "nhap" | "quan_tri";
export function coQuyen(vaiTro: string | null | undefined, q: Quyen) {
  if (vaiTro === "Admin") return true;
  if (vaiTro === "Nhap lieu") return q !== "quan_tri";
  if (vaiTro === "Xem" || vaiTro === "Ke toan") return q === "xem";
  return false;
}
export const MeCtx = createContext<Me | null>(null);
export function useQuyen() {
  const me = useContext(MeCtx);
  // keToan: duoc sua tien ve + import MISA (ban sao KE_TOAN_GHI o backend)
  return { me, nhap: coQuyen(me?.vai_tro, "nhap"), quanTri: coQuyen(me?.vai_tro, "quan_tri"),
    suaTienVe: coQuyen(me?.vai_tro, "nhap") || me?.vai_tro === "Ke toan" };
}
/** Nhan vai tro cua nguoi dang dang nhap (dung cho o "vai tro" tren thanh viec) */
export function VaiTroToi() {
  const me = useContext(MeCtx);
  return <>{TEN_VAI_TRO[me?.vai_tro ?? ""] ?? me?.vai_tro ?? ""}</>;
}

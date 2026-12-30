import { useQuery } from "@tanstack/react-query";
import { api, loiVN } from "../api/client";
import { BangDemo, type CotBang } from "../gd/Bang";
import { useThanhTren } from "../gd/ThanhTren";
import { gioNk, nhanVaiTro } from "../components/LichSu";

/** LICH SU DANG NHAP (30/12/2026): moi lan dang nhap Google thanh cong = 1 dong. Chi Quan tri (may chu chan /tai-khoan/*). */
export interface LanDn { id: number; email: string; luc: string; ip: string | null; user_agent: string | null; ten: string | null; vai_tro: string | null; id_ktv: string | null }
export function tenMay(ua: string | null): string {
  if (!ua) return "—";
  const may = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : "Khác";
  const td = /Zalo/.test(ua) ? "Zalo" : /Edg\//.test(ua) ? "Edge" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Safari/.test(ua) ? "Safari" : "";
  return td ? `${may} · ${td}` : may;
}
const cotChung: CotBang<LanDn>[] = [
  { k: "luc", l: "Lúc đăng nhập", t: "date", m: "amt", r: (r) => gioNk(r.luc), x: (r) => r.luc },
  { k: "may", l: "Thiết bị", t: "set", m: "meta", v: (r) => tenMay(r.user_agent), r: (r) => <span title={r.user_agent ?? ""}>{tenMay(r.user_agent)}</span> },
  { k: "ip", l: "Địa chỉ mạng (IP)", t: "text", v: (r) => r.ip ?? "" },
];
const cotTk: CotBang<LanDn>[] = [
  { k: "email", l: "Email", t: "text", m: "title" }, { k: "ten", l: "Tên", t: "text", m: "sub", v: (r) => r.ten ?? "" },
  { k: "vai_tro", l: "Vai trò", t: "set", m: "badge", v: (r) => (r.vai_tro ? nhanVaiTro(r.vai_tro) : "Chưa cấp") },
];
/** Bang dang nhap; email = chi 1 tai khoan (dung trong ho so KTV / tam phan quyen) */
export function BangDangNhap({ email, lenTren = false }: { email?: string; lenTren?: boolean }) {
  const q = useQuery({ queryKey: ["dang-nhap", email ?? ""], queryFn: () => api.get<{ rows: LanDn[]; tong: number }>(`/tai-khoan/dang-nhap${email ? `?email=${encodeURIComponent(email)}` : ""}`) });
  const rows = q.data?.rows ?? [];
  return <>
    <BangDemo id={email ? "dang-nhap-1" : "dang-nhap"} lenTren={lenTren} noq={!lenTren} tieuDe="Lịch sử đăng nhập" dong={rows} khoa={(r) => r.id} soDongTrang={email ? [10, 20, 50] : [20, 50, 100, 200]}
      cot={email ? cotChung.map((c) => (c.k === "luc" ? { ...c, m: "title" as const } : c)) : [...cotTk, ...cotChung]} tenFile="lich-su-dang-nhap" trong={q.isLoading ? "Đang tải…" : q.isError ? loiVN(q.error) : "Chưa đăng nhập lần nào"} />
    {(q.data?.tong ?? 0) > rows.length && <p className="ghichu">Đang hiện {rows.length} lần mới nhất / {q.data!.tong} lần.</p>}
  </>;
}
export default function DangNhap() {
  useThanhTren({ tieuDe: "Lịch sử đăng nhập" }, []);
  return <div className="gd-p"><BangDangNhap lenTren />
    <p className="ghichu">Mỗi lần đăng nhập Google = 1 dòng. Người mở app thường xuyên được giữ đăng nhập, nên có thể đang dùng mà không có lần đăng nhập mới.</p></div>;
}

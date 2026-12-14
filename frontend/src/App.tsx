import { useQuery } from "@tanstack/react-query";
import { Route, Routes } from "react-router-dom";
import { api, ApiLoi } from "./api/client";
import { AppShell } from "./components/AppShell";
import TongHop from "./pages/TongHop";
import TheoTuan from "./pages/TheoTuan";
import CaDvbh from "./pages/CaDvbh";
import TienVe from "./pages/TienVe";
import NhapLieu from "./pages/NhapLieu";
import DanhMuc from "./pages/DanhMuc";
import { ChotKy, NhatKy } from "./pages/ChotKy";

interface Me { email: string; ten: string | null; vai_tro: string | null; trang_thai_duyet: string }

export default function App() {
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<{ user: Me }>("/auth/me"), retry: false });
  if (me.isLoading) return <div className="dang-nhap"><div className="the">Đang tải…</div></div>;
  if (me.error instanceof ApiLoi && me.error.status === 401 || !me.data) {
    return (
      <div className="dang-nhap"><div className="the">
        <img src="/icon-192.png" alt="" width={64} height={64} style={{ borderRadius: 16 }} />
        <h2 style={{ margin: "12px 0 4px" }}>Mua doanh thu DVBH</h2>
        <div style={{ color: "#6e6e73" }}>Tiền mua linh kiện theo doanh thu DVBH — chỉ dành cho Admin</div>
        <a href="/api/auth/login">Đăng nhập bằng Google</a>
      </div></div>
    );
  }
  const u = me.data.user;
  if (u.vai_tro !== "Admin" || u.trang_thai_duyet !== "Da duyet") {
    return <div className="dang-nhap"><div className="the"><h3>Chưa được cấp quyền</h3><div style={{ color: "#6e6e73" }}>{u.email} chưa là Admin của app này. Liên hệ quản trị hệ thống.</div>
      <a href="#" onClick={(e) => { e.preventDefault(); api.post("/auth/logout").then(() => location.reload()); }}>Đăng xuất</a></div></div>;
  }
  return (
    <AppShell me={u}>
      <Routes>
        <Route path="/" element={<TongHop />} />
        <Route path="/theo-tuan" element={<TheoTuan />} />
        <Route path="/ca" element={<CaDvbh />} />
        <Route path="/tien-ve" element={<TienVe />} />
        <Route path="/nhap" element={<NhapLieu />} />
        <Route path="/chot-ky" element={<ChotKy />} />
        <Route path="/nhat-ky" element={<NhatKy />} />
        <Route path="/danh-muc" element={<DanhMuc />} />
        <Route path="/danh-muc/:bang" element={<DanhMuc />} />
        <Route path="*" element={<TongHop />} />
      </Routes>
    </AppShell>
  );
}

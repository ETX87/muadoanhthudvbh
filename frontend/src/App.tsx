import { useQuery } from "@tanstack/react-query";
import { Navigate, Route, Routes } from "react-router-dom";
import { api, ApiLoi } from "./api/client";
import { AppShell } from "./components/AppShell";
import TongHop from "./pages/TongHop";
import TheoTuan from "./pages/TheoTuan";
import CaDvbh from "./pages/CaDvbh";
import KhoanTay from "./pages/KhoanTay";
import TienVe from "./pages/TienVe";
import CaVanDe from "./pages/CaVanDe";
import NhapLieu from "./pages/NhapLieu";
import DanhMuc from "./pages/DanhMuc";
import { ChotKy } from "./pages/ChotKy";
import { NhatKy } from "./pages/NhatKy";
import TaiKhoan from "./pages/TaiKhoan";
import DangNhap from "./pages/DangNhap";
import HoSoKtv from "./pages/HoSoKtv";
import CaHoaDon from "./pages/CaHoaDon";
import NhacNho from "./pages/NhacNho";
import GuiMail from "./pages/GuiMail";
import PhanHoiKtv from "./pages/PhanHoiKtv";
import DotDuyet from "./pages/DotDuyet";
import { CaCuaToi, CanhPhamVi, CuaToi, PhanAnhCuaToi, PhieuThuCuaToi } from "./pages/CongKtv";
import { MeCtx, VAI_TRO, TEN_TRANG_THAI, TEN_VAI_TRO, laCongKtv, useQuyen } from "./lib/quyen";

import type { Me } from "./lib/quyen";

export default function App() {
  const me = useQuery({ queryKey: ["me"], queryFn: () => api.get<{ user: Me }>("/auth/me"), retry: false });
  if (me.isLoading) return <div className="dang-nhap"><div className="the">Đang tải…</div></div>;
  if (me.error instanceof ApiLoi && me.error.status === 401 || !me.data) {
    return (
      <div className="dang-nhap"><div className="the">
        <img src="/icon-192.png" alt="" width={64} height={64} style={{ borderRadius: 16 }} />
        <h2 style={{ margin: "12px 0 4px" }}>Mua doanh thu DVBH</h2>
        <div style={{ color: "#6e6e73" }}>Tiền mua linh kiện theo doanh thu DVBH</div>
        <a href={`/api/auth/login${location.pathname === "/" && !location.search ? "" : `?ve=${encodeURIComponent(location.pathname + location.search)}`}`}>Đăng nhập bằng Google</a>
      </div></div>
    );
  }
  const u = me.data.user;
  if (u.trang_thai_duyet !== "Da duyet" || !VAI_TRO.includes(u.vai_tro as any)) {
    return <div className="dang-nhap"><div className="the"><h3>{u.trang_thai_duyet === "Khoa" ? "Tài khoản đã bị khoá" : "Đang chờ Quản trị duyệt"}</h3>
      <div style={{ color: "#6e6e73" }}>{u.email} — {TEN_TRANG_THAI[u.trang_thai_duyet] ?? u.trang_thai_duyet}. {location.pathname.startsWith("/toi") ? "Gmail này chưa khớp danh bạ KTV bên app Linh kiện. Hãy đăng nhập đúng Gmail nhận được mail, hoặc nhờ văn phòng gán mã KTV." : "Báo Quản trị app vào Tài khoản › Quản lý tài khoản để cấp vai trò."}</div>
      <a href="#" onClick={(e) => { e.preventDefault(); api.post("/auth/logout").then(() => location.reload()); }}>{location.pathname.startsWith("/toi") ? "Đổi tài khoản Google" : "Đăng xuất"}</a></div></div>;
  }
  if (laCongKtv(u.vai_tro)) {
    // Cong KTV / GS (TDH-059): menu + man rieng; may chu chan moi man van phong voi vai tro nay
    return (
      <MeCtx.Provider value={u}><AppShell me={u}><CanhPhamVi>
        <Routes>
          <Route path="/toi" element={<CuaToi />} />
          <Route path="/toi/ca" element={<CaCuaToi />} />
          <Route path="/toi/phieu-thu" element={<PhieuThuCuaToi />} />
          <Route path="/toi/phan-anh" element={<PhanAnhCuaToi />} />
          <Route path="*" element={<Navigate to="/toi" replace />} />
        </Routes>
      </CanhPhamVi></AppShell></MeCtx.Provider>
    );
  }
  return (
    <MeCtx.Provider value={u}><AppShell me={u}>
      <Routes>
        <Route path="/" element={<TongHop />} />
        <Route path="/theo-tuan" element={<TheoTuan />} />
        <Route path="/ca" element={<CaDvbh />} />
        <Route path="/tien-ve" element={<TienVe />} />
        <Route path="/ca-hoa-don" element={<CaHoaDon />} />
        <Route path="/khoan-tay" element={<KhoanTay />} />
        <Route path="/ca-van-de" element={<CaVanDe />} />
        <Route path="/nhap" element={<NhapLieu />} />
        <Route path="/chot-ky" element={<ChotKy />} />
        <Route path="/nhat-ky" element={<NhatKy />} />
        <Route path="/gui-mail/:nhanh?" element={<GuiMail />} />
        <Route path="/phan-hoi" element={<PhanHoiKtv />} />
        <Route path="/dot-duyet" element={<DotDuyet />} />
        <Route path="/danh-muc" element={<DanhMuc />} />
        <Route path="/danh-muc/:bang" element={<DanhMuc />} />
        <Route path="/nhac-nho" element={<NhacNho />} />
        <Route path="/tai-khoan" element={<ChiQuanTri><TaiKhoan /></ChiQuanTri>} />
        <Route path="/dang-nhap" element={<ChiQuanTri><DangNhap /></ChiQuanTri>} />
        <Route path="/ho-so" element={<HoSoKtv />} />
        <Route path="*" element={<TongHop />} />
      </Routes>
    </AppShell></MeCtx.Provider>
  );
}

function ChiQuanTri({ children }: { children: JSX.Element }) {
  return useQuyen().quanTri ? children : <div className="gd-p"><div className="empty">Chỉ Quản trị xem được màn này.</div></div>;
}

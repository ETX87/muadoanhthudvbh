import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useIsFetching, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { I } from "../lib/icons";
import { KhungCtx, TamTruot, type CauHinhTren } from "../gd/ThanhTren";
import { APP_VERSION } from "../version";
import { ChonKy, useKy } from "../lib/ky";
import { coQuyen, laCongKtv, TEN_VAI_TRO, type Me, type Quyen } from "../lib/quyen";
import { useNhacNho } from "../pages/NhacNho";

/** Menu 2 cap: cot 1 = nhom (icon), cot 2 = muc con. Giu ?ky=&den= khi chuyen man. */
interface MucCon { to: string; label: string; icon: keyof typeof I; nhom?: string; quyen?: Quyen; /** Ke toan cung thay (TDH-059: import MISA) */ keToan?: boolean; dem?: "nhac" | "duyet" | "mail_loi" | "phan_hoi" | "eo"; /** menu nhanh (cap 3), hien thut vao duoi muc cha */ nhanh?: MucCon[] }
interface MucGoc { to: string; label: string; icon: keyof typeof I; con: MucCon[] }
export const NAV: MucGoc[] = [
  { to: "/", label: "Số liệu", icon: "trend", con: [
    { to: "/nhac-nho", label: "Nhắc nhở", icon: "bell", dem: "nhac" },
    { to: "/", label: "Tổng hợp KTV", icon: "users" },
    { to: "/theo-tuan", label: "Theo tuần", icon: "calendar" },
    { to: "/ca", label: "Ca DVBH", icon: "list" },
    { to: "/ca-van-de", label: "Ca DT có vấn đề", icon: "filter" },
    { to: "/dot-duyet", label: "Duyệt EO doanh thu", icon: "clipboard", dem: "eo" },   // phan 13: chi theo doi, khong chan so
    { to: "/tien-ve", label: "Tiền về", icon: "file" },
  ] },
  { to: "/nhap", label: "Nhập liệu", icon: "upload", con: [
    { to: "/nhap", label: "Đồng bộ & Import", icon: "upload", quyen: "nhap", keToan: true },
    { to: "/khoan-tay", label: "Trừ lương & khoản tay", icon: "clipboard" },
    { to: "/ca-hoa-don", label: "Ca xuất hoá đơn", icon: "file" },
    { to: "/chot-ky", label: "Chốt kỳ", icon: "check" },
    // 28/12/2026 (chu he thong "cac tab top chuyen thanh menu nhanh thay vi day len top"): 4 tab cua man Gui mail = 4 nhanh
    { to: "/gui-mail", label: "Gửi mail nhân viên", icon: "send", nhanh: [
      { to: "/gui-mail/nhac-dat-hang", label: "Nhắc đặt hàng", icon: "bell" },
      { to: "/gui-mail/bao-cao-ky", label: "Báo cáo kỳ", icon: "file" },
      { to: "/gui-mail/bao-cao-gui", label: "Báo cáo gửi", icon: "check" },
      { to: "/gui-mail/hang-doi", label: "Hàng đợi", icon: "clock", dem: "mail_loi" },
    ] },
    { to: "/nhat-ky", label: "Nhật ký", icon: "clock" },
  ] },
  { to: "/danh-muc", label: "Danh mục", icon: "gear", con: [
    { to: "/danh-muc", label: "KTV / CTV / Trạm", icon: "user", nhom: "Danh mục" },
    { to: "/danh-muc/ma-ke-toan", label: "Mã kế toán", icon: "tag" },
    { to: "/danh-muc/cong-ty-nop-thay", label: "Công ty nộp thay", icon: "clipboard" },
    { to: "/danh-muc/vung-khong-can-mua", label: "Vùng không cần mua", icon: "filter" },
    { to: "/danh-muc/cau-hinh", label: "Tỷ lệ & cấu hình", icon: "gear" },
  ] },
  // Phan hoi KTV (TDH-059 phan 9): phan anh cua KTV / GS gui tu cong KTV — so do = moi + qua han
  { to: "/phan-hoi", label: "Phản hồi KTV", icon: "send", con: [
    { to: "/phan-hoi", label: "Phản hồi KTV", icon: "send", dem: "phan_hoi" },
  ] },
  // Quan ly tai khoan (30/12/2026): ai vao duoc app, dang nhap gan nhat, ho so tung KTV (/ho-so) - chi Quan tri thay
  { to: "/tai-khoan", label: "Tài khoản", icon: "shield", con: [
    { to: "/tai-khoan", label: "Quản lý tài khoản", icon: "users", quyen: "quan_tri", dem: "duyet" },
    { to: "/dang-nhap", label: "Lịch sử đăng nhập", icon: "clock", quyen: "quan_tri" },
  ] },
];

/** Menu cong KTV / GS (TDH-059): chi 1 nhom - may chu chan moi man van phong voi vai tro nay */
export const NAV_KTV: MucGoc[] = [
  { to: "/toi", label: "Cổng KTV", icon: "user", con: [
    { to: "/toi", label: "Của tôi", icon: "trend" },
    { to: "/toi/ca", label: "Ca", icon: "list" },
    { to: "/toi/phieu-thu", label: "Phiếu thu", icon: "file" },
    { to: "/toi/phan-anh", label: "Phản ánh", icon: "send" },
  ] },
];

/** muc + cac nhanh cua no, theo thu tu hien */
const trai = (con: MucCon[]) => con.flatMap((c) => [c, ...(c.nhanh ?? [])]);
const chuDau = (n: string) => n.split(/[ .@]/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();

export function AppShell({ me, children }: { me: Me; children: ReactNode }) {
  const [tren, setTren] = useState<CauHinhTren | null>(null);
  const [q, setQ] = useState("");
  const [soDock, setSoDock] = useState(0);
  const datDock = useCallback((d: number) => setSoDock((x) => x + d), []);
  const [toastTxt, setToastTxt] = useState<string | null>(null);
  const toastT = useRef<number>();
  const toast = useCallback((s: string) => { setToastTxt(s); clearTimeout(toastT.current); toastT.current = window.setTimeout(() => setToastTxt(null), 2600); }, []);
  const [tam, setTam] = useState<null | "taikhoan" | "luoi" | "giaithich">(null);
  const [c2An, setC2An] = useState(() => localStorage.getItem("c2-an") === "1");
  const [tnMo, setTnMo] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  const { ky, den } = useKy();
  useEffect(() => { setTam(null); }, [loc.pathname]);
  const qs = ky ? `?ky=${ky}${den ? `&den=${den}` : ""}` : "";
  const ctx = useMemo(() => ({ datTren: setTren, q, datQ: setQ, datDock, toast }), [q, datDock, toast]);

  const congKtv = laCongKtv(me.vai_tro);
  const hien = (c: MucCon) => !c.quyen || coQuyen(me.vai_tro, c.quyen) || (!!c.keToan && me.vai_tro === "Ke toan");
  const MENU = (congKtv ? NAV_KTV : NAV).filter((n) => n.con.some(hien));   // nhom khong con muc nao duoc xem thi an han
  // ho so KTV khong co tren menu: to dam muc da mo no ra (Quan tri: Quan ly tai khoan; vai khac: Tong hop KTV)
  const conOn = (to: string) => (loc.pathname === "/ho-so" ? (coQuyen(me.vai_tro, "quan_tri") ? "/tai-khoan" : "/") : loc.pathname) === to;
  const goc = MENU.find((n) => trai(n.con).some((c) => conOn(c.to))) ?? MENU[0];
  const mucDang = trai(goc.con).find((c) => conOn(c.to));
  const tieuDe = tren?.tieuDe ?? mucDang?.label ?? "Mua doanh thu DVBH";
  const ten = me.ten ?? me.email;
  const nn = useNhacNho(!congKtv);
  const soNhac = (nn.data?.viec ?? []).filter((v) => v.muc_do !== "thap").length;
  // so mail loi: doc lai du lieu man Gui mail da tai (enabled: false = khong goi them API)
  const hd = useQuery({ queryKey: ["mail-hang-doi", ky], queryFn: () => api.get<{ rows: { trang_thai: string }[] }>(`/mail?ky=${ky}`), enabled: false });
  const mailLoi = (hd.data?.rows ?? []).filter((x) => x.trang_thai === "loi").length;
  const ph = useQuery({ queryKey: ["phan-hoi-dem"], queryFn: () => api.get<{ moi: number; qua_han: number }>("/phan-hoi/dem"), enabled: !congKtv, staleTime: 60_000 });
  const eo = useQuery({ queryKey: ["eo-dem"], queryFn: () => api.get<{ chua_gui: number; khong_duyet: number }>("/dot-duyet/dem"), enabled: !congKtv, staleTime: 60_000 });
  const demMuc = (c: MucCon) => (c.dem === "eo" ? (eo.data?.chua_gui ?? 0) + (eo.data?.khong_duyet ?? 0) : c.dem === "phan_hoi" ? (ph.data?.moi ?? 0) + (ph.data?.qua_han ?? 0) : c.dem === "mail_loi" ? mailLoi : c.dem === "nhac" ? soNhac : c.dem === "duyet" ? nn.data?.cho_duyet ?? 0 : 0);

  const tim = useQuery({ queryKey: ["tim-nhanh", q], queryFn: () => api.get<{ nhom: { l: string; ds: any[] }[] }>(`/tim-nhanh?q=${encodeURIComponent(q.trim())}`),
    enabled: !congKtv && tnMo && q.trim().length >= 2, staleTime: 30_000 });
  const moKq = (l: string, x: any) => {
    setTnMo(false);
    if (l === "KTV" || l === "Mã kế toán") { setQ(""); nav(`/${qs}${qs ? "&" : "?"}ktv=${encodeURIComponent(x.id_ktv)}`); }
    else if (l === "Ca DVBH") { setQ(x.id); nav(`/ca?ky=${x.ky}`); }
    else if (l === "Phiếu thu") { setQ(x.so_ct); nav(`/tien-ve?ky=${x.ky}`); }
  };

  return (
    <KhungCtx.Provider value={ctx}>
      <div className="gd" id="gd-goc">
        <div className={`app${c2An ? " c2off" : ""}`}>
          <div className="mbar">
            <img className="logo" src="/icon-192.png" alt="Mua doanh thu DVBH" onClick={() => nav(`/${qs}`)} />
            <b>{goc.label}</b>
            <button className="ib" aria-label="Chuyển mục" onClick={() => setTam("luoi")}>
              <svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></svg>
            </button>
            <span className="av" role="button" onClick={() => setTam("taikhoan")}>{chuDau(ten)}</span>
          </div>

          <nav className="nav" aria-label="Menu chính">
            <img className="logo" src="/icon-192.png" alt="Mua doanh thu DVBH" title="Mua doanh thu DVBH" style={{ cursor: "pointer" }} onClick={() => nav(`/${qs}`)} />
            {MENU.map((n) => { const Icon = I[n.icon]; const v = n.con.filter(hien).reduce((s, c) => s + demMuc(c), 0); return (
              <Link key={n.to} to={n.to + qs} className={n === goc ? "on" : ""} title={n.label}><Icon />{n.label}{v > 0 && <span className="bd">{v > 99 ? "99+" : v}</span>}</Link>); })}
            <div className="sp" />
            <a role="button" title={ten} onClick={() => setTam("taikhoan")}><span className="av">{chuDau(ten)}</span>{ten.split(/[ @]/)[0]}</a>
          </nav>

          <aside className="side gd-p" aria-label={`Menu ${goc.label}`}>
            <div className="shd"><b>{goc.label}</b><button className="icb c2t" onClick={() => setC2An((v) => { localStorage.setItem("c2-an", v ? "0" : "1"); return !v; })} title="Thu gọn cột">«</button></div>
            {goc.con.filter(hien).flatMap((m) => [{ c: m, nhanh: false }, ...(m.nhanh ?? []).filter(hien).map((c) => ({ c, nhanh: true }))]).map(({ c, nhanh }) => { const CI = I[c.icon]; const n = demMuc(c); return (
              <Link key={c.to} to={c.to + qs} className={`it${nhanh ? " nhanh" : c.nhanh ? " cha" : ""}${conOn(c.to) ? " on" : ""}`}><CI /><span className="l">{c.label}</span>{n > 0 && <span className="n red">{n}</span>}</Link>); })}
          </aside>

          <main className={`main${soDock > 0 ? "" : " nodock"}`}>
            <header className="top gd-p">
              {c2An && <button className="icb c2t" onClick={() => { localStorage.setItem("c2-an", "0"); setC2An(false); }} title="Mở cột menu">»</button>}
              {tren?.back && <button className="icb" onClick={tren.back} aria-label="Quay lại">‹</button>}
              <div className="ttl" title={tieuDe}>{tieuDe}{tren?.phu && <small>{tren.phu}</small>}</div>
              {!["/nhat-ky", "/dot-duyet", "/tai-khoan", "/dang-nhap", "/ca-hoa-don"].includes(loc.pathname) && <ChonKy anNgay={loc.pathname.startsWith("/gui-mail") || loc.pathname === "/ho-so" || loc.pathname === "/khoan-tay"} />}
              {tren?.truoc}
              {tren?.tabs && (
                <div className="tabs">{tren.tabs.map((t) => (
                  <button key={t.k} className={tren.tab === t.k ? "on" : ""} onClick={() => tren.onTab?.(t.k)}>{t.l}{t.c != null && t.c !== "" && <span className={`c${t.red ? " red" : ""}`}>{t.c}</span>}</button>))}
                </div>)}
              <div className="sp" />
              {tren?.sau}
              <div className="tb-tren" id="tb-tren" />
              <NutTaiLai />
              <button className="rl gt" title="Cách tính" onClick={() => setTam("giaithich")}>? Cách tính</button>
              <label className="srch" style={{ position: "relative" }}><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
                <input placeholder={congKtv ? "Tìm mã ca / số CT…" : "Tìm KTV / mã KT / mã ca / số CT…"} value={q} onChange={(e) => { setQ(e.target.value); setTnMo(true); }}
                  onFocus={() => setTnMo(true)} onBlur={() => setTimeout(() => setTnMo(false), 200)} onKeyDown={(e) => { if (e.key === "Escape") setTnMo(false); }} />
                {tnMo && q.trim().length >= 2 && tim.data && (
                  <div className="pop" style={{ position: "absolute", top: 38, right: 0, width: 360, maxHeight: 420, overflow: "auto", zIndex: 80, background: "#fff", borderRadius: 14, boxShadow: "var(--shadow-lg)", padding: 8 }}>
                    {tim.data.nhom.filter((n) => n.ds.length).map((n) => (
                      <div key={n.l}><div className="muted" style={{ fontSize: 11, fontWeight: 650, padding: "6px 8px", textTransform: "uppercase" }}>{n.l}</div>
                        {n.ds.map((x, i) => (
                          <div key={i} role="button" onMouseDown={() => moKq(n.l, x)} style={{ padding: "6px 8px", borderRadius: 8, cursor: "pointer", fontSize: 13 }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--brand-soft)")} onMouseLeave={(e) => (e.currentTarget.style.background = "")}>
                            {n.l === "KTV" ? <><b>{x.id_ktv}</b> · {x.ten ?? ""} <span className="muted">{x.nhom ?? ""}</span></>
                              : n.l === "Mã kế toán" ? <><b>{x.ma_kt}</b> → {x.id_ktv} <span className="muted">{x.ten_ke_toan ?? ""}</span></>
                              : n.l === "Ca DVBH" ? <><b>{x.id}</b> · {x.id_ktv} <span className="muted">kỳ {x.ky}</span></>
                              : <><b>{x.so_ct}</b> · {x.ten_nv ?? ""} <span className="muted">{Number(x.so_tien).toLocaleString("vi-VN")}</span></>}
                          </div>))}
                      </div>))}
                    {!tim.data.nhom.some((n) => n.ds.length) && <div className="muted" style={{ padding: 8 }}>Không thấy kết quả — chữ đang gõ vẫn lọc bảng của màn này.</div>}
                  </div>)}
              </label>
            </header>
            <div className="scroll">{children}</div>
          </main>
        </div>

        {tam === "luoi" && <>
          <div className="scrim open" onClick={() => setTam(null)} />
          <div className="sheet open" role="dialog" aria-label="Chuyển mục"><div className="grab" /><h5>Chuyển mục</h5>
            <div className="mgrid">{MENU.flatMap((n) => trai(n.con)).filter((c) => !c.nhanh && hien(c)).map((c) => { const CI = I[c.icon]; return (
              <Link key={c.to} to={c.to + qs} className={conOn(c.to) ? "on" : ""}><span className="ic"><CI /></span>{c.label}</Link>); })}</div>
          </div>
        </>}
        {tam === "taikhoan" && (
          <TamTruot tieuDe="Tài khoản" onClose={() => setTam(null)} nutOk="Đăng xuất" okCls="warn" onOk={() => api.post("/auth/logout").then(() => (location.href = "/"))}>
            <b style={{ fontSize: 16 }}>{ten}</b><div className="muted">{me.email} · {TEN_VAI_TRO[me.vai_tro ?? ""] ?? me.vai_tro}</div>
            <div className="muted" style={{ marginTop: 14, fontSize: 12.5 }}>Phiên bản v{APP_VERSION}</div>
          </TamTruot>
        )}
        {tam === "giaithich" && <GiaiThich onClose={() => setTam(null)} />}
        <div className={`toast${toastTxt ? " show" : ""}`}>{toastTxt}</div>
      </div>
    </KhungCtx.Provider>
  );
}

function NutTaiLai() {
  const qc = useQueryClient();
  const dang = useIsFetching();
  return <button className="rl" onClick={() => qc.refetchQueries({ type: "active" })} title="Tải lại dữ liệu">↻ {dang ? "Đang tải…" : new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</button>;
}

function GiaiThich({ onClose }: { onClose: () => void }) {
  return (
    <TamTruot tieuDe="Cách tính tiền mua linh kiện" onClose={onClose} rong={640}>
      <div className="ghichu">
        <p><b>Kỳ N</b>: doanh thu = ca DVBH hoàn thành 26/(N-1) → 25/N. Tiền đã mua = phiếu thu ngày hạch toán 1/N → cuối tháng N.</p>
        <p><b>Tiền phải mua mỗi ca</b> = 55,5% × DT linh kiện, trừ khi ca: B2B (trừ khi Admin bật "Vẫn cần mua"), thuộc HN / HCM / Bình Dương / Đồng Nai,
          thuộc vùng không cần mua, hoặc có xuất hoá đơn.</p>
        <p><b>Đã mua</b> = phiếu thu "Mua linh kiện" (Mã NV = Mã đối tượng, hoặc tên trùng, hoặc công ty nộp thay) của KTV thuộc nhóm Tỉnh MN / Tỉnh MB / BH HCM / BH HN / CTV 24h
          + tiền cắt mã.</p>
        <p><b>Nợ chốt kỳ</b> = Tổng cần mua (ca + điều chỉnh) + Còn thiếu kỳ trước − Đã mua − Tiền trừ lương. Số âm = mua dư, cộng dồn sang kỳ sau.</p>
        <p><b>Cần đặt hàng</b> = Nợ chốt kỳ nếu &gt; 0 và KTV đang hoạt động.</p>
        <p><b>Chọn ngày</b> trên thanh trên = chốt số đến hết ngày đó (thường: thứ 6 xem đến hết thứ 5). Kỳ đã chốt chỉ sửa được khi kỳ sau chưa chốt, bắt buộc lý do, lưu nhật ký.</p>
      </div>
    </TamTruot>
  );
}

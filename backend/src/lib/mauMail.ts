/**
 * MAU MAIL gui KTV / CTV / Tram (2026-12-20, chu he thong: "them tinh nang gui mail cho nhan vien (tham khao app tinh luong)"; chon 2 loai):
 *  - bao_cao_ky    : sau CHOT ky - du dau ky, can mua ky, da mua, tru luong, no chot, can dat hang + bang ca tinh tien + phieu thu da mua.
 *  - nhac_dat_hang : giua ky (ky dang mo) - so tam tinh den nay, chi nguoi con thieu can dat.
 * Khung HTML inline style chep tu app tinh luong (lib/mauMail.ts) - doc tot tren dien thoai / Gmail; moi gia tri qua esc().
 */
import { kyCong } from "./ky";
import type { CaTinh, DongKtv, KhoanKhac, TienVeTinh } from "./tinh";
import type { TepKem } from "./mailDinhKem";

export const LOAI_MAIL: Record<string, string> = { bao_cao_ky: "Báo cáo kỳ (sau chốt)", nhac_dat_hang: "Nhắc cần đặt hàng (giữa kỳ)", thu: "Mail thử" };
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const tien = (n: unknown) => `${Math.round(Number(n || 0)).toLocaleString("vi-VN")} đ`;
const thang = (ky: string) => `${ky.slice(4)}/${ky.slice(0, 4)}`;
const ngay = (s: string | null | undefined) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : "");
const MAU = "#0071e3";

function khung(tieuDe: string, chao: string, bang: [string, string, boolean?][], cuoi: string, them = "", link?: string, nutLink = "Mở app đặt linh kiện", riengKtv?: string) {
  const dong = bang.map(([a, b, dam]) =>
    `<tr><td style="padding:7px 0;color:#515154;border-bottom:1px solid #f0f0f3">${esc(a)}</td>` +
    `<td style="padding:7px 0;text-align:right;border-bottom:1px solid #f0f0f3;${dam ? "font-weight:700;color:#1d1d1f;font-size:16px" : "color:#1d1d1f"}">${esc(b)}</td></tr>`).join("");
  return `<!doctype html><html><body style="margin:0;background:#f5f5f7;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif">
<div style="max-width:600px;margin:0 auto;padding:20px 14px">
<div style="background:#fff;border-radius:18px;padding:20px 20px 12px;box-shadow:0 6px 20px rgba(0,0,0,.06)">
<div style="font-size:12px;font-weight:600;letter-spacing:.06em;color:${MAU};text-transform:uppercase">Trung tâm Bảo hành 3T</div>
<h2 style="margin:6px 0 10px;font-size:20px;color:#1d1d1f">${esc(tieuDe)}</h2>
<p style="margin:0 0 12px;color:#3a3a3c;font-size:14px;line-height:1.5">${chao}</p>
<table style="width:100%;border-collapse:collapse;font-size:14px">${dong}</table>
${riengKtv ? `<p style="margin:16px 0 4px;text-align:center"><a href="${esc(riengKtv)}" style="display:inline-block;background:${MAU};color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:11px 22px;border-radius:999px">Xem chi tiết &amp; phản ánh</a></p><p style="margin:4px 0 10px;text-align:center;color:#6e6e73;font-size:12.5px;line-height:1.5">Có sai sót? Bấm nút để xem và phản ánh trên app, đăng nhập bằng chính Gmail nhận thư này.</p>` : ""}${link && /^https:\/\//.test(link) ? `<p style="margin:${riengKtv ? "6px" : "16px"} 0 4px;text-align:center"><a href="${esc(link)}" style="display:inline-block;background:${riengKtv ? "#e8f1fc" : MAU};color:${riengKtv ? MAU : "#fff"};text-decoration:none;font-weight:600;font-size:15px;padding:11px 22px;border-radius:999px">${esc(nutLink)}</a></p>` : ""}${them}<p style="margin:14px 0 6px;color:#3a3a3c;font-size:13.5px;line-height:1.55">${cuoi}</p>
</div>
<p style="text-align:center;color:#86868b;font-size:11.5px;margin:12px 0 0">Mail gửi tự động từ App Mua doanh thu DVBH. ${riengKtv ? "Thư trả lời vào mail này không có người đọc — vui lòng phản ánh trên app." : "Thắc mắc vui lòng trả lời trực tiếp mail này."}</p>
</div></body></html>`;
}

/** Bang nho (ca / phieu thu) - toi da `toiDa` dong, con lai ghi "+ N dong" */
function bangNho(tieu: string, cot: string[], dong: string[][], toiDa = 60, canPhai: number[] = [], coTep = false) {
  if (!dong.length) return "";
  const th = cot.map((c, i) => `<th style="padding:6px 4px;text-align:${canPhai.includes(i) ? "right" : "left"};font-weight:600;color:#6e6e73;font-size:12px;border-bottom:1px solid #e5e5ea">${esc(c)}</th>`).join("");
  const td = dong.slice(0, toiDa).map((r) => `<tr>${r.map((v, i) => `<td style="padding:5px 4px;text-align:${canPhai.includes(i) ? "right" : "left"};border-bottom:1px solid #f2f2f5;font-size:12.5px;color:#1d1d1f">${esc(v)}</td>`).join("")}</tr>`).join("");
  const them = dong.length > toiDa ? `<p style="margin:4px 0 0;color:#86868b;font-size:12px">+ ${dong.length - toiDa} dòng nữa${coTep ? " — xem đầy đủ trong file Excel đính kèm" : ""}.</p>` : "";
  return `<h3 style="margin:18px 0 6px;font-size:15px;color:#1d1d1f">${esc(tieu)}</h3><table style="width:100%;border-collapse:collapse">${`<tr>${th}</tr>`}${td}</table>${them}`;
}

export interface NguoiMail {
  id_ktv: string; ten: string | null; email: string;
  dong: Pick<DongKtv, "du_kt" | "so_ca" | "dt_lk" | "can_mua_ca" | "dieu_chinh" | "tong_can_mua" | "tien_ve" | "cat_ma" | "da_mua" | "tru_luong" | "no_chot" | "can_dat">;
  ca: CaTinh[]; tien_ve: TienVeTinh[]; khoan: KhoanKhac[];
  /** file Excel kem mail (ke ca loai khong phat sinh, so_dong = 0) - khong co = gui khong kem */
  tep?: TepKem[];
}
export interface ThongTinGui { ky: string; khoang_dt: [string, string]; khoang_tv: [string, string]; link?: string;
  /** dia chi app nay - de dung duong dan rieng cua tung KTV (phan 14) */ app?: string;
  /** ngay moi nhat THAT SU co du lieu trong ky (ca CRM hoan thanh / phieu thu hach toan) - khong lay "hom nay": sau ngay 25 van con tien ve den cuoi thang */
  ca_den?: string | null; tv_den?: string | null }
/** Quy tac khoang ngay cua ky - ghi ro trong moi mail (chu he thong 2026-12-26: "can viet ro de khong hieu lam") */
const quyTacKy = (g: ThongTinGui) => `<b>Kỳ ${thang(g.ky)} tính như sau:</b><br>• Ca CRM: hoàn thành từ <b>${ngay(g.khoang_dt[0])}</b> đến hết <b>${ngay(g.khoang_dt[1])}</b>.` +
  `<br>• Tiền mua linh kiện: tiền về từ <b>${ngay(g.khoang_tv[0])}</b> đến hết <b>${ngay(g.khoang_tv[1])}</b> (theo ngày kế toán ghi nhận).`;

/** ten DVBH dang "(id) Ten" -> bo phan "(id) " de khong lap ID */
const tenGon = (n: NguoiMail) => (n.ten ?? "").replace(/^\([^)]*\)\s*/, "").trim() || n.id_ktv;
const chao = (n: NguoiMail) => `Chào <b>${esc(tenGon(n))}</b> (${esc(n.id_ktv)}),`;
const bangCa = (n: NguoiMail) => bangNho("Ca DVBH tính tiền linh kiện", ["Mã ca", "Hoàn thành", "DT linh kiện", "Phải mua"],
  n.ca.filter((c) => c.can_mua > 0).sort((a, b) => a.hoan_thanh.localeCompare(b.hoan_thanh)).map((c) => [c.id, ngay(c.hoan_thanh), tien(c.dt_lk), tien(c.can_mua)]), 60, [2, 3], !!n.tep);
const bangTv = (n: NguoiMail) => bangNho("Phiếu thu đã ghi nhận mua linh kiện", ["Ngày", "Số CT", "Số tiền"],
  n.tien_ve.filter((t) => t.loai === "mua").sort((a, b) => a.ngay_ht.localeCompare(b.ngay_ht)).map((t) => [ngay(t.ngay_ht), t.so_ct, tien(t.tinh)]), 40, [2], !!n.tep);
/** Khoi "File dinh kem" trong mail: ten file + so dong, loai khong co du lieu ghi ro "khong phat sinh" */
const khoiTep = (n: NguoiMail) => (!n.tep ? "" : `<div style="margin:16px 0 4px;padding:12px 14px;background:#f5f5f7;border-radius:12px;font-size:13px;line-height:1.7;color:#3a3a3c"><b style="color:#1d1d1f">File Excel đính kèm</b>${n.tep.map((t) =>
  `<br>• ${esc(t.nhan)}: ${t.so_dong ? `<b>${t.so_dong} dòng</b> (${esc(t.ten_file)})` : "không phát sinh"}`).join("")}</div>`);

/** 2 dong ket cua mail (chu he thong 28/12/2026: khong ghi "mua du" -> tach "Con thieu can dat hang" va "Tien luy ke sang thang", so am giu dau tru) */
const dongKet = (g: ThongTinGui, d: NguoiMail["dong"]): [string, string, boolean?][] => [
  ["Còn thiếu cần đặt hàng", tien(d.can_dat), true],
  [`Tiền lũy kế sang tháng ${thang(kyCong(g.ky, 1))}`, tien(Math.round(d.no_chot) || 0), true],   // || 0: khong hien "-0"
];
/** Duong dan rieng cua KTV: mo man "Cua toi" dung ky cua mail. Chi CHI DUONG - van phai dang nhap dung Gmail, pham vi chan o may chu */
const linkRieng = (g: ThongTinGui, n: NguoiMail) => (g.app && /^https:\/\//.test(g.app) ? `${g.app.replace(/\/+$/, "")}/toi?ky=${g.ky}&ktv=${encodeURIComponent(n.id_ktv)}` : undefined);
export function mauBaoCaoKy(g: ThongTinGui, n: NguoiMail) {
  const d = n.dong;
  const tieu_de = `Tiền linh kiện cần mua kỳ ${thang(g.ky)} — ${n.id_ktv}`;
  const bang: [string, string, boolean?][] = [
    [`Còn thiếu kỳ ${thang(kyCong(g.ky, -1))} chuyển sang`, tien(d.du_kt)],
    [`Doanh thu linh kiện (${d.so_ca} ca CRM hoàn thành ${ngay(g.khoang_dt[0])} – ${ngay(g.khoang_dt[1])})`, tien(d.dt_lk)],
    ["Phải mua theo ca", tien(d.can_mua_ca)],
    ...(d.dieu_chinh ? [["Điều chỉnh", tien(d.dieu_chinh)] as [string, string]] : []),
    ["Tổng phải mua kỳ này", tien(d.tong_can_mua)],
    [`Đã mua (tiền về ${ngay(g.khoang_tv[0])} – ${ngay(g.khoang_tv[1])}${d.cat_ma ? " + cắt mã" : ""})`, tien(d.da_mua)],
    ...(d.tru_luong ? [["Trừ lương", tien(d.tru_luong)] as [string, string]] : []),
    ...dongKet(g, d),
  ];
  const cuoi = d.can_dat > 0
    ? `Anh/chị vui lòng đặt mua thêm linh kiện trị giá <b>${tien(d.can_dat)}</b>. Số còn thiếu sẽ chuyển sang kỳ ${thang(kyCong(g.ky, 1))}.`
    : "Kỳ này anh/chị đã mua đủ linh kiện theo doanh thu. Tiền lũy kế âm được trừ vào tiền phải mua kỳ sau.";
  return { tieu_de, so_tien: d.can_dat, html: khung(tieu_de, `${chao(n)} Trung tâm gửi số liệu tiền linh kiện phải mua theo doanh thu DVBH kỳ <b>${thang(g.ky)}</b> (đã chốt).<br><br>${quyTacKy(g)}`, bang, cuoi, khoiTep(n) + bangCa(n) + bangTv(n), g.link, undefined, linkRieng(g, n)) };
}

export function mauNhacDatHang(g: ThongTinGui, n: NguoiMail) {
  const d = n.dong;
  const caKhoang = g.ca_den ? `${ngay(g.khoang_dt[0])} – ${ngay(g.ca_den)}` : "chưa có ca";
  const tvKhoang = g.tv_den ? `tiền về ${ngay(g.khoang_tv[0])} – ${ngay(g.tv_den)}` : "chưa có số tiền về";
  const thieu = d.can_dat > 0;   // da mua du van co the nhan mail (pham vi "Gui tat ca" / tick) -> loi le khac, khong giuc mua
  const tieu_de = thieu ? `Nhắc đặt linh kiện — kỳ ${thang(g.ky)} còn thiếu ${tien(d.can_dat)}` : `Tiền linh kiện kỳ ${thang(g.ky)} — đã mua đủ`;
  const bang: [string, string, boolean?][] = [
    [`Còn thiếu kỳ ${thang(kyCong(g.ky, -1))} chuyển sang`, tien(d.du_kt)],
    [`Phải mua theo ${d.so_ca} ca CRM (${caKhoang})`, tien(d.can_mua_ca)],
    ...(d.dieu_chinh ? [["Điều chỉnh", tien(d.dieu_chinh)] as [string, string]] : []),
    [`Đã mua (${tvKhoang}${d.cat_ma ? " + cắt mã" : ""})`, tien(d.da_mua)],
    ...(d.tru_luong ? [["Trừ lương", tien(d.tru_luong)] as [string, string]] : []),
    ...(thieu ? dongKet(g, d).slice(0, 1) : dongKet(g, d)),
  ];
  const loiNhac = thieu ? `Anh/chị vui lòng đặt mua thêm và chuyển tiền trước hết ngày <b>${ngay(g.khoang_tv[1])}</b> để được tính vào kỳ ${thang(g.ky)}.`
    : `Đến nay anh/chị đã mua đủ linh kiện theo doanh thu, chưa cần đặt thêm.${d.no_chot < 0 ? " Tiền lũy kế âm khi chốt kỳ được trừ vào tiền phải mua kỳ sau." : ""}`;
  return { tieu_de, so_tien: d.can_dat, html: khung(tieu_de, `${chao(n)} đây là số <b>tạm tính</b> tiền linh kiện phải mua kỳ <b>${thang(g.ky)}</b>.<br><br>${quyTacKy(g)}`, bang,
    `${loiNhac} ${g.tv_den ? `Khoản chuyển sau ngày ${ngay(g.tv_den)} chưa có trong mail này, sẽ được cộng khi kế toán cập nhật.` : ""} Số liệu là tạm tính, có thể đổi khi có thêm ca / phiếu thu.`, khoiTep(n) + bangCa(n), g.link, undefined, linkRieng(g, n)) };
}

export function mauThu(email: string) {
  const tieu_de = "Mail thử — App Mua doanh thu DVBH";
  return { tieu_de, so_tien: null, html: khung(tieu_de, `Chào <b>${esc(email)}</b>, đây là mail thử để kiểm tra hộp thư gửi của App Mua doanh thu DVBH.`,
    [["Gửi lúc", new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC"]], "Nhận được mail này nghĩa là kết nối Gmail đã chạy.") };
}

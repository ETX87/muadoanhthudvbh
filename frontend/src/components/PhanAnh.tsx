import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, ApiLoi, loiVN } from "../api/client";
import { TamTruot, useToast } from "../gd/ThanhTren";
import { tien } from "../lib/ky";

/**
 * TAM GUI PHAN ANH dung chung (3TNV-2601401 · TDH-059 phan 8b): theo ca / theo phieu thu / chung. Loai, so dung (tuy loai), noi dung, toi da 5 anh
 * (chon / chup tu dien thoai, tai tung anh len /api/toi/anh truoc). GS gui thay: chon KTV (phan anh chung) - theo ca / phieu thi KTV lay tu doi tuong.
 */
export type NhomPA = "ca" | "phieu" | "chung";
export const LOAI_PA: { k: string; nhom: NhomPA; l: string; goiY: string }[] = [
  { k: "sai_dt", nhom: "ca", l: "Sai doanh thu", goiY: "Ghi DT linh kiện đúng theo phiếu sửa chữa" },
  { k: "khong_phai_ca_toi", nhom: "ca", l: "Ca không phải của tôi", goiY: "Ghi ai thực hiện ca này (nếu biết)" },
  { k: "co_hoa_don", nhom: "ca", l: "Ca có hoá đơn", goiY: "Ghi số / ngày hoá đơn" },
  { k: "b2b", nhom: "ca", l: "Ca B2B", goiY: "Ghi đơn vị B2B" },
  { k: "khac_ca", nhom: "ca", l: "Khác", goiY: "" },
  { k: "tien_ve_sai", nhom: "phieu", l: "Tiền về sai", goiY: "Sai số tiền hoặc sai người — ghi số đúng" },
  { k: "tien_ve_thua", nhom: "phieu", l: "Tiền về thừa", goiY: "Phiếu này không phải tiền tôi mua linh kiện" },
  { k: "tien_ve_thieu", nhom: "chung", l: "Tiền về thiếu", goiY: "Đã chuyển tiền mà chưa thấy phiếu: ghi ngày, số tiền, nội dung chuyển khoản, đính ảnh biên lai" },
  { k: "sai_tru_luong", nhom: "chung", l: "Sai trừ lương", goiY: "Ghi số trừ lương đúng" },
  { k: "khac", nhom: "chung", l: "Khác", goiY: "" },
];
export const TEN_LOAI_PA = Object.fromEntries(LOAI_PA.map((x) => [x.k, x.l]));
export const TT_PA: Record<string, [string, string]> = {
  P1: ["Mới", "b-warn"], P2: ["Đang thẩm định", "b-warn"], P3: ["Chờ văn phòng xử lý", "b-info"], P4: ["Đã xử lý", "b-ok"], P5: ["Từ chối", "b-err"],
};

const soTien = (s: string) => Number(s.replace(/[^\d]/g, "") || 0);
const dinhDang = (s: string) => { const d = s.replace(/[^\d]/g, ""); return d ? Number(d).toLocaleString("vi-VN") : ""; };

export function TamPhanAnh({ nhom, ky, tieuDe, tomTat, idCa, soCt, dong, dsKtv, onClose }: {
  nhom: NhomPA; ky: string; tieuDe: string; tomTat?: React.ReactNode;
  idCa?: string; soCt?: string; dong?: number;
  /** phan anh chung cua GS: danh sach KTV de chon (KTV 1 ma thi bo trong) */
  dsKtv?: { ma_ktv: string; ten: string | null }[];
  onClose: () => void;
}) {
  const toast = useToast();
  const qc = useQueryClient();
  const loaiDs = LOAI_PA.filter((x) => x.nhom === nhom);
  const [loai, setLoai] = useState(loaiDs[0].k);
  const [so, setSo] = useState("");
  const [ngay, setNgay] = useState("");
  const [noiDung, setNoiDung] = useState("");
  const [ktv, setKtv] = useState(dsKtv?.length === 1 ? dsKtv[0].ma_ktv : "");
  const [anh, setAnh] = useState<string[]>([]);
  const [dangAnh, setDangAnh] = useState(0);
  const [dang, setDang] = useState(false);
  const goiY = LOAI_PA.find((x) => x.k === loai)?.goiY;
  const nhanSo = loai === "sai_dt" ? "DT linh kiện đúng" : loai === "tien_ve_sai" ? "Số tiền đúng" : loai === "tien_ve_thieu" ? "Số tiền đã chuyển"
    : loai === "sai_tru_luong" ? "Số trừ lương đúng" : null;

  const taiAnh = async (files: FileList | null) => {
    if (!files?.length) return;
    const ds = [...files].slice(0, 5 - anh.length);
    if (!ds.length) return toast("Tối đa 5 ảnh");
    setDangAnh((x) => x + ds.length);
    for (const f of ds) {
      try {
        const res = await fetch("/api/toi/anh", { method: "POST", credentials: "include", headers: { "Content-Type": f.type || "image/jpeg" }, body: f });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new ApiLoi(res.status, (j as any)?.error ?? `HTTP_${res.status}`, j);
        setAnh((a) => [...a, (j as any).url]);
      } catch (e) { toast(loiVN(e)); } finally { setDangAnh((x) => x - 1); }
    }
  };
  const gui = async () => {
    if (noiDung.trim().length < 3) return toast("Ghi nội dung phản ánh");
    if (dsKtv && dsKtv.length > 1 && nhom === "chung" && !ktv) return toast("Chọn KTV cần phản ánh");
    const so_dung: Record<string, unknown> = {};
    if (nhanSo && so) so_dung[loai === "sai_dt" ? "dt_lk" : loai === "sai_tru_luong" ? "tru_luong" : "so_tien"] = soTien(so);
    if (loai === "tien_ve_thieu" && ngay) so_dung.ngay = ngay;
    setDang(true);
    try {
      const r = await api.post<{ id: number; bo_sung: boolean }>("/toi/phan-anh", { loai, ky, id_ca: idCa, so_ct: soCt, dong, id_ktv: ktv || undefined,
        so_dung: Object.keys(so_dung).length ? so_dung : undefined, noi_dung: noiDung.trim(), anh });
      toast(r.bo_sung ? `Đã bổ sung vào phản ánh PA-${r.id}` : `Đã gửi phản ánh PA-${r.id} — văn phòng trả lời trong 2 ngày làm việc`);
      qc.invalidateQueries({ queryKey: ["toi-pa"] });
      onClose();
    } catch (e) { toast(loiVN(e)); } finally { setDang(false); }
  };
  return (
    <TamTruot tieuDe={tieuDe} onClose={onClose} nutOk={dang ? "Đang gửi…" : dangAnh ? "Đang tải ảnh…" : "Gửi phản ánh"} onOk={dang || dangAnh ? undefined : gui}>
      {tomTat && <div className="ghichu" style={{ marginBottom: 10 }}>{tomTat}</div>}
      <div className="form-luoi">
        <label style={{ gridColumn: "1 / -1" }}>Loại phản ánh
          <span style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
            {loaiDs.map((x) => <button key={x.k} type="button" className={`btn sm${loai === x.k ? " pri" : ""}`} onClick={() => setLoai(x.k)}>{x.l}</button>)}
          </span></label>
        {dsKtv && dsKtv.length > 1 && nhom === "chung" && <label style={{ gridColumn: "1 / -1" }}>KTV (GS gửi thay)
          <select value={ktv} onChange={(e) => setKtv(e.target.value)}><option value="">— Chọn KTV —</option>
            {dsKtv.map((k) => <option key={k.ma_ktv} value={k.ma_ktv}>{k.ma_ktv} · {k.ten ?? ""}</option>)}</select></label>}
        {nhanSo && <label>{nhanSo}<input inputMode="numeric" style={{ textAlign: "right" }} value={so} onChange={(e) => setSo(dinhDang(e.target.value))} placeholder="Không bắt buộc" /></label>}
        {loai === "tien_ve_thieu" && <label>Ngày chuyển tiền<input type="date" value={ngay} onChange={(e) => setNgay(e.target.value)} /></label>}
        <label style={{ gridColumn: "1 / -1" }}>Nội dung (bắt buộc)<textarea value={noiDung} onChange={(e) => setNoiDung(e.target.value)} placeholder={goiY || "Mô tả sai sót"} /></label>
        <div style={{ gridColumn: "1 / -1" }}>
          <div className="muted" style={{ fontSize: 12.5, marginBottom: 4 }}>Ảnh (tối đa 5 — phiếu sửa chữa, biên lai chuyển khoản…)</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            {anh.map((u, i) => (
              <span key={u} style={{ position: "relative" }}>
                <img src={u} alt={`Ảnh ${i + 1}`} style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 10, background: "#f5f5f7" }} referrerPolicy="no-referrer" />
                <button type="button" className="icb" aria-label="Bỏ ảnh" style={{ position: "absolute", top: -6, right: -6, width: 22, height: 22, fontSize: 12 }}
                  onClick={() => setAnh((a) => a.filter((x) => x !== u))}>×</button>
              </span>))}
            {anh.length < 5 && <label className="btn" style={{ cursor: "pointer" }}>{dangAnh ? `Đang tải ${dangAnh} ảnh…` : "＋ Chọn / chụp ảnh"}
              <input type="file" accept="image/*" multiple hidden onChange={(e) => { taiAnh(e.target.files); e.target.value = ""; }} /></label>}
          </div>
        </div>
      </div>
      <p className="ghichu">Phản ánh gửi tới văn phòng (hạn trả lời 2 ngày làm việc). Gửi lại cùng ca / phiếu khi phản ánh cũ chưa xong = bổ sung vào phản ánh cũ.
        {nhanSo && so ? ` Số bạn báo: ${tien(soTien(so))}.` : ""}</p>
    </TamTruot>
  );
}

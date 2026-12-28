/**
 * TAO FILE .xlsx NHO TREN WORKER (28/12/2026) - khong dung thu vien (exceljs ~1 MB, ton CPU khi tao vai tram file 1 lan len lich).
 * 1 sheet, cung mau voi file 3 sheet tren man hinh (frontend/src/lib/excelCanMua.ts): dong 1 tieu de · 2-3 mo ta · 4 dong cong SUBTOTAL ·
 * 5 tieu de cot xanh · 6+ du lieu; co dinh tieu de + 1 cot dau, loc san, dong khong tinh nen xam, in ngang A4.
 */
export type O = string | number | null;
export interface CotX { l: string; w: number; t?: "tien" | "pt" | "ngay" | "giua"; cong?: boolean; dam?: boolean }
export interface SheetX { ten: string; tieuDe: string; moTa: [string, string]; cot: CotX[]; dong: O[][]; xam?: (o: O[]) => boolean }

const esc = (s: unknown) => String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const chuCot = (i: number): string => (i > 26 ? chuCot(Math.floor((i - 1) / 26)) : "") + String.fromCharCode(65 + ((i - 1) % 26));
/** 'YYYY-MM-DD…' -> so ngay cua Excel */
const soNgay = (s: string) => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000) + 25569;

const DINH_DANG = { tien: '#,##0;-#,##0;"–"', pt: "0.0%", ngay: "dd/mm/yyyy", dem: '"Cộng "#,##0" dòng"' };
const MA_DD = { tien: 164, pt: 165, ngay: 166, dem: 167 } as const;
const FONT = [[10, "FF1D1D1F", 0], [10, "FF1D1D1F", 1], [16, "FF1D1D1F", 1], [10, "FF6E6E73", 0], [11, "FF1D1D1F", 1], [10, "FFFFFFFF", 1]] as const;
const NEN = ["FF0071E3", "FFE8F1FC", "FFF5F5F7"];   // fillId 2, 3, 4 (0, 1 la mac dinh bat buoc)

function kieu() {
  const ds: string[] = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'], ma = new Map<string, number>();
  const lay = (font: number, fill: number, vien: number, dd: number, ngang: string, xuongDong = false) => {
    const k = [font, fill, vien, dd, ngang, xuongDong].join("|"); let i = ma.get(k);
    if (i === undefined) { i = ds.length; ma.set(k, i);
      ds.push(`<xf numFmtId="${dd}" fontId="${font}" fillId="${fill}" borderId="${vien}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${ngang}" vertical="center"${xuongDong ? ' wrapText="1"' : ""}/></xf>`); }
    return i;
  };
  const xml = () => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<numFmts count="4">${(Object.keys(MA_DD) as (keyof typeof MA_DD)[]).map((k) => `<numFmt numFmtId="${MA_DD[k]}" formatCode="${esc(DINH_DANG[k])}"/>`).join("")}</numFmts>` +
    `<fonts count="${FONT.length}">${FONT.map(([c, m, d]) => `<font>${d ? "<b/>" : ""}<sz val="${c}"/><color rgb="${m}"/><name val="Segoe UI"/><family val="2"/></font>`).join("")}</fonts>` +
    `<fills count="${NEN.length + 2}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${NEN.map((m) => `<fill><patternFill patternType="solid"><fgColor rgb="${m}"/><bgColor indexed="64"/></patternFill></fill>`).join("")}</fills>` +
    `<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFE3E3E8"/></bottom><diagonal/></border>` +
    `<border><left/><right style="thin"><color rgb="FF4A9BEA"/></right><top/><bottom/><diagonal/></border></borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${ds.length}">${ds.join("")}</cellXfs>` +
    `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  return { lay, xml };
}

export async function taoXlsx(s: SheetX): Promise<Uint8Array> {
  const K = kieu(), chuoi: string[] = [], maChuoi = new Map<string, number>();
  let soO = 0;
  const S = (r: string, v: string, k: number) => { soO++; let i = maChuoi.get(v); if (i === undefined) { i = chuoi.length; maChuoi.set(v, i); chuoi.push(v); } return `<c r="${r}" s="${k}" t="s"><v>${i}</v></c>`; };
  const n = s.cot.length, cuoi = Math.max(6, 5 + s.dong.length), cot = s.cot.map((_, i) => chuCot(i + 1));
  const phai = (c: CotX) => c.t === "tien" || c.t === "pt";
  const hang: string[] = [
    `<row r="1" ht="30" customHeight="1">${S("A1", s.tieuDe, K.lay(2, 0, 0, 0, "left"))}</row>`,
    ...s.moTa.map((m, i) => `<row r="${i + 2}" ht="17" customHeight="1">${S(`A${i + 2}`, m, K.lay(3, 0, 0, 0, "left"))}</row>`),
    `<row r="4" ht="24" customHeight="1">${s.cot.map((c, i) => {
      if (i === 0) return `<c r="A4" s="${K.lay(4, 3, 0, MA_DD.dem, "left")}"><f>SUBTOTAL(103,A6:A${cuoi})</f><v>${s.dong.length}</v></c>`;
      const k = K.lay(4, 3, 0, c.cong ? MA_DD.tien : 0, phai(c) ? "right" : "left");
      return c.cong ? `<c r="${cot[i]}4" s="${k}"><f>SUBTOTAL(109,${cot[i]}6:${cot[i]}${cuoi})</f><v>${s.dong.reduce((t, x) => t + (Number(x[i]) || 0), 0)}</v></c>` : `<c r="${cot[i]}4" s="${k}"/>`;
    }).join("")}</row>`,
    `<row r="5" ht="34" customHeight="1">${s.cot.map((c, i) => S(`${cot[i]}5`, c.l, K.lay(5, 2, 2, 0, "center", true))).join("")}</row>`,
    ...s.dong.map((x, j) => {
      const r = 6 + j, nen = s.xam?.(x) ? 4 : 0;
      return `<row r="${r}" ht="18" customHeight="1">${s.cot.map((c, i) => {
        const v = x[i], o = `${cot[i]}${r}`, dd = c.t && c.t !== "giua" ? MA_DD[c.t] : 0;
        const k = K.lay(c.dam ? 1 : 0, nen, 1, dd, phai(c) ? "right" : c.t ? "center" : "left");
        if (v === null || v === undefined || v === "") return `<c r="${o}" s="${k}"/>`;
        if (c.t === "ngay") return /^\d{4}-\d{2}-\d{2}/.test(String(v)) ? `<c r="${o}" s="${k}"><v>${soNgay(String(v))}</v></c>` : `<c r="${o}" s="${k}"/>`;
        return typeof v === "number" ? `<c r="${o}" s="${k}"><v>${Number.isFinite(v) ? v : 0}</v></c>` : S(o, v, k);
      }).join("")}</row>`;
    }),
  ];
  const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', DAU = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', L = cot[n - 1], ten = esc(s.ten);
  const sheet = `${DAU}<worksheet ${NS}><sheetPr><tabColor rgb="FF0071E3"/><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${L}${cuoi}"/>` +
    `<sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane xSplit="1" ySplit="5" topLeftCell="B6" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="B6" sqref="B6"/></sheetView></sheetViews>` +
    `<sheetFormatPr defaultRowHeight="18"/><cols>${s.cot.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.w}" customWidth="1"/>`).join("")}</cols><sheetData>${hang.join("")}</sheetData>` +
    `<autoFilter ref="A5:${L}${cuoi}"/><pageMargins left="0.3" right="0.3" top="0.4" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>` +
    `<headerFooter><oddFooter>&amp;L&amp;8Mua doanh thu DVBH&amp;R&amp;8Trang &amp;P / &amp;N</oddFooter></headerFooter></worksheet>`;
  const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", CT = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  return nenZip([
    ["[Content_Types].xml", `${DAU}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${CT}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="${CT}.sharedStrings+xml"/></Types>`],
    ["_rels/.rels", `${DAU}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${DAU}<workbook ${NS} xmlns:r="${REL}"><sheets><sheet name="${ten}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${ten}'!$A$5:$${L}$${cuoi}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">'${ten}'!$5:$5</definedName></definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${DAU}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="rId3" Type="${REL}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`],
    ["xl/worksheets/sheet1.xml", sheet],
    ["xl/styles.xml", K.xml()],
    ["xl/sharedStrings.xml", `${DAU}<sst ${NS} count="${soO}" uniqueCount="${chuoi.length}">${chuoi.map((x) => `<si><t xml:space="preserve">${esc(x)}</t></si>`).join("")}</sst>`],
  ]);
}

const BANG_CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = BANG_CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** Dong goi ZIP (deflate) - du cho 1 file .xlsx */
async function nenZip(ds: [string, string][]): Promise<Uint8Array> {
  const E = new TextEncoder(), khuc: Uint8Array[] = [], muc: Uint8Array[] = [];
  let vt = 0;
  for (const [ten, noi] of ds) {
    const t = E.encode(ten), goc = E.encode(noi), crc = crc32(goc);
    const nen = new Uint8Array(await new Response(new Blob([goc]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
    const dau = (trungTam: boolean) => {
      const h = new Uint8Array((trungTam ? 46 : 30) + t.length), v = new DataView(h.buffer); let p = 0;
      const u16 = (x: number) => { v.setUint16(p, x, true); p += 2; }, u32 = (x: number) => { v.setUint32(p, x, true); p += 4; };
      u32(trungTam ? 0x02014b50 : 0x04034b50); if (trungTam) u16(20);
      u16(20); u16(0x0800); u16(8); u16(0); u16(0x5c21);   // ngay co dinh 2026-01-01
      u32(crc); u32(nen.length); u32(goc.length); u16(t.length); u16(0);
      if (trungTam) { u16(0); u16(0); u16(0); u32(0); u32(vt); }
      h.set(t, p); return h;
    };
    muc.push(dau(true)); const d = dau(false); khuc.push(d, nen); vt += d.length + nen.length;
  }
  const dai = muc.reduce((s, x) => s + x.length, 0), cuoi = new Uint8Array(22), v = new DataView(cuoi.buffer);
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, ds.length, true); v.setUint16(10, ds.length, true); v.setUint32(12, dai, true); v.setUint32(16, vt, true);
  const kq = new Uint8Array(vt + dai + 22); let p = 0;
  for (const x of [...khuc, ...muc, cuoi]) { kq.set(x, p); p += x.length; }
  return kq;
}

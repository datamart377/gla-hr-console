/* -------------------------------------------------------------------------
   Excel (.xlsx) version of the Staff Bank Payment Schedule Report — a faithful
   copy of the branded PDF (logo letterhead, title block, cheque, table, total
   and approved-signatory block). Built with ExcelJS so the embedded GLA logo
   and styling open reliably in Excel, Google Sheets and Numbers.
   Shared by the live Monthly Salary Ledger and processed payroll runs.
   ------------------------------------------------------------------------- */
import ExcelJS from "exceljs";
import JSZip from "jszip";
import { COMPANY, SIGNATORIES, signatureFor, isSigImage, titleEyebrow, sigContactLines, signatoryFor } from "./reportConstants.js";

// Signature/stamp image for a signer (explicit, else by name; never pending).
const sigImg = (x) => (!x || x.pending) ? null : (isSigImage(x.signature) ? x.signature : (signatureFor(x.name) || signatureFor(x.signedText)));
// Natural width/height of a PNG or JPEG data URL (so a signature is never squashed).
function imgSize(b64, ext) {
  try {
    const bin = atob(b64.slice(0, 40000));
    const u = (i) => bin.charCodeAt(i) & 0xff;
    if (ext === "png") return { w: (u(16) << 24 | u(17) << 16 | u(18) << 8 | u(19)) >>> 0, h: (u(20) << 24 | u(21) << 16 | u(22) << 8 | u(23)) >>> 0 };
    for (let i = 2; i < bin.length - 9;) {
      if (u(i) !== 0xff) { i++; continue; }
      const m = u(i + 1);
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: u(i + 5) << 8 | u(i + 6), w: u(i + 7) << 8 | u(i + 8) };
      i += 2 + (u(i + 2) << 8 | u(i + 3));
    }
  } catch (e) { /* fall through */ }
  return null;
}
// Place a signature image centred over a signature column block (0-based first
// column `col0`, `span` columns wide), starting at the top of the padding row
// `topRowNo` (1-based) so it sits just over the rule. Keeps the image's own
// proportions and never runs wider than the block.
function placeSig(wb, ws, img, col0, topRowNo, height = 62, span = 2, center = true) {
  try {
    const m = /^data:image\/(png|jpe?g);base64,(.+)$/i.exec(img || "");
    if (!m) return;
    const ext = /png/i.test(m[1]) ? "png" : "jpeg";
    const size = imgSize(m[2], ext);
    const ratio = size && size.w && size.h ? size.w / size.h : 1.8;
    const colPx = (i) => Math.round(((ws.columns && ws.columns[i] && ws.columns[i].width) || 9) * 7 + 5);
    const blockPx = Array.from({ length: span }, (_, k) => colPx(col0 + k)).reduce((a, b) => a + b, 0);
    let h = height, w = h * ratio;
    if (w > blockPx - 8) { w = blockPx - 8; h = w / ratio; }
    // Left edge in pixels from the block start -> column + pixel offset (EMU).
    let left = center ? (blockPx - w) / 2 : 6, col = col0;
    while (col < col0 + span - 1 && left >= colPx(col)) { left -= colPx(col); col++; }
    const id = wb.addImage({ base64: m[2], extension: ext });
    ws.addImage(id, { tl: { nativeCol: col, nativeColOff: Math.round(left * 9525), nativeRow: topRowNo - 1, nativeRowOff: Math.round(Math.max(0, height - h) * 9525) }, ext: { width: Math.round(w), height: Math.round(h) }, editAs: "oneCell" });
  } catch (e) { /* never block the export */ }
}

// Identifiers made of digits — account numbers, TINs, NSSF numbers, FDNs — are
// written as text (so leading zeros and long numbers are never changed or put
// in scientific notation), formatted as Text, and Excel's green "number stored
// as text" warning triangles are switched off for the sheet.
const DIGIT_ID = /^\s*\+?\d[\d\s-]*$/;
function asTextId(cell) {
  if (typeof cell.value === "string" && DIGIT_ID.test(cell.value)) cell.numFmt = "@";
}
async function finishWorkbook(wb) {
  const raw = await wb.xlsx.writeBuffer();
  try {
    const zip = await JSZip.loadAsync(raw);
    const sheets = Object.keys(zip.files).filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
    for (const name of sheets) {
      let xml = await zip.file(name).async("string");
      if (xml.includes("<ignoredErrors")) continue;
      const tag = '<ignoredErrors><ignoredError sqref="A1:XFD1048576" numberStoredAsText="1"/></ignoredErrors>';
      // Schema order: ignoredErrors comes before drawing / legacyDrawing / picture / tableParts / extLst.
      const m = /<(drawing|legacyDrawing|legacyDrawingHF|picture|oleObjects|controls|webPublishItems|tableParts|extLst)[\s>/]/.exec(xml);
      xml = m ? xml.slice(0, m.index) + tag + xml.slice(m.index) : xml.replace("</worksheet>", tag + "</worksheet>");
      zip.file(name, xml);
    }
    return await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  } catch (e) { return raw; } // never block the export
}

import { GLA_HEADER, GLA_HEADER_RATIO } from "./header.js";

const argb = (hex) => "FF" + hex;
const NAVY = argb("5A3A2A");      // deep brown (rebrand — dark bars, from the logo)
const ORANGE = argb("B08070");    // logo clay accent
const INK = argb("10131A");
const BODY = argb("464E58");
const MUTED = argb("8C949D");
const BLACK = argb("000000");   // table contents print in black
const ZEBRA = argb("F7F3F0");     // warm alternate-row tint
const RULE = argb("D6DCE2");
const GRID = argb("9BA1A8");      // full cell borders for the boxed table section
const WHITE = argb("FFFFFF");
const GREEN = argb("155A3C");
const NCOLS = 6;

const refCode = () => {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `GLA/RPT/${ymd}/${String(Math.floor(Date.now() % 900) + 100)}`;
};
const todayLong = () =>
  new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

const fnt = (o = {}) => ({ name: "Calibri", size: 10, color: { argb: BODY }, ...o });
const solid = (c) => ({ type: "pattern", pattern: "solid", fgColor: { argb: c } });
// Full thin border on all four sides — used only for the table (header + rows + total).
const boxBorder = () => ({ top: { style: "thin", color: { argb: GRID } }, left: { style: "thin", color: { argb: GRID } }, right: { style: "thin", color: { argb: GRID } }, bottom: { style: "thin", color: { argb: GRID } } });

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.style.display = "none"; a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); document.body.removeChild(a); }, 120);
}

// Approved-signatory block (signature & stamp images over centred rules, name,
// title, mobile and email) split into two halves of an N-column sheet — the same
// layout as the PDF reports.
function drawSignatoryBlock(wb, ws, signatories, N) {
  const s = (Array.isArray(signatories) && signatories.length ? signatories : SIGNATORIES).map((x) => ({
    // Workflow signatures use title as the role label ("Prepared by"); approved
    // signatories print their name, with the title on the line below.
    img: sigImg(x),
    label: (x.signedText || x.pending) ? (x.title || x.name || "") : (x.name || x.title || ""),
    sub: (x.signedText || x.pending) ? "" : (x.name && x.title ? x.title : ""),
    above: x.signedText || x.pending || "",
    signed: !!x.signedText,
    meta: x.signedMeta || "",
    // Mobile / Email under the name, as on the PDF (never for a pending slot).
    contacts: x.pending ? [] : sigContactLines(x.contact || x.email ? x : (signatoryFor(x.name) || (x.signedText ? null : x))),
  }));
  // Each signatory gets half the sheet (e.g. columns A–C and D–F), so long
  // email lines are never clipped.
  const L = Math.ceil(N / 2), R0 = L + 1;
  const twoCol = (vals) => {
    const arr = new Array(N).fill(""); arr[0] = vals[0] || ""; arr[R0 - 1] = vals[1] || "";
    const row = ws.addRow(arr);
    ws.mergeCells(row.number, 1, row.number, L); ws.mergeCells(row.number, R0, row.number, N); return row;
  };
  let padNo = 0;
  if (s.some((x) => x.img)) { const pad = ws.addRow([]); pad.height = 54; padNo = pad.number; }
  const aboveRow = twoCol([s[0]?.img ? "" : s[0]?.above, s[1]?.img ? "" : s[1]?.above]);
  [1, R0].forEach((c) => { const sg = s[c === 1 ? 0 : 1] || {}; aboveRow.getCell(c).font = fnt({ italic: true, bold: sg.signed, size: sg.signed ? 13 : 10, color: { argb: sg.signed ? GREEN : MUTED } }); aboveRow.getCell(c).alignment = { horizontal: "center", vertical: "bottom" }; });
  // Signature images rest directly on the rule; the text row only opens up for
  // a typed e-signature or a "Pending signature" note.
  aboveRow.height = s.slice(0, 2).some((x) => !x.img && x.above) ? 22 : 4;
  // A centred signature rule under each signatory (separate lines, like the PDF).
  const RULE_TXT = "_".repeat(40);
  const lineRow = twoCol([s[0] ? RULE_TXT : "", s[1] ? RULE_TXT : ""]);
  [1, R0].forEach((c) => { lineRow.getCell(c).font = fnt({ size: 9, color: { argb: "FFB8BEC8" } }); lineRow.getCell(c).alignment = { horizontal: "center", vertical: "bottom" }; });
  lineRow.height = 12;
  s.forEach((x, i) => { if (x.img && i < 2 && padNo) placeSig(wb, ws, x.img, i === 0 ? 0 : L, padNo, 70, i === 0 ? L : N - L); });
  const labelRow = twoCol([s[0]?.label, s[1]?.label]);
  [1, R0].forEach((c) => { labelRow.getCell(c).font = fnt({ bold: true, size: 10.5, color: { argb: INK } }); labelRow.getCell(c).alignment = { horizontal: "center", vertical: "top" }; });
  if (s.some((x) => x.sub)) {
    const subRow = twoCol([s[0]?.sub, s[1]?.sub]);
    [1, R0].forEach((c) => { subRow.getCell(c).font = fnt({ bold: true, size: 9, color: { argb: "FF5A3A2A" } }); subRow.getCell(c).alignment = { horizontal: "center" }; });
  }
  const nContacts = Math.max(0, ...s.slice(0, 2).map((x) => x.contacts.length));
  for (let k = 0; k < nContacts; k++) {
    const cRow = twoCol([s[0]?.contacts[k] || "", s[1]?.contacts[k] || ""]);
    [1, R0].forEach((c) => { cRow.getCell(c).font = fnt({ size: 9, color: { argb: BODY } }); cRow.getCell(c).alignment = { horizontal: "center" }; });
  }
  if (s.some((x) => x.meta)) {
    const metaRow = twoCol([s[0]?.meta, s[1]?.meta]);
    [1, R0].forEach((c) => { metaRow.getCell(c).font = fnt({ size: 8, color: { argb: MUTED } }); metaRow.getCell(c).alignment = { horizontal: "center" }; });
  }

}

/**
 * Build and download the bank report workbook (with embedded logo).
 * @param {Object} p
 * @param {string} p.title     report title (default staff bank report)
 * @param {string} p.eyebrow   small label above the title
 * @param {string} p.nameHeader header for the name column
 * @param {string} p.subtitle  e.g. "September 2026 · net salaries payable"
 * @param {string} p.chequeNo  optional cheque number
 * @param {Array}  p.rows      [{ no, name, account, bank, branch, net }]
 * @param {string} p.filename  output file name (.xlsx)
 */
export async function downloadBankReportXlsx({ title = "Staff Bank Payment Schedule Report", eyebrow = "PAYMENT", nameHeader = "Name", subtitle, chequeNo, rows, filename, signatories = null }) {
  const total = rows.reduce((s, r) => s + (Number(r.net) || 0), 0);
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Bank Report", {
    pageSetup: { orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 } },
    views: [{ showGridLines: false }],
  });
  ws.columns = [{ width: 5 }, { width: 24 }, { width: 18 }, { width: 16 }, { width: 15 }, { width: 16 }];

  const merge = (r, a, b) => ws.mergeCells(r, a, r, b);
  const bandRow = (text, { font, alignment, height } = {}) => {
    const row = ws.addRow([text]); merge(row.number, 1, NCOLS);
    const c = row.getCell(1); if (font) c.font = font;
    c.alignment = alignment || { horizontal: "left", vertical: "middle" };
    if (height) row.height = height; return row;
  };

  // Master header banner (logo + company name + tagline + address, baked in) across
  // the top, then a brown/clay split rule. The banner image already carries the address.
  const letterhead = () => {
    const first = ws.rowCount + 1;
    const bannerW = 640, bannerH = Math.round(bannerW / GLA_HEADER_RATIO);
    const rowH = 15, nRows = Math.ceil(bannerH / rowH);
    for (let i = 0; i < nRows; i++) bandRow("", { height: rowH });
    const ruleRow = ws.addRow([""]); merge(ruleRow.number, 1, NCOLS);
    for (let c = 1; c <= NCOLS; c++) ruleRow.getCell(c).border = { bottom: { style: "medium", color: { argb: c <= 2 ? ORANGE : NAVY } } };
    try { const id = wb.addImage({ base64: GLA_HEADER, extension: "png" }); ws.addImage(id, { tl: { col: 0.05, row: first - 1 + 0.1 }, ext: { width: bannerW, height: bannerH } }); } catch (e) { /* header optional */ }
  };

  letterhead();
  ws.addRow([]);

  // Title block — eyebrow, title (left) + ref (right), subtitle (left) + generated (right).
  const label = titleEyebrow(eyebrow, title); // never repeat the title above itself
  if (label) bandRow(label, { font: fnt({ size: 9, bold: true, color: { argb: ORANGE } }) });
  const tr = ws.addRow([title, "", "", "", refCode(), ""]);
  merge(tr.number, 1, 4); merge(tr.number, 5, 6); tr.height = 22;
  tr.getCell(1).font = fnt({ size: 16, bold: true, color: { argb: INK } });
  tr.getCell(1).alignment = { horizontal: "left", vertical: "middle" };
  tr.getCell(5).font = fnt({ size: 8.5, color: { argb: MUTED } });
  tr.getCell(5).alignment = { horizontal: "right", vertical: "middle" };
  const sr = ws.addRow([subtitle || "", "", "", "", `Generated ${todayLong()}`, ""]);
  merge(sr.number, 1, 4); merge(sr.number, 5, 6);
  sr.getCell(1).font = fnt({ size: 10, color: { argb: BODY } });
  sr.getCell(1).alignment = { horizontal: "left", vertical: "middle" };
  sr.getCell(5).font = fnt({ size: 8.5, color: { argb: MUTED } });
  sr.getCell(5).alignment = { horizontal: "right", vertical: "middle" };
  ws.addRow([]);

  // Meta block — cheque, total, and (for sign-off reports) the approval status, like the PDF.
  const metaLines = [
    ...(chequeNo ? [`Cheque No: ${chequeNo}`] : []),
    `Total net payable: UGX ${total.toLocaleString("en-US")}`,
  ];
  // Sign-off status only for reports in the Bank sign-off workflow, like the PDF.
  if (Array.isArray(signatories) && signatories.some((x) => x && ("signed" in x || x.pending || x.signedText))) {
    const isSigned = (x) => !!(x && (x.signed || x.signedText));
    const a = isSigned(signatories[0]), b = isSigned(signatories[1]);
    const status = a && b ? "AUTHORIZED FOR THE BANK" : a ? "CERTIFIED — awaiting Managing Director authorization" : "DRAFT — awaiting signatures";
    metaLines.push(`Status: ${status}`);
  }
  metaLines.forEach((m) => bandRow(m, { font: fnt({ size: 10, bold: true, color: { argb: INK } }) }));
  ws.addRow([]);

  // Table header
  const head = ["#", nameHeader, "Account Number", "Bank", "Branch", "Net Pay (UGX)"];
  const hRow = ws.addRow(head);
  hRow.eachCell((cell, col) => {
    cell.font = fnt({ bold: true, color: { argb: WHITE } });
    cell.fill = solid(NAVY);
    cell.alignment = { horizontal: col === 1 ? "center" : col === 6 ? "right" : "left", vertical: "middle" };
    cell.border = boxBorder();
  });
  hRow.height = 20;

  // Data rows
  rows.forEach((row, i) => {
    const rr = ws.addRow([row.no ?? i + 1, row.name || "", row.account || "", row.bank || "", row.branch || "", Number(row.net) || 0]);
    const zebra = i % 2 === 1;
    rr.eachCell((cell, col) => {
      cell.font = fnt({ color: { argb: BLACK } });
      // Account numbers align right, as in the PDF.
      cell.alignment = { horizontal: col === 1 ? "center" : col === 6 || col === 3 ? "right" : "left" };
      cell.border = boxBorder();
      if (zebra) cell.fill = solid(ZEBRA);
      if (col === 6) cell.numFmt = "#,##0";
      if (col === 3) { cell.value = String(row.account || ""); cell.numFmt = "@"; }
    });
    rr.height = 18;
  });

  // Total row
  const tRow = ws.addRow(["", "TOTAL NET PAYABLE", "", "", "", total]);
  merge(tRow.number, 2, 5);
  for (let c = 1; c <= NCOLS; c++) {
    const cell = tRow.getCell(c);
    cell.font = fnt({ bold: true, size: 10.5, color: { argb: WHITE } });
    cell.fill = solid(INK);
    cell.alignment = { horizontal: c >= 6 ? "right" : c === 2 ? "left" : "center", vertical: "middle" };
    cell.border = boxBorder();
    if (c === 6) cell.numFmt = "#,##0";
  }
  tRow.height = 20;

  // Approved-signatory block — directly after the table on the same page, like the PDF
  // (no forced page break or repeated letterhead, which stacked a second logo on screen).
  ws.addRow([]);
  ws.addRow([]);
  bandRow("Approved Signatory", { font: fnt({ size: 11, bold: true, color: { argb: INK } }) });
  ws.addRow([]);

  drawSignatoryBlock(wb, ws, signatories, NCOLS);

  // Page footer on every printed page — confidential (left) · page x of y (right).
  ws.headerFooter.oddFooter = `&L&8&KA0A0A0${COMPANY.name} · Confidential&R&8&KA0A0A0Page &P of &N`;
  ws.headerFooter.evenFooter = ws.headerFooter.oddFooter;

  const buf = await finishWorkbook(wb);
  triggerDownload(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), filename || "GLA-Bank-Report.xlsx");
}

/**
 * Generic branded schedule workbook (logo letterhead, title block, table, totals,
 * approved-signatory block) with arbitrary columns — reused by statutory reports.
 * @param {Object} p
 * @param {string} p.title
 * @param {string} p.eyebrow
 * @param {string} p.subtitle
 * @param {string[]} [p.meta]      extra bold meta lines under the subtitle
 * @param {Array} p.columns        [{ header, money?, align?, width? }]
 * @param {Array} p.rows           array of row arrays (raw values; money cells numeric)
 * @param {Array} [p.totalsRow]    optional totals row (array of values)
 * @param {boolean} [p.signatories=true]
 * @param {string} p.filename
 */
export async function downloadScheduleXlsx({ title, eyebrow = "REPORT", subtitle, meta = [], columns, rows, totalsRow, signatories = true, filename }) {
  const N = columns.length;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Report", {
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 } },
    views: [{ showGridLines: false }],
  });
  ws.columns = columns.map((c) => ({ width: c.width || (c.money ? 15 : 18) }));
  const merge = (r) => ws.mergeCells(r, 1, r, N);
  const band = (text, style) => { const row = ws.addRow([text]); merge(row.number); const c = row.getCell(1); if (style?.font) c.font = style.font; c.alignment = style?.alignment || { horizontal: "left" }; if (style?.height) row.height = style.height; return row.number; };

  // Master header banner (logo + company name + tagline + address) across the top.
  const bannerW = 680, bannerH = Math.round(bannerW / GLA_HEADER_RATIO);
  const nRows = Math.ceil(bannerH / 15);
  for (let i = 0; i < nRows; i++) band("", { height: 15 });
  const rule = ws.addRow([""]); merge(rule.number);
  for (let c = 1; c <= N; c++) rule.getCell(c).border = { bottom: { style: "medium", color: { argb: c <= 2 ? ORANGE : NAVY } } };
  try { const imgId = wb.addImage({ base64: GLA_HEADER, extension: "png" }); ws.addImage(imgId, { tl: { col: 0.05, row: 0.1 }, ext: { width: bannerW, height: bannerH } }); } catch (e) {}

  ws.addRow([]);
  const label = titleEyebrow(eyebrow, title); // never repeat the title above itself
  if (label) band(label, { font: fnt({ size: 9, bold: true, color: { argb: ORANGE } }) });
  band(title, { font: fnt({ size: 16, bold: true, color: { argb: INK } }) });
  if (subtitle) band(subtitle, { font: fnt({ size: 10, color: { argb: BODY } }) });
  band(`Ref: ${refCode()}  ·  Generated ${todayLong()}`, { font: fnt({ size: 8.5, color: { argb: MUTED } }) });
  meta.forEach((m) => band(m, { font: fnt({ size: 10, bold: true, color: { argb: INK } }) }));
  ws.addRow([]);

  const hRow = ws.addRow(columns.map((c) => c.header));
  hRow.eachCell((cell, col) => {
    const c = columns[col - 1];
    cell.font = fnt({ bold: true, color: { argb: WHITE } });
    cell.fill = solid(NAVY);
    cell.alignment = { horizontal: c.align || (c.money ? "right" : col === 1 ? "center" : "left"), vertical: "middle" };
    cell.border = boxBorder();
  });
  rows.forEach((r, i) => {
    const rr = ws.addRow(r);
    const zebra = i % 2 === 1;
    // Give wrapped text room: roughly one line per column-width of characters.
    const wrapLines = Math.max(1, ...columns.map((c, ci) => (c.wrap ? Math.ceil(String(r[ci] ?? "").length / Math.max(8, (c.width || 18) * 1.05)) : 1)));
    if (wrapLines > 1) rr.height = 15 * wrapLines;
    rr.eachCell((cell, col) => {
      const c = columns[col - 1];
      cell.font = fnt({ color: { argb: BLACK } });
      cell.alignment = { horizontal: c.align || (c.money ? "right" : col === 1 ? "center" : "left"), ...(c.wrap ? { wrapText: true, vertical: "top" } : {}) };
      cell.border = boxBorder();
      if (zebra) cell.fill = solid(ZEBRA);
      if (c.money) cell.numFmt = "#,##0"; else asTextId(cell);
    });
  });
  if (totalsRow) {
    const tr = ws.addRow(totalsRow);
    tr.eachCell((cell, col) => {
      const c = columns[col - 1];
      cell.font = fnt({ bold: true, size: 10.5, color: { argb: WHITE } });
      cell.fill = solid(INK);
      cell.alignment = { horizontal: c.align || (c.money ? "right" : col === 1 ? "center" : "left") };
      cell.border = boxBorder();
      if (c.money) cell.numFmt = "#,##0";
    });
  }

  if (signatories) {
    ws.addRow([]); ws.addRow([]);
    band("Approved Signatory", { font: fnt({ size: 11, bold: true, color: { argb: INK } }) });
    ws.addRow([]);
    const s = Array.isArray(signatories) && signatories.length ? signatories : SIGNATORIES;
    let padNo = 0;
    if (s.some((x) => sigImg(x))) { const pad = ws.addRow([]); pad.height = 60; padNo = pad.number; }
    const nameRow = ws.addRow([s[0]?.name || "", "", "", s[1]?.name || ""]);
    nameRow.getCell(1).font = fnt({ bold: true, size: 10.5, color: { argb: INK } });
    nameRow.getCell(4).font = fnt({ bold: true, size: 10.5, color: { argb: INK } });
    (s[1] ? [1, 2, 4, 5] : [1, 2]).forEach((c) => { if (c <= N) nameRow.getCell(c).border = { top: { style: "thin", color: { argb: INK } } }; });
    s.slice(0, 2).forEach((x, i) => { const im = sigImg(x); if (im && padNo) placeSig(wb, ws, im, i === 0 ? 0 : 3, padNo, 64, 2, false); });
    if (s.some((x) => x && x.title)) {
      const titleRow = ws.addRow([s[0]?.title || "", "", "", s[1]?.title || ""]);
      titleRow.getCell(1).font = fnt({ bold: true, size: 9, color: { argb: "FF5A3A2A" } });
      titleRow.getCell(4).font = fnt({ bold: true, size: 9, color: { argb: "FF5A3A2A" } });
    }
    const contactRow = ws.addRow([s[0]?.contact || "", "", "", s[1]?.contact || ""]);
    contactRow.getCell(1).font = fnt({ size: 9, color: { argb: MUTED } });
    contactRow.getCell(4).font = fnt({ size: 9, color: { argb: MUTED } });
  }
  ws.addRow([]);
  band(`${COMPANY.name} · Confidential`, { font: fnt({ size: 8.5, color: { argb: MUTED } }) });

  const buf = await finishWorkbook(wb);
  triggerDownload(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), filename || "GLA-Report.xlsx");
}

/**
 * Excel twin of a report PDF (downloadReportPdf): same arguments, same look —
 * letterhead banner, eyebrow / title / reference, subtitle and meta lines, the
 * brown-headed table with zebra rows (contents in black, totals row in bold),
 * then the Approved Signatory block with signature images, name, title and
 * contacts. Money cells are real numbers (#,##0) so the sheet can still be
 * summed; account / TIN / NSSF numbers stay exactly as text.
 * @param {Object} p  { filename, eyebrow, title, subtitle, meta[], head[], body[][], orientation, signatories }
 */
const NUMERIC_CELL = /^(UGX\s*)?[-+]?[\d,]+(\.\d+)?%?$/;
const NEUTRAL_CELL = (s) => s === "" || s === "—" || s === "n/a" || s === "-";
const MONEY_TEXT = /^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/;
const toNumber = (s) => Number(String(s).replace(/[^\d.+-]/g, ""));
export async function downloadReportXlsx({ filename, eyebrow = "Report", title, subtitle, meta = [], head, body, orientation = "portrait", signatories = null }) {
  const N = head.length;
  const str = (v) => String(v == null ? "" : (typeof v === "object" && "content" in v ? v.content : v)).trim();
  const isTotal = (row) => row.some((v) => /^TOTAL/i.test(str(v)));
  const dataRows = body.filter((r) => !isTotal(r));
  // Per column, like the PDF: right-align when every value is numeric; treat as
  // money when values carry thousands separators (or are all small amounts).
  const cols = head.map((h, c) => {
    const vals = body.map((r) => r[c]).filter((v) => !NEUTRAL_CELL(str(v)));
    const numeric = vals.length > 0 && vals.every((v) => typeof v === "number" || NUMERIC_CELL.test(str(v)));
    const dvals = dataRows.map((r) => r[c]).filter((v) => !NEUTRAL_CELL(str(v)));
    const money = c > 0 && numeric && dvals.length > 0 && (dvals.some((v) => typeof v === "number" ? Math.abs(v) >= 1000 : MONEY_TEXT.test(str(v)))
      || dvals.every((v) => typeof v === "number" || /^[-+]?\d{1,3}$/.test(str(v))));
    // Width from the longest value (header included), within sensible limits.
    const longest = Math.max(String(h).length, ...body.map((r) => str(r[c]).length));
    return { numeric, money: money && c > 0, width: Math.min(c === 1 ? 32 : 28, Math.max(c === 0 ? 5 : 9, Math.ceil(longest * 1.12) + 3)) };
  });
  // The # column holds row numbers, not money.
  if (cols[0]) cols[0].money = false;

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(String(title || "Report").slice(0, 31).replace(/[\\/?*[\]:]/g, " "), {
    pageSetup: { orientation, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 } },
    views: [{ showGridLines: false }],
  });
  ws.columns = cols.map((c) => ({ width: c.width }));
  const merge = (r, a, b) => ws.mergeCells(r, a, r, b);
  const band = (text, font, height) => { const row = ws.addRow([text]); merge(row.number, 1, N); const c = row.getCell(1); c.font = font; c.alignment = { horizontal: "left", vertical: "middle" }; if (height) row.height = height; return row; };

  // Letterhead banner + brown/clay rule.
  const bannerW = Math.min(680, Math.round(cols.reduce((a, c) => a + c.width * 7 + 5, 0) * 0.62)), bannerH = Math.round(bannerW / GLA_HEADER_RATIO);
  const nRows = Math.ceil(bannerH / 20) + 1; // 15pt rows are 20px tall
  for (let i = 0; i < nRows; i++) band("", fnt(), 15);
  const rule = ws.addRow([""]); merge(rule.number, 1, N);
  const clay = Math.max(1, Math.round(N / 4));
  for (let c = 1; c <= N; c++) rule.getCell(c).border = { bottom: { style: "medium", color: { argb: c <= clay ? ORANGE : NAVY } } };
  try { const id = wb.addImage({ base64: GLA_HEADER, extension: "png" }); ws.addImage(id, { tl: { col: 0.05, row: 0.1 }, ext: { width: bannerW, height: bannerH } }); } catch (e) { /* header optional */ }
  ws.addRow([]);

  // Eyebrow, title (left) + reference (right), subtitle (left) + generated (right).
  const R = Math.max(2, Math.min(4, Math.floor(N / 3))); // columns kept for the right-hand text
  const split = (left, right, lf, rf, h) => {
    const arr = new Array(N).fill(""); arr[0] = left; arr[N - R] = right;
    const row = ws.addRow(arr); merge(row.number, 1, N - R); merge(row.number, N - R + 1, N);
    row.getCell(1).font = lf; row.getCell(1).alignment = { horizontal: "left", vertical: "middle" };
    row.getCell(N - R + 1).font = rf; row.getCell(N - R + 1).alignment = { horizontal: "right", vertical: "middle" };
    if (h) row.height = h; return row;
  };
  const label = titleEyebrow(eyebrow, title);
  if (label) band(String(label).toUpperCase(), fnt({ size: 9, bold: true, color: { argb: ORANGE } }));
  split(title || "", refCode(), fnt({ size: 16, bold: true, color: { argb: INK } }), fnt({ size: 8.5, color: { argb: MUTED } }), 22);
  split(subtitle || "", `Generated ${todayLong()}`, fnt({ size: 10, color: { argb: BODY } }), fnt({ size: 8.5, color: { argb: MUTED } }));
  (meta || []).forEach((m) => band(m, fnt({ size: 9.5, color: { argb: BODY } })));
  ws.addRow([]);

  // Table — header, zebra rows in black, totals in bold.
  const hRow = ws.addRow(head);
  hRow.height = 20;
  hRow.eachCell((cell, col) => {
    cell.font = fnt({ bold: true, color: { argb: WHITE } });
    cell.fill = solid(NAVY);
    cell.alignment = { horizontal: col === 1 ? "center" : "left", vertical: "middle", wrapText: true, ...(col === 1 ? {} : { indent: 1 }) };
    cell.border = boxBorder();
  });
  body.forEach((r, i) => {
    const total = isTotal(r);
    const vals = head.map((_, c) => {
      const v = r[c]; const t = str(v);
      if (cols[c].money && !NEUTRAL_CELL(t) && (typeof v === "number" || NUMERIC_CELL.test(t))) return typeof v === "number" ? v : toNumber(t);
      if (c === 0 && /^\d+$/.test(t)) return Number(t);
      return t;
    });
    const rr = ws.addRow(vals);
    rr.height = 18;
    for (let c = 1; c <= N; c++) {
      const cell = rr.getCell(c); const spec = cols[c - 1];
      cell.font = fnt({ bold: total, color: { argb: BLACK } });
      cell.alignment = { horizontal: c === 1 ? "center" : spec.numeric ? "right" : "left", vertical: "middle", ...(c === 1 ? {} : { indent: 1 }) };
      cell.border = boxBorder();
      if (i % 2 === 1) cell.fill = solid(ZEBRA);
      if (spec.money && typeof cell.value === "number") cell.numFmt = "#,##0";
      else if (typeof cell.value === "string") { cell.value = cell.value; if (/^\+?\d[\d\s-]*$/.test(cell.value)) cell.numFmt = "@"; }
    }
  });

  if (signatories && signatories.length) {
    ws.addRow([]); ws.addRow([]);
    band("Approved Signatory", fnt({ size: 11, bold: true, color: { argb: INK } }));
    ws.addRow([]);
    drawSignatoryBlock(wb, ws, signatories, N);
  }

  ws.headerFooter.oddFooter = `&L&8&KA0A0A0${COMPANY.name} · Confidential&R&8&KA0A0A0Page &P of &N`;
  ws.headerFooter.evenFooter = ws.headerFooter.oddFooter;
  const buf = await finishWorkbook(wb);
  triggerDownload(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), filename || "GLA-Report.xlsx");
}

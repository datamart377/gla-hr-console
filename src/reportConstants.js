/* -------------------------------------------------------------------------
   Lightweight, dependency-free report constants.

   These are imported SYNCHRONOUSLY by the app (company letterhead text and the
   approved signatories), so they must not pull in heavy libraries. The actual
   PDF/Excel generators (jsPDF, exceljs) live in reportPdf.js / bankXlsx.js and
   are loaded on demand — they read COMPANY/SIGNATORIES from here.
   ------------------------------------------------------------------------- */

// Signature images are not bundled into the app: the server sends them (with
// /api/settings) only to the roles that produce signed documents.

// Company letterhead text. Mutated in place by setReportCompany so every module
// that imported the object reference sees the current values.
export const COMPANY = {
  name: "Global Link Associates Ltd",
  lines: [
    "P.O. Box 71674, Kampala - Uganda.",
    "Tel / fax: 256-0414270704",
    "Cell: 0711506063, 0772413777",
    "Email: glassociates.ug@gmail.com",
  ],
};

// Sync the report letterhead with the editable company profile in Settings.
export function setReportCompany(c) {
  if (!c) return;
  if (c.name) COMPANY.name = c.name;
  COMPANY.lines = [
    c.address,
    c.telephone ? `Tel / fax: ${c.telephone}` : null,
    c.cell ? `Cell: ${c.cell}` : null,
    c.email ? `Email: ${c.email}` : null,
  ].filter(Boolean);
}

// Approved signatories. Each one signs on either "all" documents or only
// "payroll" payments (staff salary + supplier payment schedules, bank reports
// and payment advice). Editable in Settings; the defaults below apply until a
// company configures its own.
//   SIGNATORIES          — general documents (statements, POs, reports)
//   PAYROLL_SIGNATORIES  — payroll payments (everyone, in Settings order)
const DEFAULT_SIGNATORIES = [
  { name: "Abu-Baker Nsubuga", title: "Director, Engineering", contact: "+256772413777", email: "abubaker.nsubuga@glassociates.co.ug", scope: "all", signature: "" },
  { name: "Dr. Kimuli Ismail", title: "Managing Director", contact: "256701506063", scope: "payroll", signature: "" },
];
export let ALL_SIGNATORIES = DEFAULT_SIGNATORIES;
export let SIGNATORIES = DEFAULT_SIGNATORIES.filter((s) => s.scope !== "payroll");
export let PAYROLL_SIGNATORIES = DEFAULT_SIGNATORIES.slice();

// Replace the signatories from the editable Settings profile. Keeps only the
// entries that have a name; falls back to the defaults when none are set.
export function setReportSignatories(list) {
  if (!Array.isArray(list)) return;
  const clean = list
    .filter((s) => s && String(s.name || "").trim())
    .map((s) => ({ name: String(s.name || "").trim(), title: String(s.title || "").trim(), contact: String(s.contact || "").trim(), email: String(s.email || "").trim(), scope: s.scope === "payroll" ? "payroll" : "all", signature: isSigImage(s.signature) ? s.signature : "" }));
  if (!clean.length) return;
  ALL_SIGNATORIES = clean;
  const general = clean.filter((s) => s.scope !== "payroll");
  SIGNATORIES = general.length ? general : clean;
  PAYROLL_SIGNATORIES = clean.slice();
}

// A stored signature is an inline image data URL (PNG/JPEG).
export const isSigImage = (v) => typeof v === "string" && /^data:image\/(png|jpe?g);base64,/i.test(v);

// The small label above a document title, without repeating the title: drop any
// "·"-separated part the title already says ("Quotation" over "QUOTATION",
// "Accounts · Credit note" over "CREDIT NOTE" -> "Accounts"). "" when nothing is left.
export function titleEyebrow(eyebrow, title) {
  const norm = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const t = norm(title);
  return String(eyebrow || "").split("·").map((p) => p.trim()).filter((p) => p && !t.includes(norm(p))).join(" · ");
}

// Same person regardless of case, punctuation, spacing or word order
// ("Abu-Baker Nsubuga" == "ABUBAKER NSUBUGA" == "Nsubuga Abu Baker").
const HONORIFICS = new Set(["dr", "mr", "mrs", "ms", "miss", "eng", "engr", "prof", "hon", "sir"]);
const nameTokens = (n) => String(n || "").toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter((t) => t && !HONORIFICS.has(t));
const nameKeys = (n) => { const t = nameTokens(n); return t.length ? [t.join(""), t.slice().sort().join("")] : []; };
export function samePerson(a, b) {
  const ka = nameKeys(a), kb = nameKeys(b);
  return ka.some((k) => kb.includes(k));
}

// The signature image for whoever signs as `name`, if they are an approved
// signatory with one on file — so it appears anywhere that person signs.
export function signatureFor(name) {
  if (!nameTokens(name).length) return null;
  const s = ALL_SIGNATORIES.find((x) => x && isSigImage(x.signature) && samePerson(x.name, name));
  return s ? s.signature : null;
}

// A signatory's contact lines as printed under their name on every signed
// document: "Mobile: +256772413777" and "Email: …".
export function formatMobile(c) {
  const v = String(c || "").trim();
  if (!v) return "";
  if (/^256\d{9}$/.test(v)) return "+" + v;          // 256772413777 -> +256772413777
  if (/^0\d{9}$/.test(v)) return "+256" + v.slice(1); // 0772413777   -> +256772413777
  return v;
}
// Staff contact details from the Employee register, so a signatory who is on
// staff (e.g. Abu-Baker Nsubuga) always prints the phones and email on their
// employee record. Synced by the app whenever employees load.
let STAFF_CONTACTS = [];
export function setReportStaffContacts(employees) {
  if (!Array.isArray(employees)) return;
  STAFF_CONTACTS = employees
    .filter((e) => e && String(`${e.firstName || ""}${e.lastName || ""}`).trim())
    .map((e) => ({ id: e.id, title: String(e.jobTitle || e.position || "").trim(), name: `${e.firstName || ""} ${e.lastName || ""}`.trim(), phone: String(e.phone || "").trim(), phone2: String(e.phone2 || "").trim(), email: String(e.email || "").trim(), active: !e.exitDate && !/terminat|exit|former/i.test(String(e.status || "")) }));
}
function staffContactFor(name) {
  if (!nameTokens(name).length) return null;
  const hits = STAFF_CONTACTS.filter((e) => samePerson(e.name, name));
  return hits.find((e) => e.active) || hits[0] || null;
}
export function sigContactLines(s) {
  if (!s) return [];
  const e = staffContactFor(s.name);
  const phones = (e ? [e.phone || s.contact, e.phone2] : [s.contact]).map(formatMobile).filter(Boolean);
  const uniq = phones.filter((p, i) => phones.findIndex((q) => q.replace(/\s/g, "") === p.replace(/\s/g, "")) === i);
  const email = (e && e.email) || s.email;
  return [...uniq.map((p) => `Mobile: ${p}`), email ? `Email: ${email}` : ""].filter(Boolean);
}
// The configured signatory record for a person, if they are one.
export function signatoryFor(name) {
  return name ? ALL_SIGNATORIES.find((x) => x && samePerson(x.name, name)) || null : null;
}

// The person behind a workflow stamp ({ by: empId, name, role, at }) as they
// sign a document: an approved signatory (with their signature image) when
// they are one, otherwise their employee record (name + job title). With
// signatoryOnly, anyone who isn't an approved signatory (e.g. the shared
// HR / Admin login) signs as the company's approved signatory.
const ROLE_TITLES = { admin: "HR & Admin", hr: "HR & Admin", finance: "Finance Officer", staff: "Staff" };
const titleCase = (n) => (n && n === n.toUpperCase() ? n.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase()) : n);
export function personFor(stamp, { fallbackToSignatory = false, signatoryOnly = false } = {}) {
  if (!stamp || !(stamp.name || stamp.by)) return null;
  const emp = (stamp.by && STAFF_CONTACTS.find((x) => x.id === stamp.by)) || staffContactFor(stamp.name) || null;
  const sig = signatoryFor(stamp.name) || (emp && signatoryFor(emp.name)) || null;
  if (sig) return { ...sig, signature: isSigImage(sig.signature) ? sig.signature : null, at: stamp.at, role: stamp.role, isSignatory: true };
  if (emp && !signatoryOnly) return { name: titleCase(emp.name), title: emp.title || ROLE_TITLES[stamp.role] || "", signature: null, at: stamp.at, role: stamp.role, isSignatory: false };
  if (fallbackToSignatory && ALL_SIGNATORIES.length) {
    const s0 = SIGNATORIES[0] || ALL_SIGNATORIES[0];
    return { ...s0, signature: isSigImage(s0.signature) ? s0.signature : null, at: stamp.at, role: stamp.role, isSignatory: true };
  }
  return { name: stamp.name || "—", title: ROLE_TITLES[stamp.role] || "", signature: null, at: stamp.at, role: stamp.role, isSignatory: false };
}
// Quotations a Finance Officer (or anyone other than HR & Admin) initiated are
// signed twice: "Prepared by" (the initiator) and "Approved by" (the HR & Admin
// approver). Returns null for HR & Admin's own quotations (single signatory).
export function quoteSignatures(q) {
  const ini = q && q.initiatedBy;
  if (!ini || ["admin", "hr"].includes(ini.role)) return null;
  // "Approved by (HR & Admin)" is always signed by the HR & Admin approved
  // signatory (signature & stamp) — the approver if they are one, otherwise the
  // company's approved signatory — never by another staff member's name.
  return { preparer: personFor(ini), approver: q.approval ? personFor(q.approval, { fallbackToSignatory: true, signatoryOnly: true }) : null };
}

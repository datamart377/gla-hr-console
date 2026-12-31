// Generic CRUD router for the id + JSONB `doc` collections. Table names are a
// fixed whitelist (never interpolated from user input). The API returns each
// record as { ...doc, id } — the exact shape the web client already consumes.
//
// Authorization model:
//   • admin — full CRUD on every collection.
//   • hr / finance ("management") — CRUD where their live role (Settings ->
//     Roles & Permissions) allows it; elsewhere the staff self-service rules
//     below apply, and roles without Payroll see no one else's pay figures.
//   • staff — self-service only: they may read their OWN records, create their
//     own leave / attendance / advance requests, and submit profile-change
//     drafts. They can never read or write other people's data, and payroll
//     runs are reshaped to expose only the staff member's own row.
import { Router } from "express";
import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { audit, onRecordDeleted } from "../security/ids.js";
import { sendEventMail } from "../email.js";
import { roleById as defaultRoleById } from "../data.js";

const rowToRecord = (r) => ({ ...r.doc, id: r.id });

// prefix for generated ids, per resource
const PREFIXES = {
  employees: "GLA", leave: "LR", attendance: "AT", appraisals: "AP",
  ledger_columns: "col", payroll_runs: "PR", suppliers: "SUP",
  supplier_schedule: "SL", supplier_runs: "SPR", advances: "ADV",
  stock_items: "STK", stock_movements: "MOV", stock_closings: "CLS",
  bank_approvals: "BAPP", requisitions: "REQ", quotations: "QUO", clients: "CLI", credit_notes: "CN",
  opcost_beneficiaries: "OPC", opcost_schedule: "OPL", opcost_runs: "OPR",
  tenancy_meta: "TM", tenancy_properties: "PRP", tenancy_tenants: "TEN", tenancy_leases: "LSE",
  tenancy_payments: "PAY", tenancy_charges: "CHG", tenancy_maintenance: "MNT",
};

// The Administrator's personal tenancy records: visible to the Admin role only.
// No role permission can open them up, and staff self-service never applies.
const ADMIN_ONLY = new Set(["tenancy_meta", "tenancy_properties", "tenancy_tenants", "tenancy_leases", "tenancy_payments", "tenancy_charges", "tenancy_maintenance"]);

const genId = (table) => {
  const prefix = PREFIXES[table] || "REC";
  const rand = Date.now().toString(36).toUpperCase().slice(-5) + Math.floor(Math.random() * 90 + 10);
  return `${prefix}-${rand}`;
};

// ---- Role / ownership policy ----------------------------------------------
const MGMT = new Set(["admin", "hr", "finance"]);
const isMgmt = (req) => MGMT.has(req.user && req.user.role);

// ---- Live role permissions (Settings -> Roles & Permissions) ---------------
// Management users (hr / finance) only get management powers on a collection
// when their LIVE role allows it; otherwise they fall back to the same
// self-service rules as staff (own records only). Admin is always full access.
// Absent keys count as allowed, matching the web client's can()/canDo().
let rolesCache = { at: 0, roles: null };
export function resetRolesCache() { rolesCache = { at: 0, roles: null }; }
export async function liveRole(roleId) {
  const now = Date.now();
  if (!rolesCache.roles || now - rolesCache.at > 10000) {
    try {
      const { rows } = await query(`SELECT value FROM settings WHERE key = 'app'`);
      const r = rows[0] && rows[0].value && rows[0].value.roles;
      rolesCache = { at: now, roles: Array.isArray(r) ? r : [] };
    } catch { rolesCache = { at: now, roles: rolesCache.roles || [] }; }
  }
  // Until roles are saved in Settings, apply the built-in defaults (the same ones
  // the app shows) rather than allowing everything.
  return rolesCache.roles.find((x) => x && x.id === roleId) || defaultRoleById(roleId) || null;
}
export const permits = (role, gate) => !role || !gate || ((role[gate[0]] || {})[gate[1]] !== false);
// Without these, a management user reads the collection like staff would.
const READ_GATE = { payroll_runs: ["modules", "payroll"], quotations: ["modules", "quotations"], clients: ["modules", "quotations"], credit_notes: ["modules", "quotations"],
  opcost_beneficiaries: ["modules", "opcosts"], opcost_schedule: ["modules", "opcosts"], opcost_runs: ["modules", "opcosts"] };
// Operating Costs beneficiaries are added and edited by HR & Admin only.
const HR_ADMIN_WRITE = new Set(["opcost_beneficiaries"]);
// Without these, a management user writes the collection like staff would.
const WRITE_GATE = {
  employees: ["actions", "editEmployees"],
  leave: ["actions", "approveLeave"],
  payroll_runs: ["actions", "processPayroll"],
  ledger_columns: ["actions", "processPayroll"],
  advances: ["actions", "manageAdvances"],
  attendance: ["actions", "manageAttendance"],
  suppliers: ["actions", "manageSuppliers"],
  supplier_schedule: ["actions", "manageSuppliers"],
  stock_items: ["actions", "manageStock"],
  stock_movements: ["actions", "manageStock"],
  stock_closings: ["actions", "manageStock"],
  quotations: ["modules", "quotations"],
  clients: ["modules", "quotations"],
  credit_notes: ["modules", "quotations"],
  opcost_beneficiaries: ["modules", "opcosts"],
  opcost_schedule: ["modules", "opcosts"],
  opcost_runs: ["modules", "opcosts"],
};
// Does this user act with management powers on `table` for `mode`?
async function mgmtFor(req, table, mode) {
  if (!isMgmt(req)) return false;
  if (req.user.role === "admin") return true;
  const role = await liveRole(req.user.role);
  if (mode === "delete") return permits(role, ["actions", "deleteRecords"]) && permits(role, WRITE_GATE[table]);
  if (mode === "read") return permits(role, READ_GATE[table]);
  return permits(role, WRITE_GATE[table]) && permits(role, READ_GATE[table]);
}
// Salary is payroll data: roles without the Payroll module don't receive other
// people's pay figures inside employee records.
async function seesPay(req) {
  if (!isMgmt(req) || req.user.role === "admin") return isMgmt(req);
  return permits(await liveRole(req.user.role), ["modules", "payroll"]);
}
// Personal details are HR data: management roles without the Employees module
// (e.g. Finance) get only what their work needs — name, job, contacts, bank
// details, leave balances — never ID numbers, birth dates, family, health,
// religion, history or documents. Everyone always sees their own full record.
async function seesPersonal(req) {
  if (!isMgmt(req) || req.user.role === "admin") return isMgmt(req);
  return permits(await liveRole(req.user.role), ["modules", "employees"]);
}
const WORK_FIELDS = ["id", "firstName", "lastName", "jobTitle", "position", "department", "status", "email", "phone", "phone2",
  "gender", "roleId", "role", "isSupervisor", "supervisorIds", "contractType", "employmentDate", "exitDate", "exitType", "payrollExcluded",
  "bankName", "bankAccount", "bankBranch", "bankDetails", "annualUsed", "sickUsed", "station", "site", "photo"];
function stripPersonal(rec, empId) {
  if (!rec || rec.id === empId) return rec;
  return Object.fromEntries(WORK_FIELDS.filter((k) => k in rec).map((k) => [k, rec[k]]));
}
function stripPay(rec, empId) {
  if (!rec || rec.id === empId) return rec;
  const { grossSalary, custom, ...rest } = rec;
  if (rest.terms && typeof rest.terms === "object") { const { entrySalary, ...t } = rest.terms; rest.terms = t; }
  return rest;
}

// Purchase orders: anyone other than HR/Admin (e.g. Finance) prepares POs for
// HR & Admin approval — their create/edit always lands as "pending_approval".
// Only HR/Admin issue (approve) or reject; the approval is stamped here.
// A purchase order states how it will be paid: method → option → details.
const PO_PAY_OPTIONS = { Cash: ["Cash at Counter", "Mobile Money", "Cheque"], Credit: ["Postdated Cheque", "Bank Transfer"] };
const PO_PAY_KEYS = ["paymentMethod", "paymentOption", "momoProvider", "chequeNo", "chequeBank", "chequeBankOther"];
function poPaymentProblem(po) {
  if (!PO_PAY_OPTIONS[po.paymentMethod]) return "Choose a payment method (Cash or Credit).";
  if (!PO_PAY_OPTIONS[po.paymentMethod].includes(po.paymentOption)) return "Choose a payment option for the payment method.";
  if (po.paymentOption === "Mobile Money" && !["MTN", "Airtel", "Other"].includes(po.momoProvider)) return "Choose the mobile money provider.";
  if (["Cheque", "Postdated Cheque"].includes(po.paymentOption)) {
    if (!String(po.chequeNo || "").trim()) return "Enter the cheque number.";
    if (!String(po.chequeBank || "").trim()) return "Choose the cheque's bank.";
    if (po.chequeBank === "Other" && !String(po.chequeBankOther || "").trim()) return "Enter the cheque's bank name.";
  }
  return null;
}
// Keep only the details that apply to the chosen option.
function tidyPoPayment(po) {
  if (po.paymentOption !== "Mobile Money") po.momoProvider = "";
  if (!["Cheque", "Postdated Cheque"].includes(po.paymentOption)) { po.chequeNo = ""; po.chequeBank = ""; po.chequeBankOther = ""; }
  else if (po.chequeBank !== "Other") po.chequeBankOther = "";
}
async function shapePurchaseOrder(req, patch, existing) {
  const now = new Date().toISOString();
  // New orders, and any change to the payment details, must be complete.
  if (!existing || PO_PAY_KEYS.some((k) => k in patch)) {
    const merged = { ...(existing || {}), ...patch };
    const problem = poPaymentProblem(merged);
    if (problem) return { error: problem };
    PO_PAY_KEYS.forEach((k) => { patch[k] = String(merged[k] || "").trim(); });
    tidyPoPayment(patch);
  }
  const approver = isHrAdmin(req);
  const out = { ...patch };
  if (!approver) {
    delete out.approval;
    out.status = "pending_approval";
    out.rejection = null;
    out.approval = null;
    out.submittedAt = now;
    return out;
  }
  if (out.status === "issued" && !(existing && existing.status === "issued")) {
    out.approval = { by: req.user.empId || "", name: req.user.name || (out.approval && out.approval.name) || "HR & Admin", at: now };
    out.rejection = null;
  }
  if (out.status === "rejected") {
    const r = out.rejection || {};
    out.rejection = { by: req.user.empId || "", name: req.user.name || r.name || "HR & Admin", at: now, reason: String(r.reason || "").slice(0, 500) };
  }
  return out;
}

// ---- Credit notes ---------------------------------------------------------
// Issued by HR & Admin to correct an invoice raised in URA's EFRIS system. Each
// line references the EFRIS invoice (FDN + date); the refund is computed here.
// Draft -> issued (locked, signed) -> void (with a reason). Never edited once issued.
// Numbers are assigned here: the next CN-NNN-YY for the issue year — the lowest
// number not held by any credit note on record (voided notes keep theirs, so a
// number is never used twice). Never taken from the client.
async function lowestFreeCreditNoteNo(date, exceptId) {
  const yy = /^\d{4}-/.test(String(date || "")) ? String(date).slice(2, 4) : String(new Date().getFullYear()).slice(-2);
  const { rows } = await query(
    `SELECT doc->>'cnNo' AS no FROM credit_notes WHERE id <> $1`, [exceptId || ""]);
  const used = new Set(rows.map((r) => { const m = /^C[NH]-(\d+)-(\d{2})$/i.exec(String(r.no || "").trim()); return m && m[2] === yy ? Number(m[1]) : 0; }));
  let n = 1; while (used.has(n)) n++;
  return `CN-${String(n).padStart(3, "0")}-${yy}`;
}
// Per-key request serialisation (single server instance): used so two
// clock-in requests from the same person can't both be written at once.
const keyLocks = new Map();
function holdKeyLock(key, res) {
  const prev = keyLocks.get(key) || Promise.resolve();
  let release;
  const mine = new Promise((r) => { release = r; });
  const tail = prev.then(() => mine);
  keyLocks.set(key, tail);
  let done = false;
  const free = () => { if (!done) { done = true; release(); if (keyLocks.get(key) === tail) keyLocks.delete(key); } };
  res.on("finish", free); res.on("close", free);
  setTimeout(free, 15000).unref?.();
  return prev;
}
const hhmmToMin = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || "")); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
// A GPS clock-in for the same person, day and site within a few minutes of an
// existing one is a repeat (double tap / retry on a slow network), not a new
// clock-in: the existing record is returned instead of writing another.
const CLOCKIN_REPEAT_MIN = 5;
async function findRepeatClockIn(body) {
  if (!body || !body.empId || !body.date || !body.clockIn || body.lat == null) return null;
  const t = hhmmToMin(body.clockIn);
  const { rows } = await query(
    `SELECT id, doc FROM attendance WHERE doc->>'empId' = $1 AND doc->>'date' = $2 AND COALESCE(doc->>'site', '') = $3`,
    [String(body.empId), String(body.date), String(body.site || "")]);
  return rows.map(rowToRecord).find((r) => { const u = hhmmToMin(r.clockIn); return t != null && u != null && Math.abs(t - u) < CLOCKIN_REPEAT_MIN; }) || null;
}

// Credit note numbers are "lowest free" — serialise saves so two people saving
// at the same moment can't both be given the same number. The lock is held
// until the response is sent (the row is written by then).
let cnLockTail = Promise.resolve();
function holdCreditNoteLock(res) {
  let release;
  const mine = new Promise((r) => { release = r; });
  const wait = cnLockTail;
  cnLockTail = cnLockTail.then(() => mine);
  let done = false;
  const free = () => { if (!done) { done = true; release(); } };
  res.on("finish", free); res.on("close", free);
  setTimeout(free, 15000).unref?.(); // never wedge on a stuck request
  return wait;
}
async function shapeCreditNote(req, patch, existing) {
  const now = new Date().toISOString();
  const me = { by: req.user.empId || "", name: req.user.name || req.user.email || "", role: req.user.role, at: now };
  const out = { ...patch };
  const voidReason = out.voidReason; delete out.voidReason;
  delete out.issuedBy; delete out.voided; delete out.createdBy;
  delete out.cnNo; // system-generated, never set by the client
  const cur = existing || {};
  const from = existing ? (cur.status || "draft") : null;
  const next = out.status || from || "draft";
  if (!["draft", "issued", "void"].includes(next)) return { error: "Unknown credit note status." };
  const content = ["clientId", "client", "buyerTin", "attn", "date", "currency", "lines", "notes"];
  if ("attn" in out) out.attn = String(out.attn || "").trim().slice(0, 120);
  const editsContent = !existing || content.some((k) => k in out && JSON.stringify(out[k]) !== JSON.stringify(cur[k]));
  if (existing && from !== "draft" && editsContent) return { error: "An issued credit note can't be changed. Void it and issue a new one." };
  if (from === "void") return { error: "This credit note has been voided." };
  if (from === "issued" && next === "draft") return { error: "An issued credit note can't go back to draft — void it instead." };
  if (!existing) out.createdBy = me;
  const doc = { ...cur, ...out };
  if (editsContent || next === "issued") {
    const { rows: cl } = await query(`SELECT doc FROM clients WHERE id = $1`, [doc.clientId || ""]);
    if (!cl.length) return { error: "Choose the client (buyer) from the Client register." };
    out.client = cl[0].doc.name || doc.client || "";
    // The buyer TIN always comes from the client record, never typed on the note.
    out.buyerTin = String(cl[0].doc.tin || "").trim();
    if (next === "issued" && !String(doc.attn || "").trim()) return { error: "Enter who the credit note is for at the client (Attn)." };
    if (next === "issued" && !out.buyerTin) return { error: `${out.client || "This client"} has no TIN on record. Add the TIN in the Client register before issuing the credit note.` };
    const lines = Array.isArray(doc.lines) ? doc.lines : [];
    if (!lines.length) return { error: "Add at least one EFRIS invoice to credit." };
    const clean = [];
    for (const [i, l] of lines.entries()) {
      const n = i + 1;
      const inv = Number(l.invoicedAmount) || 0, ok = Number(l.approvedValue);
      if (!String(l.fdn || "").trim()) return { error: `Line ${n}: enter the EFRIS invoice number (FDN).` };
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(l.invoiceDate || ""))) return { error: `Line ${n}: enter the EFRIS invoice date.` };
      if (!(inv > 0)) return { error: `Line ${n}: enter the amount invoiced in EFRIS.` };
      if (!(ok >= 0) || l.approvedValue === "" || l.approvedValue == null) return { error: `Line ${n}: enter the approved (correct) invoice value.` };
      if (ok >= inv) return { error: `Line ${n}: the approved value must be less than the invoiced amount — a credit note reduces what was invoiced.` };
      if (!String(l.remarks || "").trim()) return { error: `Line ${n}: say why the invoice is being credited.` };
      clean.push({ invoiceDate: l.invoiceDate, fdn: String(l.fdn).trim().slice(0, 40), glaRef: String(l.glaRef || "").trim().slice(0, 40), remarks: String(l.remarks).trim().slice(0, 300), invoicedAmount: Math.round(inv), approvedValue: Math.round(ok), refund: Math.round(inv - ok) });
    }
    out.lines = clean;
    out.refundTotal = clean.reduce((a, l) => a + l.refund, 0);
    // Assign the number on creation; keep it unless the draft's issue year changes.
    const yy = String(doc.date || "").slice(2, 4);
    const keep = existing && cur.cnNo && String(cur.cnNo).slice(-2) === yy;
    out.cnNo = keep ? cur.cnNo : await lowestFreeCreditNoteNo(doc.date, existing ? cur.id : "");
  }
  if (next === "issued" && from !== "issued") out.issuedBy = me;
  if (next === "void" && from !== "void") {
    if (from !== "issued") return { error: "Only an issued credit note can be voided — delete a draft instead." };
    if (!String(voidReason || "").trim()) return { error: "Give a reason for voiding this credit note." };
    out.voided = { ...me, reason: String(voidReason).trim().slice(0, 300) };
  }
  out.status = next;
  return { out };
}

// ---- Quotation approval -------------------------------------------------
// HR & Admin approve quotations initiated by other roles (e.g. Finance). Until
// approved a quotation stays a draft (prints with a DRAFT watermark and no
// signature). Approval/rejection stamps are set here, never trusted from the client.
const QUOTE_STATES = ["draft", "pending_approval", "approved", "sent", "accepted", "declined"];
const QUOTE_CONTENT = new Set(["client", "clientId", "attn", "scope", "sites", "quoteNo", "date", "validityDays", "currency", "vatRate", "lineItems", "notes", "discountType", "discountValue", "revisionReason"]);
// Revision bookkeeping is the server's: these fields are never taken from a client.
const QUOTE_REVISION_KEYS = ["revision", "revisionOf", "supersededBy"];
// A revision keeps the original's reference (Gla/001/26) and gets the next
// revision number. Only the latest, issued version can be revised, and only one
// revision may be in progress at a time.
async function prepareRevision(body) {
  QUOTE_REVISION_KEYS.forEach((k) => delete body[k]);
  if (!body.previousId) { delete body.previousId; return null; }
  const { rows } = await query(`SELECT id, doc FROM quotations WHERE id = $1`, [body.previousId]);
  if (!rows.length) return "The quotation being revised no longer exists.";
  const prev = rows[0].doc || {};
  if (prev.supersededBy) return "That version has already been superseded — revise the latest revision instead.";
  if (!["approved", "sent", "declined", "accepted"].includes(prev.status)) return "Only an approved or sent quotation can be revised. Edit the draft instead.";
  if (!String(body.revisionReason || "").trim()) return "Say what changed in this revision (e.g. 5% discount agreed with the client).";
  const root = prev.revisionOf || rows[0].id;
  const fam = await query(`SELECT doc FROM quotations WHERE id = $1 OR doc->>'revisionOf' = $1`, [root]);
  if (fam.rows.some((r) => r.doc && r.doc.previousId && ["draft", "pending_approval"].includes(r.doc.status) && !r.doc.supersededBy)) {
    return "A revision of this quotation is already in progress. Finish or delete it first.";
  }
  const maxRev = fam.rows.reduce((m, r) => Math.max(m, Number(r.doc && r.doc.revision) || 0), 0);
  body.quoteNo = prev.quoteNo;          // the identifier never changes
  body.clientId = prev.clientId;
  body.revision = maxRev + 1;
  body.revisionOf = root;
  body.revisionReason = String(body.revisionReason).trim().slice(0, 300);
  return null;
}
// Once a revision is approved (or sent), the version it revises is superseded.
async function supersedePrevious(doc, id) {
  if (!doc || !doc.previousId || !["approved", "sent", "accepted"].includes(doc.status)) return;
  await query(
    `UPDATE quotations SET doc = doc || jsonb_build_object('supersededBy', $2::text), updated_at = now()
      WHERE id = $1 AND COALESCE(doc->>'supersededBy', '') = ''`,
    [doc.previousId, id],
  );
}
// Moves a non-approver may make: from -> allowed next states.
const QUOTE_STAFF_MOVES = {
  draft: ["draft", "pending_approval"],
  pending_approval: ["pending_approval", "draft"], // draft = withdraw
  approved: ["approved", "sent", "accepted", "declined"],
  sent: ["sent", "accepted", "declined"],
  accepted: ["accepted"],
  declined: ["declined"],
};
// Outcome of an issued quotation: "accepted" is shown as Awarded and needs the
// client's order number; "declined" is shown as Rejected and needs a remark.
const ORDER_NO_RE = /^(?=.*[A-Za-z0-9])[A-Za-z0-9][A-Za-z0-9\-\/.]{0,39}$/;
function shapeQuotation(req, patch, existing) {
  const now = new Date().toISOString();
  const approver = isHrAdmin(req);
  const me = { by: req.user.empId || "", name: req.user.name || req.user.email || "", role: req.user.role, at: now };
  const out = { ...patch };
  const rejectReason = out.rejectReason; delete out.rejectReason;
  delete out.approval; delete out.rejection; delete out.initiatedBy; delete out.submittedAt; delete out.needsApproval; delete out.outcome;
  const cur = existing || {};
  const from = existing ? (QUOTE_STATES.includes(cur.status) ? cur.status : "draft") : null;
  let next = "status" in out ? out.status : (from || "draft");
  const editsContent = !existing || Object.keys(out).some((k) => QUOTE_CONTENT.has(k) && JSON.stringify(out[k]) !== JSON.stringify(cur[k]));
  // Revisions and discounted quotations always need an explicit HR & Admin
  // approval — even when HR or Admin prepared them.
  const isRevision = !!(out.previousId || cur.previousId);
  const discounted = (Number("discountValue" in out ? out.discountValue : cur.discountValue) || 0) > 0;
  const needsExplicit = isRevision || discounted;
  // An issued quotation is never edited in place: changes go through Revise (and approval).
  if (existing && editsContent && ["approved", "sent", "accepted", "declined"].includes(from)) {
    return { error: "This quotation has been approved, so it can't be changed directly. Use Revise — the revision goes to HR & Admin for approval." };
  }
  if (approver) {
    if (needsExplicit) {
      // Approval must be its own step (the Approve action), never a side effect of saving changes.
      if (editsContent && ["approved", "sent"].includes(next)) next = "pending_approval";
    } else if (!existing && ["draft", "pending_approval"].includes(next)) {
      next = "approved"; // HR & Admin's own plain quotations are approved by them by default
    } else if (existing && from === "draft" && next === "draft" && !cur.needsApproval) {
      next = "approved"; // ...including one of their own drafts saved again
    }
  }
  if (!QUOTE_STATES.includes(next)) return { error: "Unknown quotation status." };
  if (!existing) { out.initiatedBy = me; out.needsApproval = !approver || needsExplicit; }
  else if (needsExplicit && editsContent && !cur.needsApproval) out.needsApproval = true;
  if (!approver) {
    if (!existing && !["draft", "pending_approval"].includes(next)) return { error: "Save the quotation as a draft or submit it to HR & Admin for approval." };
    if (existing && !(QUOTE_STAFF_MOVES[from] || []).includes(next)) {
      return { error: from === "pending_approval" || from === "draft" ? "Only HR & Admin can approve a quotation." : "That change isn't allowed for this quotation." };
    }
    // Finance may keep editing a quotation while it awaits approval; it stays in the queue.
  }
  // Awarded / Rejected — only from an approved or sent quotation, with the details.
  if (["accepted", "declined"].includes(next) && next !== from) {
    if (!["approved", "sent", "accepted", "declined"].includes(from || "")) return { error: "Only an approved or sent quotation can be marked Awarded or Rejected." };
    if (next === "accepted") {
      const orderNo = String(out.orderNo || "").trim();
      if (!ORDER_NO_RE.test(orderNo)) return { error: "Enter the client's order number (letters and numbers; - / . allowed, no spaces)." };
      out.orderNo = orderNo; out.outcomeRemark = "";
    } else {
      const remark = String(out.outcomeRemark || "").trim();
      if (!remark) return { error: "Add a remark explaining why the quotation was rejected." };
      out.outcomeRemark = remark.slice(0, 500); out.orderNo = "";
    }
    out.outcome = { status: next, orderNo: out.orderNo, remark: out.outcomeRemark, by: me.by, name: me.name, role: me.role, at: now };
    out.decidedAt = now;
  } else {
    delete out.orderNo; delete out.outcomeRemark; // only set together with the outcome
  }
  out.status = next;
  if (next === "pending_approval" && from !== "pending_approval") { out.submittedAt = now; out.rejection = null; }
  // HR/Admin approving — or sending directly, which is approval too.
  if (approver && ["approved", "sent"].includes(next) && !cur.approval && !["approved", "sent", "accepted", "declined"].includes(from || "")) {
    out.approval = { ...me };
    out.rejection = null;
  }
  // HR/Admin returning it to the initiator with a reason.
  if (approver && next === "draft" && from === "pending_approval") {
    out.rejection = { ...me, reason: String(rejectReason || "").slice(0, 500) };
  }
  return { out };
}

// Final (second-level) requisition approvers: HR & Admin only.
const isHrAdmin = (req) => ["admin", "hr"].includes(req.user && req.user.role);
// First-level requisition approver: any employee flagged isSupervisor (looked up live).
async function actorIsSupervisor(req) {
  if (!req.user || !req.user.empId) return false;
  try {
    const { rows } = await query(`SELECT doc FROM employees WHERE id = $1`, [req.user.empId]);
    return !!(rows[0] && rows[0].doc && rows[0].doc.isSupervisor);
  } catch { return false; }
}
// Can this employee give first-level approval on this requisition? It uses the
// approver pool snapshotted on the requisition (any one of several assigned
// supervisors may act, so a request isn't stuck when one is away). When no pool
// was recorded, it falls back to "any flagged supervisor". Never the requester.
function canSuperviseRec(rec, empId, isSup) {
  if (!empId || !rec || rec.requesterId === empId) return false;
  const pool = Array.isArray(rec.supervisorIds) ? rec.supervisorIds : [];
  if (pool.length) return pool.includes(empId);
  return !!isSup;
}
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]));
// Uploaded files (stored inline as data: URLs) are limited to document and
// photo types. Web pages, SVG, scripts and XML are refused so an attachment
// can never run code when it is opened.
const SAFE_UPLOAD_TYPES = new Set([
  "image/png", "image/jpeg", "image/jpg", "image/gif", "image/webp", "image/heic", "image/heif", "image/bmp",
  "application/pdf", "text/csv", "text/plain", "application/octet-stream", "application/zip",
  "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);
const MAX_REQ_DOC_BYTES = 8 * 1024 * 1024;
function uploadProblem(name, dataUrl, maxBytes) {
  const m = /^data:([\w.+-]+\/[\w.+-]+);base64,/.exec(String(dataUrl || ""));
  if (!m) return `"${name}" is not a valid file upload.`;
  if (!SAFE_UPLOAD_TYPES.has(m[1].toLowerCase())) return `"${name}" can't be attached — use an image, PDF, Word, Excel or CSV file.`;
  if (dataUrl.length > maxBytes * 1.4) return `"${name}" is too large — attachments must be ${Math.round(maxBytes / 1048576)} MB or less.`;
  return null;
}
// Requisition attachments: validated uploads; a document sent back without its
// bytes (list views drop them) keeps the bytes already stored.
function cleanReqDocs(list, existing) {
  const pool = new Map((Array.isArray(existing) ? existing : []).filter((d) => d && d.dataUrl).map((d) => [`${d.name}|${Number(d.size) || 0}`, d]));
  let problem = null;
  const docs = (Array.isArray(list) ? list : []).slice(0, 12).filter((d) => d && typeof d === "object").map((d) => {
    const meta = { name: String(d.name || "file").slice(0, 200), size: Number(d.size) || 0, type: String(d.type || "").slice(0, 100) };
    if (typeof d.dataUrl === "string" && d.dataUrl) {
      const bad = uploadProblem(meta.name, d.dataUrl, MAX_REQ_DOC_BYTES);
      if (bad) { problem = problem || bad; return null; }
      return { ...meta, dataUrl: d.dataUrl };
    }
    const kept = pool.get(`${meta.name}|${meta.size}`);
    return kept ? { ...meta, dataUrl: kept.dataUrl } : null;
  }).filter(Boolean);
  return { docs, problem };
}

// Drop inline file bytes (dataUrl) from a requisition's documents for list views,
// keeping only the metadata needed to show "N files" and the file names.
const stripReqDocs = (r) => (Array.isArray(r.documents) && r.documents.length)
  ? { ...r, documents: r.documents.map((d) => ({ name: d.name, size: d.size, type: d.type || "" })) }
  : r;

// Staff-file attachments (e.g. a scanned certificate on an academic
// qualification) are stored inline on the row as document: {name, size, type,
// dataUrl}. List views send metadata only; the staff file fetches the record.
const isDocObj = (d) => d && typeof d === "object" && !Array.isArray(d) && typeof d.name === "string" && ("dataUrl" in d || "size" in d);
const EMP_DOC_ARRAYS = ["academicQualifications", "professionalSpecialization", "professionalMembership", "employmentHistory"];
const mapEmpDocs = (rec, fn) => {
  if (!rec || typeof rec !== "object") return rec;
  const walk = (o) => {
    let out = o;
    EMP_DOC_ARRAYS.forEach((k) => {
      if (!Array.isArray(o[k]) || !o[k].some((r) => r && isDocObj(r.document))) return;
      if (out === o) out = { ...o };
      out[k] = o[k].map((r) => (r && isDocObj(r.document) ? { ...r, document: fn(r.document) } : r));
    });
    return out;
  };
  let out = walk(rec);
  if (rec.profileDraft && typeof rec.profileDraft === "object") {
    const d = walk(rec.profileDraft);
    if (d !== rec.profileDraft) out = { ...out, profileDraft: d };
  }
  return out;
};
const stripEmpDocs = (rec) => mapEmpDocs(rec, (d) => ({ name: d.name, size: Number(d.size) || 0, type: d.type || "", stored: !!d.dataUrl }));
// A save made from a list-view copy carries document metadata without the
// bytes: put the stored bytes back (matched by name + size) so editing a record
// never loses its attachments. Oversized or non-data: URLs are refused.
const MAX_EMP_DOC_BYTES = 6 * 1024 * 1024;
function restoreEmpDocs(patch, existing) {
  const pool = new Map();
  const collect = (o) => o && EMP_DOC_ARRAYS.forEach((k) => (Array.isArray(o[k]) ? o[k] : []).forEach((r) => {
    const d = r && r.document;
    if (isDocObj(d) && typeof d.dataUrl === "string" && d.dataUrl) pool.set(`${d.name}|${Number(d.size) || 0}`, d);
  }));
  collect(existing); collect(existing && existing.profileDraft);
  let problem = null;
  const out = mapEmpDocs(patch, (d) => {
    const meta = { name: String(d.name).slice(0, 200), size: Number(d.size) || 0, type: String(d.type || "").slice(0, 100) };
    if (typeof d.dataUrl === "string" && d.dataUrl) {
      const bad = uploadProblem(meta.name, d.dataUrl, MAX_EMP_DOC_BYTES);
      if (bad) { problem = bad.replace(/attachments must be \d+ MB/, "documents must be 5 MB"); return meta; }
      return { ...meta, dataUrl: d.dataUrl };
    }
    const kept = pool.get(`${meta.name}|${meta.size}`);
    return kept ? { ...meta, dataUrl: kept.dataUrl } : meta;
  });
  return { out, problem };
}

// Tables a staff user may read, limited to rows they own. "__self__" means the
// employee record whose id equals their empId; otherwise the named doc field
// must equal their empId.
const OWN_FIELD = { employees: "__self__", leave: "empId", attendance: "empId", advances: "empId", appraisals: "empId", requisitions: "requesterId" };
// Non-sensitive configuration a staff user may read in full.
const STAFF_CONFIG_READ = new Set(["ledger_columns"]);
// Tables a staff user may create a row in (ownership is forced to their empId).
const STAFF_CREATE = new Set(["leave", "attendance", "advances", "requisitions"]);
// Fields a staff user may change on their OWN row. undefined => no updates
// allowed; a Set => only those fields; null => any field on their own row.
const STAFF_UPDATE_FIELDS = {
  // "Update My Details" saves straight to the record: the self-editable profile
  // fields (never salary, role, department, job title or status) plus the
  // change log. Mirrors PROFILE_*_FIELDS in the web client.
  employees: new Set([
    "firstName", "lastName", "gender", "dob", "nationalId", "maritalStatus", "religion", "disability", "nationality",
    "phone", "phone2", "email", "address", "fileNumber", "tin", "nssfNumber", "bankName", "bankAccount", "bankBranch",
    "emergencyName", "emergencyRelation", "emergencyPhone", "nextOfKinName", "nextOfKinDetails",
    "origin", "residence", "contact",
    "academicQualifications", "bankDetails", "employmentHistory", "professionalSpecialization", "professionalMembership", "children", "nextOfKin",
    "profileDraft", "profileStatus", "profileSubmittedAt", "profileUpdatedAt", "profileChanges",
  ]),
  leave: new Set(["returnedAt"]),
  // Staff never edit a clock-in after it is recorded (times and places are
  // evidence); HR & Admin correct attendance when needed.
};

// What a staff member's own new request may contain. Leave and advance
// requests always start as Pending with no decision recorded — only HR &
// Admin (or Finance for advances) decide them. A clock-in is stamped with the
// server's date and time (Kampala), so a phone's clock can't back-date it.
const kampalaNow = () => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Kampala", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
};
function staffCreateRules(table, body) {
  const today = kampalaNow().date;
  if (table === "leave") {
    Object.assign(body, { status: "Pending", requestedAt: today, decidedBy: "", decidedAt: "", decisionNote: "", returnedAt: "" });
    delete body.approvedBy; delete body.approvedAt;
  } else if (table === "advances") {
    Object.assign(body, { status: "Pending", requestedAt: today, decidedBy: "", decidedAt: "", approvedAmount: null, approvedMonths: null, startMonth: "", note: "" });
    ["disbursed", "disbursedAt", "disbursedBy", "recovered", "paidAt"].forEach((k) => delete body[k]);
  } else if (table === "attendance") {
    const now = kampalaNow();
    Object.assign(body, { date: now.date, clockIn: now.time, clockOut: "", overtime: 0 });
    if (!["Present", "Field"].includes(body.status)) body.status = "Field";
    ["approved", "approvedBy", "manual", "editedBy", "editedAt"].forEach((k) => delete body[k]);
  }
}

const owns = (table, rec, empId) => {
  const f = OWN_FIELD[table];
  if (!f || !empId) return false;
  return f === "__self__" ? rec.id === empId : rec[f] === empId;
};

// Reshape a record so a staff user never sees other people's data inside it.
function shapeForStaff(table, rec, empId) {
  if (table === "payroll_runs" || table === "supplier_runs") {
    const rows = Array.isArray(rec.rows) ? rec.rows.filter((r) => r.empId === empId) : [];
    return { ...rec, rows, totals: null };
  }
  return rec;
}

// ---- Clients & quotations -------------------------------------------------
// A quotation must be raised against an existing client: clientId is required
// and the printed client name is always taken from the client record.
const normName = (v) => String(v || "").trim().toLowerCase().replace(/\s+/g, " ");
async function linkQuoteClient(doc, creating) {
  if (!creating && !("clientId" in doc) && !("client" in doc)) return null; // e.g. a status change
  const clientId = String(doc.clientId || "").trim();
  if (!clientId) return "Choose an existing client for this quotation (add the client first if they're new).";
  const { rows } = await query(`SELECT doc FROM clients WHERE id = $1`, [clientId]);
  if (!rows.length) return "That client no longer exists. Choose an existing client for this quotation.";
  doc.clientId = clientId;
  doc.client = rows[0].doc.name || doc.client || "";
  return null;
}
async function clientNameTaken(name, exceptId) {
  const { rows } = await query(`SELECT id, doc->>'name' AS name FROM clients`);
  return rows.some((r) => r.id !== exceptId && normName(r.name) === normName(name));
}

// ---- Requisitions: dedicated create + approval-transition handlers ---------
// Ownership and approval state are stamped server-side, never trusted from the
// client, so no one can self-approve or forge another person's request.
const REQ_ROLE_LABEL = { admin: "Administrator", hr: "HR & Admin", finance: "Finance Officer", staff: "Staff" };
// Best-effort email to the requisition's initiator; never blocks the action.
function notifyInitiator(rec, data) {
  if (!rec || !rec.requesterId) return;
  sendEventMail({ type: "requisition_update", empId: rec.requesterId, data: { ref: rec.id, subject: rec.subject || "", ...data } })
    .catch((e) => console.error("requisition notify failed:", e && e.message ? e.message : e));
}

// Title and department for a management login with no staff record (same as the form).
const ROLE_REQUESTER = { admin: ["Systems Administrator", "Administration"], hr: ["HR Officer", "HR & Admin"], finance: ["Finance Officer", "Finance"] };

async function createRequisition(req, res, next) {
  try {
    const empId = req.user.empId;
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const emp = await query(`SELECT doc FROM employees WHERE id = $1`, [empId]);
    const e = (emp.rows[0] && emp.rows[0].doc) || {};
    const now = new Date().toISOString();
    // Workflow: Initiator → Finance (first approval) → HR & Admin → Finance (payment).
    // Requests raised by a Finance Officer skip the Finance approval level and
    // go straight to HR & Admin.
    const financeDirect = req.user.role === "finance";
    const status = body.status === "draft" ? "draft" : (financeDirect ? "pending_admin" : "pending_supervisor");
    // Requester details come from the signed-in user's staff record, else the
    // login's name; typed values are used only for details neither holds.
    const clip = (v) => String(v == null ? "" : v).trim().slice(0, 120);
    const recName = `${e.firstName || ""} ${e.lastName || ""}`.trim();
    let loginName = "";
    if (!recName) { const u = await query(`SELECT name FROM users WHERE id = $1`, [req.user.sub]); loginName = (u.rows[0] && u.rows[0].name) || ""; }
    const requesterName = recName || clip(loginName) || clip(body.requesterName);
    const reqDocs = cleanReqDocs(body.documents, []);
    if (reqDocs.problem) return res.status(400).json({ error: reqDocs.problem });
    const doc = {
      requesterId: empId,                 // forced to the authenticated user
      requesterName,
      designation: clip(e.jobTitle) || ROLE_REQUESTER[req.user.role]?.[0] || clip(body.designation),
      department: clip(e.department) || ROLE_REQUESTER[req.user.role]?.[1] || clip(body.department),
      location: body.location || null,
      subject: body.subject || "",
      narrative: body.narrative || "",
      currency: body.currency || "UGX",
      lineItems: Array.isArray(body.lineItems) ? body.lineItems.map((li) => ({ description: li.description || "", qty: Number(li.qty) || 0, rate: Number(li.rate) || 0 })) : [],
      documents: reqDocs.docs,
      supervisorIds: [],                  // first approval is by any Finance Officer (not a named pool)
      route: financeDirect ? "finance_direct" : "finance_first",
      originalAmount: (Array.isArray(body.lineItems) ? body.lineItems : []).reduce((a, li) => a + (Number(li.qty) || 0) * (Number(li.rate) || 0), 0),
      status,                             // draft, pending_supervisor, or pending_admin (Finance)
      supervisor: null, admin: null, rejection: null,
      history: status !== "draft" ? [{ at: now, by: empId, byName: requesterName, role: "Initiator", action: "submitted", note: financeDirect ? "Finance request — skips the Finance approval level and goes straight to HR & Admin." : "" }] : [],
      createdAt: now, updatedAt: now,
    };
    const id = body.id || genId("requisitions");
    const { rows } = await query(`INSERT INTO requisitions (id, doc) VALUES ($1, $2) RETURNING id, doc`, [id, JSON.stringify(doc)]);
    res.status(201).json(rowToRecord(rows[0]));
  } catch (e) {
    if (e.code === "23505") return res.status(409).json({ error: "A requisition with that id already exists." });
    next(e);
  }
}

async function updateRequisition(req, res, next) {
  try {
    const { rows } = await query(`SELECT id, doc FROM requisitions WHERE id = $1`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Requisition not found." });
    const rec = { ...rows[0].doc, id: rows[0].id };
    const empId = req.user.empId;
    const name = req.user.name || "";
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const now = new Date().toISOString();
    const hrAdmin = isHrAdmin(req);
    const owner = rec.requesterId === empId;
    const role = req.user.role;
    const roleLabel = owner && !["pending_supervisor", "pending_admin", "approved"].includes(rec.status) ? "Initiator" : (REQ_ROLE_LABEL[role] || role || "");
    // First approval: any Finance Officer except the person who raised it.
    const canFin = role === "finance" && !owner;
    const target = body.status;
    const note = String(body.note || (body.rejection && body.rejection.reason) || "").trim().slice(0, 1000);
    let docProblem = null;
    const editable = (b) => {
      const out = pick(b, ["subject", "narrative", "location", "lineItems", "documents", "currency"]);
      if ("documents" in out) { const c = cleanReqDocs(out.documents, rec.documents); out.documents = c.docs; docProblem = c.problem; }
      return out;
    };
    const hist = (action, n, extra = {}) => [...(rec.history || []), { at: now, by: empId, byName: name, role: roleLabel, action, note: n != null ? n : (action === "submitted" ? "" : note), ...extra }];
    const reqdTotal = (rec.lineItems || []).reduce((a, li) => a + (Number(li.qty) || 0) * (Number(li.rate) || 0), 0);
    const parseAmt = (v) => { const x = Number(v); return Number.isFinite(x) && x >= 0 ? Math.round(x) : null; };
    const needComment = () => res.status(400).json({ error: "A comment giving the reason is required to reject a requisition." });
    let notice = null;   // in-app notice for the initiator
    let mail = null;     // email to the initiator
    let auditMsg = null;

    let patch = null;
    if (owner && rec.status === "draft" && (!target || target === "draft")) {
      patch = { ...editable(body), updatedAt: now };                                   // owner edits own draft
    } else if (owner && rec.status === "draft" && (target === "pending_supervisor" || target === "pending_admin")) {
      // Owner submits a draft: first to Finance — or, for a Finance Officer's
      // own request, straight to HR & Admin.
      const direct = role === "finance";
      const merged = { ...rec, ...editable(body) };
      const orig = (merged.lineItems || []).reduce((a, li) => a + (Number(li.qty) || 0) * (Number(li.rate) || 0), 0);
      patch = { ...editable(body), status: direct ? "pending_admin" : "pending_supervisor", route: direct ? "finance_direct" : "finance_first", supervisorIds: [], originalAmount: orig, updatedAt: now, history: hist("submitted", "", { role: "Initiator" }) };
    } else if (owner && target === "ack_notices") {
      patch = { noticesSeenAt: now };                                                   // initiator has read their notices
    } else if (canFin && rec.status === "pending_supervisor" && target === "pending_admin") {
      // The approval comment is optional.
      patch = { status: "pending_admin", supervisor: { id: empId, name, at: now, role: "Finance Officer" }, firstApproval: "finance", updatedAt: now, history: hist("finance_approved") };
      auditMsg = `Requisition ${rec.id} approved by Finance (first approval)`;
    } else if (canFin && rec.status === "pending_supervisor" && target === "rejected") {
      if (!note) return needComment();
      patch = { status: "rejected", rejection: { by: empId, byName: name, role: "Finance Officer", at: now, reason: note, stage: "finance" }, updatedAt: now, history: hist("finance_rejected") };
      notice = { type: "rejected", text: `Rejected by ${name} (Finance Officer): ${note}` };
      mail = { event: "rejected", stage: "Finance", by: name, role: "Finance Officer", comment: note };
      auditMsg = `Requisition ${rec.id} rejected by Finance`;
    } else if (hrAdmin && rec.status === "pending_admin" && target === "approved") {
      // HR & Admin may change the requested amount, then approve. The comment is
      // optional, except when the amount changed: then it must give the reason.
      const amtIn = ("approvedAmount" in body) ? parseAmt(body.approvedAmount) : reqdTotal;
      if (amtIn == null) return res.status(400).json({ error: "Enter a valid approved amount." });
      const orig = rec.originalAmount != null ? Number(rec.originalAmount) : reqdTotal;
      const adjusted = amtIn !== orig;
      if (adjusted && !note) return res.status(400).json({ error: "Add a comment giving the reason for changing the amount." });
      const n = adjusted ? `Amount changed from UGX ${orig.toLocaleString()} to UGX ${amtIn.toLocaleString()} — ${note}` : note;
      patch = {
        status: "approved", admin: { id: empId, name, at: now, role: roleLabel }, approvedAmount: amtIn, originalAmount: orig, amountLocked: true,
        adjustment: adjusted ? { by: empId, byName: name, at: now, from: orig, to: amtIn, reason: note } : null,
        updatedAt: now, history: hist("admin_approved", n, adjusted ? { from: orig, to: amtIn } : {}),
      };
      if (adjusted) {
        notice = { type: "amount_changed", text: `Amount changed from UGX ${orig.toLocaleString()} to UGX ${amtIn.toLocaleString()} by ${name} (HR & Admin): ${note}` };
        mail = { event: "amount_changed", by: name, role: "HR & Admin", comment: note, from: orig, to: amtIn };
      }
      auditMsg = `Requisition ${rec.id} approved by HR & Admin at UGX ${amtIn.toLocaleString()}${adjusted ? ` (changed from UGX ${orig.toLocaleString()})` : ""}`;
    } else if (hrAdmin && rec.status === "pending_admin" && target === "rejected") {
      if (!note) return needComment();
      patch = { status: "rejected", rejection: { by: empId, byName: name, role: roleLabel, at: now, reason: note, stage: "admin" }, updatedAt: now, history: hist("admin_rejected") };
      notice = { type: "rejected", text: `Rejected by ${name} (HR & Admin): ${note}` };
      mail = { event: "rejected", stage: "HR & Admin", by: name, role: "HR & Admin", comment: note };
      auditMsg = `Requisition ${rec.id} rejected by HR & Admin`;
    } else if (target === "adjust") {
      return res.status(409).json({ error: "The amount is locked once HR & Admin have approved the requisition." });
    } else if (role === "finance" && rec.status === "approved" && target === "paid") {
      // Finance close out an approved requisition: they pay the approved amount
      // (after any HR & Admin change) and must record the source of funds.
      const source = String(body.sourceOfFunds || "").trim().slice(0, 80);
      const reference = String(body.fundsReference || "").trim().slice(0, 160);
      if (!source) return res.status(400).json({ error: "Enter the source of funds for this payment." });
      if (/^other$/i.test(source) && !reference) return res.status(400).json({ error: "Describe the source of funds." });
      const amount = rec.approvedAmount != null ? Number(rec.approvedAmount) : reqdTotal;
      const srcText = `${source}${reference ? ` (${reference})` : ""}`;
      patch = {
        status: "paid", payment: { by: empId, byName: name, role: "Finance Officer", at: now, source, reference, amount },
        updatedAt: now, history: hist("marked_paid", `Paid UGX ${amount.toLocaleString()} — source of funds: ${srcText}.${note ? " " + note : ""}`),
      };
      notice = { type: "paid", text: `Paid UGX ${amount.toLocaleString()} by ${name} (Finance Officer) — source of funds: ${srcText}` };
      mail = { event: "paid", by: name, role: "Finance Officer", amount, source: srcText };
      auditMsg = `Requisition ${rec.id} marked paid (UGX ${amount.toLocaleString()}, ${srcText})`;
    } else if (rec.status === "paid") {
      return res.status(409).json({ error: "This requisition is paid and closed — it can no longer be changed." });
    }
    if (patch && notice) patch.notices = [...(Array.isArray(rec.notices) ? rec.notices : []), { at: now, ...notice }];
    if (!patch) return res.status(403).json({ error: "You can't make that change to this requisition." });
    if (docProblem) return res.status(400).json({ error: docProblem });
    const merged = { ...rec, ...patch };
    const { id: _omit, ...doc } = merged;
    const out = await query(`UPDATE requisitions SET doc = $2::jsonb, updated_at = now() WHERE id = $1 RETURNING id, doc`, [req.params.id, JSON.stringify(doc)]);
    if (mail) notifyInitiator(rec, mail);
    if (auditMsg) audit(req, "requisition_" + (patch.status || "update"), "info", `${auditMsg} — ${req.user.email}`, { id: rec.id, status: patch.status, note }).catch(() => {});
    res.json(rowToRecord(out.rows[0]));
  } catch (e) { next(e); }
}

export function crudRouter(table) {
  const router = Router();
  router.use(requireAuth);
  if (ADMIN_ONLY.has(table)) {
    router.use((req, res, next) => (req.user && req.user.role === "admin"
      ? next()
      : res.status(403).json({ error: "This area is private to the Administrator." })));
  }

  // LIST
  router.get("/", async (req, res, next) => {
    try {
      const asMgmt = await mgmtFor(req, table, "read");
      const staffUser = !isMgmt(req);
      const empId = req.user.empId;
      // Work out what this user may see BEFORE reading, so the database only
      // reads those rows: nothing for a collection they have no access to, and
      // only their own rows for self-service collections (uses the 045 indexes).
      // The filtering below still applies as before.
      const own = OWN_FIELD[table];
      const noAccess = (isMgmt(req) && !asMgmt && table !== "payroll_runs")
        || (staffUser && table !== "payroll_runs" && table !== "requisitions" && !own && !STAFF_CONFIG_READ.has(table));
      if (noAccess) return res.json([]);
      let sql = `SELECT id, doc FROM ${table}`, params = [];
      if (staffUser && own && table !== "requisitions") {
        if (!empId) return res.json([]);
        if (own === "__self__") { sql += ` WHERE id = $1`; params = [empId]; }
        else { sql += ` WHERE doc->>'${own}' = $1`; params = [empId]; }
      }
      const { rows } = await query(`${sql} ORDER BY created_at ASC`, params);
      let recs = rows.map(rowToRecord);
      if (isMgmt(req) && !asMgmt && table === "payroll_runs") {
        // Management without Payroll: keep each run (month/status drive advance
        // recovery) but only their own row inside it.
        recs = recs.map((r) => shapeForStaff(table, r, req.user.empId));
      } else if (isMgmt(req) && !asMgmt) {
        recs = []; // a module this role doesn't have (e.g. Quotations)
      } else if (!isMgmt(req)) {
        if (table === "payroll_runs") {
          recs = recs.map((r) => shapeForStaff(table, r, empId)).filter((r) => (r.rows || []).length);
        } else if (table === "requisitions") {
          // Own requests, plus any request in this supervisor's pool across its
          // whole lifecycle — so they can review pending ones AND reach approved
          // ones to print the payment voucher.
          const sup = await actorIsSupervisor(req);
          recs = recs.filter((r) => r.requesterId === empId || canSuperviseRec(r, empId, sup));
        } else if (OWN_FIELD[table]) {
          recs = recs.filter((r) => owns(table, r, empId));
        } else if (!STAFF_CONFIG_READ.has(table)) {
          recs = []; // nothing of this collection is a staff user's business
        }
      }
      // Keep requisition list payloads light: send attachment metadata only, not
      // the inline file bytes. The detail view fetches the full record to view them.
      if (table === "requisitions") recs = recs.map(stripReqDocs);
      if (table === "employees") recs = recs.map(stripEmpDocs);
      if (table === "employees" && isMgmt(req) && !(await seesPay(req))) recs = recs.map((r) => stripPay(r, req.user.empId));
      if (table === "employees" && isMgmt(req) && !(await seesPersonal(req))) recs = recs.map((r) => stripPersonal(r, req.user.empId));
      res.json(recs);
    } catch (e) { next(e); }
  });

  // GET one
  router.get("/:id", async (req, res, next) => {
    try {
      const { rows } = await query(`SELECT id, doc FROM ${table} WHERE id = $1`, [req.params.id]);
      if (!rows.length) return res.status(404).json({ error: "Record not found." });
      let rec = rowToRecord(rows[0]);
      if (isMgmt(req) && !(await mgmtFor(req, table, "read"))) {
        if (table === "payroll_runs") rec = shapeForStaff(table, rec, req.user.empId);
        else return res.status(403).json({ error: "You do not have permission to view this record." });
      }
      if (table === "employees" && isMgmt(req) && !(await seesPay(req))) rec = stripPay(rec, req.user.empId);
      if (table === "employees" && isMgmt(req) && !(await seesPersonal(req))) rec = stripPersonal(rec, req.user.empId);
      if (!isMgmt(req)) {
        const empId = req.user.empId;
        if (table === "payroll_runs") rec = shapeForStaff(table, rec, empId);
        else if (table === "requisitions") {
          const sup = await actorIsSupervisor(req);
          if (!(rec.requesterId === empId || canSuperviseRec(rec, empId, sup)))
            return res.status(403).json({ error: "You do not have permission to view this record." });
        }
        else if (!STAFF_CONFIG_READ.has(table) && !owns(table, rec, empId)) {
          return res.status(403).json({ error: "You do not have permission to view this record." });
        }
      }
      res.json(rec);
    } catch (e) { next(e); }
  });

  // CREATE
  router.post("/", async (req, res, next) => {
    try {
      if (table === "requisitions") return createRequisition(req, res, next);
      const body = req.body && typeof req.body === "object" ? { ...req.body } : {};
      if (!(await mgmtFor(req, table, "write"))) {
        if (!STAFF_CREATE.has(table)) return res.status(403).json({ error: "You do not have permission to create this record." });
        body[OWN_FIELD[table]] = req.user.empId; // force the new row to belong to the caller
        staffCreateRules(table, body);            // requests start pending; clock-ins are server-timed
      }
      if (table === "attendance") {
        // Every clock-in carries a real GPS reading — the app has no other way
        // to record attendance, so a request without one is refused.
        const lat = Number(body.lat), lng = Number(body.lng);
        if (body.lat == null || body.lng == null || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) {
          return res.status(400).json({ error: "A clock-in needs your location. Switch on location (GPS) and try again." });
        }
        body.lat = lat; body.lng = lng;
        // Your own clock-in (any role) is timed by the server, not the device.
        if (body.empId === req.user.empId) { const now = kampalaNow(); body.date = now.date; body.clockIn = now.time; }
        // Who recorded it, for the audit trail.
        body.recordedBy = req.user.email || ""; body.recordedAt = new Date().toISOString();
        await holdKeyLock("clockin:" + (body.empId || ""), res);
        const repeat = await findRepeatClockIn(body);
        if (repeat) return res.status(200).json({ ...repeat, duplicate: true });
      }
      if (HR_ADMIN_WRITE.has(table) && !isHrAdmin(req)) return res.status(403).json({ error: "Only HR & Admin can add Operating Costs beneficiaries." });
      if (table === "employees" && (body.payeOff || body.nssfOff) && !isHrAdmin(req)) return res.status(403).json({ error: "Only HR & Admin can switch PAYE or NSSF deductions off." });
      if (table === "employees") {
        const { out, problem } = restoreEmpDocs(body, null);
        if (problem) return res.status(400).json({ error: problem });
        Object.assign(body, out);
      }
      if (table === "credit_notes") {
        if (!isHrAdmin(req)) return res.status(403).json({ error: "Only HR & Admin can create credit notes." });
        await holdCreditNoteLock(res);
        const shaped = await shapeCreditNote(req, body, null);
        if (shaped.error) return res.status(400).json({ error: shaped.error });
        Object.keys(body).forEach((k) => { if (k !== "id") delete body[k]; }); Object.assign(body, shaped.out);
      }
      if (table === "quotations") {
        const revProblem = await prepareRevision(body);
        if (revProblem) return res.status(400).json({ error: revProblem });
        const problem = await linkQuoteClient(body, true);
        if (problem) return res.status(400).json({ error: problem });
        if (!String(body.attn || "").trim()) return res.status(400).json({ error: "Enter who the quotation is for at the client (Attn)." });
        const shaped = shapeQuotation(req, body, null);
        if (shaped.error) return res.status(403).json({ error: shaped.error });
        Object.keys(body).forEach((k) => delete body[k]); Object.assign(body, shaped.out);
      }
      if (table === "clients") {
        if (!String(body.name || "").trim()) return res.status(400).json({ error: "Enter the client's name." });
        if (await clientNameTaken(body.name, null)) return res.status(409).json({ error: `A client named "${String(body.name).trim()}" already exists.` });
      }
      const id = body.id || genId(table);
      const shaped = table === "purchase_orders" ? await shapePurchaseOrder(req, body, null) : body;
      if (shaped && shaped.error) return res.status(400).json({ error: shaped.error });
      const { id: _omit, ...doc } = shaped;
      const { rows } = await query(
        `INSERT INTO ${table} (id, doc) VALUES ($1, $2) RETURNING id, doc`,
        [id, JSON.stringify(doc)],
      );
      if (table === "quotations") await supersedePrevious(rows[0].doc, rows[0].id);
      res.status(201).json(rowToRecord(rows[0]));
    } catch (e) {
      if (e.code === "23505") return res.status(409).json({ error: "A record with that id already exists." });
      next(e);
    }
  });

  // UPDATE (merge patch into the existing doc)
  const update = async (req, res, next) => {
    try {
      if (table === "requisitions") return updateRequisition(req, res, next);
      if (HR_ADMIN_WRITE.has(table) && !isHrAdmin(req)) return res.status(403).json({ error: "Only HR & Admin can change Operating Costs beneficiaries." });
      let patch = req.body && typeof req.body === "object" ? { ...req.body } : {};
      delete patch.id;
      // No self-approval: only Admin may decide on their own advance or leave.
      if ((table === "advances" || table === "leave") && isMgmt(req) && req.user.role !== "admin"
          && ["status", "approvedAmount", "approvedMonths", "decidedBy", "decidedAt", "startMonth"].some((k) => k in patch)) {
        const cur = await query(`SELECT doc FROM ${table} WHERE id = $1`, [req.params.id]);
        if (cur.rows.length && cur.rows[0].doc && cur.rows[0].doc.empId === req.user.empId) {
          return res.status(403).json({ error: "You can't decide on your own request — HR & Admin will review it." });
        }
      }
      // Only HR & Admin switch PAYE / NSSF deductions on or off for a staff member.
      if (table === "employees" && ("payeOff" in patch || "nssfOff" in patch) && !isHrAdmin(req)) {
        const cur = await query(`SELECT doc FROM employees WHERE id = $1`, [req.params.id]);
        const d = (cur.rows[0] && cur.rows[0].doc) || {};
        const changed = ["payeOff", "nssfOff"].some((k) => k in patch && !!patch[k] !== !!d[k]);
        if (changed) return res.status(403).json({ error: "Only HR & Admin can switch PAYE or NSSF deductions on or off." });
      }
      // Nobody can terminate their own employment record.
      if (table === "employees" && patch.status === "Terminated" && req.params.id === req.user.empId) {
        return res.status(403).json({ error: "You can't terminate your own employment record. Ask another HR or Admin user." });
      }
      // Remember the bank details before the change, to flag redirection of pay.
      const BANK_KEYS = ["bankName", "bankAccount", "bankBranch", "bankDetails"];
      let bankBefore = null;
      if (table === "employees" && BANK_KEYS.some((k) => k in patch)) {
        const cur = await query(`SELECT doc FROM employees WHERE id = $1`, [req.params.id]);
        bankBefore = cur.rows[0] ? cur.rows[0].doc || {} : null;
      }
      if (!(await mgmtFor(req, table, "write"))) {
        const empId = req.user.empId;
        const fields = STAFF_UPDATE_FIELDS[table];
        if (fields === undefined) return res.status(403).json({ error: "You do not have permission to modify this record." });
        const existing = await query(`SELECT id, doc FROM ${table} WHERE id = $1`, [req.params.id]);
        if (!existing.rows.length) return res.status(404).json({ error: "Record not found." });
        if (!owns(table, rowToRecord(existing.rows[0]), empId)) {
          return res.status(403).json({ error: "You do not have permission to modify this record." });
        }
        if (fields) { // restrict to the permitted fields
          patch = Object.fromEntries(Object.entries(patch).filter(([k]) => fields.has(k)));
          if (!Object.keys(patch).length) return res.status(403).json({ error: "None of those fields can be changed." });
        }
        if (OWN_FIELD[table] && OWN_FIELD[table] !== "__self__") delete patch[OWN_FIELD[table]]; // can't reassign ownership
      }
      if (table === "employees" && (EMP_DOC_ARRAYS.some((k) => k in patch) || "profileDraft" in patch)) {
        const cur = await query(`SELECT doc FROM employees WHERE id = $1`, [req.params.id]);
        const { out, problem } = restoreEmpDocs(patch, cur.rows[0] ? cur.rows[0].doc : null);
        if (problem) return res.status(400).json({ error: problem });
        patch = out;
      }
      if (table === "purchase_orders") {
        const cur = await query(`SELECT doc FROM purchase_orders WHERE id = $1`, [req.params.id]);
        patch = await shapePurchaseOrder(req, patch, cur.rows[0] ? cur.rows[0].doc : null);
        if (patch && patch.error) return res.status(400).json({ error: patch.error });
      }
      if (table === "quotations") {
        const problem = await linkQuoteClient(patch, false);
        if (problem) return res.status(400).json({ error: problem });
        // Attn is mandatory: it can't be cleared, and a quotation can't be sent without it.
        if ("attn" in patch && !String(patch.attn || "").trim()) return res.status(400).json({ error: "Enter who the quotation is for at the client (Attn)." });
        const cur = await query(`SELECT doc FROM quotations WHERE id = $1`, [req.params.id]);
        if (!cur.rows.length) return res.status(404).json({ error: "Record not found." });
        const curDoc = cur.rows[0].doc || {};
        QUOTE_REVISION_KEYS.forEach((k) => delete patch[k]);
        delete patch.previousId;
        if (curDoc.previousId) delete patch.quoteNo; // a revision keeps the original's reference
        if (curDoc.supersededBy && Object.keys(patch).some((k) => QUOTE_CONTENT.has(k) || k === "status")) {
          return res.status(400).json({ error: "This version has been superseded by a later revision and can no longer be changed." });
        }
        if (["approved", "sent"].includes(patch.status) && !("attn" in patch) && !String(curDoc.attn || "").trim()) {
          return res.status(400).json({ error: "Add the Attn before approving or sending this quotation." });
        }
        const shaped = shapeQuotation(req, patch, curDoc);
        if (shaped.error) return res.status(403).json({ error: shaped.error });
        patch = shaped.out;
      }
      if (table === "credit_notes") {
        if (!isHrAdmin(req)) return res.status(403).json({ error: "Only HR & Admin can change credit notes." });
        await holdCreditNoteLock(res);
        const cur = await query(`SELECT id, doc FROM credit_notes WHERE id = $1`, [req.params.id]);
        if (!cur.rows.length) return res.status(404).json({ error: "Record not found." });
        const shaped = await shapeCreditNote(req, patch, { ...(cur.rows[0].doc || {}), id: cur.rows[0].id });
        if (shaped.error) return res.status(400).json({ error: shaped.error });
        patch = shaped.out;
      }
      if (table === "clients" && "name" in patch) {
        if (!String(patch.name || "").trim()) return res.status(400).json({ error: "Enter the client's name." });
        if (await clientNameTaken(patch.name, req.params.id)) return res.status(409).json({ error: `A client named "${String(patch.name).trim()}" already exists.` });
      }
      const { rows } = await query(
        `UPDATE ${table}
            SET doc = doc || $2::jsonb, updated_at = now()
          WHERE id = $1
      RETURNING id, doc`,
        [req.params.id, JSON.stringify(patch)],
      );
      if (!rows.length) return res.status(404).json({ error: "Record not found." });
      if (table === "quotations") await supersedePrevious(rows[0].doc, rows[0].id);
      // Terminating employment ends every open session for that person's login.
      if (table === "employees" && patch.status === "Terminated") {
        await query(`UPDATE users SET token_epoch = token_epoch + 1, updated_at = now() WHERE emp_id = $1`, [req.params.id]);
        audit(req, "employee_terminated", "medium", `${req.user.email} terminated ${req.params.id} — access revoked`, { empId: req.params.id, exitType: patch.exitType || "" }).catch(() => {});
      }
      if (bankBefore) {
        const after = rows[0].doc || {};
        const sig = (d) => JSON.stringify([d.bankName || "", d.bankAccount || "", d.bankBranch || "", d.bankDetails || []]);
        if (sig(bankBefore) !== sig(after)) {
          const self = req.params.id === req.user.empId;
          const mask = (a) => (a ? `…${String(a).slice(-4)}` : "none");
          audit(req, "bank_details_changed", "high",
            `${req.user.email} changed bank details for ${req.params.id}${self ? " (their own record)" : ""}: account ${mask(bankBefore.bankAccount)} → ${mask(after.bankAccount)}`,
            { empId: req.params.id, self, before: { bank: bankBefore.bankName || "", account: mask(bankBefore.bankAccount) }, after: { bank: after.bankName || "", account: mask(after.bankAccount) } }).catch(() => {});
        }
      }
      res.json(rowToRecord(rows[0]));
    } catch (e) { next(e); }
  };
  router.put("/:id", update);
  router.patch("/:id", update);

  // DELETE (management only)
  router.delete("/:id", async (req, res, next) => {
    try {
      if (!(await mgmtFor(req, table, "delete"))) return res.status(403).json({ error: "You do not have permission to delete this record." });
      // Finance (and other roles) can add and edit clients, but only HR & Admin
      // may delete one — whatever the role's "Delete records" setting.
      if (table === "clients" && !isHrAdmin(req)) return res.status(403).json({ error: "Only HR & Admin can delete a client." });
      if (table === "credit_notes") {
        if (!isHrAdmin(req)) return res.status(403).json({ error: "Only HR & Admin can delete credit notes." });
      }
      if (HR_ADMIN_WRITE.has(table) && !isHrAdmin(req)) return res.status(403).json({ error: "Only HR & Admin can remove Operating Costs beneficiaries." });
      if (table === "requisitions") {
        const cur = await query(`SELECT doc->>'status' AS status FROM requisitions WHERE id = $1`, [req.params.id]);
        if (cur.rows.length && cur.rows[0].status === "paid") return res.status(409).json({ error: "A paid requisition is closed and kept for the record — it can't be deleted." });
      }
      if (table === "clients") {
        const used = await query(`SELECT count(*)::int AS n FROM quotations WHERE doc->>'clientId' = $1`, [req.params.id]);
        if (used.rows[0].n) return res.status(409).json({ error: `This client has ${used.rows[0].n} quotation(s) on record and can't be deleted. Mark the client Inactive instead.` });
        const cns = await query(`SELECT count(*)::int AS n FROM credit_notes WHERE doc->>'clientId' = $1`, [req.params.id]);
        if (cns.rows[0].n) return res.status(409).json({ error: `This client has ${cns.rows[0].n} credit note(s) on record and can't be deleted. Mark the client Inactive instead.` });
      }
      const { rowCount } = await query(`DELETE FROM ${table} WHERE id = $1`, [req.params.id]);
      if (!rowCount) return res.status(404).json({ error: "Record not found." });
      onRecordDeleted(req, table, req.params.id).catch(() => {});
      res.json({ id: req.params.id, deleted: true });
    } catch (e) { next(e); }
  });

  return router;
}

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  LayoutDashboard, Users, CalendarDays, Clock, Wallet, Star, Plus, Check, X, Menu,
  Search, Pencil, Trash2, Printer, FileText, FileBarChart, Building2, Phone, Mail, MapPin,
  AlertTriangle, ChevronRight, ChevronLeft, ChevronDown, UserPlus, ShieldCheck, ShieldAlert, TrendingUp,
  Circle, Download, Landmark, History, GraduationCap, Award, Briefcase,
  HeartHandshake, Handshake, Baby, IdCard, FileCheck, Contact,
  Boxes, PackagePlus, PackageMinus, Warehouse, ClipboardCheck, RefreshCw,
  Navigation, LocateFixed, Smartphone, BarChart3, PieChart, Timer,
  LogOut, LogIn, ShieldQuestion, CalendarCheck, Banknote, Coins, Camera, RotateCcw, Ban, Eye, EyeOff, UserX,
  Receipt, Send, Save, MapPinned, Paperclip, Image as ImageIcon, FileArchive, ShoppingCart, FileSignature, Copy, ChevronUp,
  Settings as SettingsIcon, Megaphone, Building, ShieldCheck as ShieldCheckIcon, Bell,
  Lock, Unlock,
  Home,
  HandCoins,
} from "lucide-react";
import { downloadReportPdf, downloadDocumentPdf, downloadRequisitionVoucherPdf, downloadPurchaseOrderPdf, downloadQuotationPdf, downloadCreditNotePdf, downloadServiceCertificatePdf, downloadRentReceiptPdf, downloadTenantStatementPdf, downloadRentRollPdf } from "./reportLazy.js";
import { COMPANY, SIGNATORIES, PAYROLL_SIGNATORIES, ALL_SIGNATORIES, setReportCompany, setReportSignatories, setReportStaffContacts, signatureFor, signatoryFor, isSigImage, samePerson, sigContactLines, quoteSignatures } from "./reportConstants.js";
import { downloadBankReportXlsx, downloadScheduleXlsx, downloadReportXlsx, downloadBankTemplateXlsx } from "./bankXlsxLazy.js";
import { upperCell } from "./reportCase.js";
import { GLA_LOGOTYPE, GLA_MARK, GLA_MARK_BG } from "./header.js";
import {
  employeesApi, leaveApi, attendanceApi, appraisalsApi,
  stockItemsApi, stockMovementsApi, stockClosingsApi, ledgerColumnsApi, payrollRunsApi, suppliersApi, supplierScheduleApi, supplierRunsApi, opcostBeneficiariesApi, opcostScheduleApi, opcostRunsApi, advancesApi, settingsApi, bankApprovalsApi, requisitionsApi, purchaseOrdersApi, quotationsApi, clientsApi, creditNotesApi,
  authApi, notifyApi, accountsApi, securityApi, isLive,
  tenancyMetaApi, tenancyPropertiesApi, tenancyTenantsApi, tenancyLeasesApi, tenancyPaymentsApi, tenancyChargesApi, tenancyMaintenanceApi,
} from "./api/client.js";
import {
  data, TODAY, isNewDay, localYmd, UNIT_TYPES, RENT_CYCLES, PAY_METHODS, PAY_KINDS, MAINT_PRIORITIES, MAINT_STATUSES, cycleLabel, addMonthsISO, normalizeLease, leaseStatus, nextReceiptNo, nextTenancyId, normalizeClient, CLIENT_STATUSES, CLIENT_CATEGORIES, sameClientName, clientOfQuote, DEPARTMENTS, deptList, positionsFor, CONTRACT_TYPES, EMP_STATUSES, EXIT_TYPES, isExited, serviceLabel, statutoryNotice, payrollEmployee, SITES, LEAVE_TYPES, LEAVE_COLORS,
  APPRAISAL_METRICS, MARITAL_STATUSES, TERMS_TYPES, REPEATER_SCHEMAS,
  quoteIsDraft, quoteRef, normalizeCreditNote, normalizeCreditNoteLine, creditNoteTotals, nextCreditNoteNo, creditNoteStatusLabel, creditNoteStatusTone, derivePayslip, deriveLeaveBalance, appraisalOverall, workingDaysBetween, normalizeEmployee,
  deriveSupplier, resolveScheduleLine, SUPPLIER_CATEGORIES, SUPPLIER_STATUSES, SUPPLIER_WHT_RATE, SUPPLIER_VAT_RATE,
  advanceInstallment, advanceModified, ADVANCE_MAX_MONTHS, withAdvanceDeductions, advanceRepaymentForMonth, advanceProgress,
  normalizeRequisition, REQ_STATUSES, reqStatusLabel, reqStatusTone, reqTotal, reqPayable, reqAdjusted, REQ_STAGES, reqStageIndex, reqStagesFor, reqStageIndexFor, reqIsFinanceDirect,
  supervisorChoices, supervisorsForEmployee, supervisorPoolIds, canSuperviseReq,
  PERMISSION_MODULES, PERMISSION_ACTIONS, roleById,
  STOCK_CATEGORIES, STOCK_UNITS, MOVEMENT_LABELS, itemBalance, totalStockValue, stockStatus,
  itemValuation, avgCost, movementDelta, sortedMovements, suggestedOrderQty, avgDailyUsage, daysOfCover,
  monthKeyOf, monthLabel, addMonth, prevMonthKey, CURRENT_MONTH, monthLedgerRow, monthIsClosed,
  GEOFENCES, matchGeofence, geoVerdictOf, formatDistance, setGeofences, getGeofences,
  timeToMinutes, minutesToTime, LATE_THRESHOLD_MIN, workdaysBetween, analyseAttendance, clockInInFence,
  normalizePurchaseOrder, poTotals, nextPoNumber, PO_CURRENCIES, PO_VAT_MODES, poStatusLabel, poStatusTone,
  PO_PAYMENT_METHODS, PO_PAYMENT_OPTIONS, PO_MOMO_PROVIDERS, PO_CHEQUE_BANKS, poNeedsMomo, poNeedsCheque, poPaymentErrors, poPaymentText,
  normalizeQuotation, quoteTotals, isQuoteSection, nextQuoteNumber, QUOTE_STATUSES, QUOTE_UNITS, QUOTE_UNIT_LIST, QUOTE_UNIT_GROUPS, QUOTE_DEFAULT_UNIT, quoteStatusLabel, quoteStatusTone, quoteValidUntil, quoteDisplayStatus,
  payeApplies, nssfApplies,
} from "./data.js";

/* ============================ formatting helpers =========================== */
const fmtN = (n) => (Math.round(Number(n) || 0)).toLocaleString("en-US");
const ugx = (n) => "UGX " + fmtN(n);
const ugxShort = (n) => {
  n = Number(n) || 0;
  if (n >= 1e9) return "UGX " + (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return "UGX " + (n / 1e6).toFixed(1) + "M";
  return ugx(n);
};
// Trailing signatory rows for schedule CSV/Excel exports (matches the PDF block).
const signatoryCsvLines = (list = SIGNATORIES) => ["", '"Approved Signatory"', "",
  list.map((s) => `"${s.name}"`).join(","),
  ...(list.some((s) => s.title) ? [list.map((s) => `"${s.title || ""}"`).join(",")] : []),
  ...(list.some((s) => sigContactLines(s).length) ? [list.map((s) => `"${sigContactLines(s).join("; ")}"`).join(",")] : [])];
const fullName = (e) => (e ? `${e.firstName} ${e.lastName}` : "—");
const initials = (e) => ((e?.firstName || " ")[0] + (e?.lastName || " ")[0]).toUpperCase();
const fmtDate = (s) => {
  if (!s) return "—";
  const d = new Date(s + "T00:00:00");
  return isNaN(d) ? s : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const AV_COLORS = ["#2c7db0", "#e79138", "#43b078", "#8a5cc8", "#c85a7d", "#3ba39a", "#b9791a", "#5a7fd6"];
const avatarColor = (id) => AV_COLORS[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % AV_COLORS.length];

/* ============================ tiny UI primitives =========================== */
function Btn({ children, onClick, variant = "default", size = "md", style, type = "button", title, disabled = false }) {
  const base = {
    display: "inline-flex", alignItems: "center", gap: 8, borderRadius: "var(--radius-sm)",
    fontWeight: 600, fontFamily: "var(--font-sans)", border: "1px solid var(--border-strong)",
    background: "var(--surface)", color: "var(--text)", transition: "background .12s, border-color .12s",
    padding: size === "sm" ? "6px 10px" : "9px 14px", fontSize: size === "sm" ? 12 : 13, lineHeight: 1.2,
  };
  const variants = {
    default: {},
    primary: { background: "var(--ink)", color: "var(--ink-fg)", border: "1px solid var(--ink)" },
    ghost: { background: "transparent", border: "1px solid transparent", color: "var(--text-2)" },
    success: { color: "var(--success)", border: "1px solid color-mix(in srgb, var(--success) 45%, var(--border))" },
    warning: { color: "var(--warning)", border: "1px solid color-mix(in srgb, var(--warning) 45%, var(--border))" },
    danger: { color: "var(--danger)", border: "1px solid color-mix(in srgb, var(--danger) 45%, var(--border))" },
  };
  return (
    <button type={type} title={title} disabled={disabled} onClick={disabled ? undefined : onClick} style={{ ...base, ...variants[variant], ...(disabled ? { cursor: "not-allowed" } : {}), ...style }}>
      {children}
    </button>
  );
}

function Pill({ tone = "muted", children }) {
  const tones = {
    success: ["var(--success)", "var(--success-dim)"],
    warning: ["var(--warning)", "var(--warning-dim)"],
    danger: ["var(--danger)", "var(--danger-dim)"],
    info: ["var(--info)", "var(--info-dim)"],
    accent: ["var(--accent)", "var(--accent-dim)"],
    muted: ["var(--text-2)", "var(--surface-2)"],
  };
  const [fg, bg] = tones[tone] || tones.muted;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 9px", borderRadius: 20, fontSize: 11.5, fontWeight: 600, color: fg, background: bg, whiteSpace: "nowrap" }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: "currentColor" }} />
      {children}
    </span>
  );
}
// Small "Off" marker for a statutory deduction switched off on a staff record.
const OffBadge = ({ children }) => <span style={{ fontFamily: "var(--font-sans)", fontSize: 10, fontWeight: 700, color: "var(--warning)", background: "var(--warning-dim)", borderRadius: 6, padding: "1px 6px", whiteSpace: "nowrap" }}>{children}</span>;
const OffTag = ({ title }) => <span title={title} style={{ fontFamily: "var(--font-sans)", fontSize: 10.5, fontWeight: 700, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--warning)", background: "var(--warning-dim)", borderRadius: 6, padding: "2px 6px" }}>Off</span>;
const Tag = ({ children }) => (
  <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 6, background: "var(--surface-2)", color: "var(--text-2)", fontSize: 11.5, fontWeight: 500, whiteSpace: "nowrap" }}>{children}</span>
);
// Accuracy-aware geo-fence pill. "near" = the fix is too coarse (weak GPS) to
// confirm or deny the site, so it is shown amber ("within · weak GPS") instead
// of a red out-of-range violation. `short` drops the distance/accuracy detail
// for tight table columns.
function GeoPill({ a, short = false }) {
  if (!a || a.lat == null) return <Pill tone="muted">{short ? "No GPS" : "No location"}</Pill>;
  const s = geoVerdictOf(a);
  if (s === "in") return <Pill tone="success">{short ? "Within" : "Within fence"}</Pill>;
  if (s === "near") return <Pill tone="warning">{short ? "Weak GPS" : `Within · weak GPS ±${Math.round(a.accuracy || 0)} m`}</Pill>;
  return <Pill tone="danger">{short ? "Outside" : `Outside${a.distanceM != null ? ` · ${formatDistance(a.distanceM)}` : ""}`}</Pill>;
}

function Card({ children, style, pad = false }) {
  return (
    <div style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: "var(--radius)", boxShadow: "var(--shadow)", ...(pad ? { padding: "18px 20px" } : {}), ...style }}>
      {children}
    </div>
  );
}
const CardHead = ({ title, sub, right }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "15px 20px", borderBottom: "1px solid var(--border)" }}>
    <div>
      <h3 style={{ fontSize: 14.5, fontWeight: 700, color: "var(--text)" }}>{title}</h3>
      {sub && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{sub}</div>}
    </div>
    <div style={{ flex: 1 }} />
    {right}
  </div>
);

function Avatar({ emp, size = 34 }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size > 40 ? 12 : 9, flex: "none", display: "grid", placeItems: "center", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: size * 0.4, color: "#fff", background: avatarColor(emp?.id) }}>
      {initials(emp)}
    </div>
  );
}
function EmpCell({ emp }) {
  if (!emp) return <Tag>Unknown</Tag>;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
      <Avatar emp={emp} />
      <div>
        <div style={{ fontWeight: 600, color: "var(--text)" }}>{fullName(emp)}</div>
        <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{emp.jobTitle}</div>
      </div>
    </div>
  );
}

const statusTone = { Active: "success", "On Leave": "warning", Suspended: "info", Terminated: "danger" };
const leaveTone = { Approved: "success", Pending: "warning", Rejected: "danger" };
const attTone = { Present: "success", Field: "info", "Half-day": "warning", Absent: "danger" };

/* ================================ Data table ============================== */
function DataTable({ columns, rows, empty }) {
  const mobile = useIsMobile();
  if (!rows.length) {
    return (
      <div style={{ padding: "44px 20px", textAlign: "center", color: "var(--muted)" }}>
        <AlertTriangle size={30} style={{ opacity: 0.5, marginBottom: 8 }} />
        <div>{empty || "No records yet."}</div>
      </div>
    );
  }
  // On phones a wide table pushes status and action buttons off-screen. Render
  // each row as a stacked card instead: first column as the heading, the rest
  // as label/value pairs, and any action column (no label) full-width below.
  if (mobile) {
    return (
      <div>
        {rows.map((r, ri) => (
          <div key={ri} style={{ padding: "14px 16px", borderBottom: ri === rows.length - 1 ? "none" : "1px solid var(--border)" }}>
            {columns.map((c, ci) => {
              const content = c.render(r);
              const isEmpty = content == null || content === "" || content === "—";
              if (ci === 0) return <div key={ci} style={{ marginBottom: 2 }}>{content}</div>;
              if (!c.label) return isEmpty ? null : <div key={ci} style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 6 }}>{content}</div>;
              if (isEmpty) return null;
              return (
                <div key={ci} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 14, padding: "4px 0", fontSize: 13 }}>
                  <span style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: ".04em", color: "var(--text-2)", fontWeight: 600, flexShrink: 0 }}>{c.label}</span>
                  <span style={{ textAlign: "right", color: "var(--text)", minWidth: 0 }}>{content}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={i} style={{ textAlign: c.num ? "right" : "left", fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--text-2)", fontWeight: 600, padding: "11px 16px", borderBottom: "1px solid var(--border)", background: "var(--surface)", whiteSpace: "nowrap", position: "sticky", top: 0 }}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} style={{ transition: "background .1s" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
              {columns.map((c, ci) => (
                <td key={ci} className={c.num ? "mono" : ""} style={{ padding: "12px 16px", borderBottom: ri === rows.length - 1 ? "none" : "1px solid var(--border)", textAlign: c.num ? "right" : "left", whiteSpace: c.num ? "nowrap" : "normal", color: "var(--text)" }}>
                  {c.render(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ============================= Error boundary ============================= */
// A fault in one page or dialog shows a short message (with Reload) instead of
// blanking the whole app; the rest of the system keeps working.
class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidUpdate(prev) { if (this.state.err && prev.resetKey !== this.props.resetKey) this.setState({ err: null }); }
  componentDidCatch(err, info) { try { console.error("[IHRSM] view error:", err, info && info.componentStack); } catch { /* ignore */ } }
  render() {
    if (!this.state.err) return this.props.children;
    const msg = String((this.state.err && this.state.err.message) || this.state.err).slice(0, 200);
    const box = (
      <div style={{ padding: "28px 24px", textAlign: "center", background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: 14, maxWidth: 520, margin: "0 auto" }}>
        <AlertTriangle size={28} style={{ color: "var(--warning)", marginBottom: 10 }} />
        <div style={{ fontWeight: 700, color: "var(--text)", fontSize: 15 }}>Something went wrong {this.props.inModal ? "in this window" : "on this page"}</div>
        <div style={{ fontSize: 12.5, color: "var(--text-2)", margin: "6px 0 14px" }}>Your data is safe. Reload to try again — if it keeps happening, tell the system administrator.</div>
        <div className="mono" style={{ fontSize: 11, color: "var(--muted)", marginBottom: 14, wordBreak: "break-word" }}>{msg}</div>
        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
          {this.props.onClose && <Btn onClick={() => { this.setState({ err: null }); this.props.onClose(); }}>Close</Btn>}
          <Btn variant="primary" onClick={() => window.location.reload()}>Reload</Btn>
        </div>
      </div>
    );
    return this.props.inModal
      ? <div style={{ position: "fixed", inset: 0, zIndex: 150, background: "rgba(4,8,12,.6)", display: "grid", placeItems: "center", padding: 24 }}>{box}</div>
      : box;
  }
}

/* ================================= Modal ================================== */
/* Automatic backup of a long form (quotation, requisition) in this browser,
   so typed work survives a closed dialog, an ended sign-in or a dropped
   connection. Kept per user for 14 days; cleared once the form is saved. */
const AUTOSAVE_DAYS = 14;
const autosaveKey = (ctx, kind, id) => {
  const who = ctx && ctx.auth ? (ctx.auth.email || ctx.auth.empId || "") : "";
  return who ? `ihrsm.autosave.${kind}.${String(who).toLowerCase()}.${id || "new"}` : "";
};
function readAutosave(key) {
  if (!key) return null;
  try {
    const x = JSON.parse(localStorage.getItem(key) || "null");
    if (!x || !x.v || !x.at) return null;
    if (Date.now() - x.at > AUTOSAVE_DAYS * 864e5) { localStorage.removeItem(key); return null; }
    return x;
  } catch { return null; }
}
function useAutosave(key, value, enabled = true) {
  const [found] = useState(() => readAutosave(key));
  const [pending, setPending] = useState(!!found);   // a backup waiting to be restored or discarded
  const started = React.useRef(false);
  const json = JSON.stringify(value);
  useEffect(() => {
    if (!key || !enabled) return undefined;
    if (!started.current) { started.current = true; return undefined; } // the untouched form isn't saved
    if (pending) return undefined;                                         // don't overwrite a backup still on offer
    const t = setTimeout(() => { try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), v: value })); } catch { /* storage full — skip */ } }, 700);
    return () => clearTimeout(t);
  }, [key, json, enabled, pending]);
  const clear = () => { try { localStorage.removeItem(key); } catch { /* ignore */ } };
  return { found: pending ? found : null, done: () => setPending(false), clear };
}
function AutosaveBanner({ found, what, onRestore, onDiscard }) {
  if (!found) return null;
  const when = new Date(found.at);
  const label = when.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }) + " " + when.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return (
    <div role="status" style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "10px 12px", marginBottom: 14, borderRadius: 10, background: "var(--info-dim)", color: "var(--info)", fontSize: 13 }}>
      <span style={{ flex: 1, minWidth: 200 }}>Unsaved work on this {what} from <b>{label}</b> was kept on this device.</span>
      <Btn size="sm" variant="primary" onClick={onRestore}>Restore it</Btn>
      <Btn size="sm" onClick={onDiscard}>Discard</Btn>
    </div>
  );
}

function Modal({ title, sub, onClose, children, footer, wide }) {
  useEffect(() => {
    const h = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose]);
  // Rendered into <body> so the dialog is always centred on the screen. Inside a
  // page, an animated/transformed ancestor makes "fixed" relative to the whole
  // (long) page, which pushed dialogs far down a list such as Requisitions.
  return createPortal(
    <div className="gla-modal-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: "fixed", inset: 0, background: "rgba(4,8,12,.6)", backdropFilter: "blur(3px)", display: "grid", placeItems: "center", padding: 24, zIndex: 100 }}>
      <div className="gla-pop gla-modal" role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined} style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: 16, boxShadow: "var(--shadow-lg)", width: `min(${wide ? 820 : 640}px, 100%)`, maxHeight: "90vh", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "18px 22px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "flex-start", gap: 12 }}>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: "var(--text)" }}>{title}</h2>
            {sub && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{sub}</div>}
          </div>
          <Btn variant="ghost" size="sm" onClick={onClose} title="Close"><X size={17} /></Btn>
        </div>
        <div style={{ padding: "20px 22px", overflowY: "auto", WebkitOverflowScrolling: "touch", overscrollBehavior: "contain" }}>{children}</div>
        {footer && (
          <div className="gla-modal-foot" style={{ padding: "14px 22px", borderTop: "1px solid var(--border)", display: "flex", gap: 10, justifyContent: "flex-end", background: "var(--surface)", borderRadius: "0 0 16px 16px" }}>
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/* ============================== Form fields =============================== */
const labelStyle = { fontSize: 12, fontWeight: 600, color: "var(--text-2)" };
const controlStyle = { padding: "9px 11px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-strong)", background: "var(--surface)", color: "var(--text)", fontSize: 13.5, width: "100%" };
function Field({ label, required, full, hint, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5, gridColumn: full ? "1 / -1" : "auto" }}>
      <label style={labelStyle}>{label}{required && <span style={{ color: "var(--danger)" }}> *</span>}</label>
      {children}
      {hint && <span style={{ fontSize: 11, color: "var(--muted)" }}>{hint}</span>}
    </div>
  );
}
// Keyboard hints for phones: email/number/phone keyboards, no auto-capitalising
// or autocorrect in emails, and password-manager hints for sign-in fields.
const INPUT_HINTS = {
  email: { inputMode: "email", autoCapitalize: "none", autoCorrect: "off", spellCheck: false },
  number: { inputMode: "decimal" },
  tel: { inputMode: "tel", autoComplete: "tel" },
  password: { autoCapitalize: "none", autoCorrect: "off", spellCheck: false },
};
const Input = (p) => <input {...(INPUT_HINTS[p.type] || {})} {...p} style={{ ...controlStyle, ...p.style }} />;
const Select = ({ options, ...p }) => (
  <select {...p} style={{ ...controlStyle, ...p.style }}>
    {options.map((o) => (typeof o === "object" ? <option key={o.value} value={o.value}>{o.label}</option> : <option key={o} value={o}>{o}</option>))}
  </select>
);
const Textarea = (p) => <textarea {...p} style={{ ...controlStyle, minHeight: 66, resize: "vertical", ...p.style }} />;
const FieldsetTitle = ({ children, first }) => (
  <div style={{ gridColumn: "1 / -1", fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--muted)", marginTop: first ? 0 : 6, paddingTop: first ? 0 : 8, borderTop: first ? "none" : "1px dashed var(--border)" }}>{children}</div>
);
const formGrid = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px 16px" };

/* ============================ Rating (1–5) =============================== */
function Rating({ value }) {
  return (
    <span style={{ display: "inline-flex", gap: 3 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} style={{ width: 9, height: 9, borderRadius: 2, background: i <= value ? "var(--accent)" : "var(--surface-2)" }} />
      ))}
    </span>
  );
}

/* ================================== APP =================================== */
const NAV = [
  { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard, section: "Overview" },
  // The staff self-service portal, for console roles that also have it
  // (module "selfservice" — e.g. Finance). Requisitions already covers "My requests".
  { id: "myportal", label: "My Portal", Icon: LayoutDashboard, section: "My self-service" },
  { id: "myprofile", label: "Update My Details", Icon: Contact, section: "My self-service" },
  { id: "clockin", label: "Clock In", Icon: LocateFixed, section: "My self-service" },
  { id: "myleave", label: "My Leave", Icon: CalendarDays, section: "My self-service" },
  { id: "mypayslip", label: "My Payslip", Icon: Wallet, section: "My self-service" },
  { id: "myadvance", label: "My Salary Advance", Icon: Banknote, section: "My self-service" },
  { id: "myfile", label: "My File", Icon: IdCard, section: "My self-service" },
  { id: "employees", label: "Employees", Icon: Users, section: "People" },
  { id: "approvals", label: "Profile Approvals", Icon: ClipboardCheck, section: "People" },
  { id: "attendance", label: "Attendance", Icon: Clock, section: "People" },
  { id: "leave", label: "Leave", Icon: CalendarDays, section: "People" },
  { id: "appraisals", label: "Appraisals", Icon: Star, section: "People" },
  // Finance runs in the order money goes out: staff pay, staff fund requests,
  // then the external payees (both paid from Payroll's schedule tabs). Money
  // coming in — clients, quotations and credit notes — sits under Sales.
  { id: "payroll", label: "Payroll", Icon: Wallet, section: "Finance" },
  { id: "advances", label: "Salary Advances", Icon: Banknote, section: "Finance" },
  { id: "requisitions", label: "Requisitions", Icon: Receipt, section: "Finance" },
  { id: "suppliers", label: "Suppliers", Icon: Building2, section: "Finance" },
  { id: "opcosts", label: "Operating Costs", Icon: HandCoins, section: "Finance" },
  { id: "quotations", label: "Clients", Icon: Handshake, section: "Sales" },
  { id: "stock", label: "Stock", Icon: Boxes, section: "Operations" },
  { id: "reports", label: "Reports", Icon: BarChart3, section: "Operations" },
  { id: "tenancy", label: "Tenancy", Icon: Home, section: "Personal" },
  { id: "sessions", label: "Sessions", Icon: ShieldCheck, section: "Admin" },
  { id: "security", label: "Security", Icon: ShieldAlert, section: "Admin" },
  { id: "settings", label: "Settings", Icon: SettingsIcon, section: "Admin" },
];
// Current user's role definition. Resolved from the LIVE, admin-configured roles
// in Settings first (so permission toggles actually take effect), falling back
// to the built-in seed definitions. An unknown/renamed role falls back to the
// least-privileged "staff" role — never admin — so a lookup miss can't silently
// grant full access.
function currentRole(ctx) {
  const rid = (ctx && ((ctx.currentEmp && ctx.currentEmp.roleId) || (ctx.auth && ctx.auth.role))) || "staff";
  const live = ctx && ctx.store && ctx.store.settings && Array.isArray(ctx.store.settings.roles) ? ctx.store.settings.roles : null;
  const find = (id) => (live && live.find((r) => r.id === id)) || roleById(id);
  return find(rid) || find("staff") || roleById("admin");
}
const can = (ctx, moduleId) => { const r = currentRole(ctx); return !r || r.modules?.[moduleId] !== false; };
// Self-service views inside the console: need the "selfservice" module and a
// linked employee record (the portal is always about the signed-in person).
const MY_VIEWS = new Set(["myportal", "myprofile", "clockin", "myleave", "mypayslip", "myadvance", "myfile"]);
// Reports: the full Reports module, or just the attendance reports (e.g. Finance).
const canAttendanceReportsOnly = (ctx) => !can(ctx, "reports") && can(ctx, "attendanceReports") && can(ctx, "attendance");
const canView = (ctx, id) => MY_VIEWS.has(id) ? (can(ctx, "selfservice") && !!(ctx && ctx.currentEmp))
  : id === "reports" ? (can(ctx, "reports") || canAttendanceReportsOnly(ctx)) : can(ctx, id);
const canDo = (ctx, action) => { const r = currentRole(ctx); return !r || r.actions?.[action] !== false; };
// Salary figures are payroll data — only roles with the Payroll module see them.
const seesPay = (ctx) => can(ctx, "payroll");
// HR & Admin approve purchase orders; anyone else's PO waits for them.
const isHrOrAdmin = (ctx) => ["admin", "hr"].includes(ctx && ctx.auth && ctx.auth.role);
// Who is acting — stamped on decisions (leave, advances) instead of a fixed name.
const actorName = (ctx) => {
  const e = ctx && ctx.currentEmp;
  const n = e ? `${e.firstName || ""} ${e.lastName || ""}`.trim() : ((ctx && ctx.auth && ctx.auth.name) || "");
  const role = { admin: "HR & Admin", hr: "HR", finance: "Finance" }[ctx && ctx.auth && ctx.auth.role];
  return n ? (role ? `${n} (${role})` : n) : (role || "HR");
};
const VIEW_META = {
  quotations: ["Clients", "Client register and the quotations raised against each client"],
  dashboard: ["Workforce Overview", "Front-end demo — HR snapshot for Global Link Associates Ltd"],
  employees: ["Employee Register", "Staff records, contracts and statutory details"],
  approvals: ["Profile Approvals", "Review and validate staff-submitted profile changes"],
  leave: ["Leave Management", "Requests, approvals and statutory balances"],
  attendance: ["Attendance & Timesheets", "Daily clock-in, field sites and overtime"],
  payroll: ["Payroll", "Monthly PAYE & NSSF computation (URA rates)"],
  advances: ["Salary Advances", "Staff advance requests, approvals and repayment plans"],
  suppliers: ["Suppliers Register", "Vendor master — bank details, TIN, contacts and tax defaults"],
  opcosts: ["Operating Costs", "Beneficiaries who receive funds for day-to-day running costs — no tax applied"],
  requisitions: ["Requisitions", "Fund requests — Finance, then HR & Admin approval, then Finance payment"],
  stock: ["Stock Management", "Stock in / out with automatic month-end balancing"],
  appraisals: ["Performance Appraisals", "Competency reviews and ratings"],
  reports: ["HR Reports", "Staff analytics — attendance, workforce, leave and payroll"],
  sessions: ["Accounts & Sessions", "Who can sign in, their last activity, and revoking access"],
  tenancy: ["Tenancy", "Mr. Abu-Baker Nsubuga's apartments — units, tenants, leases, rent and arrears, deposits and repairs (private to the Administrator)"],
  security: ["Security Monitoring", "Intrusion detection — threats, blocked addresses, locked accounts and alerts"],
  settings: ["Settings Management", "Roles, permissions, announcements and system configuration"],
  staffFile: ["Electronic Staff File", "Complete staff record"],
};

export default function App() {
  const [store, setStore] = useState({ employees: [], leave: [], attendance: [], appraisals: [], stockItems: [], stockMovements: [], stockClosings: [], ledgerColumns: [], payrollRuns: [], suppliers: [], supplierSchedule: [], supplierRuns: [], advances: [], bankApprovals: [], requisitions: [], purchaseOrders: [], quotations: [], clients: [], creditNotes: [], opcostBeneficiaries: [], opcostSchedule: [], opcostRuns: [], settings: null });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [auth, setAuth] = useState(null); // { empId, role }
  const [sessionNotice, setSessionNotice] = useState(""); // shown on the sign-in screen after an auto sign-out
  const [idleWarn, setIdleWarn] = useState(false); // inactivity warning banner
  const lastPwRef = useRef(""); // the password just typed at sign-in (memory only) — spares re-typing it on the change screen

  const reload = async () => {
    const [employees, leave, attendance, appraisals, stockItems, stockMovements, stockClosings, ledgerColumns, payrollRuns, suppliers, supplierSchedule, supplierRuns, advances, bankApprovals, requisitions, purchaseOrders, settings, quotations, clients, creditNotes, opcostBeneficiaries, opcostSchedule, opcostRuns] = await Promise.all([
      employeesApi.list(), leaveApi.list(), attendanceApi.list(), appraisalsApi.list(),
      stockItemsApi.list(), stockMovementsApi.list(), stockClosingsApi.list(), ledgerColumnsApi.list(), payrollRunsApi.list(), suppliersApi.list(), supplierScheduleApi.list(), supplierRunsApi.list(), advancesApi.list(), bankApprovalsApi.list(), requisitionsApi.list().catch(() => []), purchaseOrdersApi.list().catch(() => []), settingsApi.get(), quotationsApi.list().catch(() => []), clientsApi.list().catch(() => []), creditNotesApi.list().catch(() => []), opcostBeneficiariesApi.list().catch(() => []), opcostScheduleApi.list().catch(() => []), opcostRunsApi.list().catch(() => [])
    ]);
    if (settings && settings.company) setReportCompany(settings.company); // keep report letterhead in sync
    if (settings && settings.signatories) setReportSignatories(settings.signatories); // dynamic approved signatories
    setBankAccounts(settings); // company bank accounts for the Bank Template Report
    setReportStaffContacts(employees); // signatories on staff print their employee-record phones & email
    setGeofences(settings && settings.geofences); // use the sites saved in Settings (falls back to defaults)
    setStore({ employees, leave, attendance, appraisals, stockItems, stockMovements, stockClosings, ledgerColumns, payrollRuns, suppliers, supplierSchedule, supplierRuns, advances, bankApprovals, requisitions, purchaseOrders, quotations, clients, creditNotes, opcostBeneficiaries, opcostSchedule, opcostRuns, settings });
  };
  // Start-up. Live mode restores a saved session if a token exists, otherwise
  // shows the sign-in screen. The saved session is only dropped when the server
  // says it has ended (a 401 — httpClient clears it). A weak signal, a timeout
  // or the server waking up never signs anyone out: the app retries, then
  // offers "Try again" with the session kept.
  const [bootError, setBootError] = useState("");
  const hasToken = () => !!(authApi.token && authApi.token());
  // Renew a kept-signed-in session (at most every 12 hours) so phones in use stay signed in.
  const renewSession = () => {
    if (!isLive || !authApi.refresh || !authApi.remembered || !authApi.remembered()) return;
    const exp = authApi.expiresAt && authApi.expiresAt();
    if (exp && exp - Date.now() > 30 * 24 * 3600 * 1000 - 12 * 3600 * 1000) return; // renewed recently
    authApi.refresh().catch(() => {});
  };
  const boot = async () => {
    setBootError(""); setLoading(true);
    if (!isLive) { await reload(); setLoading(false); return; }
    if (!hasToken()) { setLoading(false); return; }
    let u = null;
    for (const wait of [0, 3000]) {               // each try already retries twice (httpClient)
      if (wait) await new Promise((r) => setTimeout(r, wait));
      if (!hasToken()) break;                  // the server ended the session (401)
      try { u = await authApi.me(); break; } catch { /* network / server busy — retry */ }
    }
    if (!hasToken()) { setLoading(false); return; } // → sign-in screen with the reason
    if (!u) { setBootError("Couldn't reach IHRSM. Check your internet connection and try again — you're still signed in."); setLoading(false); return; }
    setAuth({ empId: u.empId, role: u.role, name: u.name, email: u.email, mustChangePassword: !!u.mustChangePassword });
    if (!u.mustChangePassword) {
      try { await reload(); } catch {
        if (hasToken()) { setBootError("Couldn't load your data. Check your internet connection and try again — you're still signed in."); setLoading(false); return; }
      }
      renewSession();
    }
    setLoading(false);
  };
  useEffect(() => { boot(); }, []);

  // A new day starts fresh. The app fixes "today" when it loads and keeps the
  // lists it fetched, so a phone left with the app open overnight would show
  // yesterday's clock-ins and old sites. When the date has changed, reload the
  // whole app (new "today", fresh data, latest version) — checked when the app
  // comes back to the screen and every minute while it's open with no form up.
  // Coming back after 10+ minutes on the same day refreshes the data.
  const modalRef = useRef(null);
  modalRef.current = modal;
  const renewRef = useRef(() => {});
  renewRef.current = renewSession;
  useEffect(() => {
    let hiddenAt = 0;
    const signedIn = () => !isLive || !!(authApi.token && authApi.token());
    const rolloverReload = () => { if (isNewDay()) { window.location.reload(); return true; } return false; };
    const onShow = () => {
      if (document.visibilityState === "hidden") { hiddenAt = Date.now(); return; }
      if (rolloverReload()) return;
      if (hiddenAt && Date.now() - hiddenAt > 10 * 60 * 1000 && signedIn() && !modalRef.current) { hiddenAt = 0; reload().catch(() => {}); renewRef.current(); }
    };
    const timer = setInterval(() => { if (document.visibilityState === "visible" && !modalRef.current) rolloverReload(); }, 60 * 1000);
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("pageshow", onShow);
    window.addEventListener("focus", onShow);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", onShow); window.removeEventListener("pageshow", onShow); window.removeEventListener("focus", onShow); };
  }, []);

  const empById = (id) => store.employees.find((e) => e.id === id);
  const signOut = (notice) => { if (isLive) { try { authApi.logout && authApi.logout(); } catch { /* ignore */ } } setAuth(null); setIdleWarn(false); setSessionNotice(typeof notice === "string" ? notice : ""); };

  // Auto sign-out when the server reports the session is gone (expired, revoked,
  // or the signing key was rotated) — httpClient fires this on a 401.
  useEffect(() => {
    const onExpired = (e) => { if (isLive) { try { authApi.logout && authApi.logout(); } catch { /* ignore */ } } setAuth(null); setIdleWarn(false); setSessionNotice((e && e.detail && e.detail.message) || "Your session has ended. Please sign in again."); };
    window.addEventListener("ihrsm:session-expired", onExpired);
    const onMustChange = () => setAuth((a) => (a ? { ...a, mustChangePassword: true } : a));
    window.addEventListener("ihrsm:password-change-required", onMustChange);
    return () => { window.removeEventListener("ihrsm:session-expired", onExpired); window.removeEventListener("ihrsm:password-change-required", onMustChange); };
  }, []);

  // Inactivity auto-logout: warn one minute before, sign out after IDLE_MS of no activity.
  // Phones kept signed in ("Keep me signed in on this device") are not signed
  // out for inactivity — staff clock in on their own phones through the day.
  // Staff accounts kept signed in on a computer aren't either. Admin, HR and
  // Finance on a computer always are: they reach payroll and personal data,
  // often on shared office machines.
  useEffect(() => {
    if (!auth) return;
    const kept = isLive && authApi.remembered && authApi.remembered();
    const touchDevice = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    const privileged = ["admin", "hr", "finance"].includes(auth.role);
    if (kept && (touchDevice || !privileged)) return;
    const IDLE_MS = (typeof window !== "undefined" && window.__IHRSM_IDLE_MS__) || 30 * 60 * 1000;
    const WARN_MS = Math.min(60 * 1000, IDLE_MS / 2);
    // Activity is shared by every IHRSM tab in this browser (they share one
    // sign-in), so an untouched tab never signs out while another is in use.
    const ACT_KEY = "ihrsm.lastActive";
    const lastActive = () => { try { return Number(localStorage.getItem(ACT_KEY)) || 0; } catch { return 0; } };
    let idleT, warnT, lastWrite = 0;
    const schedule = (from) => {
      clearTimeout(idleT); clearTimeout(warnT);
      const left = Math.max(0, from + IDLE_MS - Date.now());
      warnT = setTimeout(check, Math.max(0, left - WARN_MS));
      idleT = setTimeout(check, left);
    };
    const check = () => {
      const last = Math.max(lastActive(), mine);
      const idleFor = Date.now() - last;
      if (idleFor >= IDLE_MS - 500) { signOut("You were signed out after a period of inactivity."); return; }
      if (idleFor >= IDLE_MS - WARN_MS - 500) setIdleWarn(true); else setIdleWarn(false);
      schedule(last);
    };
    let mine = Date.now();
    const arm = () => {
      mine = Date.now();
      setIdleWarn(false);
      if (mine - lastWrite > 5000) { lastWrite = mine; try { localStorage.setItem(ACT_KEY, String(mine)); } catch { /* ignore */ } }
      schedule(mine);
    };
    const onStorage = (e) => { if (e.key === ACT_KEY) { setIdleWarn(false); schedule(Math.max(lastActive(), mine)); } };
    const evs = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "input"];
    evs.forEach((ev) => window.addEventListener(ev, arm, { passive: true }));
    window.addEventListener("storage", onStorage);
    arm();
    return () => { evs.forEach((ev) => window.removeEventListener(ev, arm)); window.removeEventListener("storage", onStorage); clearTimeout(idleT); clearTimeout(warnT); };
  }, [auth]);

  // Keep tabs in step: tabs kept signed in share one sign-in. Signing out in
  // one tab signs the others out at once (instead of them failing later with
  // "Authentication required"), and signing in as someone else reloads them
  // as that person, so no tab keeps working under the wrong account.
  useEffect(() => {
    if (!auth || !isLive) return undefined;
    const subOf = (t) => { try { return JSON.parse(atob(String(t).split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub; } catch { return null; } };
    const onStorage = (e) => {
      if (e.key !== "ihrsm.token") return;
      let own = null; try { own = sessionStorage.getItem("ihrsm.token"); } catch { /* ignore */ }
      if (own) return; // this tab has its own (not kept) sign-in
      if (!e.newValue) { setAuth(null); setIdleWarn(false); setSessionNotice("You were signed out in another tab."); return; }
      if (e.oldValue && subOf(e.oldValue) !== subOf(e.newValue)) window.location.reload();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [auth]);

  // Authenticate (email + password). Live mode obtains a JWT and loads data;
  // mock mode matches by email and password is not enforced.
  const authenticate = async (email, password, remember) => {
    try {
      const { user } = await authApi.login(email, password, remember);
      setSessionNotice("");
      if (user.mustChangePassword) {
        // Default / temporary password: choose a new one before anything loads.
        lastPwRef.current = password;
        setAuth({ empId: user.empId, role: user.role, name: user.name, email: user.email, mustChangePassword: true });
        return { ok: true };
      }
      await reload();
      setAuth({ empId: user.empId, role: user.role, name: user.name, email: user.email });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message || "Sign-in failed." };
    }
  };

  // Resolve the signed-in user's staff record by empId, falling back to an email
  // match so accounts whose emp link is missing/mismatched still resolve.
  const currentEmp = auth
    ? (empById(auth.empId) || (auth.email ? (store.employees || []).find((e) => (e.email || "").toLowerCase() === String(auth.email).toLowerCase()) : null) || null)
    : null;
  // Admin/HR: keep a light summary of unreviewed security threats for the dashboard.
  const [secSummary, setSecSummary] = useState(null);
  useEffect(() => {
    if (!auth || !["admin", "hr"].includes(auth.role) || auth.mustChangePassword) { setSecSummary(null); return undefined; }
    let stop = false;
    const pull = async () => { try { const o = await securityApi.overview(); if (!stop) setSecSummary({ unacknowledged: o.unacknowledged || 0, blocks: (o.blocks || []).length, locked: (o.locked || []).length }); } catch { /* not critical */ } };
    pull();
    const t = setInterval(pull, 2 * 60 * 1000);
    return () => { stop = true; clearInterval(t); };
  }, [auth && auth.role, auth && auth.mustChangePassword]);
  const ctx = { store, setStore, empById, reload, setModal, auth, currentEmp, signOut, secSummary, setSecSummary };

  let content;
  if (loading) content = <div style={{ padding: 40, color: "var(--muted)" }}>Loading…</div>;
  else if (bootError) content = (
    <div className="gla-fullh" style={{ display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ maxWidth: 380, width: "100%", background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: 16, padding: "26px 24px", textAlign: "center", boxShadow: "var(--shadow-lg)" }}>
        <div style={{ fontSize: 17, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>No connection</div>
        <div style={{ fontSize: 13.5, color: "var(--text-2)", lineHeight: 1.5, marginBottom: 18 }}>{bootError}</div>
        <Btn variant="primary" onClick={boot} style={{ width: "100%", justifyContent: "center" }}>Try again</Btn>
        <button type="button" onClick={() => { signOut(""); setBootError(""); }} style={{ marginTop: 12, background: "none", border: "none", color: "var(--muted)", fontSize: 12.5, cursor: "pointer", textDecoration: "underline" }}>Sign in as someone else</button>
      </div>
    </div>
  );
  else if (!auth) content = <Login employees={store.employees} live={isLive} authenticate={authenticate} notice={sessionNotice} />;
  else if (auth.mustChangePassword) content = <ForcePasswordChange email={auth.email} knownPassword={lastPwRef.current} onSignOut={() => { lastPwRef.current = ""; signOut(""); }}
    onDone={async () => { lastPwRef.current = ""; await reload(); setAuth((a) => ({ ...a, mustChangePassword: false })); }} />;
  else if (auth.role === "staff") content = <StaffPortal ctx={ctx} />;
  else content = <AdminConsole ctx={ctx} />;

  return (<>{content}{auth && idleWarn && <IdleWarning onStay={() => setIdleWarn(false)} onSignOut={() => signOut("")} />}{modal && <ErrorBoundary resetKey={modal} onClose={() => setModal(null)} inModal>{modal(ctx)}</ErrorBoundary>}</>);
}

/* ============================ Responsive shell ============================ */
// True when the viewport is phone/small-tablet width. Drives the drawer layout.
function useIsMobile(bp = 860) {
  const q = `(max-width:${bp}px)`;
  const [m, setM] = useState(() => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(q).matches : false));
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener ? mq.addEventListener("change", on) : mq.addListener(on);
    return () => (mq.removeEventListener ? mq.removeEventListener("change", on) : mq.removeListener(on));
  }, [q]);
  return m;
}

// Slide-in overlay that hosts the sidebar on mobile. Locks body scroll while open.
function MobileDrawer({ open, onClose, children }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const h = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", h);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", h); };
  }, [open, onClose]);
  return (
    <>
      <div onClick={onClose} aria-hidden style={{ position: "fixed", inset: 0, background: "rgba(4,8,12,.5)", backdropFilter: "blur(2px)", zIndex: 80, opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none", transition: "opacity .2s ease" }} />
      <div role="dialog" aria-modal="true" className="gla-drawer" style={{ position: "fixed", top: 0, left: 0, bottom: 0, width: "min(286px, 84vw)", zIndex: 81, transform: open ? "translateX(0)" : "translateX(-102%)", transition: "transform .24s ease", boxShadow: open ? "var(--shadow-lg)" : "none" }}>
        {children}
      </div>
    </>
  );
}

// Hamburger button shown in the header on mobile.
function MenuButton({ onClick }) {
  return (
    <button onClick={onClick} aria-label="Open menu" style={{ flex: "none", width: 40, height: 40, display: "grid", placeItems: "center", borderRadius: 10, border: "1px solid var(--border)", background: "var(--bg-elevated)", color: "var(--text)", cursor: "pointer" }}>
      <Menu size={20} />
    </button>
  );
}

function AdminConsole({ ctx }) {
  const [view, setView] = useState("dashboard");
  const [selectedEmpId, setSelectedEmpId] = useState(null);
  const openStaffFile = (id) => { setSelectedEmpId(id); setView("staffFile"); };
  const actx = { ...ctx, setView, openStaffFile };
  const navView = view === "staffFile" ? "employees" : view;
  const _isAdmin = ((ctx.currentEmp && ctx.currentEmp.roleId) || (ctx.auth && ctx.auth.role)) === "admin";
  const _isAdminOrHr = ["admin", "hr"].includes((ctx.currentEmp && ctx.currentEmp.roleId) || (ctx.auth && ctx.auth.role));
  const nav = NAV.filter((n) => canView(ctx, n.id) && (n.id !== "approvals" || _isAdmin) && (n.id !== "tenancy" || _isAdmin) && (!["sessions", "security"].includes(n.id) || _isAdminOrHr));
  const [title, sub] = VIEW_META[view] || STAFF_META[view] || ["", ""];
  const isMobile = useIsMobile();
  const [menuOpen, setMenuOpen] = useState(false);
  const go = (v) => { setView(v); setMenuOpen(false); };
  const ViewComp = { dashboard: Dashboard, employees: Employees, approvals: ProfileApprovals, leave: Leave, attendance: Attendance, payroll: Payroll, advances: Advances, suppliers: Suppliers, opcosts: OperatingCosts, requisitions: Requisitions, quotations: ClientsPage, stock: Stock, appraisals: Appraisals, reports: Reports, sessions: SessionsView, security: SecurityView, tenancy: TenancyPage, settings: SettingsView,
    myportal: ConsoleMyPortal, myprofile: MyProfileEdit, clockin: MyClockIn, myleave: MyLeave, mypayslip: MyPayslip, myadvance: MyAdvance, myfile: ConsoleMyFile }[view];
  // Defence in depth: even if a view is reached directly (not via the sidebar),
  // enforce the same role gate the navigation uses.
  const viewAllowed = view === "staffFile" || view === "dashboard" ||
    (canView(ctx, view) && (view !== "approvals" || _isAdmin) && (view !== "tenancy" || _isAdmin) && (!["sessions", "security"].includes(view) || _isAdminOrHr));
  return (
    <div className="gla-fullh" style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "252px 1fr" }}>
      {isMobile
        ? <MobileDrawer open={menuOpen} onClose={() => setMenuOpen(false)}><Sidebar view={navView} setView={go} store={ctx.store} nav={nav} /></MobileDrawer>
        : <Sidebar view={navView} setView={setView} store={ctx.store} nav={nav} />}
      <div style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
        <Topbar title={title} sub={sub} view={view} ctx={actx} onMenu={isMobile ? () => setMenuOpen(true) : null} />
        <div className="gla-fade" key={view + (selectedEmpId || "")} style={{ padding: isMobile ? "16px 14px 48px" : "24px 28px 56px" }}>
          <ErrorBoundary key={view + (selectedEmpId || "")}>
          {view === "staffFile" ? <StaffFile ctx={actx} id={selectedEmpId} />
            : viewAllowed ? <ViewComp ctx={actx} />
            : <Card pad><div style={{ padding: "32px 24px", textAlign: "center" }}>
                <ShieldCheck size={30} style={{ color: "var(--muted)", marginBottom: 10 }} />
                <div style={{ fontWeight: 700, color: "var(--text)" }}>You don't have access to this section</div>
                <div style={{ fontSize: 13, color: "var(--text-2)", marginTop: 4 }}>Your role doesn't include this module. Contact your administrator if you need access.</div>
                <Btn variant="primary" onClick={() => setView("dashboard")} style={{ margin: "16px auto 0" }}>Go to dashboard</Btn>
              </div></Card>}
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}

// Staff-portal pages hosted inside the console (self-service for console roles).
function ConsoleMyPortal({ ctx }) { return <MyPortal ctx={ctx} setSv={ctx.setView} />; }
function ConsoleMyFile({ ctx }) {
  const me = ctx.currentEmp;
  return me ? <StaffFile ctx={ctx} id={me.id} onBack={() => ctx.setView("myportal")} backLabel="My Portal" /> : null;
}

/* ============================ Idle-logout warning ============================ */
function IdleWarning({ onStay, onSignOut }) {
  return (
    <div style={{ position: "fixed", left: 0, right: 0, bottom: 20, display: "flex", justifyContent: "center", zIndex: 1000, pointerEvents: "none" }}>
      <div style={{ pointerEvents: "auto", display: "flex", alignItems: "center", gap: 14, background: "var(--ink)", color: "#fff", padding: "12px 16px", borderRadius: 12, boxShadow: "0 18px 44px -16px rgba(0,0,0,.6)", maxWidth: 520 }}>
        <Clock size={17} style={{ flex: "none", color: "var(--warning)" }} />
        <div style={{ fontSize: 13, lineHeight: 1.35 }}>You’ll be signed out shortly due to inactivity.</div>
        <div style={{ flex: 1 }} />
        <button onClick={onSignOut} style={{ background: "transparent", border: "1px solid rgba(255,255,255,.3)", color: "#fff", borderRadius: 8, padding: "7px 11px", fontSize: 12.5, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}>Sign out</button>
        <button onClick={onStay} style={{ background: "#8a5640", border: "none", color: "#fff", borderRadius: 8, padding: "7px 13px", fontSize: 12.5, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>Stay signed in</button>
      </div>
    </div>
  );
}

/* ========================= Accounts & Sessions (admin) ========================= */
function fmtDateTime(s) {
  if (!s) return "";
  try { const d = new Date(s); return d.toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); } catch { return String(s); }
}
function fmtSessionExpiry(ms) {
  if (!ms) return null;
  const diff = ms - Date.now();
  if (diff <= 0) return "expired";
  const h = Math.floor(diff / 3600000), d = Math.floor(h / 24);
  if (d >= 1) return `in ${d} day${d === 1 ? "" : "s"}`;
  if (h >= 1) return `in ${h} hour${h === 1 ? "" : "s"}`;
  return `in ${Math.max(1, Math.floor(diff / 60000))} min`;
}
/* ================================ TENANCY ================================ */
// The Administrator's personal apartments. Data is loaded only on this page
// (never into the shared store) and the server serves it to the admin role only.
const TENANCY_LANDLORD = { landlordName: "Abu-Baker Nsubuga", phone: "+256 772 413 777", email: "", address: "", paymentInstructions: "Mobile Money: 0772 413 777 (Abu-Baker Nsubuga)" };
const T_APIS = {
  meta: () => tenancyMetaApi, properties: () => tenancyPropertiesApi, tenants: () => tenancyTenantsApi, leases: () => tenancyLeasesApi,
  payments: () => tenancyPaymentsApi, charges: () => tenancyChargesApi, maintenance: () => tenancyMaintenanceApi,
};
const tUnitLabel = (t, propertyId, unitId) => {
  const p = (t.properties || []).find((x) => x.id === propertyId);
  const u = p && (p.units || []).find((x) => x.id === unitId);
  return p ? `${p.name} · ${u ? u.label : unitId}` : unitId || "—";
};
const tTenant = (t, id) => (t.tenants || []).find((x) => x.id === id) || { name: "—" };
const tActiveLeaseFor = (t, propertyId, unitId) => (t.leases || []).find((l) => l.status !== "ended" && l.propertyId === propertyId && l.unitId === unitId);
const tStatus = (t, l) => leaseStatus(l, t.payments, t.charges);

function TenancyPage({ ctx }) {
  const [t, setT] = useState(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("overview");
  const reloadT = async () => {
    try {
      const keys = Object.keys(T_APIS);
      const vals = await Promise.all(keys.map((k) => T_APIS[k]().list()));
      const next = Object.fromEntries(keys.map((k, i) => [k, vals[i] || []]));
      next.leases = next.leases.map(normalizeLease);
      // The landlord is Mr. Abu-Baker Nsubuga; used until his details are saved.
      next.profile = (next.meta || []).find((m) => m.id === "profile") || { ...TENANCY_LANDLORD };
      setT(next); setErr("");
      return next;
    } catch (e) { setErr(e.message || "Couldn't load tenancy records."); return null; }
  };
  useEffect(() => { reloadT(); /* eslint-disable-next-line */ }, []);
  if (err && !t) return <Card pad><div style={{ color: "var(--danger)" }}>{err}</div></Card>;
  if (!t) return <Card pad><div style={{ color: "var(--muted)" }}>Loading tenancy records…</div></Card>;
  const tc = { ...ctx, t, reloadT };
  const active = t.leases.filter((l) => l.status !== "ended");
  const arrearsN = active.filter((l) => tStatus(t, l).balance > 0).length;
  const openMaint = t.maintenance.filter((m) => m.status !== "done").length;
  const tabs = [["overview", "Overview", 0], ["units", "Properties & units", t.properties.reduce((s, p) => s + (p.units || []).length, 0)], ["tenants", "Tenants", t.tenants.length], ["leases", "Leases", active.length], ["payments", "Payments", t.payments.length], ["maintenance", "Maintenance", openMaint]];
  return (
    <>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16, alignItems: "center" }}>
        {tabs.map(([id, label, count]) => (
          <button key={id} onClick={() => setTab(id)} style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "8px 14px", borderRadius: 999, border: "1px solid " + (tab === id ? "var(--brand)" : "var(--border)"), background: tab === id ? "var(--accent-dim)" : "var(--bg-elevated)", color: "var(--text)", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
            {label}{count > 0 && <span style={{ fontSize: 11, fontWeight: 700, background: id === "leases" && arrearsN ? "var(--danger-dim)" : "var(--surface-2)", color: id === "leases" && arrearsN ? "var(--danger)" : "var(--text-2)", borderRadius: 999, padding: "1px 7px" }}>{count}</span>}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <Btn size="sm" onClick={() => ctx.setModal(() => (cc) => <LandlordProfileForm ctx={cc} tc={tc} />)} title="Your name and contacts as printed on receipts and statements"><Pencil size={13} />Landlord details</Btn>
      </div>
      {tab === "overview" && <TenancyOverview tc={tc} go={setTab} />}
      {tab === "units" && <TenancyUnits tc={tc} />}
      {tab === "tenants" && <TenancyTenants tc={tc} />}
      {tab === "leases" && <TenancyLeases tc={tc} />}
      {tab === "payments" && <TenancyPayments tc={tc} />}
      {tab === "maintenance" && <TenancyMaintenance tc={tc} />}
    </>
  );
}

// Open a tenancy modal; the modal gets the latest tenancy data passed in.
const tOpen = (tc, render) => tc.setModal(() => (cc) => render(cc));

function TenancyOverview({ tc, go }) {
  const { t } = tc;
  const units = t.properties.flatMap((p) => (p.units || []).map((u) => ({ p, u, lease: tActiveLeaseFor(t, p.id, u.id) })));
  const occupied = units.filter((x) => x.lease).length;
  const active = t.leases.filter((l) => l.status !== "ended").map((l) => ({ l, s: tStatus(t, l) }));
  const arrears = active.filter((x) => x.s.balance > 0).sort((a, b) => b.s.balance - a.s.balance);
  const arrearsTotal = arrears.reduce((s, x) => s + x.s.balance, 0);
  const monthly = active.reduce((s, x) => s + x.l.rent, 0);
  const mk = TODAY.slice(0, 7);
  const collected = t.payments.filter((p) => (p.kind || "rent") === "rent" && String(p.date).slice(0, 7) === mk).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const deposits = t.leases.reduce((s, l) => s + tStatus(t, l).depositHeld, 0);
  const expiring = active.filter((x) => x.s.daysToEnd != null && x.s.daysToEnd <= 60).sort((a, b) => a.s.daysToEnd - b.s.daysToEnd);
  const openMaint = t.maintenance.filter((m) => m.status !== "done");
  const maintCost = t.maintenance.filter((m) => String(m.completedAt || m.reportedAt).slice(0, 4) === TODAY.slice(0, 4)).reduce((s, m) => s + (Number(m.cost) || 0), 0);
  const rentRoll = () => {
    const rows = units.map(({ p, u, lease }) => {
      const s = lease ? tStatus(t, lease) : null;
      return [p.name, u.label, u.type || "", lease ? tTenant(t, lease.tenantId).name : "VACANT", lease && lease.endDate ? fmtDate(lease.endDate) : lease ? "Open" : "", fmtN(lease ? lease.rent : u.rent), s ? fmtN(Math.max(0, s.balance)) : "", s && s.daysOverdue ? `${s.daysOverdue} days` : "", s ? fmtN(s.depositHeld) : ""];
    });
    downloadRentRollPdf({ profile: t.profile, rows, totals: `Occupied ${occupied} of ${units.length} units  ·  Monthly rent roll UGX ${fmtN(monthly)}  ·  Arrears UGX ${fmtN(arrearsTotal)}  ·  Deposits held UGX ${fmtN(deposits)}` });
  };
  if (!t.properties.length) {
    return (
      <Card pad>
        <div style={{ textAlign: "center", padding: "28px 10px" }}>
          <Building2 size={34} style={{ color: "var(--muted)" }} />
          <h3 style={{ margin: "10px 0 6px", color: "var(--text)" }}>Set up your apartments</h3>
          <p style={{ color: "var(--text-2)", maxWidth: 520, margin: "0 auto 16px" }}>Add a property and its units, then your tenants and their leases. Rent is charged automatically each period, so you'll always see who has paid and who is in arrears.</p>
          <Btn variant="primary" onClick={() => tOpen(tc, (cc) => <PropertyForm ctx={cc} tc={tc} id={null} />)}><Plus size={15} />Add your first property</Btn>
        </div>
      </Card>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
        <StatCard Icon={Building2} label="Occupancy" value={`${occupied}/${units.length}`} meta={`${units.length ? Math.round((occupied / units.length) * 100) : 0}% occupied · ${units.length - occupied} vacant`} tone="brand" />
        <StatCard Icon={Coins} label="Collected this month" value={ugxShort(collected)} meta={`of ${ugxShort(monthly)} monthly rent roll`} tone="success" />
        <StatCard Icon={AlertTriangle} label="Arrears" value={ugxShort(arrearsTotal)} meta={`${arrears.length} tenant${arrears.length === 1 ? "" : "s"} owing`} tone={arrears.length ? "danger" : "success"} />
        <StatCard Icon={Landmark} label="Deposits held" value={ugxShort(deposits)} meta={`maintenance ${ugxShort(maintCost)} this year`} tone="warning" />
      </div>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))" }}>
        <Card style={{ padding: 0 }}>
          <CardHead title="Arrears" sub="Tenants with money due, oldest debt first" right={<Btn size="sm" onClick={rentRoll}><FileText size={13} />Rent roll PDF</Btn>} />
          {arrears.length === 0 ? <div style={{ padding: "14px 18px", color: "var(--success)", fontSize: 13 }}>Everyone is paid up.</div> : arrears.map(({ l, s }) => (
            <div key={l.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", borderTop: "1px solid var(--border)" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, color: "var(--text)" }}>{tTenant(t, l.tenantId).name}</div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{tUnitLabel(t, l.propertyId, l.unitId)} · overdue since {fmtDate(s.overdueSince)} ({s.daysOverdue} days)</div>
              </div>
              <span className="mono" style={{ fontWeight: 700, color: "var(--danger)" }}>{fmtN(s.balance)}</span>
              <Btn size="sm" variant="success" onClick={() => tOpen(tc, (cc) => <RentPaymentForm ctx={cc} tc={tc} leaseId={l.id} />)}><Plus size={12} />Payment</Btn>
              <Btn size="sm" onClick={() => tOpen(tc, (cc) => <TenantStatement ctx={cc} tc={tc} leaseId={l.id} />)} title="Statement"><FileText size={12} /></Btn>
            </div>
          ))}
        </Card>
        <Card style={{ padding: 0 }}>
          <CardHead title="Leases ending" sub="Expired or ending within 60 days — renew or plan the move-out" />
          {expiring.length === 0 ? <div style={{ padding: "14px 18px", color: "var(--muted)", fontSize: 13 }}>No leases ending in the next 60 days.</div> : expiring.map(({ l, s }) => (
            <div key={l.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", borderTop: "1px solid var(--border)" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, color: "var(--text)" }}>{tTenant(t, l.tenantId).name}</div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{tUnitLabel(t, l.propertyId, l.unitId)} · ends {fmtDate(l.endDate)}</div>
              </div>
              <Pill tone={s.daysToEnd < 0 ? "danger" : "warning"}>{s.daysToEnd < 0 ? `Expired ${-s.daysToEnd}d ago` : `${s.daysToEnd} days left`}</Pill>
              <Btn size="sm" onClick={() => tOpen(tc, (cc) => <LeaseForm ctx={cc} tc={tc} id={l.id} renew />)}><RotateCcw size={12} />Renew</Btn>
            </div>
          ))}
          <div style={{ padding: "12px 18px 6px", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center" }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--muted)", flex: 1 }}>Open maintenance · {openMaint.length}</div>
            <Btn size="sm" variant="ghost" onClick={() => go("maintenance")}>View all<ChevronRight size={13} /></Btn>
          </div>
          {openMaint.slice(0, 4).map((m) => (
            <div key={m.id} style={{ display: "flex", gap: 10, padding: "6px 18px", fontSize: 12.5, alignItems: "center" }}>
              <Pill tone={m.priority === "Urgent" || m.priority === "High" ? "danger" : "muted"}>{m.priority}</Pill>
              <span style={{ flex: 1, color: "var(--text)" }}>{m.title}</span>
              <span style={{ color: "var(--muted)" }}>{tUnitLabel(t, m.propertyId, m.unitId)}</span>
            </div>
          ))}
          <div style={{ height: 10 }} />
        </Card>
      </div>
      <Card style={{ padding: 0 }}>
        <CardHead title="Units at a glance" sub="Green: paid up · red: in arrears · grey: vacant" />
        <div style={{ padding: 16, display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))" }}>
          {units.map(({ p, u, lease }) => {
            const s = lease ? tStatus(t, lease) : null;
            const tone = !lease ? "var(--border-strong)" : s.balance > 0 ? "var(--danger)" : "var(--success)";
            return (
              <div key={p.id + u.id} style={{ border: "1px solid var(--border)", borderLeft: `4px solid ${tone}`, borderRadius: 10, padding: "10px 12px", background: "var(--surface)", cursor: "pointer" }}
                onClick={() => lease ? tOpen(tc, (cc) => <TenantStatement ctx={cc} tc={tc} leaseId={lease.id} />) : tOpen(tc, (cc) => <LeaseForm ctx={cc} tc={tc} id={null} propertyId={p.id} unitId={u.id} />)}
                title={lease ? "Open statement" : "Let this unit"}>
                <div style={{ fontSize: 11, color: "var(--muted)" }}>{p.name}</div>
                <div style={{ fontWeight: 700, color: "var(--text)" }}>{u.label} <span style={{ fontWeight: 400, fontSize: 12, color: "var(--text-2)" }}>{u.type}</span></div>
                <div style={{ fontSize: 12.5, color: lease ? "var(--text)" : "var(--muted)", marginTop: 4 }}>{lease ? tTenant(t, lease.tenantId).name : "Vacant — click to let"}</div>
                {s && <div className="mono" style={{ fontSize: 12, marginTop: 2, color: s.balance > 0 ? "var(--danger)" : "var(--success)" }}>{s.balance > 0 ? `owes ${fmtN(s.balance)}` : s.balance < 0 ? `credit ${fmtN(-s.balance)}` : "paid up"}</div>}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function LandlordProfileForm({ ctx, tc }) {
  const [f, setF] = useState({ ...tc.t.profile });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const save = async () => {
    setBusy(true);
    const payload = { landlordName: f.landlordName || "", phone: f.phone || "", email: f.email || "", address: f.address || "", paymentInstructions: f.paymentInstructions || "" };
    try {
      if ((tc.t.meta || []).some((m) => m.id === "profile")) await tenancyMetaApi.update("profile", payload);
      else await tenancyMetaApi.create({ id: "profile", ...payload });
      await tc.reloadT(); ctx.setModal(null);
    } catch (e) { alert("Couldn't save.\n\n" + (e.message || "")); setBusy(false); }
  };
  return (
    <Modal title="Landlord details" sub="Printed at the top of receipts, statements and the rent roll" onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" disabled={busy} onClick={save}><Check size={15} />Save</Btn></>}>
      <div style={formGrid}>
        <Field label="Landlord name" full><Input value={f.landlordName} onChange={set("landlordName")} /></Field>
        <Field label="Phone"><Input value={f.phone} onChange={set("phone")} /></Field>
        <Field label="Email"><Input value={f.email} onChange={set("email")} /></Field>
        <Field label="Address" full><Input value={f.address} onChange={set("address")} /></Field>
        <Field label="How tenants should pay" full hint="Shown on statements, e.g. Mobile Money number or bank account"><Textarea value={f.paymentInstructions} onChange={set("paymentInstructions")} /></Field>
      </div>
    </Modal>
  );
}

/* ---- properties & units ---- */
function TenancyUnits({ tc }) {
  const { t } = tc;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Toolbar><div style={{ flex: 1 }} /><Btn variant="primary" onClick={() => tOpen(tc, (cc) => <PropertyForm ctx={cc} tc={tc} id={null} />)}><Plus size={16} />Add property</Btn></Toolbar>
      {t.properties.length === 0 && <Card pad><div style={{ color: "var(--muted)" }}>No properties yet. Use “Add property” to add a building and its units.</div></Card>}
      {t.properties.map((p) => {
        const used = t.leases.some((l) => l.propertyId === p.id);
        return (
          <Card key={p.id} style={{ padding: 0 }}>
            <CardHead title={p.name} sub={`${p.location || ""}${p.notes ? ` · ${p.notes}` : ""} · ${(p.units || []).length} unit${(p.units || []).length === 1 ? "" : "s"}`}
              right={<div style={{ display: "flex", gap: 6 }}>
                <Btn size="sm" onClick={() => tOpen(tc, (cc) => <PropertyForm ctx={cc} tc={tc} id={p.id} />)}><Pencil size={13} />Edit</Btn>
                {!used && <Btn size="sm" onClick={() => tOpen(tc, (cc) => <ConfirmDelete ctx={cc} api={{ remove: async (id) => { await tenancyPropertiesApi.remove(id); await tc.reloadT(); } }} id={p.id} label={p.name} />)} title="Delete property"><Trash2 size={13} /></Btn>}
              </div>} />
            <DataTable
              columns={[
                { label: "Unit", render: (u) => <b style={{ color: "var(--text)" }}>{u.label}</b> },
                { label: "Type", render: (u) => u.type || "—" },
                { label: "Asking rent", num: true, render: (u) => fmtN(u.rent) },
                { label: "Tenant", render: (u) => { const l = tActiveLeaseFor(t, p.id, u.id); return l ? tTenant(t, l.tenantId).name : <span style={{ color: "var(--muted)" }}>Vacant</span>; } },
                { label: "Balance", num: true, render: (u) => { const l = tActiveLeaseFor(t, p.id, u.id); if (!l) return "—"; const s = tStatus(t, l); return <span className="mono" style={{ color: s.balance > 0 ? "var(--danger)" : "var(--success)", fontWeight: 600 }}>{fmtN(s.balance)}</span>; } },
                { label: "Status", render: (u) => { const l = tActiveLeaseFor(t, p.id, u.id); const m = t.maintenance.some((x) => x.propertyId === p.id && x.unitId === u.id && x.status !== "done"); return <div style={{ display: "flex", gap: 5 }}><Pill tone={l ? "success" : "muted"}>{l ? "Occupied" : "Vacant"}</Pill>{m && <Pill tone="warning">Repairs</Pill>}</div>; } },
                { label: "", render: (u) => { const l = tActiveLeaseFor(t, p.id, u.id); return (
                  <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                    {l ? <Btn size="sm" onClick={() => tOpen(tc, (cc) => <TenantStatement ctx={cc} tc={tc} leaseId={l.id} />)}><FileText size={12} />Statement</Btn>
                      : <Btn size="sm" variant="success" onClick={() => tOpen(tc, (cc) => <LeaseForm ctx={cc} tc={tc} id={null} propertyId={p.id} unitId={u.id} />)}><Plus size={12} />Let unit</Btn>}
                  </div>
                ); } },
              ]}
              rows={p.units || []}
              empty="No units — edit the property to add them."
            />
          </Card>
        );
      })}
    </div>
  );
}

function PropertyForm({ ctx, tc, id }) {
  const existing = id ? tc.t.properties.find((p) => p.id === id) : null;
  const [f, setF] = useState(() => existing ? { ...existing, units: (existing.units || []).map((u) => ({ ...u })) } : { name: "", location: "", notes: "", units: [{ id: "", label: "", type: UNIT_TYPES[1], rent: "" }] });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const setU = (i, k, v) => setF((s) => ({ ...s, units: s.units.map((u, j) => (j === i ? { ...u, [k]: v } : u)) }));
  const leased = (uid) => tc.t.leases.some((l) => l.propertyId === id && l.unitId === uid);
  const save = async () => {
    if (!String(f.name).trim()) return alert("Enter the property name.");
    const units = f.units.filter((u) => String(u.label).trim());
    const labels = units.map((u) => u.label.trim().toLowerCase());
    if (new Set(labels).size !== labels.length) return alert("Two units have the same name. Give each unit a unique label (e.g. A1, A2).");
    const taken = new Set(units.map((u) => u.id).filter(Boolean));
    let n = 1;
    const withIds = units.map((u) => { if (u.id) return { ...u, label: u.label.trim(), rent: Number(u.rent) || 0 }; while (taken.has(`U${n}`)) n++; taken.add(`U${n}`); return { ...u, id: `U${n}`, label: u.label.trim(), rent: Number(u.rent) || 0 }; });
    setBusy(true);
    const payload = { name: f.name.trim(), location: f.location || "", notes: f.notes || "", units: withIds };
    try {
      if (existing) await tenancyPropertiesApi.update(id, payload);
      else await tenancyPropertiesApi.create({ id: nextTenancyId(tc.t.properties, "PRP"), ...payload });
      await tc.reloadT(); ctx.setModal(null);
    } catch (e) { alert("Couldn't save.\n\n" + (e.message || "")); setBusy(false); }
  };
  return (
    <Modal wide title={existing ? "Edit property" : "Add property"} sub={existing ? existing.id : "A building or plot and the units in it"} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" disabled={busy} onClick={save}><Check size={15} />{existing ? "Save changes" : "Add property"}</Btn></>}>
      <div style={formGrid}>
        <Field label="Property name" required><Input value={f.name} onChange={set("name")} placeholder="e.g. Kyanja Apartments" /></Field>
        <Field label="Location"><Input value={f.location} onChange={set("location")} placeholder="e.g. Kyanja, Kampala" /></Field>
        <Field label="Notes" full><Input value={f.notes} onChange={set("notes")} /></Field>
        <FieldsetTitle>Units</FieldsetTitle>
        <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: 8 }}>
          {f.units.map((u, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr 1fr auto", gap: 8, alignItems: "center" }}>
              <Input value={u.label} onChange={(e) => setU(i, "label", e.target.value)} placeholder="Unit (e.g. A1)" />
              <Select value={u.type} onChange={(e) => setU(i, "type", e.target.value)} options={UNIT_TYPES} />
              <Input type="number" min={0} value={u.rent} onChange={(e) => setU(i, "rent", e.target.value)} placeholder="Monthly rent (UGX)" />
              <Btn size="sm" disabled={!!u.id && leased(u.id)} title={u.id && leased(u.id) ? "This unit has lease history and can't be removed" : "Remove unit"} onClick={() => setF((s) => ({ ...s, units: s.units.filter((_, j) => j !== i) }))}><X size={13} /></Btn>
            </div>
          ))}
          <div><Btn size="sm" onClick={() => setF((s) => ({ ...s, units: [...s.units, { id: "", label: "", type: UNIT_TYPES[1], rent: "" }] }))}><Plus size={13} />Add unit</Btn></div>
        </div>
      </div>
    </Modal>
  );
}

/* ---- tenants ---- */
function TenancyTenants({ tc }) {
  const { t } = tc;
  const [q, setQ] = useState("");
  const list = t.tenants.filter((x) => !q || [x.name, x.phone, x.email, x.nationalId, x.occupation].join(" ").toLowerCase().includes(q.toLowerCase()));
  const leaseOf = (id) => t.leases.find((l) => l.tenantId === id && l.status !== "ended") || t.leases.filter((l) => l.tenantId === id).slice(-1)[0];
  return (
    <>
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Search name, phone, NIN…" />
        <div style={{ flex: 1 }} />
        <Btn variant="primary" onClick={() => tOpen(tc, (cc) => <TenantForm ctx={cc} tc={tc} id={null} />)}><Plus size={16} />Add tenant</Btn>
      </Toolbar>
      <Card>
        <DataTable
          columns={[
            { label: "Tenant", render: (x) => <div><div style={{ fontWeight: 600, color: "var(--text)" }}>{x.name}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{x.occupation || ""}{x.nationalId ? ` · NIN ${x.nationalId}` : ""}</div></div> },
            { label: "Contact", render: (x) => <div style={{ fontSize: 12.5 }}><div>{x.phone || "—"}</div><div style={{ color: "var(--muted)" }}>{x.email || ""}</div></div> },
            { label: "Unit", render: (x) => { const l = leaseOf(x.id); return l ? <div style={{ fontSize: 12.5 }}>{tUnitLabel(t, l.propertyId, l.unitId)}{l.status === "ended" && <span style={{ color: "var(--muted)" }}> · moved out</span>}</div> : <span style={{ color: "var(--muted)" }}>No lease</span>; } },
            { label: "Balance", num: true, render: (x) => { const l = leaseOf(x.id); if (!l) return "—"; const s = tStatus(t, l); return <span className="mono" style={{ fontWeight: 600, color: s.balance > 0 ? "var(--danger)" : "var(--success)" }}>{fmtN(s.balance)}</span>; } },
            { label: "", render: (x) => { const l = leaseOf(x.id); const used = t.leases.some((ll) => ll.tenantId === x.id); return (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                {l && <Btn size="sm" onClick={() => tOpen(tc, (cc) => <TenantStatement ctx={cc} tc={tc} leaseId={l.id} />)}><FileText size={12} />Statement</Btn>}
                <Btn size="sm" onClick={() => tOpen(tc, (cc) => <TenantForm ctx={cc} tc={tc} id={x.id} />)} title="Edit"><Pencil size={12} /></Btn>
                {!used && <Btn size="sm" onClick={() => tOpen(tc, (cc) => <ConfirmDelete ctx={cc} api={{ remove: async (id) => { await tenancyTenantsApi.remove(id); await tc.reloadT(); } }} id={x.id} label={x.name} />)} title="Delete"><Trash2 size={12} /></Btn>}
              </div>
            ); } },
          ]}
          rows={list}
          empty={t.tenants.length ? "No tenants match your search." : "No tenants yet. Use “Add tenant”."}
        />
      </Card>
    </>
  );
}

function TenantForm({ ctx, tc, id, onSaved }) {
  const existing = id ? tc.t.tenants.find((x) => x.id === id) : null;
  const [f, setF] = useState(existing ? { ...existing } : { name: "", phone: "", email: "", nationalId: "", occupation: "", emergencyName: "", emergencyPhone: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const save = async () => {
    if (!String(f.name).trim()) return alert("Enter the tenant's name.");
    if (!String(f.phone).trim()) return alert("Enter the tenant's phone number.");
    setBusy(true);
    const { id: _i, ...payload } = { ...f, name: f.name.trim() };
    try {
      const saved = existing ? await tenancyTenantsApi.update(id, payload) : await tenancyTenantsApi.create({ id: nextTenancyId(tc.t.tenants, "TEN"), ...payload });
      const nt = await tc.reloadT();
      if (onSaved) onSaved(saved, nt); else ctx.setModal(null);
    } catch (e) { alert("Couldn't save.\n\n" + (e.message || "")); setBusy(false); }
  };
  return (
    <Modal title={existing ? "Edit tenant" : "Add tenant"} sub={existing ? existing.id : "Tenant details"} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" disabled={busy} onClick={save}><Check size={15} />{existing ? "Save changes" : "Add tenant"}</Btn></>}>
      <div style={formGrid}>
        <Field label="Full name" required full><Input value={f.name} onChange={set("name")} /></Field>
        <Field label="Phone" required><Input value={f.phone} onChange={set("phone")} placeholder="+256 7XX XXX XXX" /></Field>
        <Field label="Email"><Input value={f.email} onChange={set("email")} /></Field>
        <Field label="National ID (NIN)"><Input value={f.nationalId} onChange={set("nationalId")} /></Field>
        <Field label="Occupation / employer"><Input value={f.occupation} onChange={set("occupation")} /></Field>
        <Field label="Emergency contact"><Input value={f.emergencyName} onChange={set("emergencyName")} /></Field>
        <Field label="Emergency phone"><Input value={f.emergencyPhone} onChange={set("emergencyPhone")} /></Field>
        <Field label="Notes" full><Textarea value={f.notes} onChange={set("notes")} /></Field>
      </div>
    </Modal>
  );
}

/* ---- leases ---- */
function TenancyLeases({ tc }) {
  const { t } = tc;
  const [scope, setScope] = useState("active");
  const rows = t.leases.filter((l) => scope === "all" || (scope === "ended" ? l.status === "ended" : l.status !== "ended")).map((l) => ({ ...l, _s: tStatus(t, l) }))
    .sort((a, b) => b._s.balance - a._s.balance);
  const anyVacant = t.properties.some((p) => (p.units || []).some((u) => !tActiveLeaseFor(t, p.id, u.id)));
  return (
    <>
      <Toolbar>
        <Select value={scope} onChange={(e) => setScope(e.target.value)} style={{ width: "auto" }} options={[{ value: "active", label: "Current leases" }, { value: "ended", label: "Ended (moved out)" }, { value: "all", label: "All leases" }]} />
        <div style={{ flex: 1 }} />
        <Btn variant="primary" disabled={!anyVacant} title={anyVacant ? "" : "Every unit is let — add a unit or end a lease first"} onClick={() => tOpen(tc, (cc) => <LeaseForm ctx={cc} tc={tc} id={null} />)}><Plus size={16} />New lease</Btn>
      </Toolbar>
      <Card>
        <DataTable
          columns={[
            { label: "Tenant / unit", render: (l) => <div><div style={{ fontWeight: 600, color: "var(--text)" }}>{tTenant(t, l.tenantId).name}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{tUnitLabel(t, l.propertyId, l.unitId)}</div></div> },
            { label: "Term", render: (l) => <div style={{ fontSize: 12.5 }}>{fmtDate(l.startDate)} → {l.endDate ? fmtDate(l.endDate) : "open"}{l.status !== "ended" && l._s.daysToEnd != null && l._s.daysToEnd <= 60 && <div><Pill tone={l._s.daysToEnd < 0 ? "danger" : "warning"}>{l._s.daysToEnd < 0 ? "Expired" : `Ends in ${l._s.daysToEnd}d`}</Pill></div>}</div> },
            { label: "Rent", num: true, render: (l) => <div><div className="mono">{fmtN(l.rent)}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{cycleLabel(l.cycleMonths).toLowerCase()}</div></div> },
            { label: "Deposit", num: true, render: (l) => <div><div className="mono">{fmtN(l._s.depositHeld)}</div>{l._s.depositShort > 0 && l.status !== "ended" && <div style={{ fontSize: 11, color: "var(--warning)" }}>{fmtN(l._s.depositShort)} unpaid</div>}</div> },
            { label: "Balance", num: true, render: (l) => <div><div className="mono" style={{ fontWeight: 700, color: l._s.balance > 0 ? "var(--danger)" : "var(--success)" }}>{fmtN(l._s.balance)}</div>{l._s.balance > 0 && <div style={{ fontSize: 11, color: "var(--danger)" }}>{l._s.daysOverdue} days overdue</div>}{l.status !== "ended" && l._s.nextDue && l._s.balance <= 0 && <div style={{ fontSize: 11, color: "var(--muted)" }}>next due {fmtDate(l._s.nextDue)}</div>}</div> },
            { label: "", render: (l) => (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                {l.status !== "ended" && <Btn size="sm" variant="success" onClick={() => tOpen(tc, (cc) => <RentPaymentForm ctx={cc} tc={tc} leaseId={l.id} />)}><Plus size={12} />Payment</Btn>}
                <Btn size="sm" onClick={() => tOpen(tc, (cc) => <TenantStatement ctx={cc} tc={tc} leaseId={l.id} />)}><FileText size={12} />Statement</Btn>
                {l.status !== "ended" && <Btn size="sm" onClick={() => tOpen(tc, (cc) => <ChargeForm ctx={cc} tc={tc} leaseId={l.id} />)} title="Add a charge (water, repairs, late fee…)"><Coins size={12} /></Btn>}
                {l.status !== "ended" && <Btn size="sm" onClick={() => tOpen(tc, (cc) => <LeaseForm ctx={cc} tc={tc} id={l.id} />)} title="Edit / renew"><Pencil size={12} /></Btn>}
                {l.status !== "ended" && <Btn size="sm" variant="warning" onClick={() => tOpen(tc, (cc) => <MoveOutForm ctx={cc} tc={tc} leaseId={l.id} />)} title="End tenancy & settle deposit"><LogOut size={12} />Move out</Btn>}
              </div>
            ) },
          ]}
          rows={rows}
          empty={scope === "ended" ? "No ended leases." : "No current leases. Use “New lease”, or “Let unit” on a vacant unit."}
        />
      </Card>
    </>
  );
}

function LeaseForm({ ctx, tc, id, propertyId, unitId, renew, tenantId: presetTenant }) {
  const { t } = tc;
  const existing = id ? t.leases.find((l) => l.id === id) : null;
  const unitRent = (pid, uid) => { const p = t.properties.find((x) => x.id === pid); const u = p && (p.units || []).find((x) => x.id === uid); return u ? Number(u.rent) || 0 : 0; };
  const [f, setF] = useState(() => existing
    ? { ...existing, endDate: renew && existing.endDate ? addMonthsISO(existing.endDate, 12) : existing.endDate }
    : { tenantId: presetTenant || "", propertyId: propertyId || "", unitId: unitId || "", startDate: TODAY, endDate: addMonthsISO(TODAY, 12), rent: unitRent(propertyId, unitId) || "", cycleMonths: 1, deposit: unitRent(propertyId, unitId) || "", moveInNotes: "", notes: "", depositNow: "", depositMethod: "Cash" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const vacant = t.properties.flatMap((p) => (p.units || []).filter((u) => !tActiveLeaseFor(t, p.id, u.id) || (existing && existing.propertyId === p.id && existing.unitId === u.id)).map((u) => ({ value: `${p.id}|${u.id}`, label: `${p.name} · ${u.label} (${u.type}) — ${fmtN(u.rent)}` })));
  const pickUnit = (v) => { const [pid, uid] = v.split("|"); setF((s) => ({ ...s, propertyId: pid || "", unitId: uid || "", rent: s.rent || unitRent(pid, uid), deposit: s.deposit || unitRent(pid, uid) })); };
  const freeTenants = t.tenants.filter((x) => !t.leases.some((l) => l.tenantId === x.id && l.status !== "ended" && l.id !== id));
  const newTenant = () => tOpen(tc, (cc) => <TenantForm ctx={cc} tc={tc} id={null} onSaved={(saved, nt) => cc.setModal(() => (c2) => <LeaseForm ctx={c2} tc={{ ...tc, t: nt || tc.t }} id={id} propertyId={f.propertyId} unitId={f.unitId} tenantId={saved && saved.id} />)} />);
  const save = async () => {
    if (!f.tenantId) return alert("Choose the tenant.");
    if (!f.propertyId || !f.unitId) return alert("Choose the unit.");
    if (!f.startDate) return alert("Enter the start date.");
    if (!(Number(f.rent) > 0)) return alert("Enter the monthly rent.");
    if (f.endDate && f.endDate <= f.startDate) return alert("The end date must be after the start date.");
    setBusy(true);
    const now = new Date().toISOString();
    const payload = { tenantId: f.tenantId, propertyId: f.propertyId, unitId: f.unitId, startDate: f.startDate, endDate: f.endDate || "", rent: Number(f.rent) || 0, cycleMonths: Number(f.cycleMonths) || 1, deposit: Number(f.deposit) || 0, moveInNotes: f.moveInNotes || "", notes: f.notes || "", status: "active", updatedAt: now };
    try {
      if (existing) await tenancyLeasesApi.update(id, payload);
      else {
        const lid = nextTenancyId(t.leases, "LSE");
        await tenancyLeasesApi.create({ id: lid, ...payload, createdAt: now });
        if (Number(f.depositNow) > 0) await tenancyPaymentsApi.create({ id: nextTenancyId(t.payments, "PAY"), receiptNo: nextReceiptNo(t.payments), leaseId: lid, tenantId: f.tenantId, date: f.startDate, amount: Number(f.depositNow), method: f.depositMethod, kind: "deposit", reference: "", note: "Deposit at move-in" });
      }
      await tc.reloadT(); ctx.setModal(null);
    } catch (e) { alert("Couldn't save.\n\n" + (e.message || "")); setBusy(false); }
  };
  return (
    <Modal wide title={existing ? (renew ? "Renew lease" : "Edit lease") : "New lease"} sub={existing ? `${tTenant(t, existing.tenantId).name} · ${tUnitLabel(t, existing.propertyId, existing.unitId)}` : "Let a vacant unit to a tenant"} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" disabled={busy} onClick={save}><Check size={15} />{existing ? (renew ? "Renew" : "Save changes") : "Create lease"}</Btn></>}>
      <div style={formGrid}>
        <Field label="Tenant" required hint={existing ? undefined : "Tenants already in a unit aren't listed"}>
          <div style={{ display: "flex", gap: 8 }}>
            <Select value={f.tenantId} disabled={!!existing} onChange={set("tenantId")} style={{ flex: 1, minWidth: 0 }} options={[{ value: "", label: "— select tenant —" }, ...(existing ? t.tenants : freeTenants).map((x) => ({ value: x.id, label: x.name }))]} />
            {!existing && <Btn onClick={newTenant} title="Add a new tenant"><Plus size={14} />New</Btn>}
          </div>
        </Field>
        <Field label="Unit" required><Select value={f.propertyId && f.unitId ? `${f.propertyId}|${f.unitId}` : ""} disabled={!!existing} onChange={(e) => pickUnit(e.target.value)} options={[{ value: "", label: vacant.length ? "— select vacant unit —" : "No vacant units" }, ...vacant]} /></Field>
        <Field label="Start date" required><Input type="date" value={f.startDate} disabled={!!existing && !renew && t.payments.some((p) => p.leaseId === id)} onChange={set("startDate")} /></Field>
        <Field label="End date" hint={renew ? "Extended by 12 months — adjust if needed" : "Leave empty for an open-ended tenancy"}><Input type="date" value={f.endDate} min={f.startDate} onChange={set("endDate")} /></Field>
        <Field label="Monthly rent (UGX)" required hint={existing ? "A rent change applies to every period, past and future — for a rise from a date, end this lease and start a new one" : undefined}><Input type="number" min={0} value={f.rent} onChange={set("rent")} /></Field>
        <Field label="Billed"><Select value={String(f.cycleMonths)} onChange={set("cycleMonths")} options={RENT_CYCLES.map(([n, l]) => ({ value: String(n), label: `${l}${n > 1 ? ` (${n} months' rent at a time)` : ""}` }))} /></Field>
        <Field label="Security deposit required (UGX)"><Input type="number" min={0} value={f.deposit} onChange={set("deposit")} /></Field>
        {!existing && <Field label="Deposit received now (UGX)" hint="Recorded with a receipt"><div style={{ display: "flex", gap: 8 }}><Input type="number" min={0} value={f.depositNow} onChange={set("depositNow")} style={{ flex: 1 }} /><Select value={f.depositMethod} onChange={set("depositMethod")} options={PAY_METHODS} style={{ width: 150 }} /></div></Field>}
        <Field label="Condition at move-in" full><Textarea value={f.moveInNotes} onChange={set("moveInNotes")} placeholder="e.g. Freshly painted, 2 keys, meter reading 01234" /></Field>
        <Field label="Notes" full><Input value={f.notes} onChange={set("notes")} /></Field>
      </div>
    </Modal>
  );
}

function RentPaymentForm({ ctx, tc, leaseId }) {
  const { t } = tc;
  const leases = t.leases.filter((l) => l.status !== "ended");
  const [f, setF] = useState({ leaseId: leaseId || "", date: TODAY, amount: "", method: "Mobile Money", kind: "rent", reference: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [printAfter, setPrintAfter] = useState(true);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const lease = t.leases.find((l) => l.id === f.leaseId);
  const s = lease ? tStatus(t, lease) : null;
  useEffect(() => { if (s && !f.amount) setF((x) => ({ ...x, amount: x.kind === "deposit" ? (s.depositShort || "") : (s.balance > 0 ? s.balance : lease.rent * lease.cycleMonths) })); /* eslint-disable-next-line */ }, [f.leaseId, f.kind]);
  const save = async () => {
    if (!lease) return alert("Choose the tenant / lease.");
    if (!(Number(f.amount) > 0)) return alert("Enter the amount received.");
    setBusy(true);
    const payment = { id: nextTenancyId(t.payments, "PAY"), receiptNo: nextReceiptNo(t.payments), leaseId: lease.id, tenantId: lease.tenantId, date: f.date, amount: Number(f.amount), method: f.method, kind: f.kind, reference: f.reference || "", note: f.note || "", createdAt: new Date().toISOString() };
    try {
      const saved = await tenancyPaymentsApi.create(payment);
      const nt = await tc.reloadT();
      if (printAfter) {
        const after = nt ? tStatus(nt, lease).balance : null;
        downloadRentReceiptPdf({ profile: (nt || t).profile, payment: { ...payment, ...(saved || {}) }, tenantName: tTenant(t, lease.tenantId).name, unitLabel: tUnitLabel(t, lease.propertyId, lease.unitId), balanceAfter: after });
      }
      ctx.setModal(null);
    } catch (e) { alert("Couldn't record the payment.\n\n" + (e.message || "")); setBusy(false); }
  };
  return (
    <Modal title="Record payment" sub={lease ? `${tTenant(t, lease.tenantId).name} · ${tUnitLabel(t, lease.propertyId, lease.unitId)}` : "Money received from a tenant"} onClose={() => ctx.setModal(null)}
      footer={<>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, marginRight: "auto", color: "var(--text-2)" }}><input type="checkbox" checked={printAfter} onChange={(e) => setPrintAfter(e.target.checked)} />Download receipt</label>
        <Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" disabled={busy} onClick={save}><Check size={15} />{busy ? "Saving…" : "Record payment"}</Btn>
      </>}>
      {s && <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        <Pill tone={s.balance > 0 ? "danger" : "success"}>{s.balance > 0 ? `Owes UGX ${fmtN(s.balance)}` : s.balance < 0 ? `In credit UGX ${fmtN(-s.balance)}` : "Paid up"}</Pill>
        {s.depositShort > 0 && <Pill tone="warning">Deposit short UGX {fmtN(s.depositShort)}</Pill>}
        {s.nextDue && <Pill tone="muted">Next due {fmtDate(s.nextDue)}</Pill>}
      </div>}
      <div style={formGrid}>
        <Field label="Tenant / lease" required full><Select value={f.leaseId} disabled={!!leaseId} onChange={(e) => setF((x) => ({ ...x, leaseId: e.target.value, amount: "" }))} options={[{ value: "", label: "— select —" }, ...leases.map((l) => ({ value: l.id, label: `${tTenant(t, l.tenantId).name} — ${tUnitLabel(t, l.propertyId, l.unitId)}` }))]} /></Field>
        <Field label="For"><Select value={f.kind} onChange={(e) => setF((x) => ({ ...x, kind: e.target.value, amount: "" }))} options={PAY_KINDS.map(([v, l]) => ({ value: v, label: l }))} /></Field>
        <Field label="Date received" required><Input type="date" value={f.date} max={TODAY} onChange={set("date")} /></Field>
        <Field label="Amount (UGX)" required><Input type="number" min={0} value={f.amount} onChange={set("amount")} /></Field>
        <Field label="Method"><Select value={f.method} onChange={set("method")} options={PAY_METHODS} /></Field>
        <Field label="Reference" hint="Mobile Money / bank transaction ID"><Input value={f.reference} onChange={set("reference")} /></Field>
        <Field label="Note"><Input value={f.note} onChange={set("note")} /></Field>
      </div>
    </Modal>
  );
}

function ChargeForm({ ctx, tc, leaseId }) {
  const { t } = tc;
  const lease = t.leases.find((l) => l.id === leaseId);
  const [f, setF] = useState({ date: TODAY, description: "", amount: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const save = async () => {
    if (!String(f.description).trim()) return alert("Describe the charge.");
    if (!(Number(f.amount) > 0)) return alert("Enter the amount.");
    setBusy(true);
    try { await tenancyChargesApi.create({ id: nextTenancyId(t.charges, "CHG"), leaseId, tenantId: lease.tenantId, date: f.date, description: f.description.trim(), amount: Number(f.amount) }); await tc.reloadT(); ctx.setModal(null); }
    catch (e) { alert("Couldn't save.\n\n" + (e.message || "")); setBusy(false); }
  };
  return (
    <Modal title="Add a charge" sub={`${tTenant(t, lease.tenantId).name} · added to what they owe`} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" disabled={busy} onClick={save}><Check size={15} />Add charge</Btn></>}>
      <div style={formGrid}>
        <Field label="Description" required full><Input value={f.description} onChange={set("description")} placeholder="e.g. Water bill (NWSC) — October, late payment fee, broken window" /></Field>
        <Field label="Date"><Input type="date" value={f.date} onChange={set("date")} /></Field>
        <Field label="Amount (UGX)" required><Input type="number" min={0} value={f.amount} onChange={set("amount")} /></Field>
      </div>
    </Modal>
  );
}

function TenantStatement({ ctx, tc, leaseId }) {
  const { t } = tc;
  const lease = t.leases.find((l) => l.id === leaseId);
  if (!lease) return null;
  const tenant = tTenant(t, lease.tenantId);
  const s = tStatus(t, lease);
  const pdf = () => downloadTenantStatementPdf({ profile: t.profile, tenantName: tenant.name, tenantPhone: tenant.phone, unitLabel: tUnitLabel(t, lease.propertyId, lease.unitId), lease, rows: s.rows, summary: s });
  const deposits = t.payments.filter((p) => p.leaseId === lease.id && p.kind === "deposit");
  return (
    <Modal wide title={tenant.name} sub={`${tUnitLabel(t, lease.propertyId, lease.unitId)} · ${fmtN(lease.rent)}/month, ${cycleLabel(lease.cycleMonths).toLowerCase()}`} onClose={() => ctx.setModal(null)}
      footer={<>
        <Btn onClick={() => ctx.setModal(null)}>Close</Btn>
        {lease.status !== "ended" && <Btn variant="success" onClick={() => tOpen(tc, (cc) => <RentPaymentForm ctx={cc} tc={tc} leaseId={lease.id} />)}><Plus size={14} />Record payment</Btn>}
        <Btn variant="primary" onClick={pdf}><FileText size={14} />Statement PDF</Btn>
      </>}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        <Pill tone={s.balance > 0 ? "danger" : "success"}>{s.balance > 0 ? `Owes UGX ${fmtN(s.balance)} · ${s.daysOverdue} days overdue` : s.balance < 0 ? `In credit UGX ${fmtN(-s.balance)}` : "Paid up"}</Pill>
        <Pill tone="muted">Deposit held UGX {fmtN(s.depositHeld)}{s.depositShort > 0 && lease.status !== "ended" ? ` (UGX ${fmtN(s.depositShort)} unpaid)` : ""}</Pill>
        {lease.status === "ended" ? <Pill tone="muted">Moved out {fmtDate(lease.moveOut && lease.moveOut.date)}</Pill> : s.nextDue && <Pill tone="info">Next due {fmtDate(s.nextDue)}</Pill>}
        {tenant.phone && <Pill tone="muted">{tenant.phone}</Pill>}
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, minWidth: 620 }}>
          <thead><tr>{["Date", "Details", "Ref", "Charged", "Paid", "Balance"].map((h, i) => <th key={h} style={{ textAlign: i >= 3 ? "right" : "left", padding: "7px 8px", borderBottom: "1px solid var(--border-strong)", fontSize: 10.5, textTransform: "uppercase", letterSpacing: ".04em", color: "var(--text-2)" }}>{h}</th>)}</tr></thead>
          <tbody>
            {s.rows.length === 0 && <tr><td colSpan={6} style={{ padding: 12, color: "var(--muted)" }}>Nothing charged yet — rent becomes due on {fmtDate(lease.startDate)}.</td></tr>}
            {s.rows.map((r, i) => (
              <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{fmtDate(r.date)}</td>
                <td style={{ padding: "6px 8px", color: "var(--text)" }}>{r.description}</td>
                <td style={{ padding: "6px 8px", color: "var(--muted)" }} className="mono">{r.ref || ""}</td>
                <td style={{ padding: "6px 8px", textAlign: "right" }} className="mono">{r.debit ? fmtN(r.debit) : ""}</td>
                <td style={{ padding: "6px 8px", textAlign: "right", color: "var(--success)" }} className="mono">{r.credit ? fmtN(r.credit) : ""}</td>
                <td style={{ padding: "6px 8px", textAlign: "right", fontWeight: 600, color: r.balance > 0 ? "var(--danger)" : "var(--text)" }} className="mono">{fmtN(r.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(deposits.length > 0 || lease.moveInNotes || (lease.moveOut && lease.moveOut.notes)) && (
        <div style={{ marginTop: 14, fontSize: 12.5, color: "var(--text-2)", display: "flex", flexDirection: "column", gap: 4 }}>
          {deposits.map((p) => <div key={p.id}>Deposit received {fmtDate(p.date)}: <b className="mono">UGX {fmtN(p.amount)}</b> ({p.method}, {p.receiptNo})</div>)}
          {lease.moveInNotes && <div><b>At move-in:</b> {lease.moveInNotes}</div>}
          {lease.moveOut && lease.moveOut.notes && <div><b>At move-out:</b> {lease.moveOut.notes}</div>}
          {lease.moveOut && (lease.moveOut.deductions || []).map((d, i) => <div key={i}>Deducted from deposit: {d.description} — UGX {fmtN(d.amount)}</div>)}
          {lease.moveOut && Number(lease.moveOut.refund) > 0 && <div>Deposit refunded {fmtDate(lease.moveOut.refundDate)}: <b className="mono">UGX {fmtN(lease.moveOut.refund)}</b> ({lease.moveOut.refundMethod})</div>}
        </div>
      )}
    </Modal>
  );
}

// End a tenancy: move-out date, inspection notes, deposit deductions, use the
// deposit to clear arrears, and refund the rest.
function MoveOutForm({ ctx, tc, leaseId }) {
  const { t } = tc;
  const lease = t.leases.find((l) => l.id === leaseId);
  const [f, setF] = useState({ date: TODAY, notes: "", deductions: [], useForArrears: true, refundMethod: "Mobile Money", refundDate: TODAY });
  const [busy, setBusy] = useState(false);
  if (!lease) return null;
  // Balance as at the move-out date (rent stops being charged from then).
  const s = leaseStatus({ ...lease, status: "ended", moveOut: { date: f.date } }, t.payments, t.charges, f.date < TODAY ? TODAY : f.date);
  const depositPaid = s.depositPaid;
  const deductions = f.deductions.filter((d) => String(d.description).trim() && Number(d.amount) > 0).map((d) => ({ description: d.description.trim(), amount: Number(d.amount) }));
  const dedTotal = deductions.reduce((a, d) => a + d.amount, 0);
  const afterDed = Math.max(0, depositPaid - dedTotal);
  const arrearsFromDeposit = f.useForArrears && s.balance > 0 ? Math.min(s.balance, afterDed) : 0;
  const refund = Math.max(0, afterDed - arrearsFromDeposit);
  const owedAfter = Math.max(0, s.balance - arrearsFromDeposit);
  const setD = (i, k, v) => setF((x) => ({ ...x, deductions: x.deductions.map((d, j) => (j === i ? { ...d, [k]: v } : d)) }));
  const save = async () => {
    if (!f.date) return alert("Enter the move-out date.");
    if (f.date < lease.startDate) return alert("Move-out can't be before the lease started.");
    if (!window.confirm(`End ${tTenant(t, lease.tenantId).name}'s tenancy on ${fmtDate(f.date)}?\n\nRent stops from that date and the unit becomes vacant.${refund ? `\nDeposit refund to record: UGX ${fmtN(refund)}.` : ""}${owedAfter ? `\nThe tenant will still owe UGX ${fmtN(owedAfter)}.` : ""}`)) return;
    setBusy(true);
    try {
      await tenancyLeasesApi.update(lease.id, { status: "ended", moveOut: { date: f.date, notes: f.notes, deductions, arrearsFromDeposit, refund, refundDate: refund ? f.refundDate : "", refundMethod: refund ? f.refundMethod : "" }, updatedAt: new Date().toISOString() });
      await tc.reloadT(); ctx.setModal(null);
    } catch (e) { alert("Couldn't save.\n\n" + (e.message || "")); setBusy(false); }
  };
  const row = (k, v, strong, tone) => <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", fontSize: 13, fontWeight: strong ? 700 : 400, color: tone || "var(--text)" }}><span>{k}</span><span className="mono">{v}</span></div>;
  return (
    <Modal wide title="Move out & settle deposit" sub={`${tTenant(t, lease.tenantId).name} · ${tUnitLabel(t, lease.propertyId, lease.unitId)}`} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" disabled={busy} onClick={save}><LogOut size={15} />{busy ? "Saving…" : "End tenancy"}</Btn></>}>
      <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
        <div style={formGrid}>
          <Field label="Move-out date" required><Input type="date" value={f.date} min={lease.startDate} onChange={(e) => setF((x) => ({ ...x, date: e.target.value }))} /></Field>
          <Field label="Condition at move-out" full><Textarea value={f.notes} onChange={(e) => setF((x) => ({ ...x, notes: e.target.value }))} placeholder="Inspection notes: walls, fittings, keys returned, meter reading…" /></Field>
          <FieldsetTitle>Deductions from deposit</FieldsetTitle>
          <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: 8 }}>
            {f.deductions.map((d, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1fr auto", gap: 8 }}>
                <Input value={d.description} onChange={(e) => setD(i, "description", e.target.value)} placeholder="e.g. Repaint living room" />
                <Input type="number" min={0} value={d.amount} onChange={(e) => setD(i, "amount", e.target.value)} placeholder="UGX" />
                <Btn size="sm" onClick={() => setF((x) => ({ ...x, deductions: x.deductions.filter((_, j) => j !== i) }))}><X size={13} /></Btn>
              </div>
            ))}
            <div><Btn size="sm" onClick={() => setF((x) => ({ ...x, deductions: [...x.deductions, { description: "", amount: "" }] }))}><Plus size={13} />Add deduction</Btn></div>
          </div>
          <label style={{ gridColumn: "1 / -1", display: "flex", gap: 8, alignItems: "center", fontSize: 13, color: "var(--text-2)" }}><input type="checkbox" checked={f.useForArrears} onChange={(e) => setF((x) => ({ ...x, useForArrears: e.target.checked }))} />Use the deposit to clear unpaid rent</label>
          {refund > 0 && <>
            <Field label="Refund paid on"><Input type="date" value={f.refundDate} onChange={(e) => setF((x) => ({ ...x, refundDate: e.target.value }))} /></Field>
            <Field label="Refund method"><Select value={f.refundMethod} onChange={(e) => setF((x) => ({ ...x, refundMethod: e.target.value }))} options={PAY_METHODS} /></Field>
          </>}
        </div>
        <div style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px", alignSelf: "start" }}>
          <div style={{ fontWeight: 700, marginBottom: 8, color: "var(--text)" }}>Settlement</div>
          {row("Rent & charges owed at move-out", fmtN(Math.max(0, s.balance)), false, s.balance > 0 ? "var(--danger)" : undefined)}
          {row("Deposit paid", fmtN(depositPaid))}
          {row("Less deductions", `− ${fmtN(dedTotal)}`)}
          {row("Less applied to unpaid rent", `− ${fmtN(arrearsFromDeposit)}`)}
          <div style={{ borderTop: "1px solid var(--border-strong)", marginTop: 6, paddingTop: 6 }}>
            {row("Refund due to tenant", `UGX ${fmtN(refund)}`, true, "var(--success)")}
            {row("Tenant still owes", `UGX ${fmtN(owedAfter)}`, true, owedAfter ? "var(--danger)" : "var(--text-2)")}
          </div>
          {s.balance < 0 && <div style={{ fontSize: 12, color: "var(--text-2)", marginTop: 8 }}>The tenant has UGX {fmtN(-s.balance)} paid in advance — refund it separately if due.</div>}
        </div>
      </div>
    </Modal>
  );
}

/* ---- payments ---- */
function TenancyPayments({ tc }) {
  const { t } = tc;
  const months = [...new Set(t.payments.map((p) => String(p.date).slice(0, 7)))].sort().reverse();
  const [m, setM] = useState(months[0] || TODAY.slice(0, 7));
  const [q, setQ] = useState("");
  const list = t.payments.filter((p) => (!m || String(p.date).slice(0, 7) === m) && (!q || [tTenant(t, p.tenantId).name, p.receiptNo, p.reference].join(" ").toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => String(b.date + b.receiptNo).localeCompare(String(a.date + a.receiptNo)));
  const total = list.filter((p) => (p.kind || "rent") === "rent").reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const dep = list.filter((p) => p.kind === "deposit").reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const receipt = (p) => {
    const lease = t.leases.find((l) => l.id === p.leaseId) || {};
    downloadRentReceiptPdf({ profile: t.profile, payment: p, tenantName: tTenant(t, p.tenantId).name, unitLabel: tUnitLabel(t, lease.propertyId, lease.unitId), balanceAfter: null });
  };
  return (
    <>
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Search tenant, receipt, reference…" />
        <Select value={m} onChange={(e) => setM(e.target.value)} style={{ width: "auto" }} options={[{ value: "", label: "All months" }, ...(months.includes(TODAY.slice(0, 7)) ? [] : [TODAY.slice(0, 7)]).concat(months).map((k) => ({ value: k, label: monthLabel(k) }))]} />
        <div style={{ fontSize: 13, color: "var(--text-2)" }}>Rent <b className="mono" style={{ color: "var(--text)" }}>UGX {fmtN(total)}</b>{dep ? <> · deposits <b className="mono">UGX {fmtN(dep)}</b></> : null}</div>
        <div style={{ flex: 1 }} />
        <Btn variant="primary" disabled={!t.leases.some((l) => l.status !== "ended")} onClick={() => tOpen(tc, (cc) => <RentPaymentForm ctx={cc} tc={tc} />)}><Plus size={16} />Record payment</Btn>
      </Toolbar>
      <Card>
        <DataTable
          columns={[
            { label: "Receipt", render: (p) => <span className="mono" style={{ fontWeight: 600, color: "var(--brand)" }}>{p.receiptNo || p.id}</span> },
            { label: "Date", render: (p) => fmtDate(p.date) },
            { label: "Tenant", render: (p) => { const l = t.leases.find((x) => x.id === p.leaseId) || {}; return <div><div style={{ fontWeight: 600, color: "var(--text)" }}>{tTenant(t, p.tenantId).name}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{tUnitLabel(t, l.propertyId, l.unitId)}</div></div>; } },
            { label: "For", render: (p) => <Pill tone={p.kind === "deposit" ? "warning" : "muted"}>{p.kind === "deposit" ? "Deposit" : "Rent"}</Pill> },
            { label: "Method", render: (p) => <div style={{ fontSize: 12.5 }}>{p.method}{p.reference && <div className="mono" style={{ color: "var(--muted)" }}>{p.reference}</div>}</div> },
            { label: "Amount", num: true, render: (p) => <span className="mono" style={{ fontWeight: 600 }}>{fmtN(p.amount)}</span> },
            { label: "", render: (p) => (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                <Btn size="sm" onClick={() => receipt(p)}><Printer size={12} />Receipt</Btn>
                <Btn size="sm" onClick={() => tOpen(tc, (cc) => <ConfirmDelete ctx={cc} api={{ remove: async (id) => { await tenancyPaymentsApi.remove(id); await tc.reloadT(); } }} id={p.id} label={`${p.receiptNo} — UGX ${fmtN(p.amount)} from ${tTenant(t, p.tenantId).name}`} />)} title="Delete (entered by mistake)"><Trash2 size={12} /></Btn>
              </div>
            ) },
          ]}
          rows={list}
          empty="No payments in this period."
        />
      </Card>
    </>
  );
}

/* ---- maintenance ---- */
function TenancyMaintenance({ tc }) {
  const { t } = tc;
  const [st, setSt] = useState("open");
  const list = t.maintenance.filter((m) => st === "all" || (st === "open" ? m.status !== "done" : m.status === "done"))
    .sort((a, b) => MAINT_PRIORITIES.indexOf(b.priority) - MAINT_PRIORITIES.indexOf(a.priority) || String(b.reportedAt).localeCompare(String(a.reportedAt)));
  const yearCost = t.maintenance.filter((m) => String(m.completedAt || m.reportedAt).slice(0, 4) === TODAY.slice(0, 4)).reduce((s, m) => s + (Number(m.cost) || 0), 0);
  const setStatus = async (m, status) => { await tenancyMaintenanceApi.update(m.id, { status, completedAt: status === "done" ? (m.completedAt || TODAY) : "" }); await tc.reloadT(); };
  return (
    <>
      <Toolbar>
        <Select value={st} onChange={(e) => setSt(e.target.value)} style={{ width: "auto" }} options={[{ value: "open", label: "Open & in progress" }, { value: "done", label: "Done" }, { value: "all", label: "All" }]} />
        <div style={{ fontSize: 13, color: "var(--text-2)" }}>Spent this year <b className="mono" style={{ color: "var(--text)" }}>UGX {fmtN(yearCost)}</b></div>
        <div style={{ flex: 1 }} />
        <Btn variant="primary" disabled={!t.properties.length} onClick={() => tOpen(tc, (cc) => <MaintenanceForm ctx={cc} tc={tc} id={null} />)}><Plus size={16} />Log repair</Btn>
      </Toolbar>
      <Card>
        <DataTable
          columns={[
            { label: "Issue", render: (m) => <div style={{ maxWidth: 380 }}><div style={{ fontWeight: 600, color: "var(--text)" }}>{m.title}</div>{m.description && <div style={{ fontSize: 12, color: "var(--muted)" }}>{m.description}</div>}</div> },
            { label: "Unit", render: (m) => <span style={{ fontSize: 12.5 }}>{tUnitLabel(t, m.propertyId, m.unitId)}</span> },
            { label: "Priority", render: (m) => <Pill tone={m.priority === "Urgent" || m.priority === "High" ? "danger" : m.priority === "Normal" ? "info" : "muted"}>{m.priority}</Pill> },
            { label: "Reported", render: (m) => <div style={{ fontSize: 12.5 }}>{fmtDate(m.reportedAt)}{m.completedAt && <div style={{ color: "var(--success)" }}>done {fmtDate(m.completedAt)}</div>}</div> },
            { label: "Cost", num: true, render: (m) => <div><div className="mono">{Number(m.cost) ? fmtN(m.cost) : "—"}</div>{m.vendor && <div style={{ fontSize: 11, color: "var(--muted)" }}>{m.vendor}</div>}</div> },
            { label: "Status", render: (m) => <Select value={m.status} onChange={(e) => setStatus(m, e.target.value)} style={{ width: "auto", padding: "5px 8px", fontSize: 12.5 }} options={MAINT_STATUSES.map(([v, l]) => ({ value: v, label: l }))} /> },
            { label: "", render: (m) => (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                <Btn size="sm" onClick={() => tOpen(tc, (cc) => <MaintenanceForm ctx={cc} tc={tc} id={m.id} />)} title="Edit"><Pencil size={12} /></Btn>
                <Btn size="sm" onClick={() => tOpen(tc, (cc) => <ConfirmDelete ctx={cc} api={{ remove: async (id) => { await tenancyMaintenanceApi.remove(id); await tc.reloadT(); } }} id={m.id} label={m.title} />)} title="Delete"><Trash2 size={12} /></Btn>
              </div>
            ) },
          ]}
          rows={list}
          empty={st === "open" ? "No open repairs." : "Nothing here."}
        />
      </Card>
    </>
  );
}

function MaintenanceForm({ ctx, tc, id }) {
  const { t } = tc;
  const existing = id ? t.maintenance.find((m) => m.id === id) : null;
  const units = t.properties.flatMap((p) => (p.units || []).map((u) => ({ value: `${p.id}|${u.id}`, label: `${p.name} · ${u.label}` })));
  const [f, setF] = useState(existing ? { ...existing } : { propertyId: "", unitId: "", title: "", description: "", priority: "Normal", status: "open", reportedAt: TODAY, completedAt: "", cost: "", vendor: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const save = async () => {
    if (!f.propertyId) return alert("Choose the unit.");
    if (!String(f.title).trim()) return alert("Describe the issue.");
    setBusy(true);
    const { id: _i, ...rest } = f;
    const payload = { ...rest, title: f.title.trim(), cost: Number(f.cost) || 0, completedAt: f.status === "done" ? (f.completedAt || TODAY) : "" };
    try {
      if (existing) await tenancyMaintenanceApi.update(id, payload);
      else await tenancyMaintenanceApi.create({ id: nextTenancyId(t.maintenance, "MNT"), ...payload });
      await tc.reloadT(); ctx.setModal(null);
    } catch (e) { alert("Couldn't save.\n\n" + (e.message || "")); setBusy(false); }
  };
  return (
    <Modal title={existing ? "Edit repair" : "Log a repair"} sub="Maintenance request for a unit" onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" disabled={busy} onClick={save}><Check size={15} />Save</Btn></>}>
      <div style={formGrid}>
        <Field label="Unit" required><Select value={f.propertyId ? `${f.propertyId}|${f.unitId}` : ""} onChange={(e) => { const [p, u] = e.target.value.split("|"); setF((s) => ({ ...s, propertyId: p || "", unitId: u || "" })); }} options={[{ value: "", label: "— select unit —" }, ...units]} /></Field>
        <Field label="Priority"><Select value={f.priority} onChange={set("priority")} options={MAINT_PRIORITIES} /></Field>
        <Field label="Issue" required full><Input value={f.title} onChange={set("title")} placeholder="e.g. Bathroom shower leaking" /></Field>
        <Field label="Details" full><Textarea value={f.description} onChange={set("description")} /></Field>
        <Field label="Reported on"><Input type="date" value={f.reportedAt} onChange={set("reportedAt")} /></Field>
        <Field label="Status"><Select value={f.status} onChange={set("status")} options={MAINT_STATUSES.map(([v, l]) => ({ value: v, label: l }))} /></Field>
        <Field label="Fixed by"><Input value={f.vendor} onChange={set("vendor")} placeholder="Plumber, electrician…" /></Field>
        <Field label="Cost (UGX)"><Input type="number" min={0} value={f.cost} onChange={set("cost")} /></Field>
        {f.status === "done" && <Field label="Completed on"><Input type="date" value={f.completedAt || TODAY} onChange={set("completedAt")} /></Field>}
      </div>
    </Modal>
  );
}

/* ======================= Security monitoring (IDS) ======================= */
const SEC_TYPES = {
  login_failed: "Failed sign-in", login_success: "Sign-in", account_locked: "Account locked", login_while_locked: "Sign-in on locked account",
  account_unlocked: "Account unlocked", ip_blocked: "Address blocked", ip_unblocked: "Address unblocked", scanner_probe: "Vulnerability scan",
  attack_pattern: "Attack payload", token_tampering: "Forged / tampered token", access_denied: "Action refused", privilege_probing: "Privilege probing",
  rate_limited: "Rate limit hit", new_network_login: "Sign-in from new network", former_staff_login: "Former staff sign-in attempt",
  bank_details_changed: "Bank details changed", permissions_changed: "Permissions changed", signatories_changed: "Signatories changed",
  settings_changed: "Settings changed", security_settings_changed: "Security settings changed", password_set_by_admin: "Password set by admin",
  password_changed: "Password changed", password_reset_requested: "Password reset requested", sessions_revoked: "Sessions ended",
  employee_terminated: "Employee terminated", record_deleted: "Record deleted", mass_deletion: "Mass deletion",
};
const SEV_TONE = { critical: "danger", high: "danger", medium: "warning", low: "info", info: "muted" };
const secWhen = (t) => { try { const d = new Date(t); return d.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); } catch { return String(t || ""); } };
const secLeft = (t) => { if (!t) return "until removed"; const m = Math.round((new Date(t) - Date.now()) / 60000); return m <= 0 ? "expiring" : m < 90 ? `${m} min left` : m < 48 * 60 ? `${Math.round(m / 60)} h left` : `${Math.round(m / 1440)} days left`; };

function SecurityView({ ctx }) {
  const [ov, setOv] = useState(null);
  const [events, setEvents] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const [f, setF] = useState({ severity: "medium", q: "", unack: false, hideRoutine: true });
  const [cfg, setCfg] = useState(null);
  const [cfgMsg, setCfgMsg] = useState(null);
  const load = async () => {
    try {
      const [o, ev] = await Promise.all([
        securityApi.overview(),
        securityApi.events({ severity: f.severity === "all" ? "" : f.severity, q: f.q.trim(), unack: f.unack ? "1" : "", hideRoutine: f.hideRoutine ? "1" : "", limit: 200 }),
      ]);
      setOv(o); setEvents(ev); setErr("");
      setCfg((c) => c || { ...o.config, allowlist: (o.config.allowlist || []).join("\n"), extraRecipients: (o.config.extraRecipients || []).join(", ") });
      if (ctx.setSecSummary) ctx.setSecSummary({ unacknowledged: o.unacknowledged || 0, blocks: (o.blocks || []).length, locked: (o.locked || []).length });
    } catch (e) { setErr(e.message || "Couldn't load security data."); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [f.severity, f.unack, f.hideRoutine]);
  useEffect(() => { const t = setTimeout(load, 350); return () => clearTimeout(t); /* eslint-disable-next-line */ }, [f.q]);
  useEffect(() => { const t = setInterval(load, 60 * 1000); return () => clearInterval(t); /* eslint-disable-next-line */ }, [f]);

  const act = async (key, fn, confirmMsg) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setBusy(key);
    try { await fn(); await load(); } catch (e) { alert(e.message || "That didn't work."); }
    setBusy("");
  };
  const blockedSet = new Set((ov && ov.blocks || []).map((b) => b.ip));
  const myIp = ov && ov.you && ov.you.ip;
  const openBlock = (ip = "") => ctx.setModal(() => (cc) => <BlockIpModal ctx={cc} ip={ip} myIp={myIp} onDone={load} />);

  if (err && !ov) return <Card pad><div style={{ color: "var(--danger)" }}>{err}</div></Card>;
  if (!ov) return <Card pad><div style={{ color: "var(--muted)" }}>Loading security data…</div></Card>;

  const sev = ov.last24h.bySeverity || {};
  const failed = (ov.last24h.byType.find((t) => t.type === "login_failed") || {}).n || 0;
  const threats = (sev.high || 0) + (sev.critical || 0);
  const c = ov.config || {};
  const R = ov.rules || {};
  const saveCfg = async () => {
    setBusy("cfg"); setCfgMsg(null);
    try {
      const saved = await securityApi.saveConfig({ autoBlock: !!cfg.autoBlock, emailAlerts: !!cfg.emailAlerts, alertMinSeverity: cfg.alertMinSeverity, allowlist: cfg.allowlist, extraRecipients: cfg.extraRecipients });
      setCfg({ ...saved, allowlist: (saved.allowlist || []).join("\n"), extraRecipients: (saved.extraRecipients || []).join(", ") });
      setCfgMsg({ ok: true, text: "Security settings saved." }); await load();
    } catch (e) { setCfgMsg({ ok: false, text: e.message || "Couldn't save." }); }
    setBusy("");
  };
  const testAlert = async () => {
    setBusy("test"); setCfgMsg(null);
    try {
      const r = await securityApi.testAlert();
      setCfgMsg(r.sent ? { ok: true, text: `Test alert sent to ${(r.to || []).join(", ")}.` } : { ok: false, text: r.reason === "email_not_configured" ? "Email (SMTP) isn't configured on the server, so alerts can only be seen here. Set the SMTP_* variables in Render to enable email alerts." : `Not sent (${r.reason}).` });
    } catch (e) { setCfgMsg({ ok: false, text: e.message || "Couldn't send." }); }
    setBusy("");
  };
  const SwitchRow = ({ on, onClick, label, hint }) => (
    <button type="button" onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)", background: on ? "var(--surface)" : "var(--bg-elevated)", cursor: "pointer" }}>
      <span style={{ width: 34, height: 20, borderRadius: 20, background: on ? "var(--success)" : "var(--border-strong)", position: "relative", flex: "none", transition: "background .15s" }}>
        <span style={{ position: "absolute", top: 2, left: on ? 16 : 2, width: 16, height: 16, borderRadius: "50%", background: "#fff", transition: "left .15s", boxShadow: "0 1px 2px rgba(0,0,0,.25)" }} />
      </span>
      <span style={{ minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{label}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{hint}</div></span>
    </button>
  );
  const ruleLines = [
    ["Password guessing on one account", `${R.accountLockout?.failures} failed sign-ins within ${R.accountLockout?.windowMin} min lock that account for ${R.accountLockout?.lockMin} min (allow-listed networks exempt).`],
    ["Password spraying / credential stuffing", `Failures against ${R.ipFailures?.distinctAccounts}+ different accounts, or ${R.ipFailures?.failures}+ failures, from one address in ${R.ipFailures?.windowMin} min block it for ${R.ipFailures?.blockMin} min.`],
    ["Vulnerability scanners", `Requests for files like /.env, /wp-login.php or /.git are refused; ${R.probes?.count} in ${R.probes?.windowMin} min block the address for 24 h.`],
    ["Injection & traversal attacks", `SQL injection, XSS, path traversal, command and JNDI payloads in URLs are rejected; ${R.attackPatterns?.count} in ${R.attackPatterns?.windowMin} min block the address for 24 h.`],
    ["Forged sign-in tokens", `Tampered or forged tokens are logged; ${R.badTokens?.count} in ${R.badTokens?.windowMin} min block the address for ${R.badTokens?.blockMin} min.`],
    ["Privilege probing", `A signed-in user refused ${R.deniedWrites?.count} changes in ${R.deniedWrites?.windowMin} min raises a high alert.`],
    ["Insider risk", `Bank-detail changes, role/permission and signatory changes raise high alerts; ${R.massDelete?.count} deletions by one user in ${R.massDelete?.windowMin} min raise a critical alert.`],
    ["Former staff", "Terminated staff are refused and their attempts logged."],
    ["Retention", `Events are kept for ${R.retentionDays} days.`],
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* status banner */}
      <Card style={{ padding: "14px 18px", display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", borderColor: threats ? "var(--danger)" : "var(--border)" }}>
        <ShieldAlert size={22} style={{ color: threats ? "var(--danger)" : "var(--success)" }} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontWeight: 700, color: "var(--text)", fontSize: 14 }}>{ov.demo ? "Monitoring (demo data)" : "Monitoring active"} · {threats ? `${threats} serious event${threats === 1 ? "" : "s"} in the last 24 hours` : "no serious threats in the last 24 hours"}</div>
          <div style={{ fontSize: 12.5, color: "var(--text-2)", marginTop: 2 }}>
            Automatic blocking <b>{c.autoBlock ? "on" : "off"}</b> · Email alerts <b>{!c.emailAlerts ? "off" : ov.mailReady ? `on (${c.alertMinSeverity}+)` : "on, but email isn't configured"}</b> · Your address <span className="mono">{myIp}</span>{ov.you.source === "cloudflare" ? " (via Cloudflare)" : ""}{ov.you.allowlisted ? " · allow-listed" : ""}
          </div>
        </div>
        {ov.unacknowledged > 0 && <Btn size="sm" disabled={busy === "ackall"} onClick={() => act("ackall", () => securityApi.ack({ all: true }), `Mark all ${ov.unacknowledged}+ unreviewed events as reviewed?`)}><Check size={13} />Mark all reviewed</Btn>}
        <Btn size="sm" onClick={load}><RotateCcw size={13} />Refresh</Btn>
      </Card>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
        <StatCard Icon={ShieldAlert} label="Threats (24 h)" value={threats} meta={`${ov.unacknowledged} unreviewed (7 days)`} tone={threats ? "danger" : "success"} />
        <StatCard Icon={LogIn} label="Failed sign-ins (24 h)" value={failed} meta={`${sev.medium || 0} medium · ${sev.low || 0} low events`} tone="warning" />
        <StatCard Icon={Ban} label="Blocked addresses" value={ov.blocks.length} meta="refused sign-in & token-less API" tone="accent" />
        <StatCard Icon={Lock} label="Locked accounts" value={ov.locked.length} meta="after repeated failed sign-ins" tone="brand" />
      </div>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))" }}>
        <Card style={{ padding: 0 }}>
          <CardHead title="Blocked addresses" sub="Signed-in staff on these networks keep working; new sign-ins are refused" right={<Btn size="sm" variant="primary" onClick={() => openBlock("")}><Ban size={13} />Block address</Btn>} />
          {ov.blocks.length === 0 ? <div style={{ padding: "16px 20px", fontSize: 13, color: "var(--muted)" }}>No addresses are blocked.</div> : ov.blocks.map((b) => (
            <div key={b.ip} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 18px", borderTop: "1px solid var(--border)" }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="mono" style={{ fontWeight: 600, color: "var(--text)" }}>{b.ip}</div>
                <div style={{ fontSize: 12, color: "var(--text-2)" }}>{b.reason}</div>
                <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{b.created_by === "auto" ? "Automatic" : `By ${b.created_by}`} · {secWhen(b.created_at)} · {secLeft(b.expires_at)}{b.hits ? ` · ${b.hits} refused request${b.hits === 1 ? "" : "s"}` : ""}</div>
              </div>
              <Btn size="sm" disabled={busy === "ub" + b.ip} onClick={() => act("ub" + b.ip, () => securityApi.unblock(b.ip), `Unblock ${b.ip}?`)}><Check size={13} />Unblock</Btn>
            </div>
          ))}
        </Card>
        <Card style={{ padding: 0 }}>
          <CardHead title="Locked accounts" sub={`Locked after ${R.accountLockout?.failures} failed sign-ins — unlock once you've confirmed it's the real person`} />
          {ov.locked.length === 0 ? <div style={{ padding: "16px 20px", fontSize: 13, color: "var(--muted)" }}>No accounts are locked.</div> : ov.locked.map((l) => (
            <div key={l.email} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 18px", borderTop: "1px solid var(--border)" }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 600, color: "var(--text)" }}>{l.email}</div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{l.failures} failed attempts · unlocks automatically at {secWhen(l.until)}</div>
              </div>
              <Btn size="sm" disabled={busy === "ul" + l.email} onClick={() => act("ul" + l.email, () => securityApi.unlock(l.email))}><Unlock size={13} />Unlock</Btn>
            </div>
          ))}
          {ov.last24h.topIps.length > 0 && <>
            <div style={{ padding: "12px 18px 6px", borderTop: "1px solid var(--border)", fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--muted)" }}>Most active suspicious addresses · 24 h</div>
            {ov.last24h.topIps.map((t) => (
              <div key={t.ip} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 18px", fontSize: 12.5 }}>
                <span className="mono" style={{ fontWeight: 600, minWidth: 130, color: "var(--text)", cursor: "pointer" }} onClick={() => setF((x) => ({ ...x, q: t.ip, severity: "all", hideRoutine: false }))} title="Show this address's events">{t.ip}</span>
                <span style={{ flex: 1, color: "var(--text-2)" }}>{t.n} event{t.n === 1 ? "" : "s"}{t.serious ? <b style={{ color: "var(--danger)" }}> · {t.serious} serious</b> : ""}</span>
                {blockedSet.has(t.ip) ? <Pill tone="muted">Blocked</Pill> : t.ip !== myIp && <Btn size="sm" variant="danger" onClick={() => openBlock(t.ip)}><Ban size={12} />Block</Btn>}
              </div>
            ))}
            <div style={{ height: 8 }} />
          </>}
        </Card>
      </div>

      <Card style={{ padding: 0 }}>
        <CardHead title="Security event log" sub="Everything the monitor has seen — newest first" />
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", padding: "12px 18px", borderBottom: "1px solid var(--border)" }}>
          <SearchBox value={f.q} onChange={(v) => setF((x) => ({ ...x, q: v }))} placeholder="Search address, account, path…" />
          <Select value={f.severity} onChange={(e) => setF((x) => ({ ...x, severity: e.target.value }))} style={{ width: "auto" }} options={[{ value: "all", label: "All severities" }, { value: "low", label: "Low and above" }, { value: "medium", label: "Medium and above" }, { value: "high", label: "High and critical" }]} />
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--text-2)" }}><input type="checkbox" checked={f.unack} onChange={(e) => setF((x) => ({ ...x, unack: e.target.checked }))} />Unreviewed only</label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--text-2)" }}><input type="checkbox" checked={f.hideRoutine} onChange={(e) => setF((x) => ({ ...x, hideRoutine: e.target.checked }))} />Hide routine activity</label>
        </div>
        <DataTable
          columns={[
            { label: "When", render: (e) => <span style={{ whiteSpace: "nowrap", fontSize: 12.5 }}>{secWhen(e.at)}</span> },
            { label: "Severity", render: (e) => <Pill tone={SEV_TONE[e.severity]}>{e.severity}</Pill> },
            { label: "Event", render: (e) => (
              <div style={{ maxWidth: 460 }}>
                <div style={{ fontWeight: 600, color: "var(--text)" }}>{SEC_TYPES[e.type] || e.type}</div>
                <div style={{ fontSize: 12, color: "var(--text-2)" }}>{(e.detail && e.detail.summary) || (e.path ? `${e.method || ""} ${e.path}` : "")}</div>
              </div>
            ) },
            { label: "Source", render: (e) => (
              <div style={{ fontSize: 12.5 }}>
                {e.ip ? <div className="mono" style={{ color: "var(--text)", cursor: "pointer" }} onClick={() => setF((x) => ({ ...x, q: e.ip, severity: "all", hideRoutine: false }))} title="Show this address's events">{e.ip}{blockedSet.has(e.ip) && <span style={{ color: "var(--danger)" }}> · blocked</span>}</div> : <span style={{ color: "var(--muted)" }}>—</span>}
                {e.email && <div style={{ color: "var(--muted)" }}>{e.email}</div>}
              </div>
            ) },
            { label: "", render: (e) => (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                {e.ip && !blockedSet.has(e.ip) && e.ip !== myIp && ["medium", "high", "critical"].includes(e.severity) && <Btn size="sm" variant="danger" onClick={() => openBlock(e.ip)} title="Block this address"><Ban size={12} /></Btn>}
                {e.acknowledged
                  ? <span style={{ fontSize: 11.5, color: "var(--muted)" }} title={e.ack_by ? `Reviewed by ${e.ack_by}` : "Reviewed"}>Reviewed</span>
                  : <Btn size="sm" disabled={busy === "ack" + e.id} onClick={() => act("ack" + e.id, () => securityApi.ack({ ids: [e.id] }))} title="Mark as reviewed"><Check size={12} />Review</Btn>}
              </div>
            ) },
          ]}
          rows={events || []}
          empty={events ? "No events match these filters." : "Loading…"}
        />
      </Card>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))" }}>
        <Card style={{ padding: 0 }}>
          <CardHead title="Response settings" sub="How the system reacts to threats" />
          {cfg && <div style={{ padding: "14px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
            <SwitchRow on={!!cfg.autoBlock} onClick={() => setCfg((x) => ({ ...x, autoBlock: !x.autoBlock }))} label={cfg.autoBlock ? "Automatic blocking on" : "Automatic blocking off"} hint="Temporarily block addresses that scan, attack or spray passwords" />
            <SwitchRow on={!!cfg.emailAlerts} onClick={() => setCfg((x) => ({ ...x, emailAlerts: !x.emailAlerts }))} label={cfg.emailAlerts ? "Email alerts on" : "Email alerts off"} hint={ov.mailReady ? "Sent to every Admin account, plus any extra recipients below" : "Email (SMTP) isn't configured on the server yet — alerts show here only"} />
            <Field label="Email me for">
              <Select value={cfg.alertMinSeverity} onChange={(e) => setCfg((x) => ({ ...x, alertMinSeverity: e.target.value }))} options={[{ value: "medium", label: "Medium, high and critical events" }, { value: "high", label: "High and critical events (recommended)" }, { value: "critical", label: "Critical events only" }]} />
            </Field>
            <Field label="Extra alert recipients" hint="Comma-separated emails, e.g. your IT support"><Input value={cfg.extraRecipients} onChange={(e) => setCfg((x) => ({ ...x, extraRecipients: e.target.value }))} placeholder="it@example.com" /></Field>
            <Field label="Trusted addresses (allow-list)" hint="One per line — IPs or ranges like 196.43.180.0/24. Never auto-blocked and exempt from account lockout. Use for your office's fixed internet address.">
              <Textarea value={cfg.allowlist} onChange={(e) => setCfg((x) => ({ ...x, allowlist: e.target.value }))} placeholder="196.43.180.2" />
            </Field>
            {myIp && !String(cfg.allowlist).split(/\s+/).includes(myIp) && <div><Btn size="sm" onClick={() => setCfg((x) => ({ ...x, allowlist: (String(x.allowlist || "").trim() ? String(x.allowlist).trim() + "\n" : "") + myIp }))}><Plus size={12} />Add my current address ({myIp})</Btn></div>}
            {cfgMsg && <div style={{ fontSize: 12.5, color: cfgMsg.ok ? "var(--success)" : "var(--danger)" }}>{cfgMsg.text}</div>}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <Btn disabled={busy === "test"} onClick={testAlert}><Send size={14} />{busy === "test" ? "Sending…" : "Send test alert"}</Btn>
              <Btn variant="primary" disabled={busy === "cfg"} onClick={saveCfg}><Check size={14} />{busy === "cfg" ? "Saving…" : "Save settings"}</Btn>
            </div>
          </div>}
        </Card>
        <Card style={{ padding: 0 }}>
          <CardHead title="What's being monitored" sub="Detection rules running on the server" />
          <div style={{ padding: "6px 18px 14px" }}>
            {ruleLines.map(([k, v]) => (
              <div key={k} style={{ padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 12.5 }}>
                <div style={{ fontWeight: 600, color: "var(--text)" }}>{k}</div>
                <div style={{ color: "var(--text-2)" }}>{v}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function BlockIpModal({ ctx, ip: initial, myIp, onDone }) {
  const [ip, setIp] = useState(initial || "");
  const [minutes, setMinutes] = useState("1440");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async () => {
    setBusy(true); setErr("");
    try { await securityApi.block(ip.trim(), Number(minutes), reason.trim() || "Blocked manually"); await onDone(); ctx.setModal(null); }
    catch (e) { setErr(e.message || "Couldn't block that address."); setBusy(false); }
  };
  return (
    <Modal title="Block an address" sub="Refuses new sign-ins and token-less requests from this address" onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" disabled={busy || !ip.trim() || ip.trim() === myIp} style={{ background: "var(--danger)", borderColor: "var(--danger)", color: "#fff" }} onClick={submit}><Ban size={15} />{busy ? "Blocking…" : "Block address"}</Btn></>}>
      <div style={formGrid}>
        <Field label="IP address" required hint={ip.trim() && ip.trim() === myIp ? "That's your own address — you can't block it." : undefined}><Input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="e.g. 185.220.101.34" className="mono" /></Field>
        <Field label="For"><Select value={minutes} onChange={(e) => setMinutes(e.target.value)} options={[{ value: "60", label: "1 hour" }, { value: "1440", label: "24 hours" }, { value: "10080", label: "7 days" }, { value: "43200", label: "30 days" }, { value: "0", label: "Until removed" }]} /></Field>
        <Field label="Reason" full><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Repeated attacks from this address" /></Field>
      </div>
      {err && <div style={{ marginTop: 12, color: "var(--danger)", fontSize: 13 }}>{err}</div>}
    </Modal>
  );
}

function SessionsView({ ctx }) {
  const [accounts, setAccounts] = useState(null);
  const [busy, setBusy] = useState("");
  const myEmpId = ctx.auth && ctx.auth.empId;
  const expiry = (authApi.expiresAt && authApi.expiresAt()) || null;
  const load = async () => { try { setAccounts(await accountsApi.list()); } catch { setAccounts([]); } };
  useEffect(() => { load(); }, []);
  const revoke = async (a) => {
    const self = a.empId === myEmpId;
    const msg = self
      ? "Revoke YOUR own access? You’ll be signed out on your next action and will need to sign in again."
      : `Revoke access for ${a.name || a.email}? Any device they’re signed in on will be signed out on its next action.`;
    if (!window.confirm(msg)) return;
    setBusy(a.empId);
    try { await accountsApi.revoke(a.empId); await load(); }
    catch (e) { alert(e.message || "Could not revoke that session."); }
    setBusy("");
  };
  const roleTone = { admin: "info", hr: "info", finance: "success", staff: "muted" };
  if (!isLive) return <Banner Icon={ShieldQuestion}>Account &amp; session management runs against the live server. In this offline demo there are no login accounts to manage.</Banner>;
  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={Users} label="Login accounts" value={accounts ? accounts.length : "…"} meta="can sign in" tone="brand" />
        <StatCard Icon={ShieldCheck} label="Your session" value={expiry ? "Active" : "—"} meta={expiry ? `expires ${fmtSessionExpiry(expiry)}` : "no expiry info"} tone="success" />
        <StatCard Icon={Clock} label="Idle sign-out" value="30 min" meta="of inactivity" tone="warning" />
      </div>
      <Banner Icon={ShieldCheck}>These are the staff who can sign in. <b>Revoke</b> ends every active session for that person (bump their session key) — useful when a device is lost or someone leaves. They can sign in again afterwards unless you also remove or disable their login.</Banner>
      <Card>
        <DataTable
          columns={[
            { label: "Name", render: (a) => <div><div style={{ fontWeight: 600, color: "var(--text)" }}>{a.name || "—"}{a.empId === myEmpId ? " (you)" : ""}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{a.email}</div></div> },
            { label: "Role", render: (a) => <Pill tone={roleTone[a.role] || "muted"}>{a.role || "staff"}</Pill> },
            { label: "Last sign-in", render: (a) => <span style={{ color: a.lastLoginAt ? "var(--text)" : "var(--muted)" }}>{a.lastLoginAt ? fmtDateTime(a.lastLoginAt) : "never"}</span> },
            { label: "", render: (a) => (
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <Btn size="sm" variant="danger" disabled={busy === a.empId} onClick={() => revoke(a)} title="End all sessions for this login"><LogOut size={13} />{busy === a.empId ? "Revoking…" : "Revoke"}</Btn>
              </div>
            ) },
          ]}
          rows={accounts || []}
          empty={accounts ? "No login accounts yet. Create logins from an employee’s staff file." : "Loading accounts…"}
        />
      </Card>
    </>
  );
}

/* ================================= Login ================================= */
const LOGIN_ROLE_META = {
  admin:   { label: "Administrator", note: "Full access — every module & setting", tone: "#16181d", dim: "#e7e9ec" },
  hr:      { label: "HR Officer", note: "Staff, leave, attendance & payroll", tone: "#2f6f9f", dim: "#e6eff6" },
  finance: { label: "Finance Officer", note: "Payroll, advances, supplier payments & reports", tone: "#12894e", dim: "#e4f4ec" },
  staff:   { label: "Staff — self-service", note: "Clock-in, leave, payslip & advances", tone: "#98690f", dim: "#faf0d3" },
};
// Fallback demo accounts for live mode, where the employee list isn't loaded
// until after sign-in. Emails/roles match the seeded users.
const DEMO_ACCOUNTS = [
  { id: "GLA-001", firstName: "Robert", lastName: "Okello", role: "admin", jobTitle: "Director Engineering", email: "r.okello@glassociates.co.ug" },
  { id: "GLA-002", firstName: "Sarah", lastName: "Nakato", role: "hr", jobTitle: "HR & Admin Manager", email: "s.nakato@glassociates.co.ug" },
  { id: "GLA-003", firstName: "Grace", lastName: "Auma", role: "finance", jobTitle: "Accountant", email: "g.auma@glassociates.co.ug" },
  { id: "GLA-006", firstName: "Peter", lastName: "Wanyama", role: "staff", jobTitle: "Field Service Technician", email: "p.wanyama@glassociates.co.ug" },
];
// Mirrors server/src/passwordPolicy.js so people see problems as they type.
const COMMON_PASSWORDS = ["password", "password1", "password12", "password123", "passw0rd", "p@ssword", "p@ssw0rd", "pass1234", "12345678", "123456789", "1234567890", "87654321", "11111111", "00000000", "abcd1234", "abc12345", "qwerty123", "qwertyui", "iloveyou", "welcome1", "welcome123", "letmein1", "changeme", "admin123", "glassociates", "globallink", "ihrsm123", "uganda123", "kampala123"];
function passwordChecks(pw, email = "") {
  const p = String(pw || ""), low = p.toLowerCase();
  const local = String(email || "").toLowerCase().split("@")[0];
  const parts = local.split(/[^a-z]+/).filter((x) => x.length >= 3);
  return [
    { ok: p.length >= 8, label: "At least 8 characters" },
    { ok: /[a-z]/i.test(p) && /\d/.test(p), label: "Letters and numbers" },
    { ok: !!p && !COMMON_PASSWORDS.includes(low) && !/^(.)\1+$/.test(p), label: "Not a common password (like “password”)" },
    { ok: !!p && !(local && (low.includes(local) || parts.some((x) => low.includes(x)))), label: "Doesn't contain your name or email" },
  ];
}

// Shown straight after sign-in when the account is on a default / temporary
// password: nothing else is available until a new one is set.
function ForcePasswordChange({ email, knownPassword, onDone, onSignOut }) {
  const [cur, setCur] = useState("");
  const [np, setNp] = useState("");
  const [np2, setNp2] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const needCurrent = !knownPassword;
  const checks = passwordChecks(np, email);
  const allOk = checks.every((c) => c.ok);
  const save = async () => {
    if (busy) return;
    setErr("");
    if (needCurrent && !cur) return setErr("Enter your current (temporary) password.");
    if (!allOk) return setErr("Your new password doesn't meet all the requirements yet.");
    if (np !== np2) return setErr("The two new passwords don't match.");
    setBusy(true);
    try { await authApi.changePassword(needCurrent ? cur : knownPassword, np); await onDone(); }
    catch (e) { setErr(e.message || "Couldn't change your password. Please try again."); setBusy(false); }
  };
  const field = (label, value, set, auto) => (
    <Field label={label}><Input type={show ? "text" : "password"} value={value} autoComplete={auto} onChange={(e) => { set(e.target.value); setErr(""); }} onKeyDown={(e) => { if (e.key === "Enter") save(); }} /></Field>
  );
  return (
    <div className="gla-fullh" style={{ display: "grid", placeItems: "center", padding: 16, background: "var(--bg)" }}>
      <Card style={{ width: "100%", maxWidth: 440, padding: "26px 24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <img src={GLA_MARK} alt="Global Link Associates" style={{ width: 40, height: 40, borderRadius: 10, objectFit: "cover", background: "#fff", border: "1px solid var(--border)" }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 17, color: "var(--text)" }}>Set a new password</div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>{email || "Your account"}</div>
          </div>
        </div>
        <div style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 16, lineHeight: 1.5 }}>
          Your account is using a temporary password. For your security, choose your own password to continue.
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {needCurrent && field("Current (temporary) password", cur, setCur, "current-password")}
          {field("New password", np, setNp, "new-password")}
          {field("Confirm new password", np2, setNp2, "new-password")}
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--text-2)" }}><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show passwords</label>
          <div style={{ display: "grid", gap: 4, fontSize: 12.5 }}>
            {checks.map((c) => <div key={c.label} style={{ color: c.ok ? "var(--success)" : "var(--muted)" }}>{c.ok ? "✓" : "○"} {c.label}</div>)}
            <div style={{ color: np2 && np === np2 ? "var(--success)" : "var(--muted)" }}>{np2 && np === np2 ? "✓" : "○"} Both new passwords match</div>
          </div>
          {err && <div style={{ fontSize: 12.5, color: "var(--danger)", background: "var(--danger-dim)", padding: "8px 11px", borderRadius: 8 }}>{err}</div>}
          <Btn variant="primary" disabled={busy} onClick={save} style={{ justifyContent: "center", marginTop: 4 }}><Check size={15} />{busy ? "Saving…" : "Save & continue"}</Btn>
          <Btn variant="ghost" onClick={onSignOut} style={{ justifyContent: "center" }}><LogOut size={15} />Sign out</Btn>
        </div>
      </Card>
    </div>
  );
}

function Login({ employees, live, authenticate, notice }) {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const resetToken = useMemo(() => { try { return new URLSearchParams(window.location.search).get("reset") || ""; } catch { return ""; } }, []);
  const [mode, setMode] = useState(resetToken ? "reset" : "signin"); // signin | forgot | reset
  const [info, setInfo] = useState("");
  const [np, setNp] = useState("");
  const [np2, setNp2] = useState("");
  const clearMsgs = () => { setErr(""); setInfo(""); };
  const submit = async (em, password) => {
    if (busy) return;
    setErr(""); setBusy(true);
    const res = await authenticate((em || "").trim(), password ?? pw, remember);
    setBusy(false);
    if (!res.ok) setErr(res.error || "Sign-in failed.");
  };
  const sendReset = async () => {
    if (busy) return;
    clearMsgs();
    if (!email.trim()) { setErr("Enter your company email first."); return; }
    setBusy(true);
    try { const r = await authApi.forgotPassword(email.trim()); setInfo((r && r.message) || "If that email has an account, a reset link is on its way. Check your inbox (and spam)."); }
    catch (e) { setErr(e.message || "Could not send the reset link. Please try again."); }
    setBusy(false);
  };
  const doReset = async () => {
    if (busy) return;
    clearMsgs();
    { const bad = passwordChecks(np, email).find((c) => !c.ok); if (bad) { setErr(`Choose a stronger password: ${bad.label.toLowerCase()}.`); return; } }
    if (np !== np2) { setErr("The two passwords do not match."); return; }
    setBusy(true);
    try {
      await authApi.resetPassword(resetToken, np);
      setMode("signin"); setNp(""); setNp2("");
      setInfo("Your password has been updated. You can now sign in with your new password.");
      try { window.history.replaceState({}, "", window.location.pathname); } catch { /* ignore */ }
    } catch (e) { setErr(e.message || "Could not reset the password. The link may have expired — request a new one."); }
    setBusy(false);
  };
  const linkStyle = { background: "none", border: "none", padding: 0, color: "#a4542c", fontWeight: 600, fontSize: 12.5, cursor: "pointer" };
  const source = (employees && employees.length) ? employees : DEMO_ACCOUNTS;
  const pickByRole = (r) => source.find((e) => (e.role || "staff") === r);
  const consoleAccounts = ["admin", "hr", "finance"].map(pickByRole).filter(Boolean);
  const staffAccount = source.find((e) => e.id === "GLA-006") || pickByRole("staff");
  const chip = (e) => {
    if (!e) return null;
    const rm = LOGIN_ROLE_META[e.role || "staff"] || LOGIN_ROLE_META.staff;
    return (
      <button key={e.id} onClick={() => submit(e.email, live ? "password" : "")} title={`Sign in as ${e.firstName} ${e.lastName}`}
        onMouseEnter={(ev) => { ev.currentTarget.style.borderColor = rm.tone; ev.currentTarget.style.background = "var(--bg-elevated)"; ev.currentTarget.style.boxShadow = "var(--shadow)"; }}
        onMouseLeave={(ev) => { ev.currentTarget.style.borderColor = "var(--border)"; ev.currentTarget.style.background = "var(--surface)"; ev.currentTarget.style.boxShadow = "none"; }}
        style={{ display: "flex", alignItems: "center", gap: 11, padding: "10px 12px", border: "1px solid var(--border)", borderRadius: 11, background: "var(--surface)", cursor: "pointer", textAlign: "left", width: "100%", transition: "all .14s ease" }}>
        <Avatar emp={e} size={34} />
        <div style={{ lineHeight: 1.2, minWidth: 0, flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text)" }}>{e.firstName} {e.lastName}</span>
            <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: ".04em", textTransform: "uppercase", color: rm.tone, background: rm.dim, padding: "2px 7px", borderRadius: 20 }}>{rm.label}</span>
          </div>
          <div style={{ fontSize: 11, color: "var(--muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginTop: 2 }}>{e.jobTitle} · {e.email}</div>
        </div>
        <LogIn size={16} style={{ color: rm.tone, flex: "none" }} />
      </button>
    );
  };
  const sectionLabel = (t) => <div style={{ fontSize: 10, color: "var(--muted)", margin: "0 0 8px", fontFamily: "var(--font-mono)", letterSpacing: ".08em", textTransform: "uppercase" }}>{t}</div>;
  return (
<div className="gla-fullh" style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "44px 20px", overflow: "hidden", background: "radial-gradient(1100px 560px at 50% -16%, #f7eee7, transparent 60%), radial-gradient(820px 460px at 82% 112%, #f0e4da, transparent 55%), linear-gradient(165deg, #fbf6f2 0%, #f4ebe3 50%, #ede2d8 100%)" }}>
        <img src={GLA_MARK_BG} alt="" aria-hidden="true" style={{ position: "absolute", top: -54, right: -54, width: 320, opacity: 0.08, pointerEvents: "none", userSelect: "none" }} />
        <img src={GLA_MARK_BG} alt="" aria-hidden="true" style={{ position: "absolute", bottom: -54, left: -54, width: 320, opacity: 0.08, pointerEvents: "none", userSelect: "none" }} />
        <svg viewBox="0 0 1440 240" preserveAspectRatio="none" aria-hidden="true" style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: 200, pointerEvents: "none" }}>
          <path d="M0,130 C320,210 520,50 760,96 C1000,142 1180,214 1440,126 L1440,240 L0,240 Z" fill="#b5633a" fillOpacity="0.08" />
          <path d="M0,160 C360,230 560,78 820,126 C1080,174 1240,226 1440,158 L1440,240 L0,240 Z" fill="#b5633a" fillOpacity="0.14" />
        </svg>

        <div style={{ width: "100%", maxWidth: 440, position: "relative", zIndex: 1 }}>
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <div style={{ fontSize: 11, letterSpacing: ".26em", textTransform: "uppercase", color: "#a4542c", fontWeight: 700 }}>Engineering &amp; Contracting &middot; Kampala</div>
            <div style={{ color: "#6b5a4e", fontSize: 12.5, marginTop: 9 }}>Integrated HR &amp; Supplier Management System</div>
          </div>

          <Card style={{ padding: "28px 26px", borderRadius: 16, border: "1px solid #ebe1d9", boxShadow: "0 28px 64px -24px rgba(90,58,42,.22)" }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 4 }}>
              <img src={GLA_LOGOTYPE} alt="Global Link Associates Ltd" style={{ width: 330, maxWidth: "92%", height: "auto", display: "block" }} />
            </div>
            <div style={{ height: 1, background: "linear-gradient(90deg, transparent, var(--border), transparent)", margin: "16px 0 20px" }} />
            <h2 style={{ fontSize: 19, fontWeight: 800, color: "#241510" }}>{mode === "forgot" ? "Reset your password" : mode === "reset" ? "Choose a new password" : "Sign in to your portal"}</h2>
            <div style={{ color: "var(--text-2)", fontSize: 12.5, marginTop: 4, marginBottom: 18 }}>
              {mode === "forgot" ? "Enter your company email and we'll send you a link to set a new password."
                : mode === "reset" ? "Set a new password for your account. Minimum 8 characters."
                : null}
            </div>

            {mode === "signin" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
                {notice && <div style={{ fontSize: 12, color: "var(--warning)", background: "var(--warning-dim)", padding: "8px 11px", borderRadius: 8 }}>{notice}</div>}
                <Field label="Company email"><Input type="email" autoComplete="username" value={email} onChange={(e) => { setEmail(e.target.value); clearMsgs(); }} placeholder="name@glassociates.co.ug" onKeyDown={(e) => e.key === "Enter" && submit(email, pw)} /></Field>
                <Field label="Password"><div style={{ position: "relative" }}>
                  <Input type={showPw ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;" onKeyDown={(e) => e.key === "Enter" && submit(email, pw)} style={{ paddingRight: 40 }} />
                  <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"} title={showPw ? "Hide password" : "Show password"} style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", display: "flex", alignItems: "center", justifyContent: "center", width: 30, height: 30, padding: 0, border: "none", background: "none", color: "var(--text-2)", cursor: "pointer" }}>
                    {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div></Field>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "var(--text-2)", cursor: "pointer", userSelect: "none" }}>
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} style={{ width: 15, height: 15, accentColor: "#b05e38", cursor: "pointer" }} />
                  <span>Keep me signed in on this device <span style={{ color: "var(--muted)" }}>— untick on a shared computer</span></span>
                </label>
                {err && <div style={{ fontSize: 12, color: "var(--danger)", background: "var(--danger-dim)", padding: "8px 11px", borderRadius: 8 }}>{err}</div>}
                {info && <div style={{ fontSize: 12, color: "var(--success)", background: "var(--success-dim, #e9f7ef)", padding: "8px 11px", borderRadius: 8 }}>{info}</div>}
                <Btn variant="primary" disabled={busy} onClick={() => submit(email, pw)} style={{ justifyContent: "center", padding: "13px", background: "linear-gradient(135deg, #c06a3c 0%, #a4542c 100%)", borderColor: "#a4542c", color: "#fff", fontWeight: 700, boxShadow: "0 12px 26px -8px rgba(176,92,50,.6)" }}><LogIn size={16} />{busy ? "Signing in…" : "Sign in"}</Btn>
                <div style={{ textAlign: "center", marginTop: 2 }}><button type="button" style={linkStyle} onClick={() => { setMode("forgot"); clearMsgs(); }}>Forgot password?</button></div>
              </div>
            )}

            {mode === "forgot" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
                <Field label="Company email"><Input type="email" autoComplete="username" value={email} onChange={(e) => { setEmail(e.target.value); clearMsgs(); }} placeholder="name@glassociates.co.ug" onKeyDown={(e) => e.key === "Enter" && sendReset()} /></Field>
                {err && <div style={{ fontSize: 12, color: "var(--danger)", background: "var(--danger-dim)", padding: "8px 11px", borderRadius: 8 }}>{err}</div>}
                {info && <div style={{ fontSize: 12, color: "var(--success)", background: "var(--success-dim, #e9f7ef)", padding: "8px 11px", borderRadius: 8 }}>{info}</div>}
                <Btn variant="primary" disabled={busy} onClick={sendReset} style={{ justifyContent: "center", padding: "13px", background: "linear-gradient(135deg, #c06a3c 0%, #a4542c 100%)", borderColor: "#a4542c", color: "#fff", fontWeight: 700, boxShadow: "0 12px 26px -8px rgba(176,92,50,.6)" }}><Mail size={16} />{busy ? "Sending…" : "Send reset link"}</Btn>
                <div style={{ textAlign: "center", marginTop: 2 }}><button type="button" style={linkStyle} onClick={() => { setMode("signin"); clearMsgs(); }}>Back to sign in</button></div>
              </div>
            )}

            {mode === "reset" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
                <Field label="New password"><Input type="password" value={np} onChange={(e) => { setNp(e.target.value); clearMsgs(); }} placeholder="At least 8 characters" onKeyDown={(e) => e.key === "Enter" && doReset()} /></Field>
                <Field label="Confirm new password"><Input type="password" value={np2} onChange={(e) => { setNp2(e.target.value); clearMsgs(); }} placeholder="Re-enter new password" onKeyDown={(e) => e.key === "Enter" && doReset()} /></Field>
                {err && <div style={{ fontSize: 12, color: "var(--danger)", background: "var(--danger-dim)", padding: "8px 11px", borderRadius: 8 }}>{err}</div>}
                <Btn variant="primary" disabled={busy} onClick={doReset} style={{ justifyContent: "center", padding: "13px", background: "linear-gradient(135deg, #c06a3c 0%, #a4542c 100%)", borderColor: "#a4542c", color: "#fff", fontWeight: 700, boxShadow: "0 12px 26px -8px rgba(176,92,50,.6)" }}><ShieldCheck size={16} />{busy ? "Updating…" : "Update password"}</Btn>
                <div style={{ textAlign: "center", marginTop: 2 }}><button type="button" style={linkStyle} onClick={() => { setMode("signin"); clearMsgs(); }}>Back to sign in</button></div>
              </div>
            )}
          </Card>

          <div style={{ textAlign: "center", fontSize: 11, color: "#8a7a6e", marginTop: 18, lineHeight: 1.75 }}>
            <div>Tirupati Mazima Mall &middot; Ggaba Road &middot; Kampala, Uganda</div>
            <div style={{ fontFamily: "var(--font-mono)", letterSpacing: ".04em", marginTop: 2 }}>glassociates.co.ug</div>
          </div>
        </div>
      </div>
  );
}

/* ================= Self-service profile + admin approval ================= */
const PROFILE_FLAT_FIELDS = ["firstName","lastName","gender","dob","nationalId","maritalStatus","religion","disability","nationality","phone","phone2","email","address","fileNumber","tin","nssfNumber","bankName","bankAccount","bankBranch","emergencyName","emergencyRelation","emergencyPhone","nextOfKinName","nextOfKinDetails"];
const PROFILE_GROUP_FIELDS = ["origin","residence","contact"];
const PROFILE_ARRAY_FIELDS = ["academicQualifications","bankDetails","employmentHistory","professionalSpecialization","professionalMembership","children","nextOfKin"];
const PROFILE_FIELD_LABELS = {
  firstName: "First name", lastName: "Surname", gender: "Gender", dob: "Date of birth", nationalId: "National ID (NIN)",
  maritalStatus: "Marital status", religion: "Religion", disability: "Disability", nationality: "Nationality",
  phone: "Primary phone", phone2: "Secondary phone", email: "Email", address: "Residential address", fileNumber: "File number",
  tin: "TIN", nssfNumber: "NSSF number", bankName: "Bank", bankAccount: "Bank account", bankBranch: "Bank branch",
  emergencyName: "Emergency contact name", emergencyRelation: "Emergency relationship", emergencyPhone: "Emergency phone",
  nextOfKinName: "Next of kin", nextOfKinDetails: "Next of kin details",
  origin: "Origin", residence: "Residence", contact: "Contact details",
  academicQualifications: "Academic qualifications", bankDetails: "Bank details (list)", employmentHistory: "Employment history",
  professionalSpecialization: "Professional specialization", professionalMembership: "Professional membership",
  children: "Children / dependants", nextOfKin: "Next of kin (detailed)",
};
function profileFmt(v) {
  if (v == null || v === "") return "—";
  if (Array.isArray(v)) return v.length + " entr" + (v.length === 1 ? "y" : "ies");
  if (typeof v === "object") return Object.values(v).filter(Boolean).join(", ") || "—";
  return String(v);
}
function profileChanges(emp) {
  const d = emp.profileDraft || {}; const out = [];
  [...PROFILE_FLAT_FIELDS, ...PROFILE_GROUP_FIELDS, ...PROFILE_ARRAY_FIELDS].forEach((k) => {
    if (!(k in d)) return;
    const cur = emp[k], nxt = d[k];
    if (JSON.stringify(cur ?? "") !== JSON.stringify(nxt ?? "")) out.push({ key: k, label: PROFILE_FIELD_LABELS[k] || k, from: profileFmt(cur), to: profileFmt(nxt) });
  });
  return out;
}

function MyProfileEdit({ ctx }) {
  const emp = ctx.currentEmp;
  const [f, setF] = useState(() => normalizeEmployee({ ...emp, ...(emp.profileDraft || {}) }));
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const setN = (g, k) => (e) => setF((s) => ({ ...s, [g]: { ...s[g], [k]: e.target.value } }));
  const setArr = (k) => (arr) => setF((s) => ({ ...s, [k]: arr }));
  // Changes are saved straight to the staff record (no approval step). Each
  // save is logged on the record — when, by whom and which fields changed.
  const submit = async () => {
    if (!f.firstName || !f.lastName) return alert("First name and surname are required.");
    if (!String(f.phone || "").trim()) return alert("A primary phone number is required.");
    const keys = [...PROFILE_FLAT_FIELDS, ...PROFILE_GROUP_FIELDS, ...PROFILE_ARRAY_FIELDS];
    const base = normalizeEmployee(emp);
    const same = (a, b) => JSON.stringify(a ?? "") === JSON.stringify(b ?? "");
    const changed = keys.filter((k) => !same(f[k], base[k]));
    if (!changed.length && !emp.profileDraft) { setSent("nochange"); return; }
    setSaving(true);
    const now = new Date().toISOString();
    const patch = {};
    keys.forEach((k) => { patch[k] = f[k]; });
    const log = [{ at: now, by: `${emp.firstName} ${emp.lastName}`.trim(), fields: changed }, ...(Array.isArray(emp.profileChanges) ? emp.profileChanges : [])].slice(0, 50);
    try {
      await employeesApi.update(emp.id, { ...patch, profileDraft: null, profileStatus: "updated", profileUpdatedAt: now, profileChanges: log });
      await ctx.reload();
      setSent(true);
    } catch (e) {
      alert("Your details could not be saved: " + (e && e.message ? e.message : "please try again."));
    } finally { setSaving(false); }
  };
  const lastSaved = emp.profileUpdatedAt ? reqDateTime(emp.profileUpdatedAt) : "";
  return (
    <>
      {sent === true && (
        <Card style={{ padding: "14px 18px", marginBottom: 16, background: "var(--success-dim, var(--info-dim))", border: "1px solid var(--border)" }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <Check size={18} style={{ color: "var(--success)", flex: "none" }} />
            <div style={{ fontSize: 13, color: "var(--text)" }}><b>Saved.</b> Your staff record has been updated.</div>
          </div>
        </Card>
      )}
      {sent === "nochange" && (
        <Card style={{ padding: "14px 18px", marginBottom: 16, background: "var(--info-dim)", border: "1px solid var(--border)" }}>
          <div style={{ fontSize: 13, color: "var(--text)" }}>Nothing has changed since your last save.</div>
        </Card>
      )}
      <Card style={{ padding: 24 }}>
        <div style={{ marginBottom: 14, color: "var(--text-2)", fontSize: 12.5 }}>Update your personal, contact, bank and statutory details. Changes are saved straight to your staff record. Salary, role and your sign-in email are managed by HR.{lastSaved && <> Last updated {lastSaved}.</>}</div>
        <div style={formGrid}>
          <FieldsetTitle first>Identity</FieldsetTitle>
          <Field label="First name" required><Input value={f.firstName} onChange={set("firstName")} /></Field>
          <Field label="Surname" required><Input value={f.lastName} onChange={set("lastName")} /></Field>
          <Field label="Gender"><Select value={f.gender} onChange={set("gender")} options={["Male", "Female"]} /></Field>
          <Field label="Date of birth"><Input type="date" value={f.dob} onChange={set("dob")} /></Field>
          <Field label="National ID (NIN)"><Input value={f.nationalId} onChange={set("nationalId")} placeholder="CM…" /></Field>
          <Field label="Primary phone" required><Input value={f.phone} onChange={set("phone")} placeholder="+256 7…" /></Field>
          <Field label="Secondary phone"><Input value={f.phone2 || ""} onChange={set("phone2")} placeholder="Optional alternate number" /></Field>
          <Field label="Email"><Input type="email" value={f.email} onChange={set("email")} /></Field>
          <Field label="Residential address" full><Input value={f.address} onChange={set("address")} /></Field>
          <Field label="File number"><Input value={f.fileNumber} onChange={set("fileNumber")} /></Field>
          <Field label="Marital status"><Select value={f.maritalStatus} onChange={set("maritalStatus")} options={MARITAL_STATUSES} /></Field>
          <Field label="Religion"><Input value={f.religion} onChange={set("religion")} /></Field>
          <Field label="Disability"><Input value={f.disability} onChange={set("disability")} /></Field>
          <Field label="Nationality"><Input value={f.nationality} onChange={set("nationality")} /></Field>

          <FieldsetTitle>Origin</FieldsetTitle>
          <Field label="Region of origin"><Input value={f.origin.region} onChange={setN("origin", "region")} /></Field>
          <Field label="District of origin"><Input value={f.origin.district} onChange={setN("origin", "district")} /></Field>
          <Field label="County of origin"><Input value={f.origin.county} onChange={setN("origin", "county")} /></Field>
          <Field label="Village of origin"><Input value={f.origin.village} onChange={setN("origin", "village")} /></Field>

          <FieldsetTitle>Residence</FieldsetTitle>
          <Field label="Residence district"><Input value={f.residence.district} onChange={setN("residence", "district")} /></Field>
          <Field label="Residence county"><Input value={f.residence.county} onChange={setN("residence", "county")} /></Field>
          <Field label="Residence sub county"><Input value={f.residence.subCounty} onChange={setN("residence", "subCounty")} /></Field>
          <Field label="Residence parish"><Input value={f.residence.parish} onChange={setN("residence", "parish")} /></Field>
          <Field label="Residence village"><Input value={f.residence.village} onChange={setN("residence", "village")} /></Field>

          <FieldsetTitle>Contact</FieldsetTitle>
          <Field label="Postal address" full><Input value={f.contact.postalAddress} onChange={setN("contact", "postalAddress")} /></Field>
          <Field label="Telephone"><Input value={f.contact.telephone} onChange={setN("contact", "telephone")} /></Field>
          <Field label="Mobile"><Input value={f.contact.mobile} onChange={setN("contact", "mobile")} /></Field>
          <Field label="Contact email"><Input value={f.contact.email} onChange={setN("contact", "email")} /></Field>
          <Field label="Contact district"><Input value={f.contact.district} onChange={setN("contact", "district")} /></Field>

          <FieldsetTitle>Statutory &amp; bank</FieldsetTitle>
          <Field label="TIN"><Input value={f.tin} onChange={set("tin")} /></Field>
          <Field label="NSSF number"><Input value={f.nssfNumber} onChange={set("nssfNumber")} /></Field>
          <Field label="Bank"><Input value={f.bankName} onChange={set("bankName")} /></Field>
          <Field label="Bank account"><Input value={f.bankAccount} onChange={set("bankAccount")} /></Field>
          <Field label="Bank branch"><Input value={f.bankBranch || ""} onChange={set("bankBranch")} /></Field>

          <FieldsetTitle>Emergency contact</FieldsetTitle>
          <Field label="Contact name"><Input value={f.emergencyName} onChange={set("emergencyName")} /></Field>
          <Field label="Relationship"><Input value={f.emergencyRelation} onChange={set("emergencyRelation")} /></Field>
          <Field label="Contact phone" full><Input value={f.emergencyPhone} onChange={set("emergencyPhone")} /></Field>

        <FieldsetTitle>Next of kin</FieldsetTitle>
        <Field label="Next of kin"><Input value={f.nextOfKinName || ""} onChange={set("nextOfKinName")} /></Field>
        <Field label="Next of kin details" full hint="Relationship, phone and address"><Input value={f.nextOfKinDetails || ""} onChange={set("nextOfKinDetails")} /></Field>

          <FieldsetTitle>Next of kin</FieldsetTitle>
          <Field label="Next of kin"><Input value={f.nextOfKinName || ""} onChange={set("nextOfKinName")} /></Field>
          <Field label="Next of kin details" full hint="Relationship, phone and address"><Input value={f.nextOfKinDetails || ""} onChange={set("nextOfKinDetails")} /></Field>

          <Repeater label="Academic Qualifications" Icon={GraduationCap} value={f.academicQualifications} onChange={setArr("academicQualifications")} fields={REPEATER_SCHEMAS.academicQualifications} />
          <Repeater label="Bank Details" Icon={Landmark} value={f.bankDetails} onChange={setArr("bankDetails")} fields={REPEATER_SCHEMAS.bankDetails} />
          <Repeater label="Employment History" Icon={Briefcase} value={f.employmentHistory} onChange={setArr("employmentHistory")} fields={REPEATER_SCHEMAS.employmentHistory} />
          <Repeater label="Professional Specialization" Icon={Award} value={f.professionalSpecialization} onChange={setArr("professionalSpecialization")} fields={REPEATER_SCHEMAS.professionalSpecialization} />
          <Repeater label="Professional Membership" Icon={ShieldCheck} value={f.professionalMembership} onChange={setArr("professionalMembership")} fields={REPEATER_SCHEMAS.professionalMembership} />
          <Repeater label="Children / Dependants" Icon={Baby} value={f.children} onChange={setArr("children")} fields={REPEATER_SCHEMAS.children} />
          <Repeater label="Next of Kin" Icon={HeartHandshake} value={f.nextOfKin} onChange={setArr("nextOfKin")} fields={REPEATER_SCHEMAS.nextOfKin} />
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
          <Btn variant="primary" disabled={saving} onClick={submit}><Check size={15} />{saving ? "Saving…" : "Save changes"}</Btn>
        </div>
      </Card>
    </>
  );
}

function ProfileApprovals({ ctx }) {
  const pend = ctx.store.employees.filter((e) => e.profileStatus === "pending" && e.profileDraft);
  const approve = async (e) => { const d = e.profileDraft || {}; await employeesApi.update(e.id, { ...d, profileDraft: null, profileStatus: "approved", profileReviewedAt: new Date().toISOString() }); notifyApi.send("profile_decision", e.id, { decision: "approved" }); await ctx.reload(); };
  const reject = async (e) => { if (!confirm(`Reject ${e.firstName} ${e.lastName}'s submitted changes?`)) return; await employeesApi.update(e.id, { profileDraft: null, profileStatus: "rejected", profileReviewedAt: new Date().toISOString() }); notifyApi.send("profile_decision", e.id, { decision: "rejected" }); await ctx.reload(); };
  if (!pend.length) return (
    <Card style={{ padding: 40, textAlign: "center" }}>
      <ClipboardCheck size={28} style={{ opacity: .45 }} />
      <div style={{ marginTop: 10, fontSize: 14, color: "var(--text)" }}>No profile changes awaiting approval.</div>
      <div style={{ fontSize: 12.5, marginTop: 4, color: "var(--muted)" }}>When staff submit updates to their details, they appear here for you to validate.</div>
    </Card>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {pend.map((e) => {
        const changes = profileChanges(e);
        return (
          <Card key={e.id}>
            <CardHead title={`${e.firstName} ${e.lastName}`} right={<Pill tone="accent">{e.id}</Pill>} />
            <div style={{ padding: 18 }}>
              <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12 }}>{e.jobTitle} · {e.department} · submitted {e.profileSubmittedAt ? fmtDate(e.profileSubmittedAt.slice(0, 10)) : "—"}</div>
              {changes.length ? (
                <DataTable
                  columns={[
                    { label: "Field", render: (c) => <b>{c.label}</b> },
                    { label: "Current", render: (c) => <span style={{ color: "var(--muted)" }}>{c.from}</span> },
                    { label: "Proposed", render: (c) => <span style={{ color: "var(--text)", fontWeight: 600 }}>{c.to}</span> },
                  ]}
                  rows={changes}
                  empty="No changes."
                />
              ) : <div style={{ fontSize: 13, color: "var(--muted)" }}>Submitted with no differences from the current record.</div>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                <Btn onClick={() => reject(e)}><X size={15} />Reject</Btn>
                <Btn variant="primary" onClick={() => approve(e)}><Check size={15} />Approve &amp; apply</Btn>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/* ============================ Staff portal ============================== */
const STAFF_META = {
  myportal: ["My Portal", "Your self-service dashboard"],
  myprofile: ["Update My Details", "Keep your personal, contact and bank details up to date"],
  clockin: ["Clock In", "Capture attendance with your location"],
  myleave: ["My Leave", "Apply for and track your leave"],
  mypayslip: ["My Payslip", "Your monthly pay breakdown"],
  myadvance: ["Salary Advance", "Request an advance and track repayment"],
  requisitions: ["Requisitions", "Request funds in the field and track approvals"],
  myfile: ["My File", "Your electronic staff record"],
};
const STAFF_NAV = [
  ["myportal", "My Portal", LayoutDashboard],
  ["myprofile", "Update My Details", Contact],
  ["clockin", "Clock In", LocateFixed],
  ["myleave", "My Leave", CalendarDays],
  ["mypayslip", "My Payslip", Wallet],
  ["myadvance", "Salary Advance", Banknote],
  ["requisitions", "Requisitions", Receipt],
  ["myfile", "My File", IdCard],
];
const byDateDesc = (a, b) => (b.date + (b.clockIn || "")).localeCompare(a.date + (a.clockIn || ""));

/* ============================== Requisitions ==============================
   Field fund requests. Any staff member can raise one; two-level approval —
   Supervisor (first) then HR & Admin (final). The same component serves the
   staff portal and the admin console; it adapts to the signed-in user's role. */
const reqDate = (s) => (s ? new Date(s).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—");
const reqDateTime = (s) => (s ? new Date(s).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const byCreatedDesc = (a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
// Notices for the initiator that they haven't marked as read yet.
const reqUnseenNotices = (r) => (Array.isArray(r && r.notices) ? r.notices : []).filter((n) => !r.noticesSeenAt || String(n.at) > String(r.noticesSeenAt));
const reqActionLabel = (a) => ({ submitted: "Submitted", finance_approved: "Finance approved", finance_rejected: "Finance rejected", supervisor_approved: "Supervisor approved", supervisor_rejected: "Supervisor rejected", admin_approved: "HR & Admin approved", admin_rejected: "HR & Admin rejected", amount_adjusted: "Amount adjusted", rerouted: "Sent to HR & Admin", marked_paid: "Marked paid" }[a] || a);

function ReqInfo({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: 10.5, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 600, marginBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 12.5, color: "var(--text)", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>{value}</div>
    </div>
  );
}

function ReqWorkflowMap({ r }) {
  const idx = reqStageIndexFor(r);
  const STAGES = reqStagesFor(r);
  const rejected = r.status === "rejected";
  return (
    <Card style={{ padding: "16px 18px" }}>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 14 }}>Approval workflow</div>
      {reqIsFinanceDirect(r) && <div style={{ fontSize: 11.5, color: "var(--text-2)", background: "var(--info-dim)", borderRadius: 8, padding: "7px 10px", marginBottom: 12 }}>Finance request — skips the Finance approval level: HR &amp; Admin approve.</div>}
      {STAGES.map((st, i) => {
        const done = !rejected && i < idx;
        const current = !rejected && i === idx;
        const last = i === STAGES.length - 1;
        return (
          <div key={st.key} style={{ display: "flex", gap: 12 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ width: 24, height: 24, borderRadius: "50%", flex: "none", display: "grid", placeItems: "center", background: done ? "var(--success)" : current ? "var(--accent)" : "var(--surface-2)", color: done || current ? "#fff" : "var(--muted)", fontSize: 11, fontWeight: 700 }}>{done ? <Check size={13} /> : i + 1}</div>
              {!last && <div style={{ width: 2, flex: 1, minHeight: 24, background: done ? "var(--success)" : "var(--border)" }} />}
            </div>
            <div style={{ paddingBottom: last ? 0 : 16, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: current ? "var(--text)" : "var(--text-2)", display: "flex", alignItems: "center", gap: 7 }}>{st.label}{current && <Pill tone="accent">Current</Pill>}</div>
              <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 1 }}>{st.who}</div>
              <div style={{ fontSize: 11.5, color: "var(--text-2)", marginTop: 3 }}>{st.desc}</div>
            </div>
          </div>
        );
      })}
      {rejected && <div style={{ marginTop: 4, background: "var(--danger-dim)", color: "var(--danger)", padding: "9px 12px", borderRadius: 9, fontSize: 12.5, fontWeight: 600 }}>Rejected{r.rejection && r.rejection.reason ? ` — ${r.rejection.reason}` : ""}</div>}
    </Card>
  );
}

function ReqLocationPicker({ value, onChange }) {
  const [mode, setMode] = useState(value && value.draft ? "new" : "station");
  const [q, setQ] = useState("");
  const [name, setName] = useState(value && value.draft ? value.name || "" : "");
  const [area, setArea] = useState(value && value.draft ? value.area || "" : "");
  const stations = getGeofences() || [];
  const matches = q.trim() ? stations.filter((s) => `${s.name} ${s.area || ""}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8) : [];
  const tabBtn = (m, label) => (
    <button type="button" onClick={() => setMode(m)} style={{ flex: 1, padding: "8px 10px", borderRadius: 9, border: "1px solid " + (mode === m ? "var(--brand)" : "var(--border)"), background: mode === m ? "var(--accent-dim)" : "var(--bg-elevated)", color: "var(--text)", fontWeight: 600, fontSize: 12.5, cursor: "pointer" }}>{label}</button>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 8 }}>{tabBtn("station", "Search a station")}{tabBtn("new", "New location (draft)")}</div>
      {mode === "station" ? (
        <div>
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search station by name or area…" />
          {value && !value.draft && value.name && <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "var(--text)", background: "var(--success-dim)", padding: "8px 11px", borderRadius: 9 }}><MapPin size={14} style={{ color: "var(--success)" }} /><b>{value.name}</b>{value.area ? ` · ${value.area}` : ""}</div>}
          {matches.length > 0 && (
            <div style={{ marginTop: 8, border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden", maxHeight: 220, overflowY: "auto" }}>
              {matches.map((s) => (
                <button key={s.id} type="button" onClick={() => { onChange({ stationId: s.id, name: s.name, area: s.area || "", lat: s.lat, lng: s.lng, draft: false }); setQ(""); }}
                  style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "9px 12px", border: "none", borderBottom: "1px solid var(--border)", background: "var(--bg-elevated)", cursor: "pointer" }}>
                  <MapPin size={14} style={{ color: "var(--brand)", flex: "none" }} />
                  <span style={{ minWidth: 0 }}><div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text)" }}>{s.name}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{s.area || "—"}</div></span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Field label="Location name" required><Input value={name} onChange={(e) => { setName(e.target.value); onChange({ stationId: null, name: e.target.value, area, draft: true }); }} placeholder="e.g., Rubis Nakaseke (new site)" /></Field>
          <Field label="Area / district"><Input value={area} onChange={(e) => { setArea(e.target.value); onChange({ stationId: null, name, area: e.target.value, draft: true }); }} placeholder="e.g., Nakaseke" /></Field>
        </div>
      )}
    </div>
  );
}

// Amount input that shows thousands separators (500,000) while typing and
// stores the plain number. Opens the numeric keypad on phones.
function MoneyInput({ value, onChange, style, ...rest }) {
  const digits = String(value ?? "").replace(/[^\d]/g, "");
  const shown = digits ? Number(digits).toLocaleString("en-US") : (value === 0 || value === "0" ? "0" : "");
  return <Input {...rest} type="text" inputMode="numeric" value={shown} onFocus={(e) => { if (shown === "0") e.target.select(); }}
    onChange={(e) => { const d = e.target.value.replace(/[^\d]/g, "").slice(0, 13); onChange(d === "" ? "" : Number(d)); }}
    style={{ textAlign: "right", fontFamily: "var(--font-mono)", ...style }} />;
}

function ReqForm({ ctx, onDone, draft = null }) {
  const isMobile = useIsMobile();
  // Requester details come from the signed-in user: their staff record (name,
  // job title, department), else the login's name and the role's usual title
  // and department (e.g. the shared Systems Administrator login). Auto-filled
  // values are locked; anything still unknown can be typed in.
  const me = ctx.currentEmp || {};
  const role = (ctx.auth && ctx.auth.role) || "staff";
  const ROLE_DEFAULTS = { admin: ["Systems Administrator", "Administration"], hr: ["HR Officer", "HR & Admin"], finance: ["Finance Officer", "Finance"] };
  const [defDesig, defDept] = ROLE_DEFAULTS[role] || ["", ""];
  const autoName = `${me.firstName || ""} ${me.lastName || ""}`.trim() || ((ctx.auth && ctx.auth.name) || "").trim();
  const autoDesig = String(me.jobTitle || me.position || "").trim() || defDesig;
  const autoDept = String(me.department || "").trim() || defDept;
  const [rqName, setRqName] = useState("");
  const [rqDesig, setRqDesig] = useState("");
  const [rqDept, setRqDept] = useState("");
  const reqName = autoName || rqName;
  const reqDesig = autoDesig || rqDesig;
  const reqDept = autoDept || rqDept;
  // Route: any Finance Officer gives the first approval (for a Finance
  // Officer's own request, a colleague), then HR & Admin, then Finance pays.
  // A Finance Officer's own request skips the Finance approval level.
  const isFinanceUser = !!(ctx.auth && ctx.auth.role === "finance");
  const financeDirect = isFinanceUser;
  const [location, setLocation] = useState(draft ? (draft.location || null) : null);
  const [subject, setSubject] = useState(draft ? (draft.subject || "") : "");
  const [narrative, setNarrative] = useState(draft ? (draft.narrative || "") : "");
  const [items, setItems] = useState(draft && Array.isArray(draft.lineItems) && draft.lineItems.length ? draft.lineItems.map((li) => ({ description: li.description || "", qty: li.qty ?? 1, rate: li.rate ?? 0 })) : [{ description: "", qty: 1, rate: 0 }]);
  const [docs, setDocs] = useState(draft && Array.isArray(draft.documents) ? draft.documents : []);
  const [busy, setBusy] = useState(false);
  // Typed work is backed up on this device (attachments excluded — too large).
  const auto = useAutosave(autosaveKey(ctx, "req", draft && draft.id), { location, subject, narrative, items });
  const restoreAuto = () => { const v = auto.found && auto.found.v; if (v) { setLocation(v.location || null); setSubject(v.subject || ""); setNarrative(v.narrative || ""); if (Array.isArray(v.items) && v.items.length) setItems(v.items); } auto.done(); };
  const discardAuto = () => { auto.clear(); auto.done(); };
  const total = items.reduce((a, li) => a + (Number(li.qty) || 0) * (Number(li.rate) || 0), 0);
  const setItem = (i, k, v) => setItems((xs) => xs.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
  const addItem = () => setItems((xs) => [...xs, { description: "", qty: 1, rate: 0 }]);
  const rmItem = (i) => setItems((xs) => (xs.length > 1 ? xs.filter((_, j) => j !== i) : xs));
  // Read each attachment into a data URL so the file travels with the requisition
  // and an approver can view it later. Capped per file to keep payloads sane.
  const MAX_DOC_MB = 8;
  const pickDocs = async (fileList) => {
    const files = Array.from(fileList || []);
    const added = [];
    for (const file of files) {
      if (file.size > MAX_DOC_MB * 1024 * 1024) { alert(`"${file.name}" is ${(file.size / 1048576).toFixed(1)} MB — attachments must be ${MAX_DOC_MB} MB or less.`); continue; }
      try {
        const dataUrl = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error); fr.readAsDataURL(file); });
        added.push({ name: file.name, size: file.size, type: file.type || "", dataUrl });
      } catch { alert(`Couldn't read "${file.name}".`); }
    }
    if (added.length) setDocs((xs) => [...xs, ...added]);
  };
  const rmDoc = (i) => setDocs((xs) => xs.filter((_, j) => j !== i));
  // Save draft: keeps the request (attachments included) under My requests to
  // finish later; nothing goes for approval until it is submitted.
  const saveDraft = async () => {
    if (!subject.trim() && !items.some((it) => String(it.description || "").trim())) return alert("Enter a subject or at least one item before saving a draft.");
    setBusy(true);
    try {
      const body = {
        location, subject: subject.trim(), narrative: narrative.trim(),
        lineItems: items.filter((it) => String(it.description || "").trim()).map((it) => ({ description: it.description.trim(), qty: Number(it.qty) || 0, rate: Number(it.rate) || 0 })),
        documents: docs,
      };
      if (draft && draft.id) await requisitionsApi.update(draft.id, { ...body, status: "draft" });
      else await requisitionsApi.create({ ...body, requesterId: me.id, requesterName: reqName, designation: reqDesig, department: reqDept, status: "draft" });
      auto.clear();
      await ctx.reload();
      alert("Draft saved. Find it under My requests to finish and submit.");
      if (onDone) onDone();
    } catch (e) { alert("Couldn't save the draft.\n\n" + (e && e.message ? e.message : "") + "\n\nYour typing is still kept on this device."); }
    finally { setBusy(false); }
  };
  const submit = async () => {
    if (!location || !location.name) return alert("Pick your location — search an existing station or add a new one.");
    if (!subject.trim()) return alert("Enter a subject for the request.");
    const valid = items.filter((it) => it.description.trim() && (Number(it.qty) || 0) > 0);
    if (!valid.length) return alert("Add at least one line item with a description and quantity.");
    setBusy(true);
    try {
      const body = {
        location, subject: subject.trim(), narrative: narrative.trim(),
        lineItems: valid.map((it) => ({ description: it.description.trim(), qty: Number(it.qty) || 0, rate: Number(it.rate) || 0 })),
        documents: docs,
      };
      if (draft && draft.id) await requisitionsApi.update(draft.id, { ...body, status: financeDirect ? "pending_admin" : "pending_supervisor" });
      else await requisitionsApi.create({ ...body, requesterId: me.id, requesterName: reqName, designation: reqDesig, department: reqDept, status: "pending_supervisor" });
      auto.clear();
      await ctx.reload();
      if (onDone) onDone();
    } catch (e) { alert("Couldn't submit the requisition.\n\n" + (e && e.message ? e.message : "") + "\n\nYour typing is still kept on this device."); }
    finally { setBusy(false); }
  };
  const cellH = { fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-2)", fontWeight: 600, padding: "8px 10px", textAlign: "left", borderBottom: "1px solid var(--border)" };
  const cell = { padding: "6px 10px", borderBottom: "1px solid var(--border)" };
  return (
    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "minmax(0,1fr) 300px", gap: 18, alignItems: "start" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
        {(auto.found || (draft && draft.id)) && <div>
          {draft && draft.id && <div style={{ fontSize: 12.5, color: "var(--text-2)", marginBottom: auto.found ? 8 : 0 }}>Continuing draft <b className="mono">{draft.id}</b> — save it again or submit it for approval.</div>}
          <AutosaveBanner found={auto.found} what="requisition" onRestore={restoreAuto} onDiscard={discardAuto} />
        </div>}
        <Card style={{ padding: 0 }}>
          <CardHead title="Requester" sub="From your profile" />
          <div style={{ padding: "16px 20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Field label="Name"><Input value={reqName} disabled={!!autoName} onChange={autoName ? undefined : (e) => setRqName(e.target.value)} placeholder="Your name" /></Field>
            <Field label="Designation"><Input value={reqDesig} disabled={!!autoDesig} onChange={autoDesig ? undefined : (e) => setRqDesig(e.target.value)} placeholder="Your role / title" /></Field>
            <Field label="Department"><Input value={reqDept} disabled={!!autoDept} onChange={autoDept ? undefined : (e) => setRqDept(e.target.value)} placeholder="Your department" /></Field>
            <Field label="Currency"><Input value="UGX — Uganda Shilling" disabled /></Field>
            <div style={{ gridColumn: "1 / -1" }}>
              <div style={{ fontSize: 10.5, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 600, marginBottom: 6 }}>Approval route</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 7, alignItems: "center" }}>
                {isFinanceUser
                  ? <><Pill tone="accent">1 · HR &amp; Admin</Pill><Pill tone="success">2 · Finance pays</Pill></>
                  : <><Pill tone="accent">1 · Finance Officer</Pill><Pill tone="accent">2 · HR &amp; Admin</Pill><Pill tone="success">3 · Finance pays</Pill></>}
                <span style={{ fontSize: 11.5, color: "var(--muted)" }}>— {isFinanceUser ? "Finance requests skip the Finance approval level and go straight to HR & Admin." : "any Finance Officer can give the first approval."}</span>
              </div>
            </div>
          </div>
        </Card>
        <Card style={{ padding: 0 }}>
          <CardHead title="Location" sub="Where you are working — search a station or add a new location" />
          <div style={{ padding: "16px 20px" }}><ReqLocationPicker value={location} onChange={setLocation} /></div>
        </Card>
        <Card style={{ padding: 0 }}>
          <CardHead title="Request details" />
          <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
            <Field label="Subject" required full><Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g., Fuel pump spares & transport — Arua site" /></Field>
            <Field label="Description / narrative" full><textarea value={narrative} onChange={(e) => setNarrative(e.target.value)} placeholder="Justification and context" rows={3} style={{ ...controlStyle, resize: "vertical", minHeight: 76 }} /></Field>
          </div>
        </Card>
        <Card style={{ padding: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", borderBottom: "1px solid var(--border)" }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Line items</div>
            <Btn size="sm" variant="primary" onClick={addItem}><Plus size={14} />Add item</Btn>
          </div>
          {isMobile ? (
            // Phones: one card per item — full-width description, then Qty and
            // Rate side by side with large inputs, and the line total below.
            <div style={{ display: "flex", flexDirection: "column" }}>
              {items.map((it, i) => (
                <div key={i} style={{ padding: "12px 14px", borderBottom: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", letterSpacing: ".04em", textTransform: "uppercase", flex: 1 }}>Item {i + 1}</span>
                    {items.length > 1 && <button type="button" onClick={() => rmItem(i)} title="Remove item" style={{ border: "none", background: "none", color: "var(--danger)", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 600, padding: 4 }}><X size={14} />Remove</button>}
                  </div>
                  <Textarea value={it.description} onChange={(e) => setItem(i, "description", e.target.value)} placeholder="Item description — specify…" rows={2} style={{ minHeight: 52, fontSize: 15 }} />
                  <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1.6fr)", gap: 10 }}>
                    <Field label="Qty"><Input type="number" inputMode="decimal" min={0} value={it.qty} onChange={(e) => setItem(i, "qty", e.target.value)} style={{ fontSize: 16, textAlign: "right" }} /></Field>
                    <Field label="Rate (UGX)"><MoneyInput value={it.rate} onChange={(v) => setItem(i, "rate", v)} style={{ fontSize: 16 }} /></Field>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 13 }}>
                    <span style={{ color: "var(--text-2)" }}>Line total</span>
                    <b className="mono" style={{ fontSize: 15 }}>UGX {fmtN((Number(it.qty) || 0) * (Number(it.rate) || 0))}</b>
                  </div>
                </div>
              ))}
              <div style={{ padding: "10px 14px" }}><Btn onClick={addItem} style={{ width: "100%", justifyContent: "center" }}><Plus size={15} />Add another item</Btn></div>
            </div>
          ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead><tr><th style={cellH}>Item description</th><th style={{ ...cellH, width: 86, textAlign: "right" }}>Qty</th><th style={{ ...cellH, width: 130, textAlign: "right" }}>Rate (UGX)</th><th style={{ ...cellH, width: 130, textAlign: "right" }}>Total</th><th style={{ ...cellH, width: 42 }}></th></tr></thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={i}>
                    <td style={cell}><Input value={it.description} onChange={(e) => setItem(i, "description", e.target.value)} placeholder="Specify…" /></td>
                    <td style={cell}><Input type="number" value={it.qty} onChange={(e) => setItem(i, "qty", e.target.value)} style={{ textAlign: "right" }} /></td>
                    <td style={cell}><MoneyInput value={it.rate} onChange={(v) => setItem(i, "rate", v)} /></td>
                    <td style={{ ...cell, textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmtN((Number(it.qty) || 0) * (Number(it.rate) || 0))}</td>
                    <td style={{ ...cell, textAlign: "center" }}><button type="button" onClick={() => rmItem(i)} title="Remove" style={{ border: "none", background: "none", color: "var(--muted)", cursor: "pointer" }}><X size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", background: "var(--ink)", color: "#fff" }}>
            <span style={{ fontSize: 11.5, letterSpacing: ".04em", textTransform: "uppercase", color: "rgba(255,255,255,.75)" }}>Total requested (UGX)</span>
            <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 16, color: "#34d399" }}>{ugx(total)}</span>
          </div>
        </Card>
        <Card style={{ padding: 0 }}>
          <CardHead title="Supporting documents" sub="Quotations, invoices, activity plans, receipts" />
          <div style={{ padding: "16px 20px" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "9px 14px", borderRadius: 9, border: "1px dashed var(--border)", background: "var(--bg-elevated)", color: "var(--text)", fontWeight: 600, fontSize: 12.5, cursor: "pointer" }}>
              <Paperclip size={15} style={{ color: "var(--brand)" }} />Attach files
              <input type="file" multiple accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv" style={{ display: "none" }} onChange={(e) => { pickDocs(e.target.files); e.target.value = ""; }} />
            </label>
            <span style={{ marginLeft: 10, fontSize: 11.5, color: "var(--muted)" }}>Images, PDFs or office files · up to {MAX_DOC_MB} MB each</span>
            {docs.length > 0 && (
              <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 10 }}>
                {docs.map((d, i) => {
                  const isImg = (d.type || "").startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(d.name || "");
                  return (
                    <div key={i} style={{ position: "relative", width: 104, border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden", background: "var(--surface)" }}>
                      <button type="button" onClick={() => rmDoc(i)} title="Remove" style={{ position: "absolute", top: 4, right: 4, zIndex: 2, width: 20, height: 20, borderRadius: "50%", border: "none", background: "rgba(0,0,0,.55)", color: "#fff", cursor: "pointer", display: "grid", placeItems: "center" }}><X size={12} /></button>
                      <div style={{ height: 68, display: "grid", placeItems: "center", background: isImg ? "#000" : "var(--surface-2)" }}>
                        {isImg ? <img src={d.dataUrl} alt={d.name} style={{ maxWidth: "100%", maxHeight: 68, objectFit: "cover" }} /> : <FileText size={26} style={{ color: "var(--muted)" }} />}
                      </div>
                      <div style={{ padding: "5px 7px", fontSize: 10.5, color: "var(--text-2)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={d.name}>{d.name}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          {onDone && <Btn onClick={onDone}>Cancel</Btn>}
          <Btn disabled={busy} onClick={saveDraft}><Save size={15} />Save draft</Btn>
          <Btn variant="primary" disabled={busy} onClick={submit}><Send size={15} />{busy ? "Submitting…" : "Submit for approval"}</Btn>
        </div>
      </div>
      <div style={isMobile ? undefined : { position: "sticky", top: 16 }}><ReqWorkflowMap r={{ status: "draft", route: financeDirect ? "finance_direct" : "standard" }} /></div>
    </div>
  );
}

function ReqTable({ rows, showRequester, onOpen, onDelete, emptyLabel, actionable }) {
  // Eye button on every row: opens the request. On the Approvals list it reads
  // "Review" and is highlighted, as the way in to approve or reject.
  const eyeBtn = (r, compact) => {
    const act = !!(actionable && actionable(r));
    const title = act ? `Review ${r.id} — approve or reject` : `View ${r.id}`;
    return act
      ? <button type="button" title={title} aria-label={title} onClick={(e) => { e.stopPropagation(); onOpen(r.id); }}
          style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: compact ? "6px 11px" : "6px 13px", borderRadius: 999, border: "1px solid var(--brand)", background: "var(--brand)", color: "#fff", fontSize: 12.5, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap", boxShadow: "0 1px 3px rgba(138,86,64,.35)" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "#6f4331"; e.currentTarget.style.borderColor = "#6f4331"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "var(--brand)"; e.currentTarget.style.borderColor = "var(--brand)"; }}><Eye size={15} strokeWidth={2.4} />Review</button>
      : <button type="button" title={title} aria-label={title} onClick={(e) => { e.stopPropagation(); onOpen(r.id); }}
          style={{ border: "none", background: "none", color: "var(--muted)", cursor: "pointer", padding: compact ? 6 : 4, display: "inline-flex" }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--brand)")} onMouseLeave={(e) => (e.currentTarget.style.color = "var(--muted)")}><Eye size={16} /></button>;
  };
  const th = { fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--text-2)", fontWeight: 600, padding: "10px 14px", textAlign: "left", borderBottom: "1px solid var(--border)", background: "var(--surface)", whiteSpace: "nowrap" };
  const td = { padding: "11px 14px", borderBottom: "1px solid var(--border)", fontSize: 12.5, color: "var(--text)" };
  const mobile = useIsMobile();
  if (mobile) {
    return (
      <Card style={{ padding: 0 }}>
        {rows.length === 0
          ? <div style={{ padding: "30px 16px", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>{emptyLabel}</div>
          : rows.map((r) => (
            <div key={r.id} onClick={() => onOpen(r.id)} style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", cursor: "pointer" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                <div style={{ fontWeight: 700, fontSize: 14, minWidth: 0 }}>{r.subject || "—"}</div>
                <Pill tone={reqStatusTone(r.status)}>{reqStatusLabel(r.status)}</Pill>
              </div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-2)", marginTop: 3 }}>{r.id} · {reqDate(r.createdAt)}</div>
              {showRequester && <div style={{ fontSize: 12.5, marginTop: 6 }}><span style={{ color: "var(--muted)" }}>Requester: </span>{r.requesterName || "—"}</div>}
              <div style={{ fontSize: 12.5, marginTop: 4 }}><span style={{ color: "var(--muted)" }}>Location: </span>{(r.location && r.location.name) || "—"}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                <div style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}>{reqAdjusted(r) ? <span>{fmtN(reqPayable(r))} <span style={{ fontSize: 11, color: "var(--muted)", textDecoration: "line-through", fontWeight: 400 }}>{fmtN(reqTotal(r))}</span></span> : fmtN(reqTotal(r))} <span style={{ fontSize: 11, color: "var(--muted)", fontWeight: 400 }}>UGX</span></div>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>{eyeBtn(r, true)}{onDelete && r.status !== "paid" && <button type="button" title="Delete requisition" onClick={(e) => { e.stopPropagation(); onDelete(r); }} style={{ border: "none", background: "none", color: "var(--muted)", cursor: "pointer", padding: 6, display: "inline-flex" }}><Trash2 size={16} /></button>}</span>
              </div>
            </div>
          ))}
      </Card>
    );
  }
  return (
    <Card style={{ padding: 0 }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>
            <th style={th}>Ref</th>
            {showRequester && <th style={th}>Requester</th>}
            <th style={th}>Subject</th>
            <th style={th}>Location</th>
            <th style={{ ...th, textAlign: "right" }}>Amount (UGX)</th>
            <th style={th}>Status</th>
            <th style={{ ...th, textAlign: "right" }}>Date</th>
            <th style={{ ...th, textAlign: "center", width: onDelete ? 120 : 90 }}>Action</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} onClick={() => onOpen(r.id)} style={{ cursor: "pointer" }} onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface)")} onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                <td style={{ ...td, fontFamily: "var(--font-mono)", fontSize: 11.5, color: "var(--text-2)", whiteSpace: "nowrap" }}>{r.id}</td>
                {showRequester && <td style={td}><div style={{ fontWeight: 600 }}>{r.requesterName || "—"}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{r.designation || ""}</div></td>}
                <td style={{ ...td, maxWidth: 240 }}><div style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.subject || "—"}</div></td>
                <td style={td}><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>{(r.location && r.location.name) || "—"}{r.location && r.location.draft ? <Pill tone="warning">Draft</Pill> : null}</span></td>
                <td style={{ ...td, textAlign: "right", fontFamily: "var(--font-mono)" }}>{reqAdjusted(r) ? (
                  <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-end", lineHeight: 1.25 }} title={`Adjusted by HR & Admin from ${fmtN(reqTotal(r))}`}><span style={{ fontWeight: 700 }}>{fmtN(reqPayable(r))}</span><span style={{ fontSize: 10.5, color: "var(--muted)", textDecoration: "line-through" }}>{fmtN(reqTotal(r))}</span></span>
                ) : fmtN(reqTotal(r))}</td>
                <td style={td}><Pill tone={reqStatusTone(r.status)}>{reqStatusLabel(r.status)}</Pill></td>
                <td style={{ ...td, textAlign: "right", color: "var(--text-2)", whiteSpace: "nowrap" }}>{reqDate(r.createdAt)}</td>
                <td style={{ ...td, textAlign: "center", whiteSpace: "nowrap" }} onClick={(e) => e.stopPropagation()}><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>{eyeBtn(r, false)}{onDelete && r.status !== "paid" && <button type="button" title="Delete requisition" onClick={() => onDelete(r)} style={{ border: "none", background: "none", color: "var(--muted)", cursor: "pointer", padding: 4, display: "inline-flex" }} onMouseEnter={(e) => (e.currentTarget.style.color = "var(--danger)")} onMouseLeave={(e) => (e.currentTarget.style.color = "var(--muted)")}><Trash2 size={15} /></button>}</span></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={(showRequester ? 7 : 6) + 1} style={{ ...td, textAlign: "center", color: "var(--muted)", padding: "30px 14px" }}>{emptyLabel}</td></tr>}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function ReqDetail({ ctx, r, onClose }) {
  const isMobile = useIsMobile();
  const me = ctx.currentEmp || {};
  const role = me.roleId || (ctx.auth && ctx.auth.role) || "staff";
  const myId = me.id || (ctx.auth && ctx.auth.empId);
  const hrAdmin = ["admin", "hr"].includes(role);
  const owner = r.requesterId === myId;
  const mgmt = ["admin", "hr", "finance"].includes(role);
  // Workflow: Initiator → Finance (first approval) → HR & Admin → Finance (payment).
  const isFinance = role === "finance";
  const canL1 = r.status === "pending_supervisor" && isFinance && !owner;   // any Finance Officer but the requester
  const canL2 = hrAdmin && r.status === "pending_admin";
  const canAct = canL1 || canL2;
  // Once HR & Admin give final approval, the supervisor(s) who handled it and
  // management can print the payment voucher for disbursement (and after it's
  // closed as paid, finance can still reprint it).
  const settled = r.status === "paid";
  const canVoucher = (r.status === "approved" || settled) && (mgmt || canSuperviseReq(r, myId, ctx.store.employees || []));
  // Finance Officers close an approved requisition as a completed payment.
  const canSettle = r.status === "approved" && isFinance;
  const printVoucher = () => {
    try {
      setReportCompany(ctx.store.settings && ctx.store.settings.company);
      setReportSignatories(ctx.store.settings && ctx.store.settings.signatories);
      downloadRequisitionVoucherPdf(r, { employees: ctx.store.employees || [] });
    } catch (e) { alert("Couldn't generate the payment voucher.\n\n" + (e && e.message ? e.message : "")); }
  };
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  // The comment box lives in the dialog footer, always in view beside the
  // buttons. Approving/rejecting without one points the user straight to it.
  const noteRef = useRef(null);
  const [noteErr, setNoteErr] = useState("");
  const needNote = (msg) => { setNoteErr(msg); if (noteRef.current) noteRef.current.focus(); };
  // Closing as paid records where the money came from.
  const [paying, setPaying] = useState(false);
  const [fundSource, setFundSource] = useState("");
  const [fundRef, setFundRef] = useState("");
  const total = reqTotal(r);
  const payable = reqPayable(r);
  const adjusted = reqAdjusted(r);
  // The amount can only be changed by HR & Admin while approving; once
  // approved it is locked.
  const [adjAmount, setAdjAmount] = useState(String(r.approvedAmount != null ? r.approvedAmount : total));
  const amtNum = Math.max(0, Math.round(Number(adjAmount) || 0));
  const actorName = `${me.firstName || ""} ${me.lastName || ""}`.trim() || (ctx.auth && ctx.auth.name) || "";
  const loc = r.location || {};
  const poolNames = (r.supervisorIds || []).map((id) => { const e = (ctx.store.employees || []).find((x) => x.id === id); return e ? `${e.firstName} ${e.lastName}` : id; });
  // Attachments: the list endpoint strips inline file data to stay light, so
  // fetch the full record on open to get the actual images/PDFs to view.
  const [attachments, setAttachments] = useState(r.documents || []);
  const [preview, setPreview] = useState(null); // image lightbox
  useEffect(() => {
    let alive = true;
    setAttachments(r.documents || []);
    if ((r.documents || []).some((d) => !d.dataUrl)) {
      (async () => {
        try { const full = await requisitionsApi.get(r.id); if (alive && full && Array.isArray(full.documents)) setAttachments(full.documents); }
        catch { /* keep metadata-only list */ }
      })();
    }
    return () => { alive = false; };
  }, [r.id]);
  const isImageDoc = (d) => (d.type || "").startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(d.name || "");
  // Open a non-image attachment (e.g. PDF) in a new tab via a Blob URL — reliable
  // for large files where navigating straight to a data: URL can be blocked.
  const openDoc = (d) => {
    if (!d.dataUrl) return;
    try {
      const [meta, b64] = String(d.dataUrl).split(",");
      const mime = (meta.match(/data:([^;]+)/) || [])[1] || d.type || "application/octet-stream";
      const bin = atob(b64); const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      if (safeViewType(mime) !== mime) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([u8], { type: "application/octet-stream" })); a.download = d.name || "attachment"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); return; }
      const url = URL.createObjectURL(new Blob([u8], { type: mime }));
      window.open(url, "_blank", "noopener");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch { /* never navigate to a raw data: URL */ }
  };
  const act = async (status, extra = {}) => {
    setBusy(true);
    try {
      await requisitionsApi.update(r.id, { status, note, _actor: { id: myId, name: actorName }, ...extra });
      await ctx.reload();
      onClose();
    } catch (e) {
      // On a dropped connection the change may already be saved — only the
      // reply was lost. Check before telling the person it failed, so they
      // don't press the button again on a request that has moved on.
      if (e && e.network) {
        try {
          const now = await requisitionsApi.get(r.id);
          if (now && now.status === status) { await ctx.reload().catch(() => {}); onClose(); return; }
          if (now && now.status !== r.status) {
            await ctx.reload().catch(() => {}); onClose();
            alert(`This requisition was updated by someone else in the meantime — it is now "${reqStatusLabel(now.status)}".`);
            return;
          }
        } catch { /* still no connection — fall through to the message */ }
      }
      alert("Couldn't update the requisition.\n\n" + (e && e.message ? e.message : "")); setBusy(false);
    }
  };
  const origAmount = r.originalAmount != null ? Number(r.originalAmount) : total;
  const approve = () => {
    // The approval comment is optional — except when HR & Admin change the amount.
    if (canL2 && amtNum !== total && !note.trim()) return needNote("Add a comment giving the reason for changing the amount.");
    act(canL2 ? "approved" : "pending_admin", canL2 ? { approvedAmount: amtNum } : {});
  };
  // The payment fields sit in the dialog footer, always in view beside
  // "Confirm paid"; a missing field is highlighted and focused, not a dead button.
  const fundRef0 = useRef(null), fundRef1 = useRef(null);
  const [payErr, setPayErr] = useState({});
  const markPaid = () => {
    if (!fundSource) { setPayErr({ source: "Select the source of funds for this payment." }); if (fundRef0.current) fundRef0.current.focus(); return; }
    if (fundSource === "Other" && !fundRef.trim()) { setPayErr({ ref: "Describe the source of funds." }); if (fundRef1.current) fundRef1.current.focus(); return; }
    setPayErr({});
    act("paid", { sourceOfFunds: fundSource, fundsReference: fundRef.trim() });
  };
  const reject = () => { if (!note.trim()) return needNote("Add a comment giving the reason for rejecting."); act("rejected"); };
  const diTh = { fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-2)", fontWeight: 600, padding: "8px 12px", textAlign: "left", borderBottom: "1px solid var(--border)", background: "var(--surface)" };
  const diTd = { padding: "9px 12px", borderBottom: "1px solid var(--border)", fontSize: 12.5 };
  const greenBtn = { background: "var(--success)", color: "#fff", borderColor: "var(--success)" };
  const redBtn = { background: "var(--danger)", color: "#fff", borderColor: "var(--danger)" };
  return (
    <Modal wide title={r.subject || "Requisition"} sub={`${r.id} · raised ${reqDate(r.createdAt)}`} onClose={onClose}
      footer={canAct ? (
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 10 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text)", marginBottom: 5 }}>
              {rejecting ? "Comment — reason for rejection" : canL2 && amtNum !== total ? "Comment — reason for changing the amount" : "Comment"}
              {(rejecting || (canL2 && amtNum !== total))
                ? <><span style={{ color: "var(--danger)" }}> *</span><span style={{ fontWeight: 400, color: "var(--muted)" }}> — required; visible to the initiator and every approver</span></>
                : <span style={{ fontWeight: 400, color: "var(--muted)" }}> — optional; visible to the initiator and every approver</span>}
            </div>
            <textarea ref={noteRef} value={note} rows={2} aria-label="Comment" aria-invalid={!!noteErr}
              onChange={(e) => { setNote(e.target.value); if (noteErr) setNoteErr(""); }}
              placeholder={rejecting ? "Explain why this is being rejected" : canL2 && amtNum !== total ? "Why is the amount being changed?" : "Add a comment (optional)"}
              style={{ ...controlStyle, minHeight: 48, resize: "vertical", ...(noteErr ? { border: "1px solid var(--danger)", boxShadow: "0 0 0 3px var(--danger-dim)" } : {}) }} />
            {noteErr && <div role="alert" style={{ fontSize: 12, color: "var(--danger)", marginTop: 4, fontWeight: 600 }}>{noteErr}</div>}
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
            {rejecting
              ? <><Btn onClick={() => { setRejecting(false); setNoteErr(""); }}>Back</Btn><Btn disabled={busy} onClick={reject} style={redBtn}><X size={15} />{busy ? "Saving…" : "Confirm rejection"}</Btn></>
              : <><Btn onClick={() => { setRejecting(true); setNoteErr(""); }} style={redBtn}><X size={15} />Reject</Btn><Btn disabled={busy} onClick={approve} style={greenBtn}><Check size={15} />{busy ? "Saving…" : canL2 ? (amtNum !== total ? "Approve (amount changed)" : "Approve (final)") : "Approve — send to HR & Admin"}</Btn></>}
          </div>
        </div>
      ) : (
        paying
          ? <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>Close as paid — {ugx(payable)}</div>
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "minmax(0,1fr) minmax(0,1.4fr)", gap: 12 }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 5 }}>Source of funds <span style={{ color: "var(--danger)" }}>*</span></div>
                  <select ref={fundRef0} value={fundSource} aria-label="Source of funds" aria-invalid={!!payErr.source}
                    onChange={(e) => { setFundSource(e.target.value); setPayErr({}); }}
                    style={{ ...controlStyle, ...(payErr.source ? { border: "1px solid var(--danger)", boxShadow: "0 0 0 3px var(--danger-dim)" } : {}) }}>
                    <option value="">— select source —</option>
                    {REQ_FUND_SOURCES.map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                  {payErr.source && <div role="alert" style={{ fontSize: 12, color: "var(--danger)", marginTop: 4, fontWeight: 600 }}>{payErr.source}</div>}
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 5 }}>{fundSource === "Other" ? <>Describe the source <span style={{ color: "var(--danger)" }}>*</span></> : <>Account / reference <span style={{ fontWeight: 400, color: "var(--muted)" }}>— optional</span></>}</div>
                  <input ref={fundRef1} value={fundRef} aria-label="Account or reference" aria-invalid={!!payErr.ref}
                    onChange={(e) => { setFundRef(e.target.value); setPayErr({}); }}
                    placeholder={fundSource === "Bank transfer" ? "e.g. Stanbic 9030…, ref TT12345" : fundSource === "Cheque" ? "Cheque no." : fundSource === "Mobile money" ? "Number / transaction ID" : "e.g. bank & account, cheque no., mobile money ID"}
                    style={{ ...controlStyle, ...(payErr.ref ? { border: "1px solid var(--danger)", boxShadow: "0 0 0 3px var(--danger-dim)" } : {}) }} />
                  {payErr.ref && <div role="alert" style={{ fontSize: 12, color: "var(--danger)", marginTop: 4, fontWeight: 600 }}>{payErr.ref}</div>}
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
                <Btn onClick={() => { setPaying(false); setPayErr({}); }}>Back</Btn>
                <Btn disabled={busy} variant="primary" onClick={markPaid} style={greenBtn}><Check size={15} />{busy ? "Saving…" : `Confirm paid — ${ugx(payable)}`}</Btn>
              </div>
            </div>
          : <>{canVoucher && <Btn onClick={printVoucher}><Printer size={15} />Print payment voucher</Btn>}{canSettle && <Btn disabled={busy} variant="primary" onClick={() => setPaying(true)} style={greenBtn}><Check size={15} />Mark as paid</Btn>}<Btn onClick={onClose}>Close</Btn></>
      )}>
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "minmax(0,1fr) 280px", gap: 18 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <ReqInfo label="Requester" value={<span>{r.requesterName || "—"}{r.designation ? ` · ${r.designation}` : ""}</span>} />
            <ReqInfo label="Department" value={r.department || "—"} />
            <ReqInfo label="Location" value={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>{loc.name || "—"}{loc.area ? ` · ${loc.area}` : ""}{loc.draft ? <Pill tone="warning">Draft</Pill> : loc.stationId ? <Pill tone="info">Station</Pill> : null}</span>} />
            <ReqInfo label="First approval (Finance)" value={reqIsFinanceDirect(r) ? <span style={{ color: "var(--muted)" }}>Not required — Finance request (HR &amp; Admin only)</span> : r.supervisor ? <span>{r.supervisor.name} <span style={{ color: "var(--muted)" }}>· {r.supervisor.role || (r.firstApproval === "finance" ? "Finance Officer" : "Supervisor")}</span> <Pill tone="success">Approved</Pill></span> : r.status === "pending_supervisor" ? <span style={{ color: "var(--muted)" }}>Any Finance Officer</span> : <span style={{ color: "var(--muted)" }}>—</span>} />
            <ReqInfo label="Status" value={<Pill tone={reqStatusTone(r.status)}>{reqStatusLabel(r.status)}</Pill>} />
          </div>
          {r.narrative && <div style={{ fontSize: 12.5, color: "var(--text-2)", background: "var(--surface)", borderRadius: 10, padding: "10px 12px" }}>{r.narrative}</div>}
          <Card style={{ padding: 0 }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr><th style={diTh}>Item</th><th style={{ ...diTh, textAlign: "right", width: 70 }}>Qty</th><th style={{ ...diTh, textAlign: "right", width: 120 }}>Rate</th><th style={{ ...diTh, textAlign: "right", width: 120 }}>Total</th></tr></thead>
              <tbody>
                {(r.lineItems || []).map((li, i) => (
                  <tr key={i}><td style={diTd}>{li.description}</td><td style={{ ...diTd, textAlign: "right", fontFamily: "var(--font-mono)" }}>{li.qty}</td><td style={{ ...diTd, textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmtN(li.rate)}</td><td style={{ ...diTd, textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmtN((Number(li.qty) || 0) * (Number(li.rate) || 0))}</td></tr>
                ))}
                <tr><td style={{ ...diTd, fontWeight: 700, borderBottom: "none" }}>{adjusted ? "Requested" : "Total"}</td><td style={{ ...diTd, borderBottom: "none" }}></td><td style={{ ...diTd, borderBottom: "none" }}></td><td style={{ ...diTd, textAlign: "right", fontWeight: 700, fontFamily: "var(--font-mono)", color: adjusted ? "var(--muted)" : "var(--success)", borderBottom: "none", textDecoration: adjusted ? "line-through" : "none" }}>{fmtN(total)}</td></tr>
                {adjusted && <tr><td style={{ ...diTd, fontWeight: 700, borderBottom: "none", color: "var(--brand)" }}>Approved (adjusted)</td><td style={{ ...diTd, borderBottom: "none" }}></td><td style={{ ...diTd, borderBottom: "none" }}></td><td style={{ ...diTd, textAlign: "right", fontWeight: 700, fontFamily: "var(--font-mono)", color: "var(--brand)", borderBottom: "none" }}>{fmtN(payable)}</td></tr>}
              </tbody>
            </table>
          </Card>
          {canL2 && (
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: "12px 14px", background: "var(--accent-dim)" }}>
              <div style={{ fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 600, marginBottom: 8 }}>HR &amp; Admin — approved amount</div>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap" }}>
                <Field label="Approve at amount (UGX)" hint="Requested total is pre-filled — change it before approving if needed. It is locked once approved."><Input type="number" value={adjAmount} onChange={(e) => setAdjAmount(e.target.value)} style={{ width: 170, textAlign: "right" }} /></Field>
              </div>
              {amtNum !== total && <div style={{ fontSize: 12, color: "var(--brand)", marginTop: 7, fontWeight: 600 }}>This changes the payable amount from {ugx(total)} to {ugx(amtNum)} ({amtNum < total ? "−" : "+"}{ugx(Math.abs(amtNum - total))}).</div>}
            </div>
          )}
          {adjusted && !canL2 && (
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: "10px 14px", background: "var(--accent-dim)", fontSize: 12.5, color: "var(--text-2)" }}>
              <b style={{ color: "var(--text)" }}>Amount changed by HR &amp; Admin</b> — originally requested {ugx(origAmount)}, approved <b style={{ color: "var(--brand)" }}>{ugx(payable)}</b>{r.adjustment && r.adjustment.byName ? ` by ${r.adjustment.byName}` : ""}{r.adjustment && r.adjustment.reason ? `. Reason: ${r.adjustment.reason}` : "."}
            </div>
          )}
          {attachments.length > 0 && (
            <div>
              <div style={{ fontSize: 11, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 600, marginBottom: 8, display: "inline-flex", alignItems: "center", gap: 6 }}><Paperclip size={13} />Supporting documents <span style={{ color: "var(--text-2)" }}>({attachments.length})</span></div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {attachments.map((d, i) => {
                  const img = isImageDoc(d);
                  const ready = !!d.dataUrl;
                  return (
                    <div key={i} style={{ width: 132, border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden", background: "var(--surface)" }}>
                      <button type="button" disabled={!ready} title={ready ? (img ? "View image" : "Open file") : "Loading…"} onClick={() => (img ? setPreview(d) : openDoc(d))}
                        style={{ display: "block", width: "100%", border: "none", padding: 0, cursor: ready ? "pointer" : "default", background: img ? "#000" : "var(--surface-2)" }}>
                        <div style={{ height: 88, display: "grid", placeItems: "center", position: "relative" }}>
                          {img && ready ? <img src={d.dataUrl} alt={d.name} style={{ maxWidth: "100%", maxHeight: 88, objectFit: "cover" }} /> : <FileText size={30} style={{ color: "var(--muted)" }} />}
                          {ready && <span style={{ position: "absolute", bottom: 5, right: 5, background: "rgba(0,0,0,.55)", color: "#fff", borderRadius: 6, padding: "2px 5px", display: "inline-flex" }}>{img ? <Eye size={12} /> : <Eye size={12} />}</span>}
                        </div>
                      </button>
                      <div style={{ padding: "6px 8px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                        <span style={{ fontSize: 10.5, color: "var(--text-2)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={d.name}>{d.name}</span>
                        {ready && <a href={d.dataUrl} download={d.name} title="Download" onClick={(e) => e.stopPropagation()} style={{ color: "var(--brand)", flex: "none", display: "grid", placeItems: "center" }}><Download size={14} /></a>}
                      </div>
                    </div>
                  );
                })}
              </div>
              {attachments.some((d) => !d.dataUrl) && <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 6 }}>Loading attachments…</div>}
            </div>
          )}
          {r.status === "paid" && r.payment && (r.payment.source || r.payment.byName) && (
            <ReqInfo label="Payment" value={<span>Paid <b>{ugx(r.payment.amount != null ? r.payment.amount : payable)}</b> {r.payment.at ? reqDateTime(r.payment.at) : ""}{r.payment.byName ? ` by ${r.payment.byName}${r.payment.role ? ` (${r.payment.role})` : ""}` : ""}{r.payment.source ? <> · Source of funds: <b>{r.payment.source}</b>{r.payment.reference ? ` (${r.payment.reference})` : ""}</> : ""}</span>} />
          )}
          {(r.history || []).length > 0 && (
            <div>
              <div style={{ fontSize: 11, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 600, marginBottom: 8 }}>Activity</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                {r.history.slice().reverse().map((h, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, fontSize: 12 }}>
                    <div style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--brand)", marginTop: 5, flex: "none" }} />
                    <div><span style={{ fontWeight: 600 }}>{reqActionLabel(h.action)}</span> · {h.byName}{h.role ? <span style={{ color: "var(--text-2)" }}> ({h.role})</span> : null} <span style={{ color: "var(--muted)" }}>· {reqDateTime(h.at)}</span>{h.note ? <div style={{ color: "var(--text-2)", marginTop: 1 }}>{h.note}</div> : null}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div><ReqWorkflowMap r={r} /></div>
      </div>
      {preview && createPortal(
        <div onClick={() => setPreview(null)} style={{ position: "fixed", inset: 0, zIndex: 120, background: "rgba(0,0,0,.88)", display: "grid", placeItems: "center", padding: 24 }}>
          <img src={preview.dataUrl} alt={preview.name} style={{ maxWidth: "95%", maxHeight: "86%", objectFit: "contain", borderRadius: 8 }} />
          <div style={{ position: "fixed", top: 18, right: 22, display: "flex", gap: 12, alignItems: "center" }}>
            <a href={preview.dataUrl} download={preview.name} onClick={(e) => e.stopPropagation()} style={{ color: "#fff", display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, textDecoration: "none" }}><Download size={16} />Download</a>
            <button onClick={(e) => { e.stopPropagation(); setPreview(null); }} style={{ background: "rgba(255,255,255,.16)", color: "#fff", border: "none", borderRadius: 8, padding: "6px 11px", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600 }}><X size={16} />Close</button>
          </div>
          <div style={{ position: "fixed", bottom: 20, left: 0, right: 0, textAlign: "center", color: "rgba(255,255,255,.82)", fontSize: 12.5 }}>{preview.name}</div>
        </div>,
        document.body,
      )}
    </Modal>
  );
}

function Requisitions({ ctx }) {
  const isMobile = useIsMobile();
  const me = ctx.currentEmp || {};
  const myId = me.id || (ctx.auth && ctx.auth.empId) || "";
  const role = me.roleId || (ctx.auth && ctx.auth.role) || "staff";
  const mgmt = ["admin", "hr", "finance"].includes(role);
  const hrAdmin = ["admin", "hr"].includes(role);
  const isFinance = role === "finance";
  const canApprove = isFinance || hrAdmin;
  const all = ctx.store.requisitions || [];
  const employees = ctx.store.employees || [];
  const mine = all.filter((r) => r.requesterId === myId).slice().sort(byCreatedDesc);
  // Finance: first approval (not their own requests) and payment closure of
  // approved requests. HR & Admin: the second approval.
  const queue = [
    ...(isFinance ? all.filter((r) => r.status === "pending_supervisor" && r.requesterId !== myId) : []),
    ...(hrAdmin ? all.filter((r) => r.status === "pending_admin") : []),
    ...(isFinance ? all.filter((r) => r.status === "approved") : []),
  ].sort(byCreatedDesc);
  // Fully-approved requests this person can act on — where the payment voucher
  // is printed. A supervisor sees the ones in their pool; management sees all.
  const approved = all.filter((r) => (r.status === "approved" || r.status === "paid") && (mgmt || canSuperviseReq(r, myId, employees))).slice().sort(byCreatedDesc);
  const canSeeApproved = mgmt || !!me.isSupervisor;
  const [tab, setTab] = useState("mine");
  const [openId, setOpenId] = useState(null);
  const open = openId ? all.find((r) => r.id === openId) : null;
  // Own drafts reopen in the form, to finish and submit.
  const [draftId, setDraftId] = useState(null);
  const editDraft = draftId ? all.find((r) => r.id === draftId && r.status === "draft") : null;
  const openReq = (id) => { const r = all.find((x) => x.id === id); if (r && r.status === "draft" && r.requesterId === myId) { setDraftId(id); setTab("new"); } else setOpenId(id); };
  const tabs = [
    ["mine", "My requests", mine.length],
    ["new", "New request", null],
    ...(canApprove ? [["approvals", "Approvals", queue.length]] : []),
    ...(canSeeApproved ? [["approved", "Approved / Paid", approved.length]] : []),
    ...(mgmt ? [["all", "All requisitions", all.length]] : []),
  ];
  const baseData = tab === "mine" ? mine : tab === "approvals" ? queue : tab === "approved" ? approved : tab === "all" ? all.slice().sort(byCreatedDesc) : [];
  const approvedValue = mine.filter((r) => r.status === "approved").reduce((a, r) => a + reqPayable(r), 0);

  // Filters on every review list — Approvals (supervisors and HR & Admin),
  // Approved / Paid and All requisitions: search, staff member, client brand,
  // location, stage, dates and sort order. The PDF/CSV export follows them.
  const canFilter = tab === "approvals" || (canSeeApproved && tab === "approved") || (mgmt && tab === "all");
  const [fQ, setFQ] = useState("");
  const [fStaff, setFStaff] = useState("");
  const [fBrand, setFBrand] = useState("");
  const [fLoc, setFLoc] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fFrom, setFFrom] = useState("");
  const [fTo, setFTo] = useState("");
  const [fSort, setFSort] = useState("newest");
  const clearFilters = () => { setFQ(""); setFStaff(""); setFBrand(""); setFLoc(""); setFStatus(""); setFFrom(""); setFTo(""); setFSort("newest"); };
  // Each tab has its own options (stages, staff, sites), so start each tab clean.
  useEffect(() => { clearFilters(); }, [tab]);
  const brandById = useMemo(() => { const m = new Map(); (getGeofences() || []).forEach((g) => { if (g && g.id) m.set(g.id, g.brand || ""); }); return m; }, [all.length]);
  const locName = (r) => (r.location && r.location.name) || "—";
  const reqBrand = (r) => {
    const loc = r.location || {};
    const b = (loc.stationId && brandById.get(loc.stationId)) || "";
    if (b) return b;
    const n = String(loc.name || "");
    if (!n) return "Unspecified";
    if (/global link/i.test(n)) return "Global Link Associates";
    return n.split(/[\s—-]+/)[0] || "Other";
  };
  const optionsOf = (rows, keyFn, labelFn = keyFn) => {
    const seen = new Map();
    rows.forEach((r) => { const k = keyFn(r); if (!k) return; const cur = seen.get(k); seen.set(k, { value: k, label: cur ? cur.label : labelFn(r), n: (cur ? cur.n : 0) + 1 }); });
    return [...seen.values()].sort((a, b) => a.label.localeCompare(b.label));
  };
  const empLabel = (r) => { const e = employees.find((x) => x.id === r.requesterId); return e ? `${e.firstName} ${e.lastName}` : (r.requesterName || r.requesterId); };
  const staffOptions = useMemo(() => optionsOf(baseData, (r) => r.requesterId, empLabel), [baseData, employees]);
  const brandOptions = useMemo(() => optionsOf(baseData, reqBrand), [baseData, brandById]);
  const locOptions = useMemo(() => optionsOf(baseData.filter((r) => !fBrand || reqBrand(r) === fBrand), (r) => locName(r) === "—" ? "" : locName(r)), [baseData, fBrand, brandById]);
  const statusOptions = REQ_STATUSES.map((st) => ({ value: st, label: reqStatusLabel(st), n: baseData.filter((r) => r.status === st).length })).filter((o) => o.n > 0);
  const reqDay = (r) => String(r.createdAt || "").slice(0, 10);
  const qNorm = fQ.trim().toLowerCase();
  const sorters = {
    newest: byCreatedDesc,
    oldest: (a, b) => -byCreatedDesc(a, b),
    amountDesc: (a, b) => reqTotal(b) - reqTotal(a),
    amountAsc: (a, b) => reqTotal(a) - reqTotal(b),
  };
  const tabData = !canFilter ? baseData : baseData.filter((r) =>
    (!fStaff || r.requesterId === fStaff) && (!fStatus || r.status === fStatus) &&
    (!fBrand || reqBrand(r) === fBrand) && (!fLoc || locName(r) === fLoc) &&
    (!fFrom || reqDay(r) >= fFrom) && (!fTo || reqDay(r) <= fTo) &&
    (!qNorm || [r.id, r.subject, r.requesterName, empLabel(r), locName(r), r.department, r.designation].some((x) => String(x || "").toLowerCase().includes(qNorm)))
  ).slice().sort(sorters[fSort] || byCreatedDesc);
  const filtersOn = canFilter && !!(fQ.trim() || fStaff || fBrand || fLoc || fStatus || fFrom || fTo);
  const staffEmp = fStaff ? employees.find((e) => e.id === fStaff) : null;
  const staffName = fStaff ? (staffEmp ? `${staffEmp.firstName} ${staffEmp.lastName}` : ((all.find((r) => r.requesterId === fStaff) || {}).requesterName || fStaff)) : "";
  const otherDesc = [fBrand && `Client: ${fBrand}`, fLoc && `Location: ${fLoc}`, fStatus && `Status: ${reqStatusLabel(fStatus)}`, (fFrom || fTo) && `Dates: ${fFrom ? reqDate(fFrom) : "start"} – ${fTo ? reqDate(fTo) : "today"}`, fQ.trim() && `Search: "${fQ.trim()}"`].filter(Boolean).join("   ");
  const filterDesc = [staffName && `Staff: ${staffName}`, otherDesc].filter(Boolean).join("   ");

  // Reports: export the requisitions currently in view (respecting the active tab and filters).
  const scopeLabel = staffName ? `Requisitions — ${staffName}` : ({ mine: "My requisitions", approvals: "Awaiting my approval", approved: "Approved requisitions", all: "All requisitions" }[tab] || "Requisitions");
  const reportRows = tabData;
  const fileTag = staffName ? staffName.replace(/[^\w]+/g, "-") : tab;
  const reportTotal = reportRows.reduce((a, r) => a + reqTotal(r), 0);
  // "Approved" only counts requests HR & Admin have actually approved (or paid).
  const isApprovedReq = (r) => r.status === "approved" || r.status === "paid";
  const reportApproved = reportRows.filter(isApprovedReq).reduce((a, r) => a + reqPayable(r), 0);
  const adjustedCount = reportRows.filter((r) => reqAdjusted(r)).length;
  const reportPaid = reportRows.filter((r) => r.status === "paid").reduce((a, r) => a + reqPayable(r), 0);
  const statusCounts = () => REQ_STATUSES.map((s) => ({ s, n: reportRows.filter((r) => r.status === s).length })).filter((x) => x.n > 0).map((x) => `${reqStatusLabel(x.s)}: ${x.n}`);
  // Approved column: the adjusted/payable figure, flagged with * when HR & Admin changed it.
  const apprCell = (r) => !isApprovedReq(r) ? "—" : reqAdjusted(r) ? { content: fmtN(reqPayable(r)) + " *", styles: { textColor: [160, 70, 40], fontStyle: "bold" } } : fmtN(reqPayable(r));
  const exportReqPdf = () => downloadReportPdf({
    filename: `GLA-Requisitions-${fileTag}.pdf`,
    eyebrow: "Requisitions",
    title: staffName ? "Staff Requisitions Report" : "Requisitions Report",
    subtitle: `${scopeLabel} · ${reportRows.length} request${reportRows.length === 1 ? "" : "s"} · generated ${reqDate(new Date().toISOString())}`,
    meta: [
      staffEmp ? `Staff: ${staffName}   ID: ${staffEmp.id}   ${staffEmp.jobTitle || ""}${staffEmp.department ? "   " + staffEmp.department : ""}` : "",
      otherDesc,
      `Requested: UGX ${fmtN(reportTotal)}    Approved: UGX ${fmtN(reportApproved)}    Paid: UGX ${fmtN(reportPaid)}`,
      statusCounts().join("    "),
      adjustedCount ? `* ${adjustedCount} amount${adjustedCount === 1 ? "" : "s"} adjusted by HR & Admin (marked in the Approved column)` : "",
    ].filter(Boolean),
    head: ["Ref", "Date", "Requester", "Department", "Location", "Subject", "Requested (UGX)", "Approved (UGX)", "First approval (Finance)", "HR & Admin", "Status"],
    body: reportRows.map((r) => [r.id, reqDate(r.createdAt), r.requesterName || "", r.department || "", locName(r), r.subject || "", fmtN(reqTotal(r)), apprCell(r), r.supervisor ? r.supervisor.name : reqIsFinanceDirect(r) ? "Not required" : (r.status === "pending_supervisor" ? "— pending —" : "—"), r.admin ? r.admin.name : (r.status === "pending_admin" ? "— pending —" : "—"), reqStatusLabel(r.status)])
      .concat([[{ content: "TOTAL", colSpan: 6, styles: { halign: "right", fontStyle: "bold" } }, { content: fmtN(reportTotal), styles: { fontStyle: "bold" } }, { content: fmtN(reportApproved), styles: { fontStyle: "bold" } }, "", "", ""]]),
    orientation: "landscape",
    signatories: SIGNATORIES,
  });
  const exportReqCsv = () => {
    const header = ["Ref", "Date", "Requester", "Designation", "Department", "Location", "Subject", "Requested (UGX)", "Approved (UGX)", "Adjusted", "First approval (Finance)", "HR & Admin", "Status"];
    const esc = (x) => `"${String(x ?? "").replace(/"/g, '""')}"`;
    const lines = [header.map(esc).join(",")].concat(reportRows.map((r) => [r.id, reqDate(r.createdAt), r.requesterName, r.designation, r.department, locName(r), r.subject, reqTotal(r), isApprovedReq(r) ? reqPayable(r) : "", reqAdjusted(r) ? "YES" : "", r.supervisor ? r.supervisor.name : reqIsFinanceDirect(r) ? "Not required (Finance request)" : "", r.admin ? r.admin.name : "", reqStatusLabel(r.status)].map(esc).join(",")));
    lines.push(["", "", "", "", "", "", "TOTAL", reportTotal, reportApproved, "", "", "", ""].map(esc).join(","));
    if (filtersOn) lines.unshift(esc(`${scopeLabel} — ${filterDesc}`), "");
    downloadFile(`gla-requisitions-${fileTag}.csv`, lines.join("\n"));
  };
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 16, marginBottom: 18 }}>
        <StatCard Icon={Receipt} label="My requests" value={mine.length} meta={`${mine.filter((r) => r.status === "approved").length} approved`} tone="brand" />
        <StatCard Icon={Clock} label="In progress" value={mine.filter((r) => r.status === "pending_supervisor" || r.status === "pending_admin").length} meta="awaiting approval" tone="warning" />
        {canApprove && <StatCard Icon={ClipboardCheck} label="Awaiting my action" value={queue.length} meta={isFinance ? "first approval & payment" : "HR & Admin approval"} tone="accent" />}
        <StatCard Icon={Coins} label="Approved value" value={ugxShort(approvedValue)} meta="your approved requests" tone="success" />
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16, alignItems: "center" }}>
        {tabs.map(([id, label, count]) => (
          <button key={id} onClick={() => { if (id === "new") setDraftId(null); setTab(id); }} style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "8px 14px", borderRadius: 999, border: "1px solid " + (tab === id ? "var(--brand)" : "var(--border)"), background: tab === id ? "var(--accent-dim)" : "var(--bg-elevated)", color: "var(--text)", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
            {label}{count != null && count > 0 && <span style={{ fontSize: 11, fontWeight: 700, background: id === "approvals" ? "var(--accent)" : "var(--surface-2)", color: id === "approvals" ? "#fff" : "var(--text-2)", borderRadius: 999, padding: "1px 7px" }}>{count}</span>}
          </button>
        ))}
        {tab !== "new" && reportRows.length > 0 && (
          <>
            <div style={{ flex: 1 }} />
            <Btn size="sm" onClick={exportReqPdf} title={staffName ? `Download ${staffName}'s requisitions report (PDF)` : "Download this list as a branded PDF report"}><FileText size={14} />{staffName ? "Staff report (PDF)" : "PDF report"}</Btn>
            <Btn size="sm" onClick={exportReqCsv} title="Export this list to CSV"><Download size={14} />CSV</Btn>
          </>
        )}
      </div>
      {canFilter && (
        <Card style={{ padding: "10px 12px", marginBottom: 14 }}>
          {(() => {
            // One compact row on desktop: every control shares the width; the
            // count and total sit in the last cell. Wraps on phones.
            const fc = { padding: "6px 8px", fontSize: 12.5, minWidth: 0, width: "100%", height: 32, boxSizing: "border-box" };
            const lbl = (t, el) => <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}><label style={{ ...labelStyle, fontSize: 11, whiteSpace: "nowrap" }}>{t}</label>{el}</div>;
            const showStage = statusOptions.length > 1;
            const cols = ["minmax(0,1.35fr)", "minmax(0,1.15fr)", "minmax(0,1fr)", "minmax(0,1.3fr)", ...(showStage ? ["minmax(0,1.1fr)"] : []), "minmax(116px,.9fr)", "minmax(116px,.9fr)", "minmax(92px,.8fr)", "auto"].join(" ");
            return (
              <div style={isMobile ? { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 } : { display: "grid", gridTemplateColumns: cols, gap: 8, alignItems: "end" }}>
                {lbl("Search", <div style={{ position: "relative" }}><Search size={13} style={{ position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} /><Input value={fQ} onChange={(e) => setFQ(e.target.value)} placeholder="Ref, subject, name…" style={{ ...fc, paddingLeft: 26 }} /></div>)}
                {lbl("Staff member", <Select value={fStaff} onChange={(e) => setFStaff(e.target.value)} style={fc} options={[{ value: "", label: `All (${staffOptions.length})` }, ...staffOptions.map((o) => ({ value: o.value, label: `${o.label} (${o.n})` }))]} />)}
                {lbl("Client", <Select value={fBrand} onChange={(e) => { setFBrand(e.target.value); setFLoc(""); }} style={fc} options={[{ value: "", label: "All" }, ...brandOptions.map((o) => ({ value: o.value, label: `${o.label} (${o.n})` }))]} />)}
                {lbl("Location", <Select value={fLoc} onChange={(e) => setFLoc(e.target.value)} style={fc} options={[{ value: "", label: `All (${locOptions.length})` }, ...locOptions.map((o) => ({ value: o.value, label: `${o.label} (${o.n})` }))]} />)}
                {showStage && lbl(tab === "approvals" ? "Stage" : "Status", <Select value={fStatus} onChange={(e) => setFStatus(e.target.value)} style={fc} options={[{ value: "", label: "All" }, ...statusOptions.map((o) => ({ value: o.value, label: `${o.label} (${o.n})` }))]} />)}
                {lbl("From", <Input type="date" value={fFrom} max={fTo || undefined} onChange={(e) => setFFrom(e.target.value)} style={fc} />)}
                {lbl("To", <Input type="date" value={fTo} min={fFrom || undefined} onChange={(e) => setFTo(e.target.value)} style={fc} />)}
                {lbl("Sort by", <Select value={fSort} onChange={(e) => setFSort(e.target.value)} style={fc} options={[{ value: "newest", label: "Newest" }, { value: "oldest", label: "Oldest" }, { value: "amountDesc", label: "Amount ↓" }, { value: "amountAsc", label: "Amount ↑" }]} />)}
                <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "flex-end", gridColumn: isMobile ? "1 / -1" : "auto", paddingBottom: 2 }}>
                  {(filtersOn || fSort !== "newest") && <Btn size="sm" onClick={clearFilters} title="Clear filters"><X size={13} />Clear</Btn>}
                  <div style={{ fontSize: 11.5, color: "var(--muted)", textAlign: "right", lineHeight: 1.35, whiteSpace: "nowrap" }}>{tabData.length} of {baseData.length}<br /><span className="mono" style={{ color: "var(--text-2)" }}>UGX {fmtN(reportTotal)}</span></div>
                </div>
              </div>
            );
          })()}
          {staffName && (
            <div style={{ display: "flex", gap: 18, flexWrap: "wrap", marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)", fontSize: 12.5, color: "var(--text-2)" }}>
              <span><b style={{ color: "var(--text)" }}>{staffName}</b>{staffEmp && staffEmp.jobTitle ? ` · ${staffEmp.jobTitle}` : ""}</span>
              <span>Requests <b style={{ color: "var(--text)" }}>{tabData.length}</b></span>
              <span>Requested <b style={{ color: "var(--text)" }} className="mono">UGX {fmtN(reportTotal)}</b></span>
              <span>Approved <b style={{ color: "var(--success)" }} className="mono">UGX {fmtN(reportApproved)}</b></span>
              <span>Paid <b style={{ color: "var(--text)" }} className="mono">UGX {fmtN(reportPaid)}</b></span>
              <span>Pending <b style={{ color: "var(--warning)" }}>{tabData.filter((r) => r.status === "pending_supervisor" || r.status === "pending_admin").length}</b></span>
            </div>
          )}
        </Card>
      )}
      {tab === "mine" && (() => {
        const withNews = mine.filter((r) => reqUnseenNotices(r).length);
        if (!withNews.length) return null;
        const markRead = async () => {
          try { await Promise.all(withNews.map((r) => requisitionsApi.update(r.id, { status: "ack_notices" }))); await ctx.reload(); }
          catch (e) { alert("Couldn't update.\n\n" + (e && e.message ? e.message : "")); }
        };
        return (
          <Card style={{ padding: "12px 16px", marginBottom: 14, borderColor: "var(--accent)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <Bell size={15} style={{ color: "var(--accent)" }} /><b style={{ fontSize: 13.5 }}>Updates on your requisitions</b>
              <div style={{ flex: 1 }} /><Btn size="sm" onClick={markRead}><Check size={13} />Mark as read</Btn>
            </div>
            {withNews.flatMap((r) => reqUnseenNotices(r).map((n, k) => (
              <div key={r.id + k} onClick={() => setOpenId(r.id)} style={{ display: "flex", gap: 10, padding: "7px 0", borderTop: "1px solid var(--border)", fontSize: 12.5, cursor: "pointer" }}>
                <Pill tone={n.type === "rejected" ? "danger" : n.type === "paid" ? "success" : "warning"}>{n.type === "rejected" ? "Rejected" : n.type === "paid" ? "Paid" : "Amount changed"}</Pill>
                <div style={{ flex: 1, minWidth: 0 }}><b className="mono" style={{ fontSize: 11.5 }}>{r.id}</b> · {r.subject || "—"}<div style={{ color: "var(--text-2)" }}>{n.text}</div></div>
                <span style={{ color: "var(--muted)", whiteSpace: "nowrap" }}>{reqDateTime(n.at)}</span>
              </div>
            )))}
          </Card>
        );
      })()}
      {tab === "new"
        ? <ReqForm key={editDraft ? editDraft.id : "new"} ctx={ctx} draft={editDraft} onDone={() => { setDraftId(null); setTab("mine"); }} />
        : <ReqTable rows={tabData} showRequester={tab !== "mine"} onOpen={openReq} actionable={tab === "approvals" ? (r) => r.status === "pending_admin" || r.status === "pending_supervisor" || (isFinance && r.status === "approved") : undefined} onDelete={hrAdmin ? (r) => ctx.setModal(() => (cc) => <ConfirmDelete ctx={cc} api={requisitionsApi} id={r.id} label={`${r.id} — ${r.subject || "requisition"}`} />) : undefined} emptyLabel={filtersOn ? "No requisitions match these filters." : tab === "approvals" ? "Nothing is waiting for your approval right now." : tab === "approved" ? "No approved requisitions yet — a payment voucher appears here once HR & Admin give final approval." : tab === "all" ? (filtersOn ? "No requisitions match these filters." : "No requisitions have been raised yet.") : "You haven't raised any requisitions yet. Use “New request” to create one."} />}
      {open && <ReqDetail ctx={ctx} r={open} onClose={() => setOpenId(null)} />}
    </>
  );
}

function StaffPortal({ ctx }) {
  const emp = ctx.currentEmp;
  const [sv, setSv] = useState("myportal");
  const [title, sub] = STAFF_META[sv];
  const isMobile = useIsMobile();
  const [menuOpen, setMenuOpen] = useState(false);
  const go = (v) => { setSv(v); setMenuOpen(false); };
  if (!emp) return null;
  const sidebar = <StaffSidebar emp={emp} sv={sv} setSv={isMobile ? go : setSv} onSignOut={ctx.signOut} />;
  return (
    <div className="gla-fullh" style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "252px 1fr" }}>
      {isMobile ? <MobileDrawer open={menuOpen} onClose={() => setMenuOpen(false)}>{sidebar}</MobileDrawer> : sidebar}
      <div style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
        <header style={{ position: "sticky", top: 0, zIndex: 20, background: "color-mix(in srgb, var(--bg) 85%, transparent)", backdropFilter: "blur(10px)", borderBottom: "1px solid var(--border)", padding: isMobile ? "12px 14px" : "16px 28px", display: "flex", alignItems: "center", gap: 12 }}>
          {isMobile && <MenuButton onClick={() => setMenuOpen(true)} />}
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: isMobile ? 17 : 20, fontWeight: 700, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</h1>
            {!isMobile && <div style={{ color: "var(--text-2)", fontSize: 12.5, marginTop: 2 }}>{sub}</div>}
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Avatar emp={emp} size={32} />
            {!isMobile && <div style={{ lineHeight: 1.15 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text)" }}>{emp.firstName} {emp.lastName}</div>
              <div style={{ fontSize: 11, color: "var(--muted)" }}>Staff</div>
            </div>}
            <Btn variant="ghost" size="sm" onClick={ctx.signOut} title="Sign out"><LogOut size={16} /></Btn>
          </div>
        </header>
        <div className="gla-fade" key={sv} style={{ padding: isMobile ? "16px 14px 48px" : "24px 28px 56px" }}>
          <ErrorBoundary key={sv}>
          {sv === "myportal" && <MyPortal ctx={ctx} setSv={setSv} />}
          {sv === "myprofile" && <MyProfileEdit ctx={ctx} />}
          {sv === "clockin" && <MyClockIn ctx={ctx} />}
          {sv === "myleave" && <MyLeave ctx={ctx} />}
          {sv === "mypayslip" && <MyPayslip ctx={ctx} />}
          {sv === "myadvance" && <MyAdvance ctx={ctx} />}
          {sv === "requisitions" && <Requisitions ctx={ctx} />}
          {sv === "myfile" && <StaffFile ctx={ctx} id={emp.id} onBack={() => setSv("myportal")} backLabel="My Portal" />}
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}

function StaffSidebar({ emp, sv, setSv, onSignOut }) {
  return (
    <aside style={{ background: "var(--sidebar-bg)", borderRight: "1px solid var(--sidebar-border)", display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "100vh" }}>
      <div style={{ padding: "20px 20px 16px", display: "flex", gap: 12, alignItems: "center", borderBottom: "1px solid var(--sidebar-border)" }}>
        <img src={GLA_MARK} alt="Global Link Associates" style={{ width: 40, height: 40, borderRadius: 10, flex: "none", objectFit: "cover", background: "#fff", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.12)" }} />
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, color: "#fff", lineHeight: 1.15 }}>
          Global Link<br />Associates
          <div style={{ fontFamily: "var(--font-mono)", fontWeight: 400, fontSize: 10, letterSpacing: ".12em", color: "var(--sidebar-muted)", textTransform: "uppercase", marginTop: 4 }}>Staff Portal</div>
        </div>
      </div>
      <nav className="gla-side-nav" style={{ padding: 12, display: "flex", flexDirection: "column", gap: 2, flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--sidebar-muted)", padding: "14px 12px 6px" }}>Self-service</div>
        {STAFF_NAV.map(([id, label, Icon]) => {
          const active = sv === id;
          return (
            <button key={id} onClick={() => setSv(id)}
              style={{ display: "flex", alignItems: "center", gap: 11, padding: "9px 12px", borderRadius: 9, border: "none", width: "100%", textAlign: "left", fontWeight: 500, fontSize: 13.5, color: active ? "var(--sidebar-active-fg)" : "var(--sidebar-fg)", background: active ? "var(--sidebar-active-bg)" : "transparent" }}
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = "rgba(255,255,255,.05)"; }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "transparent"; }}>
              <Icon size={18} style={{ opacity: 0.9, color: active ? "var(--accent)" : "inherit" }} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
      <div style={{ padding: 14, borderTop: "1px solid var(--sidebar-border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <Avatar emp={emp} size={30} />
          <div style={{ lineHeight: 1.15, minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{emp.firstName} {emp.lastName}</div>
            <div style={{ fontSize: 10.5, color: "var(--sidebar-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{emp.jobTitle}</div>
          </div>
        </div>
        <button onClick={onSignOut} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", padding: "8px", borderRadius: 8, border: "1px solid var(--sidebar-border)", background: "transparent", color: "var(--sidebar-fg)", fontWeight: 600, fontSize: 12.5 }}><LogOut size={15} />Sign out</button>
      </div>
    </aside>
  );
}

function TodayStatus({ rec }) {
  if (!rec) return <Pill tone="muted">Not clocked in</Pill>;
  if (rec.lat == null) return <Pill tone="info">Clocked in {rec.clockIn}</Pill>;
  const s = geoVerdictOf(rec);
  if (s === "in") return <Pill tone="success">Clocked in {rec.clockIn} · within {rec.geoSite}</Pill>;
  if (s === "near") return <Pill tone="warning">Clocked in {rec.clockIn} · {rec.geoSite} (weak GPS ±{Math.round(rec.accuracy || 0)} m)</Pill>;
  return <Pill tone="danger">Clocked in {rec.clockIn} · outside fence</Pill>;
}

// A staff member's own key attendance statistics for the current month, shown
// above the clock-in widget so everyone can see how their month is going.
function MyAttendanceStats({ ctx }) {
  const emp = ctx.currentEmp;
  if (!emp) return null;
  const monthStart = TODAY.slice(0, 7) + "-01";
  const [y, m] = TODAY.slice(0, 7).split("-").map(Number);
  const monthName = new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const weekdays = workdaysBetween(monthStart, TODAY);   // Mon–Sat
  const recs = (ctx.store.attendance || []).filter((a) => a.empId === emp.id && a.date >= monthStart && a.date <= TODAY);
  const leaveFor = (dt) => (ctx.store.leave || []).find((l) => l.empId === emp.id && l.status === "Approved" && dt >= l.startDate && dt <= l.endDate);
  const R = analyseAttendance({ recs, days: weekdays, leaveFor, employmentDate: emp.employmentDate || "" });
  const present = R.days.filter((d) => d.ins.length);
  const late = R.days.filter((d) => d.status === "Late");
  const expected = R.expected, rate = R.rate, punct = R.punct;
  const avgIn = R.avgInMin == null ? "—" : minutesToTime(R.avgInMin);
  const ot = recs.reduce((t, a) => t + (Number(a.overtime) || 0), 0);
  let streak = 0, best = 0;
  R.days.forEach((d) => { if (d.attended) { streak++; best = Math.max(best, streak); } else if (d.status !== "Leave") streak = 0; });
  const openFull = () => ctx.setModal(() => (cc) => <StaffAttendanceAnalysis ctx={cc} emp={emp} start={monthStart} end={TODAY} weekdays={weekdays} periodLabel={monthName} onClose={() => cc.setModal(null)} />);

  return (
    <Card style={{ marginBottom: 16, overflow: "hidden" }}>
      <CardHead title={`My attendance · ${monthName}`} right={<Btn size="sm" onClick={openFull}><BarChart3 size={13} />Full report</Btn>} />
      <div style={{ padding: "14px 16px", display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(148px, 1fr))" }}>
        <StatCard Icon={Check} label="Days worked" value={present.length} meta={`of ${expected} working days`} tone="success" />
        <StatCard Icon={Clock} label="Avg report time" value={avgIn} meta={`late after ${minutesToTime(LATE_THRESHOLD_MIN)}`} tone="brand" />
        <StatCard Icon={Timer} label="Punctuality" value={punct + "%"} meta={`${late.length} late ${late.length === 1 ? "day" : "days"}`} tone={punct >= 85 ? "success" : "warning"} />
        <StatCard Icon={TrendingUp} label="Overtime" value={ot.toFixed(1) + " h"} meta={`best streak ${best} day${best === 1 ? "" : "s"}`} tone="accent" />
        <StatCard Icon={CalendarCheck} label="Attendance" value={rate + "%"} meta={`${R.attended} on time, in fence`} tone={rate >= 90 ? "success" : rate >= 75 ? "warning" : "danger"} />
      </div>
    </Card>
  );
}

function MyPortal({ ctx, setSv }) {
  const emp = ctx.currentEmp;
  const today = ctx.store.attendance.find((a) => a.empId === emp.id && a.date === TODAY);
  const annual = deriveLeaveBalance(emp, "Annual");
  const sick = deriveLeaveBalance(emp, "Sick");
  const myLeave = ctx.store.leave.filter((l) => l.empId === emp.id);
  const pending = myLeave.filter((l) => l.status === "Pending").length;
  const myAtt = ctx.store.attendance.filter((a) => a.empId === emp.id);
  const recentAtt = [...myAtt].sort(byDateDesc).slice(0, 5);
  const action = (Icon, label, onClick, variant) => <Btn variant={variant} onClick={onClick} style={{ justifyContent: "flex-start" }}><Icon size={16} />{label}</Btn>;
  return (
    <>
      <Announcements ctx={ctx} audience="staff" />
      <ActionCenter ctx={ctx} navigate={(m) => setSv(m)} modules={["requisitions"]} title="Awaiting your approval" />
      {emp.profileStatus === "pending" && <Card style={{ padding: "12px 16px", marginBottom: 14, background: "var(--info-dim)", border: "1px solid var(--border)", display: "flex", gap: 10, alignItems: "center" }}><Timer size={16} style={{ color: "var(--accent)" }} /><div style={{ fontSize: 12.5, color: "var(--text)" }}>You have unsaved profile changes from earlier. Open <b>Update My Details</b> and press <b>Save changes</b> to apply them.</div></Card>}
      <Card style={{ padding: "20px 22px", marginBottom: 16, display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <Avatar emp={emp} size={52} />
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20 }}>Good day, {emp.firstName}</div>
          <div style={{ color: "var(--text-2)", fontSize: 13, marginTop: 2 }}>{emp.jobTitle} · {emp.department} · {fmtDate(TODAY)}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <TodayStatus rec={today} />
        </div>
      </Card>

      {/* A staff member's own attendance statistics, directly above clock-in. */}
      <MyAttendanceStats ctx={ctx} />

      {/* Prominent clock-in — the first and primary action on the staff landing page. */}
      <Card style={{ padding: 0, overflow: "hidden", marginBottom: 16, border: `1.5px solid ${today ? "var(--success)" : "var(--brand)"}` }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16, padding: "20px 22px", background: today ? "rgba(18,137,78,.06)" : "rgba(138,86,64,.07)" }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, flex: "none", display: "grid", placeItems: "center", background: today ? "rgba(18,137,78,.14)" : "rgba(138,86,64,.14)", color: today ? "var(--success)" : "var(--brand)" }}><LocateFixed size={26} /></div>
          <div style={{ minWidth: 200, flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: 17, color: "var(--text)" }}>{today ? "You're clocked in today" : "Clock in for today"}</div>
            <div style={{ color: "var(--text-2)", fontSize: 12.5, marginTop: 3 }}>{today ? `Recorded at ${today.clockIn || "—"}${today.site ? ` · ${today.site}` : ""}` : "Tap below — your GPS location is checked against the nearest site geofence."}</div>
          </div>
          <Btn variant="primary" onClick={() => ctx.setModal(() => (cc) => <ClockInModal ctx={cc} empId={emp.id} />)} style={{ padding: "13px 24px", fontSize: 15, fontWeight: 700, flex: "0 0 auto" }}><LocateFixed size={18} />{today ? "Clock in again" : "Clock in now"}</Btn>
        </div>
      </Card>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={CalendarDays} label="Annual leave left" value={`${annual.remaining} / ${annual.entitlement}`} meta="working days" tone="success" />
        <StatCard Icon={CalendarCheck} label="Sick leave left" value={`${sick.remaining} / ${sick.entitlement}`} meta="working days" tone="brand" />
        <StatCard Icon={Timer} label="Pending requests" value={pending} meta="awaiting HR decision" tone="accent" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 16 }} className="rep-cols">
        <Card>
          <CardHead title="Quick actions" />
          <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 10 }}>
            {action(LocateFixed, "Clock in with location", () => ctx.setModal(() => (cc) => <ClockInModal ctx={cc} empId={emp.id} />), "primary")}
            {action(CalendarDays, "Apply for leave", () => ctx.setModal(() => (cc) => <LeaveForm ctx={cc} lockEmpId={emp.id} />))}
            {action(Wallet, "View my payslip", () => setSv("mypayslip"))}
            {action(Banknote, "Request salary advance", () => setSv("myadvance"))}
            {action(IdCard, "View my staff file", () => setSv("myfile"))}
            {action(Contact, "Update my details", () => setSv("myprofile"))}
          </div>
        </Card>
        <Card>
          <CardHead title="My recent attendance" right={<Btn size="sm" onClick={() => setSv("clockin")}>View all</Btn>} />
          <DataTable
            columns={[
              { label: "Date", render: (a) => fmtDate(a.date) },
              { label: "In", render: (a) => a.clockIn || "—" },
              { label: "Out", render: (a) => a.clockOut || "—" },
              { label: "Site", render: (a) => a.site },
              { label: "Geo", render: (a) => <GeoPill a={a} short /> },
            ]}
            rows={recentAtt}
            empty="No attendance yet."
          />
        </Card>
      </div>
    </>
  );
}

function MyClockIn({ ctx }) {
  const emp = ctx.currentEmp;
  const today = ctx.store.attendance.find((a) => a.empId === emp.id && a.date === TODAY);
  const mine = ctx.store.attendance.filter((a) => a.empId === emp.id).sort(byDateDesc).slice(0, 12);
  return (
    <>
      <MyAttendanceStats ctx={ctx} />
      <Card style={{ padding: 0, overflow: "hidden", marginBottom: 16 }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16, padding: "18px 20px" }}>
          <div style={{ width: 46, height: 46, borderRadius: 12, flex: "none", display: "grid", placeItems: "center", background: "rgba(138,86,64,.12)", color: "var(--brand)" }}><Smartphone size={22} /></div>
          <div style={{ minWidth: 220, flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Clock in with your location</div>
            <div style={{ color: "var(--text-2)", fontSize: 12.5, marginTop: 2 }}>Your GPS point is checked against the nearest site geofence.</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <TodayStatus rec={today} />
            <Btn variant="primary" onClick={() => ctx.setModal(() => (cc) => <ClockInModal ctx={cc} empId={emp.id} />)}><LocateFixed size={16} />{today ? "Clock in again" : "Capture location & clock in"}</Btn>
          </div>
        </div>
      </Card>
      <Card>
        <CardHead title="My clock-in history" />
        <DataTable
          columns={[
            { label: "Date", render: (a) => fmtDate(a.date) },
            { label: "In", render: (a) => a.clockIn || "—" },
            { label: "Out", render: (a) => a.clockOut || "—" },
            { label: "Site", render: (a) => a.site },
            { label: "GPS location", render: (a) => a.lat != null ? <span className="mono" style={{ fontSize: 12 }}>{a.lat.toFixed(6)}, {a.lng.toFixed(6)}</span> : <span style={{ color: "var(--muted)" }}>—</span> },
            { label: "Geo-fence", render: (a) => <GeoPill a={a} /> },
            { label: "Status", render: (a) => <Pill tone={attTone[a.status]}>{a.status}</Pill> },
          ]}
          rows={mine}
          empty="You have no clock-ins yet."
        />
      </Card>
    </>
  );
}

function MyLeave({ ctx }) {
  const emp = ctx.currentEmp;
  const annual = deriveLeaveBalance(emp, "Annual");
  const sick = deriveLeaveBalance(emp, "Sick");
  const mine = [...ctx.store.leave.filter((l) => l.empId === emp.id)].sort((a, b) => (b.requestedAt || "").localeCompare(a.requestedAt || ""));
  const dueBack = mine.filter((l) => l.status === "Approved" && !l.returnedAt && !LEAVE_TYPES[l.type]?.duty && l.endDate <= TODAY);
  const reportBack = async (l) => { await leaveApi.update(l.id, { returnedAt: TODAY }); await ctx.reload(); };
  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={CalendarDays} label="Annual leave" value={`${annual.remaining} left`} meta={`of ${annual.entitlement} · ${annual.used} used`} tone="success" />
        <StatCard Icon={CalendarCheck} label="Sick leave" value={`${sick.remaining} left`} meta={`of ${sick.entitlement} · ${sick.used} used`} tone="brand" />
        <StatCard Icon={Timer} label="Requests" value={mine.length} meta={`${mine.filter((l) => l.status === "Pending").length} pending`} tone="accent" />
      </div>
      {dueBack.length > 0 && (
        <Banner Icon={CalendarCheck}>Welcome back! You have {dueBack.length} completed leave{dueBack.length > 1 ? "s" : ""} to confirm.{" "}
          {dueBack.map((l) => <Btn key={l.id} size="sm" variant="success" onClick={() => reportBack(l)} style={{ marginLeft: 6 }}><CalendarCheck size={13} />Report back from {l.type}</Btn>)}
        </Banner>
      )}
      <Toolbar>
        <div style={{ flex: 1 }} />
        <Btn variant="primary" onClick={() => ctx.setModal(() => (cc) => <LeaveForm ctx={cc} lockEmpId={emp.id} />)}><Plus size={16} />Apply for leave</Btn>
      </Toolbar>
      <Card>
        <CardHead title="My leave requests" />
        <DataTable
          columns={[
            { label: "Type", render: (l) => <TypeTag type={l.type} /> },
            { label: "Period", render: (l) => `${fmtDate(l.startDate)} → ${fmtDate(l.endDate)}` },
            { label: "Days", num: true, render: (l) => l.days },
            { label: "Status", render: (l) => { const b = leaveBackStatus(l); return <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}><Pill tone={leaveTone[l.status]}>{l.status}</Pill>{b && b.key !== "scheduled" && <Pill tone={b.tone}>{b.label}</Pill>}</div>; } },
            { label: "Reason", render: (l) => <div><span style={{ color: "var(--text-2)" }}>{l.reason || "—"}</span>{l.decisionNote ? <div style={{ fontSize: 12, color: "var(--text-2)", marginTop: 4 }}><b style={{ color: "var(--text)" }}>HR comment:</b> {l.decisionNote}</div> : null}</div> },
            { label: "", render: (l) => (l.status === "Approved" && !l.returnedAt && !LEAVE_TYPES[l.type]?.duty && l.endDate <= TODAY)
              ? <div style={{ display: "flex", justifyContent: "flex-end" }}><Btn size="sm" variant="success" onClick={() => reportBack(l)}><CalendarCheck size={13} />Report back</Btn></div>
              : (l.decidedBy ? <span style={{ fontSize: 12, color: "var(--muted)" }}>{l.decidedBy} · {fmtDate(l.decidedAt)}</span> : "—") },
          ]}
          rows={mine}
          empty="You have no leave requests. Use “Apply for leave”."
        />
      </Card>
    </>
  );
}

function MyPayslip({ ctx }) {
  const emp = ctx.currentEmp;
  const runs = ctx.store.payrollRuns || [];
  // Payslips issued to this employee = rows inside processed monthly runs.
  const issued = runs
    .map((run) => ({ run, row: (run.rows || []).find((r) => r.empId === emp.id) }))
    .filter((x) => x.row)
    .sort((a, b) => (a.run.month < b.run.month ? 1 : -1));
  const [month, setMonth] = useState(issued[0] ? issued[0].run.month : "");
  const sel = issued.find((x) => x.run.month === month) || issued[0];
  const currentIssued = issued.some((x) => x.run.month === CURRENT_MONTH);

  const Row = ({ label, amount, deduct, add, total }) => (
    <div style={{ display: "flex", justifyContent: "space-between", padding: total ? "13px 16px" : "10px 16px", borderBottom: "1px solid var(--border)", fontSize: 13.5, background: total ? "var(--ink)" : "transparent", fontWeight: total ? 700 : 400 }}>
      <span style={{ color: total ? "rgba(255,255,255,.85)" : "var(--text-2)" }}>{label}</span>
      <span className="mono" style={{ color: total ? "#34d399" : deduct ? "var(--danger)" : add ? "var(--success)" : "var(--text)", fontSize: total ? 15 : 13.5 }}>{amount}</span>
    </div>
  );

  if (!issued.length) {
    return (
      <Card style={{ maxWidth: 620 }}>
        <div style={{ padding: "44px 24px", textAlign: "center" }}>
          <div style={{ width: 54, height: 54, borderRadius: 14, margin: "0 auto 14px", display: "grid", placeItems: "center", background: "var(--surface-2)", color: "var(--muted)" }}><Wallet size={26} /></div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>No payslips issued yet</div>
          <div style={{ color: "var(--text-2)", fontSize: 13, marginTop: 6, maxWidth: 360, marginInline: "auto" }}>Your payslip will appear here automatically once HR processes the monthly payroll. Nothing to do for now.</div>
        </div>
      </Card>
    );
  }

  const r = sel.row, run = sel.run, cols = run.columns || [];
  const paid = run.status === "Paid";
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: "var(--text-2)" }}>Payslip month</span>
        <Select value={sel.run.month} onChange={(e) => setMonth(e.target.value)} options={issued.map((x) => ({ value: x.run.month, label: monthLabel(x.run.month) }))} style={{ width: "auto" }} />
        <Pill tone={paid ? "success" : "info"}>{paid ? "Paid · " + fmtDate(run.paidAt) : "Processed · " + fmtDate(run.processedAt)}</Pill>
      </div>
      {!currentIssued && (
        <Banner Icon={AlertTriangle}>Your {monthLabel(CURRENT_MONTH)} payslip isn't out yet — it will appear here once HR processes this month's payroll. Below is your most recent issued payslip.</Banner>
      )}
      <Card style={{ maxWidth: 620 }}>
        <div style={{ padding: "20px 22px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16 }}>Global Link Associates Ltd</div>
            <div style={{ color: "var(--muted)", fontSize: 12 }}>Payslip · {monthLabel(run.month)}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontWeight: 700 }}>{fullName(emp)}</div>
            <div style={{ color: "var(--muted)", fontSize: 12 }}>{emp.id} · {emp.jobTitle}</div>
          </div>
        </div>
        <div style={{ padding: 20 }}>
          <div style={{ border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
            <Row label="Basic gross salary" amount={ugx(r.gross)} />
            <Row label="PAYE (URA)" amount={"− " + ugx(r.paye)} deduct />
            <Row label="NSSF employee (5%)" amount={"− " + ugx(r.nssf5)} deduct />
            {r.advance > 0 && <Row label="Advance / other deductions" amount={"− " + ugx(r.advance)} deduct />}
            {cols.filter((c) => c.kind !== "text").map((c) => {
              const v = Number((r.custom || {})[c.id]) || 0;
              if (!v) return null;
              const isDed = c.kind === "deduction";
              return <Row key={c.id} label={c.label} amount={(isDed ? "− " : "+ ") + ugx(v)} deduct={isDed} add={!isDed} />;
            })}
            <Row label="Net pay" amount={ugx(r.net)} total />
          </div>
          <div style={{ marginTop: 12, fontSize: 12, color: "var(--muted)" }}>Employer NSSF (10%): {ugx(r.contribution)} · Total cost to company: {ugx(r.gross + r.contribution)}</div>
          <div style={{ marginTop: 6, fontSize: 12, color: "var(--muted)" }}>Issued by {run.processedBy || "HR"} · {fmtDate(run.processedAt)}{paid ? ` · Paid ${fmtDate(run.paidAt)}` : ""}</div>
          <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
            <Btn variant="primary" onClick={() => window.print()}><Printer size={15} />Print payslip</Btn>
          </div>
        </div>
      </Card>
    </>
  );
}

/* ============================ Salary advances =========================== */
const advanceTone = { Approved: "success", Pending: "warning", Rejected: "danger" };

function ProgressBar({ pct, tone = "var(--success)", height = 7 }) {
  const p = Math.max(0, Math.min(100, Math.round(pct)));
  return (
    <div style={{ height, borderRadius: height, background: "var(--surface-2)", overflow: "hidden", minWidth: 90 }}>
      <div style={{ width: p + "%", height: "100%", background: tone, borderRadius: height, transition: "width .2s" }} />
    </div>
  );
}

// Recovery status pill for an approved advance (ties to processed payroll).
function advanceStatusPill(a, prog) {
  if (a.status === "Pending") return <Pill tone="warning">Pending</Pill>;
  if (a.status === "Rejected") return <Pill tone="danger">Rejected</Pill>;
  if (prog.cleared) return <Pill tone="success">Cleared</Pill>;
  return <Pill tone="info">Repaying {prog.monthsRecovered}/{prog.months}</Pill>;
}

// Month-by-month recovery schedule for one advance, showing which months are
// recovered (via a processed payroll run), current, or upcoming.
function AdvanceSchedule({ ctx, id }) {
  const a = (ctx.store.advances || []).find((x) => x.id === id);
  const emp = a ? ctx.empById(a.empId) : null;
  if (!a) return null;
  const prog = advanceProgress(a, ctx.store.payrollRuns);
  return (
    <Modal title="Advance repayment schedule" sub={emp ? `${fullName(emp)} · ${emp.id}` : ""} onClose={() => ctx.setModal(null)}
      footer={<Btn variant="primary" onClick={() => ctx.setModal(null)}>Close</Btn>}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 14 }}>
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px" }}><div style={{ fontSize: 11, color: "var(--muted)" }}>Principal</div><div style={{ fontWeight: 700 }}>{ugx(prog.amount)}</div></div>
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px" }}><div style={{ fontSize: 11, color: "var(--muted)" }}>Recovered</div><div style={{ fontWeight: 700, color: "var(--success)" }}>{ugx(prog.recovered)}</div></div>
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px" }}><div style={{ fontSize: 11, color: "var(--muted)" }}>Outstanding</div><div style={{ fontWeight: 700, color: prog.outstanding ? "var(--danger)" : "var(--success)" }}>{ugx(prog.outstanding)}</div></div>
      </div>
      <div style={{ marginBottom: 14 }}><ProgressBar pct={prog.amount ? (prog.recovered / prog.amount) * 100 : 0} height={9} /></div>
      <div style={{ border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
        {prog.schedule.map((s, i) => {
          const isNext = !s.paid && s.month === prog.nextMonth;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", borderBottom: i < prog.schedule.length - 1 ? "1px solid var(--border)" : "none", background: s.paid ? "var(--success-dim)" : "transparent" }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Installment {i + 1} · {monthLabel(s.month)}</span>
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className="mono" style={{ fontSize: 12.5 }}>{ugx(s.due)}</span>
                {s.paid ? <Pill tone="success">Recovered</Pill> : isNext ? <Pill tone="info">Next</Pill> : <Pill tone="muted">Scheduled</Pill>}
              </span>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 12, fontSize: 12, color: "var(--muted)" }}>A month counts as recovered once its payroll run has been processed. Outstanding balance updates automatically as payroll is run.</div>
    </Modal>
  );
}

function MyAdvance({ ctx }) {
  const emp = ctx.currentEmp;
  const runs = ctx.store.payrollRuns || [];
  const mine = [...(ctx.store.advances || []).filter((a) => a.empId === emp.id)].sort((a, b) => (b.requestedAt || "").localeCompare(a.requestedAt || ""));
  const prog = (a) => advanceProgress(a, runs);
  const active = mine.filter((a) => a.status === "Approved" && !prog(a).cleared);
  const outstanding = mine.filter((a) => a.status === "Approved").reduce((s, a) => s + prog(a).outstanding, 0);
  const thisMonth = advanceRepaymentForMonth(mine, emp.id, CURRENT_MONTH);
  const pending = mine.filter((a) => a.status === "Pending").length;
  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={Banknote} label="Outstanding balance" value={ugxShort(outstanding)} meta={active.length ? `${active.length} in repayment` : "nothing owed"} tone={outstanding ? "brand" : "success"} />
        <StatCard Icon={Coins} label="This month's deduction" value={ugxShort(thisMonth)} meta={`${monthLabel(CURRENT_MONTH)} · from net pay`} tone="accent" />
        <StatCard Icon={Timer} label="Pending requests" value={pending} meta="awaiting HR decision" tone="warning" />
      </div>
      <Banner Icon={Banknote}>Request a salary advance and choose how many months to repay it over. HR reviews each request and may adjust the amount or period. The monthly installment is recovered from your pay automatically until the balance clears.</Banner>
      <Toolbar>
        <div style={{ flex: 1 }} />
        <Btn variant="primary" onClick={() => ctx.setModal(() => (cc) => <AdvanceForm ctx={cc} lockEmpId={emp.id} />)}><Plus size={16} />Request advance</Btn>
      </Toolbar>
      <Card>
        <CardHead title="My advances" />
        <DataTable
          columns={[
            { label: "Requested", render: (a) => fmtDate(a.requestedAt) },
            { label: "Amount asked", num: true, render: (a) => ugx(a.amount) },
            { label: "Status", render: (a) => <div style={{ display: "flex", gap: 6, alignItems: "center" }}>{advanceStatusPill(a, prog(a))}{advanceModified(a) && <Tag>modified</Tag>}</div> },
            { label: "Repayment", render: (a) => {
              if (a.status === "Pending") return <span style={{ color: "var(--muted)" }}>—</span>;
              if (a.status === "Rejected") return <span style={{ color: "var(--danger)" }}>Rejected</span>;
              const d = advanceInstallment(a); const g = prog(a);
              return <div style={{ minWidth: 150 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 3 }}><span style={{ color: "var(--success)" }}>{ugx(g.recovered)} paid</span><span style={{ color: g.outstanding ? "var(--danger)" : "var(--muted)" }}>{ugx(g.outstanding)} left</span></div>
                <ProgressBar pct={g.amount ? (g.recovered / g.amount) * 100 : 0} />
                <div style={{ fontSize: 11, color: "var(--text-2)", marginTop: 3 }}>{ugx(d.monthly)}/mo × {d.months}</div>
              </div>;
            } },
            { label: "HR note", render: (a) => <span style={{ fontSize: 12, color: "var(--text-2)" }}>{a.note || (a.reason ? `“${a.reason}”` : "—")}</span> },
          ]}
          rows={mine}
          empty="You have no advance requests. Use “Request advance”."
        />
      </Card>
    </>
  );
}

function AdvanceForm({ ctx, lockEmpId }) {
  const emps = ctx.store.employees;
  const [f, setF] = useState({ empId: lockEmpId || emps[0]?.id || "", amount: "", months: 3, reason: "" });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const lockedEmp = lockEmpId ? ctx.empById(lockEmpId) : null;
  const amount = Number(f.amount) || 0, months = Number(f.months) || 1;
  const monthly = Math.round(amount / months);
  const reqEmp = ctx.empById(f.empId);
  const net = reqEmp ? derivePayslip(reqEmp).net : 0;
  const pctOfNet = net > 0 ? Math.round((monthly / net) * 100) : 0;
  // Lock while saving so repeated taps can't submit the same request twice.
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (busy) return;
    if (!f.empId) return alert("Employee is required.");
    if (amount <= 0) return alert("Enter the advance amount.");
    setBusy(true);
    try {
      await advancesApi.create({ empId: f.empId, amount, months, reason: f.reason, status: "Pending", requestedAt: TODAY, decidedBy: "", decidedAt: "", approvedAmount: null, approvedMonths: null, startMonth: "", note: "" });
      ctx.setModal(null);
      ctx.reload().catch(() => {});
    } catch (e) { setBusy(false); alert("Couldn't submit the advance request.\n\n" + (e && e.message ? e.message : "")); }
  };
  return (
    <Modal title="Request salary advance" sub="Submitted to HR/Admin for approval" onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" onClick={submit} disabled={busy}><Check size={15} />{busy ? "Submitting…" : "Submit request"}</Btn></>}>
      <div style={formGrid}>
        {lockedEmp
          ? <Field label="Employee" full><div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 11px", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", background: "var(--surface)" }}><Avatar emp={lockedEmp} size={28} /><span style={{ fontWeight: 600 }}>{fullName(lockedEmp)}</span><span style={{ color: "var(--muted)", fontSize: 12 }}>· {lockedEmp.id}</span></div></Field>
          : <Field label="Employee" required full><Select value={f.empId} onChange={set("empId")} options={emps.map((e) => ({ value: e.id, label: `${fullName(e)} · ${e.id}` }))} /></Field>}
        <Field label="Advance amount (UGX)" required><Input type="number" value={f.amount} onChange={set("amount")} placeholder="e.g. 500000" /></Field>
        <Field label="Repay over (months)" required><Select value={f.months} onChange={set("months")} options={Array.from({ length: ADVANCE_MAX_MONTHS }, (_, i) => ({ value: i + 1, label: `${i + 1} month${i ? "s" : ""}` }))} /></Field>
        <Field label="Reason" full><Textarea value={f.reason} onChange={set("reason")} placeholder="Briefly explain the reason for the advance" /></Field>
        <div style={{ gridColumn: "1 / -1", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ color: "var(--text-2)", fontSize: 13 }}>Estimated repayment</span>
          <span className="mono" style={{ fontWeight: 700 }}>{ugx(monthly)} / month × {months}</span>
        </div>
        {net > 0 && amount > 0 && (
          <div style={{ gridColumn: "1 / -1", fontSize: 12, color: monthly >= net ? "var(--danger)" : pctOfNet > 40 ? "var(--warning)" : "var(--text-2)" }}>
            That's <b>{pctOfNet}%</b> of {fullName(reqEmp)}'s current net pay ({ugx(net)}){monthly >= net ? " — exceeds net pay, consider a longer period." : pctOfNet > 40 ? " — on the high side." : "."}
          </div>
        )}
      </div>
    </Modal>
  );
}

function Advances({ ctx }) {
  const { store, empById, reload, setModal } = ctx;
  // Nobody (except Admin) approves, modifies or revises their own advance.
  const isOwnAdvance = (a) => !!(ctx.currentEmp && a.empId === ctx.currentEmp.id);
  const [statusFilter, setStatusFilter] = useState("");
  const advances = store.advances || [];
  const runs = store.payrollRuns || [];
  const prog = (a) => advanceProgress(a, runs);
  const pend = advances.filter((a) => a.status === "Pending").length;
  const appr = advances.filter((a) => a.status === "Approved");
  const active = appr.filter((a) => !prog(a).cleared);
  const totalPrincipal = appr.reduce((s, a) => s + advanceInstallment(a).amount, 0);
  const totalOutstanding = appr.reduce((s, a) => s + prog(a).outstanding, 0);
  const totalRecovered = appr.reduce((s, a) => s + prog(a).recovered, 0);
  // Recovery scheduled for the current month across all staff.
  const monthlyRecovery = store.employees.reduce((s, e) => s + advanceRepaymentForMonth(advances, e.id, CURRENT_MONTH), 0);

  let list = [...advances].sort((a, b) => (b.requestedAt || "").localeCompare(a.requestedAt || ""));
  if (statusFilter) list = list.filter((a) => a.status === statusFilter);

  const approveAsIs = async (a) => {
    await advancesApi.update(a.id, { status: "Approved", approvedAmount: Number(a.amount), approvedMonths: Number(a.months), startMonth: CURRENT_MONTH, decidedBy: actorName(ctx), decidedAt: TODAY, note: a.note || "Approved as requested." });
    notifyApi.send("advance_decision", a.empId, { decision: "Approved", approvedAmount: Number(a.amount), approvedMonths: Number(a.months), startMonth: CURRENT_MONTH, decidedBy: actorName(ctx) });
    await reload();
  };
  const reject = async (a) => {
    if (window.confirm(`Reject ${fullName(empById(a.empId))}'s advance request?`)) {
      await advancesApi.update(a.id, { status: "Rejected", decidedBy: actorName(ctx), decidedAt: TODAY });
      notifyApi.send("advance_decision", a.empId, { decision: "Rejected", decidedBy: actorName(ctx) });
      await reload();
    }
  };

  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={Timer} label="Pending" value={pend} meta="awaiting decision" tone="accent" />
        <StatCard Icon={Banknote} label="Outstanding" value={ugxShort(totalOutstanding)} meta={`of ${ugxShort(totalPrincipal)} advanced`} tone="brand" />
        <StatCard Icon={Check} label="Recovered to date" value={ugxShort(totalRecovered)} meta="via processed payroll" tone="success" />
        <StatCard Icon={Coins} label="This month's recovery" value={ugxShort(monthlyRecovery)} meta={`${monthLabel(CURRENT_MONTH)} · ${active.length} active`} tone="warning" />
      </div>
      <Banner Icon={Banknote}>Approved advances are recovered automatically through payroll: each month's installment is deducted from net pay and the outstanding balance falls as payroll is processed. An advance clears itself once fully recovered. <b>Approve</b> / <b>Modify & approve</b> / <b>Reject</b> a request; open <b>Schedule</b> to see the month-by-month recovery.</Banner>
      <Toolbar>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} options={[{ value: "", label: "All statuses" }, "Pending", "Approved", "Rejected"]} style={{ width: "auto" }} />
      </Toolbar>
      <Card>
        <DataTable
          columns={[
            { label: "Employee", render: (a) => <EmpCell emp={empById(a.empId)} /> },
            { label: "Requested", render: (a) => fmtDate(a.requestedAt) },
            { label: "Amount asked", num: true, render: (a) => ugx(a.amount) },
            { label: "Months", num: true, render: (a) => a.months },
            { label: "Status", render: (a) => <div style={{ display: "flex", gap: 6, alignItems: "center" }}>{advanceStatusPill(a, prog(a))}{advanceModified(a) && <Tag>modified</Tag>}</div> },
            { label: "Recovery", render: (a) => {
              if (a.status !== "Approved") return <span style={{ color: "var(--muted)" }}>—</span>;
              const d = advanceInstallment(a); const g = prog(a);
              return <div style={{ minWidth: 150 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 3 }}><span style={{ color: "var(--success)" }}>{ugx(g.recovered)}</span><span style={{ color: g.outstanding ? "var(--danger)" : "var(--muted)" }}>{ugx(g.outstanding)} left</span></div>
                <ProgressBar pct={g.amount ? (g.recovered / g.amount) * 100 : 0} />
                <div style={{ fontSize: 11, color: "var(--text-2)", marginTop: 3 }}>{ugx(d.monthly)}/mo × {d.months}</div>
              </div>;
            } },
            { label: "", render: (a) => (
              (isOwnAdvance(a) && ctx.auth && ctx.auth.role !== "admin") ? (
                <div style={{ textAlign: "right", fontSize: 12, color: "var(--muted)" }} title="You can't decide on your own advance">{a.status === "Pending" ? "Your request — awaiting HR" : "Your advance"}</div>
              ) : a.status === "Pending" ? (
                <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                  <Btn size="sm" variant="success" onClick={() => approveAsIs(a)} title="Approve as requested"><Check size={13} />Approve</Btn>
                  <Btn size="sm" onClick={() => setModal(() => (cc) => <AdvanceReview ctx={cc} id={a.id} />)} title="Modify then approve"><Pencil size={13} />Modify</Btn>
                  <Btn size="sm" variant="danger" onClick={() => reject(a)} title="Reject"><X size={13} /></Btn>
                  {canDo(ctx, "deleteRecords") && <Btn size="sm" onClick={() => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={advancesApi} id={a.id} label={`Advance ${a.id} · ${ugx(a.amount)}`} />)} title="Delete advance"><Trash2 size={13} /></Btn>}
                </div>
              ) : (
                <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                  {a.status === "Approved" && <Btn size="sm" onClick={() => setModal(() => (cc) => <AdvanceSchedule ctx={cc} id={a.id} />)} title="Repayment schedule"><CalendarDays size={13} />Schedule</Btn>}
                  <Btn size="sm" onClick={() => setModal(() => (cc) => <AdvanceReview ctx={cc} id={a.id} />)} title="Revise decision"><Pencil size={13} />Revise</Btn>
                  {canDo(ctx, "deleteRecords") && <Btn size="sm" onClick={() => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={advancesApi} id={a.id} label={`Advance ${a.id} · ${ugx(a.amount)}`} />)} title="Delete advance"><Trash2 size={13} /></Btn>}
                </div>
              )
            )},
          ]}
          rows={list}
          empty="No advance requests yet."
        />
      </Card>
    </>
  );
}

function AdvanceReview({ ctx, id }) {
  const a = (ctx.store.advances || []).find((x) => x.id === id);
  const emp = a ? ctx.empById(a.empId) : null;
  const [amount, setAmount] = useState(a ? String(a.approvedAmount ?? a.amount) : "");
  const [months, setMonths] = useState(a ? String(a.approvedMonths ?? a.months) : "3");
  const [note, setNote] = useState(a ? (a.note || "") : "");
  if (!a) return null;
  const amt = Number(amount) || 0, mo = Number(months) || 1;
  const monthly = Math.round(amt / mo);
  const changed = amt !== Number(a.amount) || mo !== Number(a.months);
  const net = emp ? derivePayslip(emp).net : 0;
  const pctOfNet = net > 0 ? Math.round((monthly / net) * 100) : 0;
  const afford = net <= 0 ? "unknown" : monthly >= net ? "exceeds" : pctOfNet > 40 ? "high" : "ok";
  const decide = async (status) => {
    if (status === "Approved" && amt <= 0) return alert("Approved amount must be greater than zero.");
    if (status === "Approved" && afford === "exceeds" && !window.confirm(`The monthly repayment (${ugx(monthly)}) is more than ${fullName(emp)}'s net pay (${ugx(net)}). This would push net pay negative. Approve anyway?`)) return;
    await advancesApi.update(a.id, {
      status,
      approvedAmount: status === "Approved" ? amt : null,
      approvedMonths: status === "Approved" ? mo : null,
      startMonth: status === "Approved" ? CURRENT_MONTH : "",
      decidedBy: actorName(ctx), decidedAt: TODAY,
      note: note.trim() || (status === "Approved" ? (changed ? "Approved with modifications." : "Approved as requested.") : "Request declined."),
    });
    notifyApi.send("advance_decision", a.empId, { decision: status, approvedAmount: status === "Approved" ? amt : null, approvedMonths: status === "Approved" ? mo : null, startMonth: status === "Approved" ? CURRENT_MONTH : "", decidedBy: actorName(ctx), note: note.trim() || undefined });
    await ctx.reload(); ctx.setModal(null);
  };
  return (
    <Modal title="Review advance request" sub={emp ? `${fullName(emp)} · ${emp.id}` : ""} onClose={() => ctx.setModal(null)}
      footer={<><Btn variant="danger" onClick={() => decide("Rejected")}><X size={15} />Reject</Btn><div style={{ flex: 1 }} /><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" onClick={() => decide("Approved")}><Check size={15} />{changed ? "Approve with changes" : "Approve"}</Btn></>}>
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 14px", marginBottom: 14, fontSize: 13 }}>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 0" }}><span style={{ color: "var(--text-2)" }}>Requested amount</span><span className="mono" style={{ fontWeight: 600 }}>{ugx(a.amount)}</span></div>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 0" }}><span style={{ color: "var(--text-2)" }}>Requested period</span><span className="mono">{a.months} month{a.months > 1 ? "s" : ""}</span></div>
        {a.reason && <div style={{ marginTop: 6, color: "var(--text-2)" }}>Reason: “{a.reason}”</div>}
      </div>
      <div style={formGrid}>
        <FieldsetTitle first>Approved terms {changed && <span style={{ color: "var(--warning)", textTransform: "none", letterSpacing: 0 }}>· modified</span>}</FieldsetTitle>
        <Field label="Approved amount (UGX)" required><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label="Repay over (months)" required><Select value={months} onChange={(e) => setMonths(e.target.value)} options={Array.from({ length: ADVANCE_MAX_MONTHS }, (_, i) => ({ value: String(i + 1), label: `${i + 1} month${i ? "s" : ""}` }))} /></Field>
        <Field label="Note to employee" full hint="Explain any changes (optional)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Approved at a reduced amount over a longer period." /></Field>
        <div style={{ gridColumn: "1 / -1", background: "var(--ink)", color: "#fff", borderRadius: 10, padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ color: "rgba(255,255,255,.8)", fontSize: 13 }}>Monthly repayment</span>
          <span className="mono" style={{ fontWeight: 700, color: "#34d399" }}>{ugx(monthly)} × {mo} mo</span>
        </div>
        {net <= 0 && !seesPay(ctx) && (
          <div style={{ gridColumn: "1 / -1", fontSize: 12, color: "var(--muted)" }}>Salary figures aren't shown for your role, so the repayment isn't checked against net pay here — HR confirms affordability when payroll is processed.</div>
        )}
        {net > 0 && (
          <div style={{ gridColumn: "1 / -1" }}>
            <Banner Icon={afford === "ok" ? Check : AlertTriangle} tone={afford === "ok" ? "success" : afford === "high" ? "warning" : "danger"}>
              {afford === "exceeds"
                ? <>Repayment ({ugx(monthly)}/mo) <b>exceeds</b> {fullName(emp)}'s net pay of {ugx(net)} — net would go negative. Lengthen the period or reduce the amount.</>
                : afford === "high"
                ? <>Repayment is <b>{pctOfNet}%</b> of {fullName(emp)}'s {ugx(net)} net pay — quite high. Consider a longer period.</>
                : <>Affordable: repayment is <b>{pctOfNet}%</b> of {fullName(emp)}'s {ugx(net)} net pay.</>}
            </Banner>
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ================================ Sidebar ================================= */
// The "My self-service" group folds away (remembered per browser) so the main
// console menu stays short; it opens automatically while you're on one of its pages.
const SELF_SECTION = "My self-service";
function Sidebar({ view, setView, store, nav = NAV }) {
  const [selfOpen, setSelfOpen] = useState(() => { try { return localStorage.getItem("gla-self-open") === "1"; } catch { return false; } });
  const toggleSelf = () => setSelfOpen((v) => { try { localStorage.setItem("gla-self-open", v ? "0" : "1"); } catch { /* ignore */ } return !v; });
  const onSelfView = nav.some((n) => n.section === SELF_SECTION && n.id === view);
  const selfShown = selfOpen || onSelfView;
  const counts = {
    employees: store.employees.filter((e) => !isExited(e)).length,
    leave: store.leave.filter((l) => l.status === "Pending").length || "",
    attendance: store.attendance.filter((a) => a.date === TODAY).length,
  };
  return (
    <aside style={{ background: "var(--sidebar-bg)", borderRight: "1px solid var(--sidebar-border)", display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "100vh" }}>
      <div style={{ padding: "20px 20px 16px", display: "flex", gap: 12, alignItems: "center", borderBottom: "1px solid var(--sidebar-border)" }}>
        <img src={GLA_MARK} alt="Global Link Associates" style={{ width: 40, height: 40, borderRadius: 10, flex: "none", objectFit: "cover", background: "#fff", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.12)" }} />
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, color: "#fff", lineHeight: 1.15 }}>
          Global Link<br />Associates
          <div title="Integrated HR and Supplier Management System" style={{ fontFamily: "var(--font-mono)", fontWeight: 400, fontSize: 10, letterSpacing: ".12em", color: "var(--sidebar-muted)", textTransform: "uppercase", marginTop: 4 }}>IHRSM</div>
        </div>
      </div>
      <nav className="gla-side-nav" style={{ padding: 12, display: "flex", flexDirection: "column", gap: 2, flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" }}>
        {nav.map((item, i) => {
          const { id, label, Icon, section } = item;
          const active = view === id;
          const count = counts[id];
          const showHeader = section && (i === 0 || nav[i - 1].section !== section);
          const isSelf = section === SELF_SECTION;
          const headerPad = i === 0 ? "6px 12px 6px" : "16px 12px 6px";
          return (
            <React.Fragment key={id}>
              {showHeader && (isSelf
                ? <button onClick={toggleSelf} aria-expanded={selfShown} title={selfShown ? "Hide my self-service" : "Show my self-service"}
                    style={{ display: "flex", alignItems: "center", gap: 6, width: "100%", border: "none", background: "transparent", cursor: "pointer", textAlign: "left", fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--sidebar-muted)", padding: headerPad }}>
                    <span style={{ flex: 1 }}>{section}</span>
                    {selfShown ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </button>
                : <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--sidebar-muted)", padding: headerPad }}>{section}</div>)}
            {(!isSelf || selfShown) && <button onClick={() => setView(id)}
              style={{ display: "flex", alignItems: "center", gap: 11, padding: "9px 12px", borderRadius: 9, border: "none", width: "100%", textAlign: "left", fontWeight: 500, fontSize: 13.5, color: active ? "var(--sidebar-active-fg)" : "var(--sidebar-fg)", background: active ? "var(--sidebar-active-bg)" : "transparent", transition: "background .12s, color .12s" }}
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = "rgba(255,255,255,.05)"; }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "transparent"; }}>
              <Icon size={18} style={{ opacity: 0.9, color: active ? "var(--accent)" : "inherit" }} />
              <span>{label}</span>
              {count !== "" && count != null && (
                <span className="mono" style={{ marginLeft: "auto", fontSize: 11, background: "rgba(255,255,255,.09)", color: "var(--sidebar-fg)", padding: "1px 7px", borderRadius: 20 }}>{count}</span>
              )}
            </button>}
            </React.Fragment>
          );
        })}
      </nav>
    </aside>
  );
}

/* ================================= Topbar ================================= */
function Topbar({ title, sub, view, ctx, onMenu }) {
  const isMobile = !!onMenu;
  const addButtons = {
    employees: ["Add employee", (c) => c.setModal(() => (cc) => <EmployeeForm ctx={cc} />)],
    leave: ["New request", (c) => c.setModal(() => (cc) => <LeaveForm ctx={cc} />)],
    appraisals: ["New appraisal", (c) => c.setModal(() => (cc) => <AppraisalForm ctx={cc} />)],
  };
  let add = addButtons[view];
  // Attendance is captured by GPS clock-in only — there is no manual entry.
  // Adding staff needs "Edit employees"; without "Approve leave" a new leave
  // request is the user's own (they can't file leave for someone else).
  if (view === "employees" && !canDo(ctx, "editEmployees")) add = null;
  if (view === "leave" && !canDo(ctx, "approveLeave")) {
    const me = ctx.currentEmp && ctx.currentEmp.id;
    add = me ? ["Apply for leave", (c) => c.setModal(() => (cc) => <LeaveForm ctx={cc} lockEmpId={me} />)] : null;
  }
  const roleLabel = { admin: "HR / Admin", hr: "HR Officer", finance: "Finance", staff: "Staff" }[ctx.auth && ctx.auth.role] || "Staff";
  const sessExp = (authApi.expiresAt && authApi.expiresAt());
  return (
    <header style={{ position: "sticky", top: 0, zIndex: 20, background: "color-mix(in srgb, var(--bg) 85%, transparent)", backdropFilter: "blur(10px)", borderBottom: "1px solid var(--border)", padding: isMobile ? "12px 14px" : "16px 28px", display: "flex", alignItems: "center", gap: isMobile ? 12 : 16 }}>
      {isMobile && <MenuButton onClick={onMenu} />}
      <div style={{ minWidth: 0 }}>
        <h1 style={{ fontSize: isMobile ? 17 : 20, fontWeight: 700, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</h1>
        {!isMobile && <div style={{ color: "var(--text-2)", fontSize: 12.5, marginTop: 2 }}>{sub}</div>}
      </div>
      <div style={{ flex: 1 }} />
      {add && (
        <Btn variant="primary" onClick={() => add[1](ctx)} title={add[0]}><Plus size={16} />{!isMobile && add[0]}</Btn>
      )}
      {ctx.auth && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, paddingLeft: isMobile ? 0 : 6, marginLeft: 2, borderLeft: isMobile ? "none" : "1px solid var(--border)" }}>
          {ctx.currentEmp && <Avatar emp={ctx.currentEmp} size={32} />}
          {!isMobile && <div style={{ lineHeight: 1.15 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text)" }}>{ctx.currentEmp ? `${ctx.currentEmp.firstName} ${ctx.currentEmp.lastName}` : roleLabel}</div>
            <div style={{ fontSize: 11, color: "var(--muted)" }} title={sessExp ? `Your session expires ${fmtSessionExpiry(sessExp)}` : undefined}>{roleLabel}{sessExp ? ` · session ${fmtSessionExpiry(sessExp)}` : ""}</div>
          </div>}
          <Btn variant="primary" size="sm" onClick={ctx.signOut} title="Sign out"><LogOut size={16} />{!isMobile && "Sign out"}</Btn>
        </div>
      )}
    </header>
  );
}

/* =============================== Dashboard =============================== */
function StatCard({ Icon, label, value, meta, tone = "brand" }) {
  const railColor = { brand: "var(--brand)", accent: "var(--accent)", success: "var(--success)", warning: "var(--warning)", danger: "var(--danger)" }[tone];
  return (
    <Card style={{ padding: "16px 18px", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: railColor }} />
      <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11.5, textTransform: "uppercase", letterSpacing: ".07em", color: "var(--text-2)", fontWeight: 600 }}>
        <Icon size={15} style={{ color: railColor }} />{label}
      </div>
      <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, marginTop: 8, lineHeight: 1, color: "var(--text)", fontVariantNumeric: "tabular-nums" }}>{value}</div>
      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>{meta}</div>
    </Card>
  );
}

// Cross-module "awaiting your action" items for the signed-in user. Each item
// names the module to open; the caller passes a navigate(moduleId) that maps to
// the current shell (admin-console views or staff-portal views).
function actionAlertsFor(ctx) {
  const me = ctx.currentEmp || {};
  const role = me.roleId || (ctx.auth && ctx.auth.role) || "staff";
  const myId = me.id || (ctx.auth && ctx.auth.empId) || "";
  const hrAdmin = ["admin", "hr"].includes(role);
  const isAdmin = role === "admin";
  const store = ctx.store || {};
  const employees = store.employees || [];
  const out = [];
  if (hrAdmin && ctx.secSummary && ctx.secSummary.unacknowledged) {
    const n = ctx.secSummary.unacknowledged;
    out.push({ key: "security", module: "security", Icon: ShieldAlert, tone: "danger", title: "Security threats to review", count: n, detail: `high-severity event${n === 1 ? "" : "s"} detected — see Security` });
  }
  if (hrAdmin) {
    const n = (store.quotations || []).filter((q) => q.status === "pending_approval").length;
    if (n) out.push({ key: "quote_admin", module: "quotations", Icon: FileSignature, tone: "accent", title: "Quotations — approval", count: n, detail: "prepared by Finance, awaiting HR & Admin approval" });
  } else {
    const n = (store.quotations || []).filter((q) => q.status === "draft" && q.rejection && q.initiatedBy && q.initiatedBy.by === myId).length;
    if (n) out.push({ key: "quote_returned", module: "quotations", Icon: FileSignature, tone: "warning", title: "Quotations returned", count: n, detail: "sent back by HR & Admin — make the changes and resubmit" });
  }
  if (role === "finance") {
    const n = (store.requisitions || []).filter((r) => r.status === "pending_supervisor" && r.requesterId !== myId).length;
    if (n) out.push({ key: "req_fin", module: "requisitions", Icon: Receipt, tone: "warning", title: "Requisitions to review", count: n, detail: "awaiting Finance first approval" });
    const p = (store.requisitions || []).filter((r) => r.status === "approved").length;
    if (p) out.push({ key: "req_pay", module: "requisitions", Icon: Receipt, tone: "success", title: "Requisitions to pay", count: p, detail: "approved by HR & Admin — pay and mark as Paid" });
  }
  {
    // The initiator's unread updates (rejection, amount change, payment).
    const n = (store.requisitions || []).filter((r) => r.requesterId === myId && reqUnseenNotices(r).length).length;
    if (n) out.push({ key: "req_notices", module: "requisitions", Icon: Receipt, tone: "info", title: "Updates on your requisitions", count: n, detail: "rejected, amount changed or paid — open My requests" });
  }
  if (hrAdmin) {
    const n = (store.requisitions || []).filter((r) => r.status === "pending_admin").length;
    if (n) out.push({ key: "req_admin", module: "requisitions", Icon: Receipt, tone: "accent", title: "Requisitions — final approval", count: n, detail: "awaiting HR & Admin sign-off" });
  }
  if (hrAdmin) {
    const n = (store.purchaseOrders || []).filter((p) => p.status === "pending_approval").length;
    if (n) out.push({ key: "po_admin", module: "suppliers", Icon: ShoppingCart, tone: "accent", title: "Purchase orders — approval", count: n, detail: "awaiting HR & Admin approval before issue" });
  }
  if (canDo(ctx, "approveLeave") && can(ctx, "leave")) {
    const n = (store.leave || []).filter((l) => l.status === "Pending").length;
    if (n) out.push({ key: "leave", module: "leave", Icon: CalendarDays, tone: "warning", title: "Leave requests", count: n, detail: "pending your approval" });
  }
  if (canDo(ctx, "manageAdvances") && can(ctx, "advances")) {
    const n = (store.advances || []).filter((a) => a.status === "Pending").length;
    if (n) out.push({ key: "advances", module: "advances", Icon: Banknote, tone: "warning", title: "Salary advances", count: n, detail: "awaiting your decision" });
  }
  if (isAdmin) {
    const n = employees.filter((e) => e.profileStatus === "pending" && e.profileDraft).length;
    if (n) out.push({ key: "profiles", module: "approvals", Icon: ClipboardCheck, tone: "accent", title: "Profile changes", count: n, detail: `staff update${n === 1 ? "" : "s"} to review` });
  }
  return out;
}

function ActionCenter({ ctx, navigate, modules, title = "Action required" }) {
  let alerts = actionAlertsFor(ctx);
  if (modules) alerts = alerts.filter((a) => modules.includes(a.module));
  if (!alerts.length) return null;
  const total = alerts.reduce((s, a) => s + a.count, 0);
  const tones = { warning: ["var(--warning)", "var(--warning-dim)"], accent: ["var(--accent)", "var(--accent-dim)"], danger: ["var(--danger)", "var(--danger-dim)"] };
  return (
    <Card style={{ marginBottom: 16, padding: 0, borderColor: "var(--warning)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 18px", borderBottom: "1px solid var(--border)" }}>
        <Bell size={16} style={{ color: "var(--warning)" }} />
        <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>{title}</div>
        <Pill tone="warning">{total}</Pill>
        <div style={{ flex: 1 }} />
        <div style={{ fontSize: 12, color: "var(--muted)" }} className="hide-sm">Items waiting for you to act on</div>
      </div>
      <div>
        {alerts.map((a, i) => {
          const [fg, bg] = tones[a.tone] || tones.warning;
          return (
            <div key={a.key} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 18px", borderBottom: i === alerts.length - 1 ? "none" : "1px solid var(--border)" }}>
              <div style={{ width: 32, height: 32, borderRadius: 9, flex: "none", display: "grid", placeItems: "center", background: bg, color: fg }}><a.Icon size={16} /></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text)" }}>{a.title}</div>
                <div style={{ fontSize: 12, color: "var(--text-2)" }}><b>{a.count}</b> {a.detail}</div>
              </div>
              <Btn size="sm" variant="primary" onClick={() => navigate(a.module)}>Review<ChevronRight size={14} /></Btn>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Dashboard({ ctx }) {
  const { store, empById } = ctx;
  const emps = store.employees;
  const active = emps.filter((e) => e.status === "Active").length;
  const onLeaveToday = store.leave.filter((l) => l.status === "Approved" && l.startDate <= TODAY && l.endDate >= TODAY).length;
  const pending = store.leave.filter((l) => l.status === "Pending").length;
  const presentToday = store.attendance.filter((a) => a.date === TODAY && a.status !== "Absent").length;
  const monthlyGross = emps.filter((e) => e.status !== "Terminated").reduce((s, e) => s + (Number(e.grossSalary) || 0), 0);

  const byDept = [...new Set(emps.map((e) => e.department).filter(Boolean))].map((d) => ({ d, n: emps.filter((e) => e.department === d).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const maxN = Math.max(1, ...byDept.map((x) => x.n));

  const activity = [];
  [...store.leave].sort((a, b) => (b.requestedAt || "").localeCompare(a.requestedAt || "")).slice(0, 4).forEach((l) => {
    activity.push({ Icon: CalendarDays, tone: leaveTone[l.status], emp: empById(l.empId), text: `${l.type.toLowerCase()} leave · ${l.days} day${l.days === 1 ? "" : "s"}`, status: l.status, when: fmtDate(l.requestedAt) });
  });
  store.appraisals.slice(0, 2).forEach((a) => {
    activity.push({ Icon: Star, tone: "info", emp: empById(a.empId), text: `appraised · ${a.period}, overall ${appraisalOverall(a).toFixed(1)}/5`, when: fmtDate(a.date) });
  });

  const upcoming = store.leave.filter((l) => l.status === "Approved" && l.endDate >= TODAY).sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(0, 5);

  return (
    <>
      <Announcements ctx={ctx} audience="admin" />
      <ActionCenter ctx={ctx} navigate={(m) => ctx.setView && ctx.setView(m)} />
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
        <StatCard Icon={Users} label="Total staff" value={emps.length} meta={`${active} active · ${emps.length - active} inactive`} tone="brand" />
        <StatCard Icon={Check} label="Present today" value={presentToday} meta={`of ${emps.length} on the register`} tone="success" />
        <StatCard Icon={CalendarDays} label="On leave today" value={onLeaveToday} meta={`${pending} request${pending === 1 ? "" : "s"} pending`} tone="accent" />
        {seesPay(ctx) && <StatCard Icon={Wallet} label="Monthly gross" value={ugxShort(monthlyGross)} meta="Payroll run · Sept 2026" tone="warning" />}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.35fr 1fr", gap: 16, marginTop: 16 }} className="dash-cols">
        <Card>
          <CardHead title="Headcount by department" />
          <div style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 11 }}>
            {byDept.map((x) => (
              <div key={x.d} style={{ display: "grid", gridTemplateColumns: "132px 1fr 34px", alignItems: "center", gap: 12 }}>
                <div style={{ fontSize: 12.5, color: "var(--text-2)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={x.d}>{x.d}</div>
                <div style={{ height: 12, background: "var(--surface-2)", borderRadius: 6, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${(x.n / maxN) * 100}%`, borderRadius: 6, background: "linear-gradient(90deg, var(--brand), var(--accent))" }} />
                </div>
                <div className="mono" style={{ fontSize: 12.5, textAlign: "right", color: "var(--text)" }}>{x.n}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHead title="Recent activity" />
          <div>
            {activity.map((a, i) => {
              const [fg, bg] = { success: ["var(--success)", "var(--success-dim)"], warning: ["var(--warning)", "var(--warning-dim)"], danger: ["var(--danger)", "var(--danger-dim)"], info: ["var(--info)", "var(--info-dim)"] }[a.tone] || ["var(--text-2)", "var(--surface-2)"];
              return (
                <div key={i} style={{ display: "flex", gap: 12, padding: "12px 20px", borderBottom: i === activity.length - 1 ? "none" : "1px solid var(--border)", alignItems: "flex-start" }}>
                  <div style={{ width: 30, height: 30, borderRadius: 8, flex: "none", display: "grid", placeItems: "center", background: bg, color: fg }}><a.Icon size={15} /></div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: "var(--text)" }}>
                      <b>{fullName(a.emp)}</b> {a.text} {a.status && <Pill tone={a.tone}>{a.status}</Pill>}
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>{a.when}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div style={{ marginTop: 16 }}>
        <Card>
          <CardHead title="Upcoming approved leave" />
          <DataTable
            columns={[
              { label: "Employee", render: (l) => <EmpCell emp={empById(l.empId)} /> },
              { label: "Type", render: (l) => <Tag>{l.type}</Tag> },
              { label: "From", render: (l) => fmtDate(l.startDate) },
              { label: "To", render: (l) => fmtDate(l.endDate) },
              { label: "Days", num: true, render: (l) => l.days },
            ]}
            rows={upcoming}
            empty="Nobody is scheduled off — the roster is clear."
          />
        </Card>
      </div>
    </>
  );
}

/* =============================== Employees =============================== */
function Toolbar({ children }) {
  return <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>{children}</div>;
}
function SearchBox({ value, onChange, placeholder }) {
  return (
    <div style={{ position: "relative", flex: 1, minWidth: 200, maxWidth: 340 }}>
      <Search size={16} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} style={{ paddingLeft: 34 }} />
    </div>
  );
}

function Employees({ ctx }) {
  const { store, setModal, openStaffFile } = ctx;
  const [q, setQ] = useState("");
  const [scope, setScope] = useState("current"); // current | former

  const formerCount = store.employees.filter(isExited).length;
  const currentCount = store.employees.length - formerCount;
  const former = scope === "former";
  const list = useMemo(() => store.employees.filter((e) => {
    if (isExited(e) !== former) return false;
    if (!q) return true;
    return [fullName(e), e.id, e.jobTitle, e.department, e.exitType].join(" ").toLowerCase().includes(q.toLowerCase());
  }).sort((a, b) => (former ? String(b.exitDate || "").localeCompare(String(a.exitDate || "")) : 0)), [store.employees, q, former]);
  const canEdit = canDo(ctx, "editEmployees");
  const isSelf = (e) => !!(ctx.currentEmp && ctx.currentEmp.id === e.id);
  const terminate = (e) => setModal(() => (cc) => <TerminateEmployee ctx={cc} id={e.id} />);
  const reinstate = (e) => setModal(() => (cc) => <ReinstateEmployee ctx={cc} id={e.id} />);

  const del = (e) => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={employeesApi} id={e.id} label={fullName(e)} />);

  const exportCsv = () => {
    const cols = ["id", "firstName", "lastName", "department", "jobTitle", "contractType", "status", ...(seesPay(ctx) ? ["grossSalary"] : []), "phone", "phone2", "email"];
    const lines = [cols.join(",")].concat(list.map((e) => cols.map((c) => `"${String(e[c] ?? "").replace(/"/g, '""')}"`).join(",")));
    downloadFile("gla-employees.csv", lines.join("\n"));
  };
  const exportPdf = () => downloadReportPdf({
    filename: former ? "GLA-Former-Staff.pdf" : "GLA-Employee-Register.pdf",
    eyebrow: "Register",
    title: former ? "Former Staff Register" : "Employee Register",
    subtitle: former ? "Staff who have left Global Link Associates" : "Staff records, contracts and statutory details",
    meta: [former ? `Former staff: ${list.length}` : `Total staff: ${list.length}`],
    head: former
      ? ["#", "Name", "Staff ID", "Unit", "Job Title", "Joined", "Last day", "Service", "Exit type"]
      : ["#", "Name", "Staff ID", "Unit", "Job Title", "Contract", "Status", ...(seesPay(ctx) ? ["Gross (UGX)"] : [])],
    body: former
      ? list.map((e, i) => [i + 1, fullName(e), e.id, e.department, e.jobTitle, fmtDate(e.employmentDate), fmtDate(e.exitDate), serviceLabel(e.employmentDate, e.exitDate), e.exitType || "—"])
      : list.map((e, i) => [i + 1, fullName(e), e.id, e.department, e.jobTitle, e.contractType, e.status, ...(seesPay(ctx) ? [fmtN(e.grossSalary)] : [])]),
    orientation: "landscape",
  });

  return (
    <>
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Search name, ID or title…" />
        <div style={{ display: "inline-flex", gap: 4, padding: 3, borderRadius: 10, background: "var(--surface-2)", border: "1px solid var(--border)" }}>
          {[["current", "Current staff", currentCount], ["former", "Former staff", formerCount]].map(([k, label, n]) => (
            <button key={k} type="button" onClick={() => setScope(k)}
              style={{ border: 0, cursor: "pointer", padding: "6px 12px", borderRadius: 8, fontSize: 12.5, fontWeight: 600, fontFamily: "var(--font-sans)",
                background: scope === k ? "var(--surface)" : "transparent", color: scope === k ? "var(--text)" : "var(--muted)", boxShadow: scope === k ? "var(--shadow-sm, 0 1px 2px rgba(0,0,0,.08))" : "none" }}>
              {label} <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, opacity: 0.8 }}>{n}</span>
            </button>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <Btn onClick={exportPdf}><FileText size={16} />PDF</Btn>
        <Btn onClick={exportCsv}><Download size={16} />Export CSV</Btn>
        {canDo(ctx, "editEmployees") && <Btn variant="primary" onClick={() => setModal(() => (cc) => <StaffImport ctx={cc} />)}><UserPlus size={16} />Import staff</Btn>}
      </Toolbar>
      <Card>
        <DataTable
          columns={[
            { label: "Employee", render: (e) => <EmpCell emp={e} /> },
            { label: "Staff ID", render: (e) => <Tag>{e.id}</Tag> },
            { label: "Department", render: (e) => e.department },
            ...(former ? [
              { label: "Last day", render: (e) => fmtDate(e.exitDate) },
              { label: "Exit", render: (e) => <div><Pill tone="danger">{e.exitType || "Terminated"}</Pill><div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 4 }}>{serviceLabel(e.employmentDate, e.exitDate)} service</div></div> },
            ] : [
              { label: "Contract", render: (e) => <Tag>{e.contractType}</Tag> },
              { label: "Status", render: (e) => <Pill tone={statusTone[e.status]}>{e.status}</Pill> },
              ...(seesPay(ctx) ? [{ label: "Gross (UGX)", num: true, render: (e) => (
                <div>{fmtN(e.grossSalary)}{(!payeApplies(e) || !nssfApplies(e)) && (
                  <div style={{ display: "flex", gap: 4, justifyContent: "flex-end", marginTop: 3 }} title="Statutory deductions switched off on this record">
                    {!payeApplies(e) && <OffBadge>No PAYE</OffBadge>}{!nssfApplies(e) && <OffBadge>No NSSF</OffBadge>}
                  </div>)}</div>
              ) }] : []),
            ]),
            { label: "", render: (e) => (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                <Btn size="sm" onClick={() => openStaffFile(e.id)}>Open file</Btn>
                {canEdit && !former && <Btn size="sm" onClick={() => setModal(() => (cc) => <EmployeeForm ctx={cc} id={e.id} />)} title="Edit"><Pencil size={13} /></Btn>}
                {canEdit && !former && <Btn size="sm" variant="danger" disabled={isSelf(e)} onClick={() => terminate(e)} title={isSelf(e) ? "You can't terminate your own record" : "Terminate employment"}><UserX size={13} />Terminate</Btn>}
                {canEdit && former && <Btn size="sm" onClick={() => reinstate(e)} title="Reinstate this staff member"><RotateCcw size={13} />Reinstate</Btn>}
                {canDo(ctx, "deleteRecords") && <Btn size="sm" variant="danger" onClick={() => del(e)} title="Delete record permanently"><Trash2 size={13} /></Btn>}
              </div>
            )},
          ]}
          rows={list}
          empty={former ? "No former staff on record." : "No employees match your filters."}
        />
      </Card>
    </>
  );
}

// Terminate a staff member's employment: records the exit (type, notice, last
// working day, reason), moves them to Former staff, ends their system access
// (the server refuses sign-in for exited staff) and takes them off payroll after
// a pro-rated final month. The record is kept, never deleted.
function TerminateEmployee({ ctx, id }) {
  const e = ctx.empById(id);
  const [f, setF] = useState({ exitType: "Resignation", noticeDate: TODAY, exitDate: TODAY, exitReason: "", exitNotes: "" });
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (!e) return null;
  const set = (k) => (ev) => setF((x) => ({ ...x, [k]: ev.target.value }));
  const self = !!(ctx.currentEmp && ctx.currentEmp.id === e.id);
  const notice = statutoryNotice(e.employmentDate, f.noticeDate || f.exitDate);
  const annual = deriveLeaveBalance(e, "Annual");
  const owed = (ctx.store.advances || []).filter((a) => a.empId === e.id && a.status === "Approved")
    .reduce((s, a) => s + advanceProgress(a, ctx.store.payrollRuns).outstanding, 0);
  const sameMonth = String(f.exitDate || "").slice(0, 7) === CURRENT_MONTH;
  const valid = f.exitType && f.exitDate && f.exitReason.trim().length >= 3 && ack && !self && (!f.noticeDate || f.noticeDate <= f.exitDate) && (!e.employmentDate || f.exitDate >= e.employmentDate);

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true); setErr("");
    try {
      await employeesApi.update(e.id, {
        status: "Terminated",
        statusBeforeExit: e.status === "Terminated" ? "Active" : (e.status || "Active"),
        exitType: f.exitType, exitDate: f.exitDate, noticeDate: f.noticeDate || "", exitReason: f.exitReason.trim(), exitNotes: f.exitNotes.trim(),
        terminatedBy: actorName(ctx), terminatedAt: new Date().toISOString(),
      });
      // The server ends their open sessions and refuses further sign-ins.
      await ctx.reload();
      ctx.setModal(null);
    } catch (x) { setErr(x.message || "Could not terminate this employee."); setBusy(false); }
  };

  return (
    <Modal title="Terminate employment" sub={`${fullName(e)} · ${e.id} · ${e.jobTitle || ""}`} onClose={() => ctx.setModal(null)}
      footer={<>
        <Btn onClick={() => ctx.setModal(null)}>Cancel</Btn>
        <Btn variant="primary" disabled={!valid || busy} style={{ background: "var(--danger)", borderColor: "var(--danger)", color: "#fff" }} onClick={submit}><UserX size={15} />{busy ? "Terminating…" : "Terminate employment"}</Btn>
      </>}>
      {self && <div style={{ marginBottom: 14, padding: 12, borderRadius: 10, background: "color-mix(in srgb, var(--danger) 10%, transparent)", color: "var(--danger)", fontSize: 13 }}>You can't terminate your own employment record. Ask another HR or Admin user.</div>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: 16 }}>
        {[
          ["Date joined", fmtDate(e.employmentDate)],
          ["Length of service", serviceLabel(e.employmentDate, f.exitDate)],
          ["Statutory notice", notice.label],
          ["Untaken annual leave", `${annual.remaining} day${annual.remaining === 1 ? "" : "s"}`],
          ...(seesPay(ctx) ? [["Advance outstanding", owed ? ugx(owed) : "None"]] : []),
        ].map(([k, v]) => (
          <div key={k} style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px" }}>
            <div style={{ fontSize: 11, color: "var(--muted)" }}>{k}</div>
            <div style={{ fontWeight: 600, fontSize: 13.5, color: "var(--text)", marginTop: 3 }}>{v}</div>
          </div>
        ))}
      </div>
      <div style={formGrid}>
        <Field label="Type of exit" required><Select value={f.exitType} onChange={set("exitType")} options={EXIT_TYPES} /></Field>
        <Field label="Notice given on" hint="Date written notice was given or received"><Input type="date" value={f.noticeDate} max={f.exitDate} onChange={set("noticeDate")} /></Field>
        <Field label="Last working day" required hint={sameMonth ? "Paid pro-rata for this month, then off payroll" : "Payroll stops after this date's month"}><Input type="date" value={f.exitDate} min={e.employmentDate || undefined} onChange={set("exitDate")} /></Field>
        <Field label="Reason" required full><Textarea value={f.exitReason} onChange={set("exitReason")} placeholder="e.g. Resigned to pursue further studies — letter dated 20 Nov 2026" /></Field>
        <Field label="Final dues & handover notes" full hint="Leave pay, advance recovery, company property returned, clearance…"><Textarea value={f.exitNotes} onChange={set("exitNotes")} placeholder="e.g. 6 days' leave to be paid; laptop and PPE returned; advance balance recovered from final pay" /></Field>
      </div>
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 16, fontSize: 13, color: "var(--text-2)", cursor: "pointer" }}>
        <input type="checkbox" checked={ack} onChange={(ev) => setAck(ev.target.checked)} style={{ marginTop: 2 }} />
        <span>I confirm this employment is ending. {fullName(e)} will be moved to <b>Former staff</b>, signed out and blocked from IHRSM, and removed from payroll after their final month. Their file and history are kept and they can be reinstated.</span>
      </label>
      {err && <div style={{ marginTop: 12, color: "var(--danger)", fontSize: 13 }}>{err}</div>}
    </Modal>
  );
}

// Reverse a termination (e.g. entered in error, or the person is re-hired):
// restores their previous status and keeps the exit on record in exitHistory.
function ReinstateEmployee({ ctx, id }) {
  const e = ctx.empById(id);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  if (!e) return null;
  const submit = async () => {
    setBusy(true); setErr("");
    try {
      const past = { exitType: e.exitType || "", exitDate: e.exitDate || "", noticeDate: e.noticeDate || "", exitReason: e.exitReason || "", exitNotes: e.exitNotes || "",
        terminatedBy: e.terminatedBy || "", terminatedAt: e.terminatedAt || "", reinstatedBy: actorName(ctx), reinstatedAt: new Date().toISOString(), reinstateNote: note.trim() };
      await employeesApi.update(e.id, {
        status: e.statusBeforeExit && e.statusBeforeExit !== "Terminated" ? e.statusBeforeExit : "Active",
        exitHistory: [...(Array.isArray(e.exitHistory) ? e.exitHistory : []), past],
        exitType: "", exitDate: "", noticeDate: "", exitReason: "", exitNotes: "", terminatedBy: "", terminatedAt: "", statusBeforeExit: "",
      });
      await ctx.reload();
      ctx.setModal(null);
    } catch (x) { setErr(x.message || "Could not reinstate this employee."); setBusy(false); }
  };
  return (
    <Modal title="Reinstate staff member" sub={`${fullName(e)} · ${e.id}`} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" disabled={busy} onClick={submit}><RotateCcw size={15} />{busy ? "Reinstating…" : "Reinstate"}</Btn></>}>
      <p style={{ marginTop: 0, color: "var(--text-2)", fontSize: 13.5 }}>
        {fullName(e)} left on <b>{fmtDate(e.exitDate)}</b> ({e.exitType || "Terminated"}). Reinstating moves them back to Current staff and lets them sign in again with their existing login. They return to payroll from the next payroll run. The previous exit stays on their file.
      </p>
      <Field label="Note (optional)" full><Textarea value={note} onChange={(ev) => setNote(ev.target.value)} placeholder="e.g. Termination entered in error / re-hired from 1 Dec 2026" /></Field>
      {err && <div style={{ marginTop: 12, color: "var(--danger)", fontSize: 13 }}>{err}</div>}
    </Modal>
  );
}

// Exit summary shown at the top of an exited employee's file.
function ExitBanner({ ctx, e }) {
  if (!isExited(e)) return null;
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "14px 16px", borderRadius: 12, border: "1px solid color-mix(in srgb, var(--danger) 35%, var(--border))", background: "color-mix(in srgb, var(--danger) 7%, var(--surface))" }}>
      <UserX size={18} style={{ color: "var(--danger)", flex: "none", marginTop: 2 }} />
      <div style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.55, minWidth: 0 }}>
        <div style={{ fontWeight: 700, color: "var(--text)" }}>Former staff · {e.exitType || "Terminated"} · last working day {fmtDate(e.exitDate)}</div>
        <div>Served {serviceLabel(e.employmentDate, e.exitDate)}{e.noticeDate ? ` · notice given ${fmtDate(e.noticeDate)}` : ""}{e.terminatedBy ? ` · recorded by ${e.terminatedBy}${e.terminatedAt ? " on " + fmtDate(String(e.terminatedAt).slice(0, 10)) : ""}` : ""}</div>
        {e.exitReason && <div style={{ marginTop: 4 }}><b>Reason:</b> {e.exitReason}</div>}
        {e.exitNotes && <div><b>Final dues &amp; handover:</b> {e.exitNotes}</div>}
      </div>
    </div>
  );
}

function KVSection({ title, pairs }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>{title}</div>
      <dl className="stack-dl" style={{ display: "grid", gridTemplateColumns: "150px 1fr", gap: "8px 14px", fontSize: 13, margin: 0 }}>
        {pairs.map(([k, v], i) => (
          <React.Fragment key={i}>
            <dt style={{ color: "var(--text-2)" }}>{k}</dt>
            <dd style={{ margin: 0, fontWeight: 500, color: "var(--text)" }}>{v == null || v === "" ? "—" : v}</dd>
          </React.Fragment>
        ))}
      </dl>
    </div>
  );
}

function EmployeeProfile({ ctx, id }) {
  const e = ctx.empById(id);
  if (!e) return null;
  const ps = derivePayslip(e);
  const annual = deriveLeaveBalance(e, "Annual");
  return (
    <Modal wide title={fullName(e)} sub={`${e.id} · ${e.department}`} onClose={() => ctx.setModal(null)}
      footer={<>
        {seesPay(ctx) && <Btn onClick={() => ctx.setModal(() => (cc) => <PayslipModal ctx={cc} id={e.id} />)}><Printer size={15} />Payslip</Btn>}
        {canDo(ctx, "editEmployees") && <Btn variant="primary" onClick={() => ctx.setModal(() => (cc) => <EmployeeForm ctx={cc} id={e.id} />)}><Pencil size={15} />Edit</Btn>}
      </>}>
      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 18 }}>
        <Avatar emp={e} size={56} />
        <div>
          <h2 style={{ fontSize: 19, color: "var(--text)" }}>{fullName(e)}</h2>
          <div style={{ color: "var(--muted)", marginTop: 3 }}>{e.jobTitle} · {e.department}</div>
        </div>
        <div style={{ marginLeft: "auto" }}><Pill tone={statusTone[e.status]}>{e.status}</Pill></div>
      </div>
      {isExited(e) && <div style={{ marginBottom: 16 }}><ExitBanner ctx={ctx} e={e} /></div>}
      <KVSection title="Employment" pairs={[["Staff ID", e.id], ["Contract", e.contractType], ["Date joined", fmtDate(e.employmentDate)], ["Department", e.department], ["Status", e.status]]} />
      <KVSection title="Personal" pairs={[["Gender", e.gender], ["Date of birth", fmtDate(e.dob)], ["National ID (NIN)", e.nationalId], ["Primary phone", e.phone], ...(e.phone2 ? [["Secondary phone", e.phone2]] : []), ["Email", e.email], ["Address", e.address]]} />
      <KVSection title="Statutory & payroll" pairs={[["Gross salary", ugx(ps.gross)], ["PAYE (monthly)", payeApplies(e) ? ugx(ps.paye) : "Off — not deducted"], ["NSSF employee (5%)", nssfApplies(e) ? ugx(ps.nssfEmp) : "Off — not deducted"], ["NSSF employer (10%)", nssfApplies(e) ? ugx(ps.nssfEr) : "Off — not applicable"], ["Net pay", ugx(ps.net)], ["TIN", e.tin], ["NSSF no.", e.nssfNumber], ["Bank", `${e.bankName} · ${e.bankAccount}`]]} />
      <KVSection title="Leave balances" pairs={[["Annual", `${annual.remaining} of ${annual.entitlement} days left`], ["Sick", `${e.sickUsed || 0} of ${LEAVE_TYPES.Sick.entitlement} days used`]]} />
      <KVSection title="Emergency contact" pairs={[["Name", e.emergencyName], ["Relationship", e.emergencyRelation], ["Phone", e.emergencyPhone]]} />
      <KVSection title="Next of kin" pairs={[["Name", e.nextOfKinName], ["Details", e.nextOfKinDetails]]} />
    </Modal>
  );
}

function nextEmpId(employees) {
  const nums = employees.map((e) => parseInt(String(e.id).replace(/\D/g, ""), 10)).filter((n) => !isNaN(n));
  return "GLA-" + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, "0");
}

// Admin/HR login-account controls shown inside the employee edit form:
// current login status, set/change a password directly, or email a
// "set your password" invite link.
function LoginAccessSection({ ctx, empId }) {
  const [status, setStatus] = useState(null);
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { ok, text }
  const load = async () => { try { setStatus(await accountsApi.status(empId)); } catch { setStatus({ hasLogin: false }); } };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [empId]);

  const setPassword = async () => {
    if (pw.length < 8) { setMsg({ ok: false, text: "Password must be at least 8 characters." }); return; }
    setBusy(true); setMsg(null);
    try { const r = await accountsApi.setPassword(empId, pw); setPw(""); setMsg({ ok: true, text: `Password set — they can sign in with ${r.loginEmail}.` }); await load(); }
    catch (e) { setMsg({ ok: false, text: e.message || "Could not set the password." }); }
    setBusy(false);
  };
  const sendInvite = async () => {
    setBusy(true); setMsg(null);
    try {
      const r = await accountsApi.invite(empId);
      setMsg({ ok: true, text: r.emailed
        ? `Set-password email sent to ${r.loginEmail}.`
        : `Login is ready for ${r.loginEmail}, but no email was sent (${r.reason || "mail not configured"}). You can set a password directly below.` });
      await load();
    } catch (e) { setMsg({ ok: false, text: e.message || "Could not create the login." }); }
    setBusy(false);
  };

  return (
    <>
      <FieldsetTitle>Login &amp; access</FieldsetTitle>
      <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: 10, background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 10, padding: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {status == null ? <span style={{ fontSize: 12.5, color: "var(--muted)" }}>Checking…</span>
            : status.hasLogin ? <Pill tone="success">Has login · {status.email} · {status.role}</Pill>
            : <Pill tone="muted">No login account yet</Pill>}
          <div style={{ flex: 1 }} />
          <Btn size="sm" disabled={busy} onClick={sendInvite}><Mail size={14} />{status && status.hasLogin ? "Resend set-password email" : "Create login & email invite"}</Btn>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <Input type="password" value={pw} onChange={(e) => { setPw(e.target.value); setMsg(null); }} placeholder="New password (min 8 chars)" style={{ maxWidth: 260 }} />
          <Btn size="sm" variant="primary" disabled={busy || !pw} onClick={setPassword}><ShieldCheck size={14} />{status && status.hasLogin ? "Change password" : "Set password & create login"}</Btn>
        </div>
        {msg && <div style={{ fontSize: 12.5, color: msg.ok ? "var(--success)" : "var(--danger)" }}>{msg.text}</div>}
        <div style={{ fontSize: 11.5, color: "var(--muted)" }}>Setting a password here lets the staff member sign in immediately. The email invite lets them choose their own (link valid 7 days).</div>
      </div>
    </>
  );
}

// Bulk-add staff from a list of work emails (paste or CSV/Excel upload). Names
// are derived from each email and editable before import; shared mailboxes and
// duplicates (including name-order variants) are skipped. Each new record is a
// skeleton (name + email, status Active) for HR to complete later.
function StaffImport({ ctx }) {
  const { store, setModal, reload } = ctx;
  const existingEmails = useMemo(
    () => new Set((store.employees || []).map((e) => (e.email || "").trim().toLowerCase()).filter(Boolean)),
    [store.employees]
  );
  const [text, setText] = useState("");
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(null);

  const SHARED = new Set(["operations", "operation", "info", "admin", "administrator", "support", "sales", "accounts", "account", "hr", "noreply", "no-reply", "contact", "enquiries", "enquiry", "finance", "it", "helpdesk", "reception"]);
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : "");

  const parse = (raw) => {
    const emails = String(raw).toLowerCase().match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/g) || [];
    const seen = new Set(), out = [];
    for (const email of emails) {
      const local = email.split("@")[0];
      const parts = local.replace(/[_-]/g, ".").split(".").filter(Boolean);
      if (SHARED.has(local) || parts.length < 2) continue; // skip role mailboxes & single-token addresses
      const words = parts.map(cap);
      const key = words.map((w) => w.toLowerCase()).sort().join("|"); // dedupe name-order variants
      if (seen.has(key) || seen.has(email)) continue;
      seen.add(key); seen.add(email);
      out.push({ firstName: words[0] || "", lastName: words.slice(1).join(" ") || "", email, exists: existingEmails.has(email), include: !existingEmails.has(email) });
    }
    return out;
  };

  const onFile = async (ev) => {
    const f = ev.target.files && ev.target.files[0]; if (!f) return;
    try {
      const nm = (f.name || "").toLowerCase();
      let raw = "";
      if (nm.endsWith(".xlsx") || nm.endsWith(".xlsm")) {
        const ExcelJS = (await import("exceljs")).default;
        const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await f.arrayBuffer());
        wb.worksheets.forEach((ws) => ws.eachRow((r) => { r.eachCell((c) => { raw += " " + (c.text || c.value || ""); }); raw += "\n"; }));
      } else { raw = await f.text(); }
      setText(raw); setRows(parse(raw));
    } catch (e) { alert("Couldn't read that file — paste the email list instead.\n\n" + (e && e.message ? e.message : "")); }
    ev.target.value = "";
  };

  const setRow = (i, k, v) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const toImport = (rows || []).filter((r) => r.include && !r.exists && (r.firstName.trim() || r.lastName.trim()));
  const existsCount = (rows || []).filter((r) => r.exists).length;

  const run = async () => {
    setBusy(true); setProgress(0); let ok = 0, fail = 0;
    for (const r of toImport) {
      try { await employeesApi.create(normalizeEmployee({ firstName: r.firstName.trim(), lastName: r.lastName.trim(), email: r.email, status: "Active" })); ok++; }
      catch { fail++; }
      setProgress((p) => p + 1);
    }
    await reload(); setBusy(false); setDone({ ok, fail });
  };

  return (
    <Modal wide title="Import staff" sub="Create records from an email list" onClose={() => setModal(null)}
      footer={done
        ? <Btn variant="primary" onClick={() => setModal(null)}><Check size={15} />Done</Btn>
        : rows
          ? <><Btn onClick={() => { setRows(null); }}>Back</Btn><Btn variant="primary" disabled={busy || !toImport.length} onClick={run}>{busy ? `Importing ${progress}/${toImport.length}…` : `Import ${toImport.length} staff`}</Btn></>
          : <><Btn onClick={() => setModal(null)}>Cancel</Btn><Btn variant="primary" disabled={!text.trim()} onClick={() => setRows(parse(text))}>Preview</Btn></>}>
      {done ? (
        <div style={{ padding: "10px 2px" }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>✓ Added {done.ok} staff{done.fail ? ` · ${done.fail} failed` : ""}</div>
          <div style={{ color: "var(--text-2)", fontSize: 13 }}>They're on the register now with name + email. Open each record to fill in department, job title, salary, bank and other HR details.</div>
        </div>
      ) : !rows ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Banner Icon={UserPlus}>Paste a list of company emails (one per line, or any text containing them), or upload a CSV/Excel file. Names are derived from each email — you can fix them before importing. Shared mailboxes (operations@, info@…) and duplicates are skipped automatically.</Banner>
          <Field label="Paste emails"><textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} style={{ ...controlStyle, minHeight: 130, resize: "vertical", fontFamily: "var(--font-mono)", fontSize: 12.5 }} placeholder={"abubaker.nsubuga@glassociates.co.ug\nbashir.kalyango@glassociates.co.ug\n…"} /></Field>
          <div style={{ fontSize: 12.5, color: "var(--text-2)" }}>or <label style={{ color: "var(--brand)", cursor: "pointer", fontWeight: 600 }}>upload a CSV / Excel file<input type="file" accept=".csv,.xlsx,.xlsm,.txt" onChange={onFile} style={{ display: "none" }} /></label></div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 13, color: "var(--text-2)" }}><b style={{ color: "var(--text)" }}>{toImport.length}</b> to add{existsCount ? ` · ${existsCount} already on the register (skipped)` : ""}. Fix any names, untick anyone to leave out.</div>
          <div style={{ border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden", maxHeight: "48vh", overflowY: "auto" }}>
            {rows.map((r, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "26px 1fr 1fr 1.3fr", gap: 8, alignItems: "center", padding: "8px 10px", borderBottom: i === rows.length - 1 ? "none" : "1px solid var(--border)", opacity: r.exists ? 0.55 : 1 }}>
                <input type="checkbox" checked={r.include && !r.exists} disabled={r.exists} onChange={(e) => setRow(i, "include", e.target.checked)} />
                <Input value={r.firstName} onChange={(e) => setRow(i, "firstName", e.target.value)} placeholder="First name" />
                <Input value={r.lastName} onChange={(e) => setRow(i, "lastName", e.target.value)} placeholder="Surname" />
                <div style={{ minWidth: 0 }}><div style={{ fontSize: 11.5, fontFamily: "var(--font-mono)", color: "var(--text-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.email}</div>{r.exists && <span style={{ fontSize: 10.5, color: "var(--muted)" }}>already on register</span>}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

function EmployeeForm({ ctx, id }) {
  const existing = id ? ctx.empById(id) : null;
  const isAdmin = (ctx.auth && ctx.auth.role) === "admin";
  const canManageLogin = existing && ["admin", "hr"].includes(ctx.auth && ctx.auth.role);
  const roleOptions = (ctx.store.settings?.roles || []).map((r) => ({ value: r.id, label: r.name }));
  const [f, setF] = useState(() => existing ? { ...existing } : normalizeEmployee({
    id: nextEmpId(ctx.store.employees), firstName: "", lastName: "", gender: "Male", dob: "", nationalId: "",
    phone: "", phone2: "", email: "", address: "", department: (ctx.store.settings?.departments?.[0]?.name) || "Engineering Department", jobTitle: "", contractType: "Permanent",
    status: "Active", employmentDate: "", grossSalary: 1200000, tin: "", nssfNumber: "", bankName: "",
    bankAccount: "", annualUsed: 0, sickUsed: 0, emergencyName: "", emergencyRelation: "", emergencyPhone: "", nextOfKinName: "", nextOfKinDetails: "",
  }));
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const setN = (group, k) => (e) => setF((s) => ({ ...s, [group]: { ...s[group], [k]: e.target.value } }));
  const setArr = (k) => (arr) => setF((s) => ({ ...s, [k]: arr }));

  const submit = async () => {
    if (!f.firstName || !f.lastName || !f.id || !f.jobTitle) return alert("First name, surname, staff ID and job title are required.");
    if (!f.nationalId) return alert("National ID (NIN) is required.");
    if (!String(f.phone || "").trim()) return alert("A primary phone number is required.");
    if (!f.tin || !f.nssfNumber) return alert("Statutory details (TIN and NSSF number) are required.");
    if (!f.bankName || !f.bankAccount) return alert("Bank details (bank name and account number) are required.");
    const out = { ...f, grossSalary: Number(f.grossSalary) || 0, advanceDeductions: Number(f.advanceDeductions) || 0, annualUsed: Number(f.annualUsed) || 0, sickUsed: Number(f.sickUsed) || 0 };
    if (existing) {
      await employeesApi.update(id, out);
      // Keep any existing login's email in step with the employee's email.
      try { await accountsApi.syncEmail(id); } catch { /* no login yet, or email clash — surfaced in Login & access */ }
    } else {
      await employeesApi.create(out);
      // Auto-provision a login account and email a "set your password" link.
      // Best-effort: a mail/account hiccup must not block saving the employee.
      try { await accountsApi.invite(out.id); } catch { /* admin can invite later from the edit form */ }
    }
    await ctx.reload();
    ctx.setModal(null);
  };

  return (
    <Modal wide title={existing ? "Edit employee" : "Add employee"} sub={existing ? existing.id : "New staff record"} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" onClick={submit}><Check size={15} />{existing ? "Save changes" : "Add employee"}</Btn></>}>
      <div style={formGrid}>
        <FieldsetTitle first>Identity</FieldsetTitle>
        <Field label="First name" required><Input value={f.firstName} onChange={set("firstName")} /></Field>
        <Field label="Surname" required><Input value={f.lastName} onChange={set("lastName")} /></Field>
        <Field label="Staff ID" required hint="Unique — e.g. GLA-009"><Input value={f.id} onChange={set("id")} /></Field>
        <Field label="Gender"><Select value={f.gender} onChange={set("gender")} options={["Male", "Female"]} /></Field>
        <Field label="Date of birth"><Input type="date" value={f.dob} onChange={set("dob")} /></Field>
        <Field label="National ID (NIN)" required><Input value={f.nationalId} onChange={set("nationalId")} placeholder="CM…" /></Field>
        <Field label="Primary phone" required><Input value={f.phone} onChange={set("phone")} placeholder="+256 7…" /></Field>
        <Field label="Secondary phone"><Input value={f.phone2 || ""} onChange={set("phone2")} placeholder="Optional alternate number" /></Field>
        <Field label="Email"><Input type="email" value={f.email} onChange={set("email")} /></Field>
        <Field label="Residential address" full><Input value={f.address} onChange={set("address")} /></Field>
        <Field label="File number"><Input value={f.fileNumber} onChange={set("fileNumber")} /></Field>
        <Field label="Marital status"><Select value={f.maritalStatus} onChange={set("maritalStatus")} options={MARITAL_STATUSES} /></Field>
        <Field label="Religion"><Input value={f.religion} onChange={set("religion")} /></Field>
        <Field label="Disability"><Input value={f.disability} onChange={set("disability")} /></Field>
        <Field label="Nationality"><Input value={f.nationality} onChange={set("nationality")} /></Field>

        <FieldsetTitle>Role</FieldsetTitle>
        {(() => {
          const depts = (ctx.store.settings?.departments || []);
          const deptNames = depts.map((d) => d.name);
          const deptOpts = deptNames.length ? deptNames : [f.department].filter(Boolean);
          const posList = (depts.find((d) => d.name === f.department)?.positions) || [];
          const posArr = [...posList];
          if (f.jobTitle && !posArr.includes(f.jobTitle)) posArr.unshift(f.jobTitle);
          const posOpts = [{ value: "", label: "— select position —" }, ...posArr.map((p) => ({ value: p, label: p }))];
          return (<>
            <Field label="Department" hint="Managed in Settings → Departments"><Select value={f.department} onChange={set("department")} options={deptOpts} /></Field>
            <Field label="Job title / position" required hint="Positions come from the selected department"><Select value={f.jobTitle} onChange={set("jobTitle")} options={posOpts} /></Field>
          </>);
        })()}
        <Field label="Contract type"><Select value={f.contractType} onChange={set("contractType")} options={CONTRACT_TYPES} /></Field>
        {isAdmin && <Field label="Access role" hint="What this person can see & do once they sign in. Takes effect next time they sign in."><Select value={f.role || "staff"} onChange={set("role")} options={roleOptions} /></Field>}
        <Field label="Status" hint={f.status === "Terminated" ? "Use Reinstate on the Former staff tab to bring them back" : "To end employment, use Terminate on the register"}><Select value={f.status} onChange={set("status")} disabled={f.status === "Terminated"} options={f.status === "Terminated" ? EMP_STATUSES : EMP_STATUSES.filter((x) => x !== "Terminated")} /></Field>
        <Field label="Date joined"><Input type="date" value={f.employmentDate} onChange={set("employmentDate")} /></Field>
        <Field label="Gross monthly salary (UGX)" hint="PAYE & NSSF are computed automatically"><Input type="number" value={f.grossSalary} onChange={set("grossSalary")} /></Field>
        <Field label="PAYE deduction" hint={isHrOrAdmin(ctx) ? (f.payeOff ? "Off — no PAYE is deducted for this person on payroll" : "On — PAYE is deducted on payroll") : "Set by HR & Admin"}>
          <Select value={f.payeOff ? "off" : "on"} disabled={!isHrOrAdmin(ctx)} onChange={(e) => setF((s) => ({ ...s, payeOff: e.target.value === "off" }))} options={[{ value: "on", label: "On — deduct PAYE" }, { value: "off", label: "Off — no PAYE deduction" }]} />
        </Field>
        <Field label="NSSF deduction" hint={isHrOrAdmin(ctx) ? (f.nssfOff ? "Off — no NSSF 5% deducted and no employer 10% on payroll" : "On — NSSF 5% deducted, employer adds 10%") : "Set by HR & Admin"}>
          <Select value={f.nssfOff ? "off" : "on"} disabled={!isHrOrAdmin(ctx)} onChange={(e) => setF((s) => ({ ...s, nssfOff: e.target.value === "off" }))} options={[{ value: "on", label: "On — deduct NSSF" }, { value: "off", label: "Off — no NSSF deduction" }]} />
        </Field>
        <Field label="Employer type (PAYE basis)" hint="Primary → progressive URA bands. Secondary → flat 40% (Global Link is not this person's main employer)."><Select value={f.employerType || "primary"} onChange={set("employerType")} options={[{ value: "primary", label: "Primary employer — progressive PAYE" }, { value: "secondary", label: "Secondary employer — 40% flat" }]} /></Field>
        {/* Requisition first approval is done by Finance Officers (any of them), so
            the old "Field supervisor" flag and supervisor pools are no longer set here. */}
        <Field label="Position (full title)" full><Input value={f.position} onChange={set("position")} placeholder="e.g. Deputy Chief ICT Officer, Directorate of ICT" /></Field>

        {canManageLogin && <LoginAccessSection ctx={ctx} empId={id} />}

        <FieldsetTitle>Origin</FieldsetTitle>
        <Field label="Region of origin"><Input value={f.origin.region} onChange={setN("origin", "region")} /></Field>
        <Field label="District of origin"><Input value={f.origin.district} onChange={setN("origin", "district")} /></Field>
        <Field label="County of origin"><Input value={f.origin.county} onChange={setN("origin", "county")} /></Field>
        <Field label="Village of origin"><Input value={f.origin.village} onChange={setN("origin", "village")} /></Field>

        <FieldsetTitle>Residence</FieldsetTitle>
        <Field label="Residence district"><Input value={f.residence.district} onChange={setN("residence", "district")} /></Field>
        <Field label="Residence county"><Input value={f.residence.county} onChange={setN("residence", "county")} /></Field>
        <Field label="Residence sub county"><Input value={f.residence.subCounty} onChange={setN("residence", "subCounty")} /></Field>
        <Field label="Residence parish"><Input value={f.residence.parish} onChange={setN("residence", "parish")} /></Field>
        <Field label="Residence village"><Input value={f.residence.village} onChange={setN("residence", "village")} /></Field>

        <FieldsetTitle>Contact</FieldsetTitle>
        <Field label="Postal address" full><Input value={f.contact.postalAddress} onChange={setN("contact", "postalAddress")} /></Field>
        <Field label="Telephone"><Input value={f.contact.telephone} onChange={setN("contact", "telephone")} /></Field>
        <Field label="Mobile"><Input value={f.contact.mobile} onChange={setN("contact", "mobile")} /></Field>
        <Field label="Contact email"><Input value={f.contact.email} onChange={setN("contact", "email")} /></Field>
        <Field label="Contact district"><Input value={f.contact.district} onChange={setN("contact", "district")} /></Field>

        <FieldsetTitle>Statutory & bank</FieldsetTitle>
        <Field label="TIN" required><Input value={f.tin} onChange={set("tin")} /></Field>
        <Field label="NSSF number" required><Input value={f.nssfNumber} onChange={set("nssfNumber")} /></Field>
        <Field label="Bank" required><Input value={f.bankName} onChange={set("bankName")} /></Field>
        <Field label="Bank account" required><Input value={f.bankAccount} onChange={set("bankAccount")} /></Field>
        <Field label="Bank branch"><Input value={f.bankBranch || ""} onChange={set("bankBranch")} /></Field>
        <Field label="Other advance deduction (UGX)" hint="Manual monthly deduction (approved advances recover automatically)"><Input type="number" value={f.advanceDeductions || 0} onChange={set("advanceDeductions")} /></Field>
        <Field label="Annual leave taken (days)"><Input type="number" value={f.annualUsed} onChange={set("annualUsed")} /></Field>
        <Field label="Sick leave taken (days)"><Input type="number" value={f.sickUsed} onChange={set("sickUsed")} /></Field>

        <FieldsetTitle>Terms of Employment</FieldsetTitle>
        <Field label="Terms of employment"><Select value={f.terms.terms} onChange={setN("terms", "terms")} options={TERMS_TYPES} /></Field>
        <Field label="Start date"><Input type="date" value={f.terms.startDate} onChange={setN("terms", "startDate")} /></Field>
        <Field label="End date"><Input type="date" value={f.terms.endDate} onChange={setN("terms", "endDate")} /></Field>
        <Field label="Entry salary"><Input value={f.terms.entrySalary} onChange={setN("terms", "entrySalary")} /></Field>
        <Field label="Appointment authority"><Input value={f.terms.appointmentAuthority} onChange={setN("terms", "appointmentAuthority")} /></Field>
        <Field label="Source of payment"><Input value={f.terms.sourceOfPayment} onChange={setN("terms", "sourceOfPayment")} /></Field>

        <FieldsetTitle>Emergency contact</FieldsetTitle>
        <Field label="Contact name"><Input value={f.emergencyName} onChange={set("emergencyName")} /></Field>
        <Field label="Relationship"><Input value={f.emergencyRelation} onChange={set("emergencyRelation")} /></Field>
        <Field label="Contact phone" full><Input value={f.emergencyPhone} onChange={set("emergencyPhone")} /></Field>

        <FieldsetTitle>Next of kin</FieldsetTitle>
        <Field label="Next of kin"><Input value={f.nextOfKinName || ""} onChange={set("nextOfKinName")} /></Field>
        <Field label="Next of kin details" full hint="Relationship, phone and address"><Input value={f.nextOfKinDetails || ""} onChange={set("nextOfKinDetails")} /></Field>

        <FieldsetTitle>Next of kin</FieldsetTitle>
        <Field label="Next of kin"><Input value={f.nextOfKinName || ""} onChange={set("nextOfKinName")} /></Field>
        <Field label="Next of kin details" full hint="Relationship, phone and address"><Input value={f.nextOfKinDetails || ""} onChange={set("nextOfKinDetails")} /></Field>

        <Repeater label="Academic Qualifications" Icon={GraduationCap} value={f.academicQualifications} onChange={setArr("academicQualifications")} fields={REPEATER_SCHEMAS.academicQualifications} />
        <Repeater label="Bank Details" Icon={Landmark} value={f.bankDetails} onChange={setArr("bankDetails")} fields={REPEATER_SCHEMAS.bankDetails} />
        <Repeater label="Employment History" Icon={Briefcase} value={f.employmentHistory} onChange={setArr("employmentHistory")} fields={REPEATER_SCHEMAS.employmentHistory} />
        <Repeater label="Professional Specialization" Icon={Award} value={f.professionalSpecialization} onChange={setArr("professionalSpecialization")} fields={REPEATER_SCHEMAS.professionalSpecialization} />
        <Repeater label="Professional Membership" Icon={ShieldCheck} value={f.professionalMembership} onChange={setArr("professionalMembership")} fields={REPEATER_SCHEMAS.professionalMembership} />
        <Repeater label="Children / Dependants" Icon={Baby} value={f.children} onChange={setArr("children")} fields={REPEATER_SCHEMAS.children} />
        <Repeater label="Next of Kin" Icon={HeartHandshake} value={f.nextOfKin} onChange={setArr("nextOfKin")} fields={REPEATER_SCHEMAS.nextOfKin} />
      </div>
    </Modal>
  );
}

/* ================================= Leave ================================= */
// Return-to-work status for an approved leave: scheduled (future), on leave
// (currently out), due back (ended, not reported), or returned.
function leaveBackStatus(l) {
  if (l.status !== "Approved") return null;
  if (l.returnedAt) return { key: "returned", label: `Reported back ${fmtDate(l.returnedAt)}`, tone: "success" };
  if (l.endDate < TODAY) return { key: "due", label: "Due back — not reported", tone: "danger" };
  if (l.startDate <= TODAY && l.endDate >= TODAY) return { key: "on", label: "On leave", tone: "info" };
  return { key: "scheduled", label: "Scheduled", tone: "muted" };
}
const TypeTag = ({ type }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 9px", borderRadius: 20, background: "var(--surface-2)", fontSize: 11.5, fontWeight: 600, color: "var(--text-2)" }}>
    <span style={{ width: 8, height: 8, borderRadius: "50%", background: (LEAVE_COLORS[type] || "var(--muted)"), flex: "none" }} />{type}
  </span>
);

function Leave({ ctx }) {
  const [tab, setTab] = useState("requests");
  // Logging other people's return to work is a leave-management action.
  const tabs = [["requests", "Requests", CalendarDays], ["rota", "Leave rota", ClipboardCheck], ...(canDo(ctx, "approveLeave") ? [["back", "Report back to work", CalendarCheck]] : [])];
  return (
    <>
      <div style={{ display: "inline-flex", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 10, padding: 3, gap: 3, marginBottom: 16, flexWrap: "wrap" }}>
        {tabs.map(([id, label, Icon]) => (
          <button key={id} onClick={() => setTab(id)}
            style={{ display: "flex", alignItems: "center", gap: 7, padding: "7px 14px", borderRadius: 8, border: "none", fontWeight: 600, fontSize: 13, background: tab === id ? "var(--bg-elevated)" : "transparent", color: tab === id ? "var(--text)" : "var(--text-2)", boxShadow: tab === id ? "var(--shadow)" : "none" }}>
            <Icon size={15} />{label}
          </button>
        ))}
      </div>
      {tab === "requests" && <LeaveRequests ctx={ctx} />}
      {tab === "rota" && <LeaveRota ctx={ctx} />}
      {tab === "back" && canDo(ctx, "approveLeave") && <ReportBack ctx={ctx} />}
    </>
  );
}

// Confirm an HR & Admin leave decision, with an optional comment that is kept
// on the request, shown to the employee and included in their email.
function LeaveDecisionModal({ ctx, l, decision, onDecide }) {
  const emp = ctx.empById(l.empId);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const approve = decision === "Approved";
  const go = async () => {
    if (busy) return;
    setBusy(true);
    try { await onDecide(l, decision, note); ctx.setModal(null); }
    catch (e) { setBusy(false); alert("Couldn't save the decision.\n\n" + (e && e.message ? e.message : "")); }
  };
  return (
    <Modal title={approve ? "Approve leave request" : "Reject leave request"} sub={emp ? `${emp.firstName} ${emp.lastName}${emp.jobTitle ? " · " + emp.jobTitle : ""}` : l.empId} onClose={() => !busy && ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)} disabled={busy}>Cancel</Btn><Btn onClick={go} disabled={busy} style={approve ? { background: "var(--success)", color: "#fff", borderColor: "var(--success)" } : { background: "var(--danger)", color: "#fff", borderColor: "var(--danger)" }}>{approve ? <Check size={15} /> : <X size={15} />}{busy ? "Saving…" : approve ? "Approve" : "Reject"}</Btn></>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 13, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 14px" }}>
          <div><div style={labelStyle}>Leave type</div><div style={{ marginTop: 3 }}><TypeTag type={l.type} /></div></div>
          <div><div style={labelStyle}>Days</div><div style={{ marginTop: 3, fontWeight: 600 }}>{l.days}</div></div>
          <div style={{ gridColumn: "1 / -1" }}><div style={labelStyle}>Period</div><div style={{ marginTop: 3 }}>{fmtDate(l.startDate)} → {fmtDate(l.endDate)}</div></div>
          {l.reason && <div style={{ gridColumn: "1 / -1" }}><div style={labelStyle}>Reason given</div><div style={{ marginTop: 3, color: "var(--text-2)" }}>{l.reason}</div></div>}
        </div>
        <Field label="Comment (optional)" hint="Kept on the request and shared with the employee in their notification.">
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={1000} style={{ ...controlStyle, minHeight: 74, resize: "vertical" }} placeholder={approve ? "e.g. Get well soon — submit the medical form on return" : "e.g. Overlaps with the station audit; please pick other dates"} />
        </Field>
      </div>
    </Modal>
  );
}

function LeaveRequests({ ctx }) {
  const { store, empById, reload, setModal } = ctx;
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const pend = store.leave.filter((l) => l.status === "Pending").length;
  const appr = store.leave.filter((l) => l.status === "Approved").length;
  const daysTaken = store.leave.filter((l) => l.status === "Approved").reduce((s, l) => s + (l.days || 0), 0);
  const avgAnnual = store.employees.length
    ? Math.round(store.employees.reduce((s, e) => s + deriveLeaveBalance(e, "Annual").remaining, 0) / store.employees.length) : 0;

  let list = [...store.leave].sort((a, b) => (b.requestedAt || "").localeCompare(a.requestedAt || ""));
  if (statusFilter) list = list.filter((l) => l.status === statusFilter);
  if (typeFilter) list = list.filter((l) => l.type === typeFilter);

  const decide = async (l, decision, note = "") => {
    const comment = String(note || "").trim();
    await leaveApi.update(l.id, { status: decision, decidedBy: actorName(ctx), decidedAt: TODAY, decisionNote: comment });
    notifyApi.send("leave_decision", l.empId, { decision, type: l.type, startDate: l.startDate, endDate: l.endDate, days: l.days, decidedBy: actorName(ctx), note: comment || undefined });
    if (decision === "Approved" && l.type === "Annual") {
      const e = empById(l.empId);
      if (e) await employeesApi.update(e.id, { annualUsed: (e.annualUsed || 0) + (l.days || 0) });
    }
    await reload();
  };
  const reportBack = async (l) => { await leaveApi.update(l.id, { returnedAt: TODAY }); await reload(); };

  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={CalendarDays} label="Pending" value={pend} meta="awaiting decision" tone="accent" />
        <StatCard Icon={Check} label="Approved" value={appr} meta={`${daysTaken} days total`} tone="success" />
        <StatCard Icon={Users} label="Avg annual left" value={`${avgAnnual} days`} meta={`of ${LEAVE_TYPES.Annual.entitlement} statutory`} tone="brand" />
      </div>
      <Toolbar>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} options={[{ value: "", label: "All statuses" }, "Pending", "Approved", "Rejected"]} style={{ width: "auto" }} />
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} options={[{ value: "", label: "All leave types" }, ...Object.keys(LEAVE_TYPES)]} style={{ width: "auto" }} />
      </Toolbar>
      <Card>
        <DataTable
          columns={[
            { label: "Employee", render: (l) => <EmpCell emp={empById(l.empId)} /> },
            { label: "Type", render: (l) => <TypeTag type={l.type} /> },
            { label: "Period", render: (l) => `${fmtDate(l.startDate)} → ${fmtDate(l.endDate)}` },
            { label: "Days", num: true, render: (l) => l.days },
            { label: "Status", render: (l) => { const b = leaveBackStatus(l); return <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}><Pill tone={leaveTone[l.status]}>{l.status}</Pill>{b && b.key !== "scheduled" && <Pill tone={b.tone}>{b.label}</Pill>}</div>; } },
            { label: "Reason", render: (l) => <div><span style={{ color: "var(--text-2)" }}>{l.reason || "—"}</span>{l.decisionNote ? <div style={{ fontSize: 12, color: "var(--text-2)", marginTop: 4 }}><b style={{ color: "var(--text)" }}>HR comment:</b> {l.decisionNote}{l.decidedBy ? <span style={{ color: "var(--muted)" }}> — {l.decidedBy}</span> : null}</div> : null}</div> },
            { label: "", render: (l) => (
              l.status === "Pending" ? (canDo(ctx, "approveLeave") ? (
                <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                  <Btn size="sm" variant="success" onClick={() => setModal(() => (cc) => <LeaveDecisionModal ctx={cc} l={l} decision="Approved" onDecide={decide} />)}><Check size={13} />Approve</Btn>
                  <Btn size="sm" variant="danger" onClick={() => setModal(() => (cc) => <LeaveDecisionModal ctx={cc} l={l} decision="Rejected" onDecide={decide} />)}><X size={13} />Reject</Btn>
                </div>
              ) : <div style={{ textAlign: "right", fontSize: 12, color: "var(--muted)" }}>Awaiting HR</div>) : (
                <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                  {canDo(ctx, "approveLeave") && l.status === "Approved" && !l.returnedAt && !LEAVE_TYPES[l.type]?.duty && <Btn size="sm" variant="success" onClick={() => reportBack(l)} title="Mark reported back to work"><CalendarCheck size={13} />Report back</Btn>}
                  {canDo(ctx, "deleteRecords") && <Btn size="sm" variant="danger" onClick={() => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={leaveApi} id={l.id} label={l.id} />)}><Trash2 size={13} /></Btn>}
                </div>
              )
            )},
          ]}
          rows={list}
          empty="No leave requests found."
        />
      </Card>
    </>
  );
}

/* ------------------------------ Leave rota ------------------------------- */
function LeaveRota({ ctx }) {
  const { store, empById } = ctx;
  const [monthKey, setMonthKey] = useState(CURRENT_MONTH);
  const [y, m] = monthKey.split("-").map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const monthStart = `${monthKey}-01`;
  const monthEnd = `${monthKey}-${String(daysInMonth).padStart(2, "0")}`;
  const approved = store.leave.filter((l) => l.status === "Approved" && l.startDate <= monthEnd && l.endDate >= monthStart)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const dayOf = (dateStr, fallback) => { if (!dateStr || dateStr.slice(0, 7) !== monthKey) return fallback; return Number(dateStr.slice(8, 10)); };
  const onLeaveToday = store.leave.filter((l) => l.status === "Approved" && !l.returnedAt && l.startDate <= TODAY && l.endDate >= TODAY);
  const monthLabelStr = new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={CalendarCheck} label="On leave today" value={onLeaveToday.length} meta={fmtDate(TODAY)} tone="info" />
        <StatCard Icon={CalendarDays} label={`Absences in ${monthLabelStr.split(" ")[0]}`} value={approved.length} meta="approved leave overlapping" tone="brand" />
        <StatCard Icon={Users} label="Available today" value={Math.max(0, store.employees.filter((e) => e.status !== "Terminated").length - onLeaveToday.length)} meta="staff at work" tone="success" />
      </div>
      <Banner Icon={ClipboardCheck}>Leave rota — a roster of approved leave. Each bar shows who is away and when across the month; use it to plan cover. Colours match the leave type.</Banner>
      <Card>
        <CardHead title={`Leave rota — ${monthLabelStr}`} right={<div style={{ display: "flex", gap: 6 }}>
          <Btn size="sm" onClick={() => setMonthKey(addMonth(monthKey, -1))}><ChevronLeft size={15} /></Btn>
          <Btn size="sm" onClick={() => setMonthKey(CURRENT_MONTH)}>Today</Btn>
          <Btn size="sm" onClick={() => setMonthKey(addMonth(monthKey, 1))}><ChevronRight size={15} /></Btn>
        </div>} />
        <div style={{ overflowX: "auto", padding: "8px 0 4px" }}>
          <div style={{ minWidth: 720 }}>
            {/* day header */}
            <div style={{ display: "grid", gridTemplateColumns: `180px repeat(${daysInMonth}, 1fr)`, alignItems: "center", padding: "0 14px", borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: ".05em" }}>Employee</div>
              {Array.from({ length: daysInMonth }, (_, i) => {
                const d = new Date(y, m - 1, i + 1); const we = d.getDay() === 0;
                return <div key={i} style={{ textAlign: "center", fontSize: 9.5, padding: "6px 0", color: we ? "var(--muted)" : "var(--text-2)", fontFamily: "var(--font-mono)" }}>{i + 1}</div>;
              })}
            </div>
            {approved.length === 0 && <div style={{ padding: "26px 14px", color: "var(--muted)", fontSize: 13 }}>No approved leave overlapping {monthLabelStr}.</div>}
            {approved.map((l) => {
              const startD = dayOf(l.startDate, 1);
              const endD = dayOf(l.endDate, daysInMonth);
              const s = clamp(startD, 1, daysInMonth), e = clamp(endD, 1, daysInMonth);
              const emp = empById(l.empId);
              const color = LEAVE_COLORS[l.type] || "var(--brand)";
              const returned = !!l.returnedAt;
              return (
                <div key={l.id} style={{ display: "grid", gridTemplateColumns: `180px repeat(${daysInMonth}, 1fr)`, alignItems: "center", padding: "7px 14px", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ minWidth: 0, paddingRight: 8 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{emp ? fullName(emp) : l.empId}</div>
                    <div style={{ fontSize: 10.5, color: "var(--muted)" }}>{l.type}</div>
                  </div>
                  <div style={{ gridColumn: `${1 + s} / ${2 + e}`, height: 22, borderRadius: 6, background: color, opacity: returned ? 0.45 : 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10.5, fontWeight: 600, position: "relative" }}
                    title={`${l.type} · ${fmtDate(l.startDate)} → ${fmtDate(l.endDate)}${returned ? " · reported back" : ""}`}>
                    {(e - s) >= 2 ? (returned ? "✓ back" : l.type) : ""}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>
      {/* type legend */}
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 12, padding: "0 4px" }}>
        {Object.keys(LEAVE_COLORS).map((t) => (
          <span key={t} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11.5, color: "var(--text-2)" }}>
            <span style={{ width: 12, height: 12, borderRadius: 3, background: LEAVE_COLORS[t] }} />{t}
          </span>
        ))}
      </div>
    </>
  );
}

/* -------------------------- Report back to work -------------------------- */
function ReportBack({ ctx }) {
  const { store, empById, reload } = ctx;
  const approved = store.leave.filter((l) => l.status === "Approved" && !LEAVE_TYPES[l.type]?.duty);
  const pendingBack = approved.filter((l) => !l.returnedAt).sort((a, b) => a.endDate.localeCompare(b.endDate));
  const returned = approved.filter((l) => l.returnedAt).sort((a, b) => (b.returnedAt || "").localeCompare(a.returnedAt || ""));
  const due = pendingBack.filter((l) => l.endDate < TODAY);
  const reportBack = async (l) => { await leaveApi.update(l.id, { returnedAt: TODAY }); await reload(); };

  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={AlertTriangle} label="Due back" value={due.length} meta="leave ended, not reported" tone={due.length ? "danger" : "success"} />
        <StatCard Icon={CalendarDays} label="Awaiting return" value={pendingBack.length} meta="approved, still out" tone="accent" />
        <StatCard Icon={CalendarCheck} label="Reported back" value={returned.length} meta="returns logged" tone="success" />
      </div>
      <Banner Icon={CalendarCheck}>Report back to work — when a staff member resumes duty after leave, log their return here (or they can do it from their portal). Leave that has ended without a return is flagged <b>Due back</b>.</Banner>
      <Card>
        <CardHead title="Awaiting report-back" />
        <DataTable
          columns={[
            { label: "Employee", render: (l) => <EmpCell emp={empById(l.empId)} /> },
            { label: "Type", render: (l) => <TypeTag type={l.type} /> },
            { label: "Leave period", render: (l) => `${fmtDate(l.startDate)} → ${fmtDate(l.endDate)}` },
            { label: "Return status", render: (l) => { const b = leaveBackStatus(l); return <Pill tone={b.tone}>{b.label}</Pill>; } },
            { label: "", render: (l) => <div style={{ display: "flex", justifyContent: "flex-end" }}><Btn size="sm" variant="success" onClick={() => reportBack(l)}><CalendarCheck size={13} />Report back to work</Btn></div> },
          ]}
          rows={pendingBack}
          empty="No staff currently out on leave."
        />
      </Card>
      {returned.length > 0 && (
        <Card style={{ marginTop: 16 }}>
          <CardHead title="Recently reported back" />
          <DataTable
            columns={[
              { label: "Employee", render: (l) => <EmpCell emp={empById(l.empId)} /> },
              { label: "Type", render: (l) => <TypeTag type={l.type} /> },
              { label: "Leave period", render: (l) => `${fmtDate(l.startDate)} → ${fmtDate(l.endDate)}` },
              { label: "Reported back", render: (l) => <Pill tone="success">{fmtDate(l.returnedAt)}</Pill> },
            ]}
            rows={returned}
            empty=""
          />
        </Card>
      )}
    </>
  );
}

function LeaveForm({ ctx, lockEmpId }) {
  const emps = ctx.store.employees;
  const [f, setF] = useState({ empId: lockEmpId || emps[0]?.id || "", type: "Annual", startDate: TODAY, endDate: TODAY, days: "", reason: "" });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const lockedEmp = lockEmpId ? ctx.empById(lockEmpId) : null;
  // Lock while saving so repeated taps can't submit the same request twice.
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (busy) return;
    if (!f.empId || !f.type || !f.startDate || !f.endDate) return alert("Employee, type and dates are required.");
    const days = Number(f.days) || workingDaysBetween(f.startDate, f.endDate);
    setBusy(true);
    try {
      await leaveApi.create({ empId: f.empId, type: f.type, startDate: f.startDate, endDate: f.endDate, days, reason: f.reason, status: "Pending", requestedAt: TODAY, decidedBy: "", decidedAt: "", returnedAt: "" });
      ctx.setModal(null);
      ctx.reload().catch(() => {});
    } catch (e) { setBusy(false); alert("Couldn't submit the leave request.\n\n" + (e && e.message ? e.message : "")); }
  };
  return (
    <Modal title="New leave request" sub="Logged as pending for HR approval" onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" onClick={submit} disabled={busy}><Check size={15} />{busy ? "Submitting…" : "Submit request"}</Btn></>}>
      <div style={formGrid}>
        {lockedEmp
          ? <Field label="Employee" full><div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 11px", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", background: "var(--surface)" }}><Avatar emp={lockedEmp} size={28} /><span style={{ fontWeight: 600 }}>{fullName(lockedEmp)}</span><span style={{ color: "var(--muted)", fontSize: 12 }}>· {lockedEmp.id}</span></div></Field>
          : <Field label="Employee" required full><Select value={f.empId} onChange={set("empId")} options={emps.map((e) => ({ value: e.id, label: `${fullName(e)} · ${e.id}` }))} /></Field>}
        <Field label="Leave type" required><Select value={f.type} onChange={set("type")} options={Object.keys(LEAVE_TYPES)} /></Field>
        <Field label="Working days" hint="Blank = auto-count Mon–Fri"><Input type="number" value={f.days} onChange={set("days")} /></Field>
        <Field label="Start date" required><Input type="date" value={f.startDate} onChange={set("startDate")} /></Field>
        <Field label="End date" required><Input type="date" value={f.endDate} onChange={set("endDate")} /></Field>
        <Field label="Reason" full><Textarea value={f.reason} onChange={set("reason")} /></Field>
      </div>
    </Modal>
  );
}

/* =============================== Attendance ============================== */
function Attendance({ ctx }) {
  const { store, empById, setModal } = ctx;
  // The register opens on today's clock-ins; pick another day (or clear the
  // date for every day) and narrow by name or site.
  const [day, setDay] = useState(TODAY);
  const [q, setQ] = useState("");
  const shiftDay = (n) => { const d = new Date((day || TODAY) + "T00:00:00"); d.setDate(d.getDate() + n); setDay(localYmd(d)); };
  const onDay = day ? store.attendance.filter((a) => a.date === day) : store.attendance;
  const today = onDay;
  const field = today.filter((a) => a.status === "Field").length;
  const verified = today.filter((a) => a.withinFence).length;
  const ot = today.reduce((s, a) => s + (Number(a.overtime) || 0), 0);
  const needle = q.trim().toLowerCase();
  const list = onDay.filter((a) => {
    if (!needle) return true;
    const e = empById(a.empId);
    return [e ? `${e.firstName} ${e.lastName}` : "", a.empId, a.site, e && e.jobTitle].some((x) => String(x || "").toLowerCase().includes(needle));
  }).sort((a, b) => (b.date + b.clockIn).localeCompare(a.date + a.clockIn));
  const dayLabel = day ? (day === TODAY ? "today" : fmtDate(day)) : "all dates";
  return (
    <>
      <ClockInCard ctx={ctx} />
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", margin: "16px 0" }}>
        <StatCard Icon={Clock} label={day === TODAY ? "Clocked in today" : "Clocked in"} value={today.length} meta={day ? fmtDate(day) : "all dates"} tone="brand" />
        <StatCard Icon={LocateFixed} label="Geo-verified" value={verified} meta={`${today.length - verified} outside / no GPS`} tone="success" />
        <StatCard Icon={Navigation} label="On field sites" value={field} meta="away from head office" tone="accent" />
        <StatCard Icon={TrendingUp} label="Overtime hours" value={ot.toFixed(1)} meta={`${dayLabel}, across crews`} tone="warning" />
      </div>
      <Card>
        <CardHead title="Clock-in register" sub={`${list.length} clock-in${list.length === 1 ? "" : "s"} · ${dayLabel}`} right={
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
            <div style={{ position: "relative" }}><Search size={13} style={{ position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or site…" style={{ width: 170, padding: "6px 8px 6px 26px", fontSize: 12.5 }} /></div>
            <Btn size="sm" onClick={() => shiftDay(-1)} title="Previous day" aria-label="Previous day"><ChevronLeft size={14} /></Btn>
            <Input type="date" value={day} max={TODAY} onChange={(e) => setDay(e.target.value)} style={{ width: 150, padding: "6px 8px", fontSize: 12.5 }} aria-label="Date" />
            <Btn size="sm" onClick={() => shiftDay(1)} disabled={!day || day >= TODAY} title="Next day" aria-label="Next day"><ChevronRight size={14} /></Btn>
            {day !== TODAY && <Btn size="sm" onClick={() => setDay(TODAY)}>Today</Btn>}
            {day && <Btn size="sm" onClick={() => setDay("")} title="Show every day">All dates</Btn>}
          </div>} />
        <DataTable
          columns={[
            { label: "Employee", render: (a) => <EmpCell emp={empById(a.empId)} /> },
            { label: "Date", render: (a) => fmtDate(a.date) },
            { label: "In", render: (a) => a.clockIn || "—" },
            { label: "Out", render: (a) => a.clockOut || "—" },
            { label: "Site", render: (a) => a.site },
            { label: "GPS location", render: (a) => a.lat != null
              ? <div><span className="mono" style={{ fontSize: 12 }}>{a.lat.toFixed(6)}, {a.lng.toFixed(6)}</span><div style={{ fontSize: 11, color: "var(--muted)" }}>±{Math.round(a.accuracy || 0)} m · {a.method || "GPS"}</div></div>
              : <span style={{ color: "var(--muted)" }}>—</span> },
            { label: "Geo-fence", render: (a) => <GeoPill a={a} /> },
            { label: "Photo", render: (a) => a.photo
              ? <img src={a.photo} alt="clock-in" onClick={() => setModal(() => () => <PhotoViewer photo={a.photo} emp={empById(a.empId)} rec={a} onClose={() => setModal(null)} />)} style={{ width: 32, height: 32, objectFit: "cover", borderRadius: 7, border: "1px solid var(--border)", cursor: "pointer" }} />
              : <span style={{ color: "var(--muted)" }}>—</span> },
            { label: "Status", render: (a) => <Pill tone={attTone[a.status]}>{a.status}</Pill> },
            { label: "OT", num: true, render: (a) => (Number(a.overtime) || 0).toFixed(1) },
            { label: "", render: (a) => <div style={{ display: "flex", justifyContent: "flex-end" }}>{canDo(ctx, "deleteRecords") && <Btn size="sm" variant="danger" onClick={() => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={attendanceApi} id={a.id} label={a.id} />)}><Trash2 size={13} /></Btn>}</div> },
          ]}
          rows={list}
          empty={needle ? "No clock-ins match your search." : day ? `No clock-ins on ${fmtDate(day)}.` : "No attendance logged yet."}
        />
      </Card>
    </>
  );
}

function ClockInCard({ ctx }) {
  const emps = ctx.store.employees.filter((e) => e.status !== "Terminated");
  // Default to the person who is signed in (so "Signed in as" matches reality),
  // falling back to the first staff member only if their record isn't available.
  const meId = (ctx.currentEmp && ctx.currentEmp.id) || (ctx.auth && ctx.auth.empId) || "";
  // Only roles that may log attendance for others can pick a different person;
  // everyone else is locked to clocking themselves in.
  const canOthers = canDo(ctx, "manageAttendance");
  const [empId, setEmpId] = useState((meId && emps.some((e) => e.id === meId) ? meId : emps[0]?.id) || "");
  const effId = canOthers ? empId : (meId && emps.some((e) => e.id === meId) ? meId : empId);
  const emp = ctx.empById(effId);
  const already = ctx.store.attendance.find((a) => a.empId === effId && a.date === TODAY);
  return (
    <Card style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16, padding: "18px 20px" }}>
        <div style={{ width: 46, height: 46, borderRadius: 12, flex: "none", display: "grid", placeItems: "center", background: "rgba(138,86,64,.12)", color: "var(--brand)" }}><Smartphone size={22} /></div>
        <div style={{ minWidth: 220, flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text)" }}>Clock in with your location</div>
          <div style={{ color: "var(--text-2)", fontSize: 12.5, marginTop: 2 }}>Staff capture attendance on their phone; the GPS point is verified against the site geofence.</div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 4 }}>Signed in as</div>
            <Select value={effId} onChange={(e) => setEmpId(e.target.value)} disabled={!canOthers} title={canOthers ? undefined : "You can only clock yourself in"} options={(canOthers ? emps : emps.filter((e) => e.id === effId)).map((e) => ({ value: e.id, label: `${e.firstName} ${e.lastName}` }))} style={{ width: "auto", ...(canOthers ? {} : { opacity: 0.7, cursor: "not-allowed" }) }} />
          </div>
          <Btn variant="primary" onClick={() => ctx.setModal(() => (cc) => <ClockInModal ctx={cc} empId={effId} />)} style={{ height: 38 }}><LocateFixed size={16} />Capture location &amp; clock in</Btn>
        </div>
      </div>
      {already && (
        <div style={{ padding: "10px 20px", borderTop: "1px solid var(--border)", background: "var(--surface)", fontSize: 12.5, color: "var(--text-2)", display: "flex", alignItems: "center", gap: 8 }}>
          <Check size={15} style={{ color: "var(--success)" }} /> {emp ? emp.firstName : "Staff"} already clocked in today at {already.clockIn} — {(() => { const s = geoVerdictOf(already); return s === "in" ? `verified within ${already.geoSite}` : s === "near" ? `${already.geoSite} · weak GPS ±${Math.round(already.accuracy || 0)} m` : already.lat != null ? `outside geofence (${formatDistance(already.distanceM)})` : "no location captured"; })()}.
        </div>
      )}
    </Card>
  );
}

function FenceMap({ match, pos }) {
  const g = match.fence;
  const bearing = Math.atan2(pos.lng - g.lng, pos.lat - g.lat);
  const ratio = Math.min(1.3, (match.distanceM || 0) / g.radius || 0);
  const cx = 100, cy = 70, R = 40;
  const px = cx + Math.sin(bearing) * R * ratio;
  const py = cy - Math.cos(bearing) * R * ratio;
  const state = match.verdict || (match.within ? "in" : "out");
  const col = state === "in" ? "var(--success)" : state === "near" ? "var(--warning)" : "var(--danger)";
  const fill = state === "in" ? "rgba(18,137,78,.10)" : state === "near" ? "rgba(201,153,30,.12)" : "rgba(194,58,41,.08)";
  return (
    <svg viewBox="0 0 200 150" style={{ width: "100%", maxWidth: 280, background: "var(--surface)", borderRadius: 10, border: "1px solid var(--border)" }} aria-label="Geofence position">
      <circle cx={cx} cy={cy} r={R} fill={fill} stroke={col} strokeWidth="1.5" strokeDasharray="4 3" />
      <circle cx={cx} cy={cy} r="3" fill="var(--text-2)" />
      <line x1={cx} y1={cy} x2={px} y2={py} stroke="var(--border-strong)" strokeWidth="1" />
      <circle cx={px} cy={py} r="5.5" fill={col} stroke="#fff" strokeWidth="1.5" />
      <text x={cx} y={cy + R + 16} textAnchor="middle" fontSize="8.5" fill="var(--muted)">{g.name} · {g.radius} m fence</text>
    </svg>
  );
}

function PhotoViewer({ photo, emp, rec, onClose }) {
  return (
    <Modal title="Clock-in photo" sub={emp ? `${fullName(emp)} · ${fmtDate(rec.date)} ${rec.clockIn || ""}` : ""} onClose={onClose}
      footer={<Btn variant="primary" onClick={onClose}>Close</Btn>}>
      <div style={{ textAlign: "center" }}>
        <img src={photo} alt="Clock-in" style={{ maxWidth: "100%", maxHeight: 420, borderRadius: 14, border: "1px solid var(--border)" }} />
        <div style={{ marginTop: 12 }}>
          <GeoPill a={rec} />
        </div>
        {rec.lat != null && <div style={{ marginTop: 8, fontSize: 12, color: "var(--text-2)" }} className="mono">{rec.lat.toFixed(6)}, {rec.lng.toFixed(6)} · ±{Math.round(rec.accuracy || 0)} m</div>}
      </div>
    </Modal>
  );
}

function ClockInModal({ ctx, empId }) {
  const emp = ctx.empById(empId);
  // Clock in against today's data: a new day reloads the app; otherwise fetch
  // the latest clock-ins and sites while the GPS fix is being taken.
  useEffect(() => { if (isNewDay()) { window.location.reload(); return; } ctx.reload().catch(() => {}); }, []);
  const [phase, setPhase] = useState("geo"); // geo | locating | located | error
  const [pos, setPos] = useState(null);
  const [match, setMatch] = useState(null);
  const [siteId, setSiteId] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [live, setLive] = useState(null);       // best reading so far while locating
  const watchRef = React.useRef(null);
  const timerRef = React.useRef(null);
  const bestRef = React.useRef(null);

  const stopWatch = () => {
    if (watchRef.current != null && navigator.geolocation) navigator.geolocation.clearWatch(watchRef.current);
    watchRef.current = null;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  };
  useEffect(() => stopWatch, []);
  const close = () => { stopWatch(); ctx.setModal(null); };

  // ---- location capture ----
  // A phone's first reading is often a rough network fix (hundreds of metres
  // off), which can land on a neighbouring station. Watch the GPS for up to
  // ~15 s and keep the most precise reading, finishing early once it's sharp.
  const GOOD_FIX_M = 25, MAX_WAIT_MS = 15000;
  const applyPos = (lat, lng, accuracy, method) => {
    const m = matchGeofence(lat, lng, accuracy);
    setPos({ lat, lng, accuracy, method }); setMatch(m); setSiteId(m ? m.fence.id : ""); setPhase("located");
  };
  const finish = () => {
    stopWatch();
    const b = bestRef.current;
    if (b) applyPos(b.lat, b.lng, b.accuracy, "GPS");
    else { setPhase("error"); setErrMsg("Couldn't get a GPS reading. Check that location is switched on and try again."); }
  };
  const useLocation = () => {
    setErrMsg(""); stopWatch(); bestRef.current = null; setLive(null);
    if (!navigator.geolocation) { setPhase("error"); setErrMsg("This device has no location services."); return; }
    setPhase("locating");
    watchRef.current = navigator.geolocation.watchPosition(
      (p) => {
        const r = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
        if (!bestRef.current || r.accuracy < bestRef.current.accuracy) { bestRef.current = r; setLive(r); }
        if (r.accuracy <= GOOD_FIX_M) finish();
      },
      (e) => { if (!bestRef.current) { stopWatch(); setPhase("error"); setErrMsg(e && e.message ? e.message : "Location permission was blocked."); } },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
    timerRef.current = setTimeout(finish, MAX_WAIT_MS);
  };
  // The person confirms the site when the reading fits more than one.
  const chooseSite = (id) => { setSiteId(id); if (pos) setMatch(matchGeofence(pos.lat, pos.lng, pos.accuracy, id)); };
  // One clock-in per confirmation: the button locks while saving so repeated
  // taps on a slow connection can't record the same clock-in several times.
  const [saving, setSaving] = useState(false);
  const savingRef = React.useRef(false);
  const confirm = async () => {
    if (savingRef.current) return;
    savingRef.current = true; setSaving(true);
    try {
    const now = new Date();
    const hhmm = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    const ymd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const within = match ? match.within : false;
    const verdict = match ? match.verdict : "out";
    const site = match ? match.fence.name : "Unknown";
    await attendanceApi.create({
      empId, date: ymd, clockIn: hhmm, clockOut: "", site,
      status: within ? (site.includes("Head Office") ? "Present" : "Field") : "Field",
      overtime: 0, lat: pos.lat, lng: pos.lng, accuracy: Math.round(pos.accuracy || 0),
      geoSite: site, withinFence: within, verdict, lowAccuracy: match ? match.lowAccuracy : false,
      distanceM: match ? Math.round(match.distanceM) : null, method: pos.method,
      // Audit trail when the reading fitted several sites and the person picked one.
      ...(match && match.ambiguous ? {
        siteConfirmedByUser: true,
        nearbySites: match.candidates.map((c) => ({ id: c.fence.id, name: c.fence.name, distanceM: Math.round(c.distanceM) })),
      } : {}),
    });
    close();
    ctx.reload().catch(() => {});
    } catch (e) {
      savingRef.current = false; setSaving(false);
      alert("Couldn't record your clock-in — check your connection and try again.\n\n" + (e && e.message ? e.message : ""));
    }
  };

  let footer = <Btn onClick={close}>Close</Btn>;
  if (phase === "located") footer = <><Btn onClick={close} disabled={saving}>Cancel</Btn><Btn variant="primary" onClick={confirm} disabled={saving}><Check size={15} />{saving ? "Saving…" : "Confirm clock-in"}</Btn></>;

  return (
    <Modal title="Phone clock-in" sub={emp ? `${emp.firstName} ${emp.lastName} · ${emp.jobTitle}` : ""} onClose={close} footer={footer}>

      {/* LOCATION */}
      {(phase === "geo" || phase === "error") && (
        <div style={{ textAlign: "center", padding: "4px 0" }}>
          <div style={{ width: 60, height: 60, borderRadius: 16, margin: "0 auto 14px", display: "grid", placeItems: "center", background: "rgba(138,86,64,.12)", color: "var(--brand)" }}><LocateFixed size={28} /></div>
          <div style={{ fontWeight: 600, color: "var(--text)" }}>Clock in with your GPS location</div>
          <div style={{ fontSize: 12.5, color: "var(--text-2)", margin: "6px auto 16px", maxWidth: 360 }}>Your phone's coordinates are checked against the nearest site geofence and stamped on the attendance record.</div>
          <Btn variant="primary" onClick={useLocation} style={{ margin: "0 auto" }}><Navigation size={16} />Use my current location</Btn>
          {phase === "error" && <div style={{ marginTop: 12, fontSize: 12, color: "var(--danger)" }}>{errMsg}</div>}
          {phase === "error" && <div style={{ marginTop: 10 }}><Btn size="sm" onClick={useLocation}><RefreshCw size={13} />Try again</Btn></div>}
          <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 16, maxWidth: 360, marginLeft: "auto", marginRight: "auto", lineHeight: 1.55 }}>For an accurate reading, clock in from a phone with location switched on — ideally outdoors or near a window — and allow the location permission when your browser asks.</div>
        </div>
      )}
      {phase === "locating" && (
        <div style={{ textAlign: "center", padding: "30px 0", color: "var(--text-2)" }}>
          <RefreshCw size={26} className="gla-spin" style={{ color: "var(--brand)", marginBottom: 10 }} />
          <div style={{ fontWeight: 600, color: "var(--text)" }}>Getting an accurate GPS fix…</div>
          <div style={{ fontSize: 12.5, marginTop: 4 }}>{live ? <>Current accuracy <b>±{Math.round(live.accuracy)} m</b> — improving. Stay still, ideally outdoors.</> : "Allow location access if your browser asks."}</div>
          {live && <div style={{ marginTop: 12 }}><Btn size="sm" onClick={finish}>Use this reading now</Btn></div>}
        </div>
      )}
      {phase === "located" && match && (
        <div>
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
            <FenceMap match={match} pos={pos} />
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ marginBottom: 10 }}>
                {match.verdict === "in"
                  ? <Pill tone="success">✓ Within geofence — {match.fence.name}</Pill>
                  : match.verdict === "near"
                  ? <Pill tone="warning">Within range — {match.fence.name} (weak GPS ±{Math.round(pos.accuracy || 0)} m)</Pill>
                  : <Pill tone="danger">Outside geofence — {formatDistance(match.distanceM)} from {match.fence.name}</Pill>}
              </div>
              <dl style={{ display: "grid", gridTemplateColumns: "90px 1fr", gap: "6px 12px", fontSize: 13, margin: 0 }}>
                <dt style={{ color: "var(--text-2)" }}>Coordinates</dt><dd style={{ margin: 0 }} className="mono">{pos.lat.toFixed(6)}, {pos.lng.toFixed(6)}</dd>
                <dt style={{ color: "var(--text-2)" }}>Accuracy</dt><dd style={{ margin: 0 }}>±{Math.round(pos.accuracy || 0)} m · {pos.method}</dd>
                <dt style={{ color: "var(--text-2)" }}>Nearest site</dt><dd style={{ margin: 0 }}>{match.fence.name}</dd>
                <dt style={{ color: "var(--text-2)" }}>Distance</dt><dd style={{ margin: 0 }}>{formatDistance(match.distanceM)} (fence {match.fence.radius} m)</dd>
              </dl>
            </div>
          </div>
          {match.ambiguous && (
            <div style={{ marginTop: 14, padding: "12px 14px", borderRadius: 10, background: "var(--warning-dim)", border: "1px solid var(--border)" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", marginBottom: 4 }}>Which site are you at?</div>
              <div style={{ fontSize: 12, color: "var(--text-2)", marginBottom: 8 }}>Your GPS reading (±{Math.round(pos.accuracy || 0)} m) fits more than one nearby site, so it can't tell them apart. Pick the one you're at — your choice and the nearby sites are recorded.</div>
              <Select value={siteId} onChange={(e) => chooseSite(e.target.value)} options={match.candidates.map((c) => ({ value: c.fence.id, label: `${c.fence.name} · ${formatDistance(c.distanceM)} away` }))} />
            </div>
          )}
          {match.verdict === "out" && <div style={{ marginTop: 14 }}><Banner Icon={AlertTriangle}>This point is outside the site geofence. The clock-in will be recorded and flagged for review.</Banner></div>}
          {match.verdict === "near" && <div style={{ marginTop: 14 }}><Banner Icon={AlertTriangle} tone="warning">Your GPS signal is weak (±{Math.round(pos.accuracy || 0)} m), so the exact position can't be confirmed — but it is within range of {match.fence.name}. For a sharper fix, step outside or near a window and re-capture.</Banner></div>}
          <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Btn size="sm" onClick={useLocation}><RefreshCw size={13} />Re-capture location</Btn>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Banner({ Icon = AlertTriangle, children, tone = "info" }) {
  const map = { info: ["var(--info-dim)", "var(--info)"], success: ["var(--success-dim)", "var(--success)"], warning: ["var(--warning-dim)", "var(--warning)"], danger: ["var(--danger-dim)", "var(--danger)"] };
  const [bg, fg] = map[tone] || map.info;
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "center", padding: "10px 14px", borderRadius: 10, fontSize: 12.5, marginBottom: 18, border: `1px solid ${bg}`, background: bg, color: fg }}>
      <Icon size={16} style={{ flex: "none" }} />
      <span>{children}</span>
    </div>
  );
}

function ledgerNet(emp, columns) {
  let net = derivePayslip(emp).net;
  (columns || []).forEach((c) => {
    const v = Number((emp.custom || {})[c.id]) || 0;
    if (c.kind === "allowance") net += v;
    else if (c.kind === "deduction") net -= v;
  });
  return net;
}

function buildLedgerRow(e, i, cols) {
  const p = derivePayslip(e);
  const custom = {};
  (cols || []).forEach((c) => { custom[c.id] = (e.custom || {})[c.id] ?? (c.kind === "text" ? "" : 0); });
  return { no: i + 1, empId: e.id, name: fullName(e), department: e.department, bankAccount: e.bankAccount, bankName: e.bankName, bankBranch: e.bankBranch, tin: e.tin, nationalId: e.nationalId, nssfNumber: e.nssfNumber, gross: p.gross, nssf5: p.nssfEmp, paye: p.paye, advance: p.advance, custom, net: ledgerNet(e, cols), contribution: p.nssfEr };
}
function sumLedger(rows, cols) {
  const t = { gross: 0, nssf5: 0, paye: 0, advance: 0, net: 0, contribution: 0, custom: {} };
  (cols || []).forEach((c) => (t.custom[c.id] = 0));
  rows.forEach((r) => { t.gross += r.gross; t.nssf5 += r.nssf5; t.paye += r.paye; t.advance += r.advance; t.net += r.net; t.contribution += r.contribution; (cols || []).forEach((c) => (t.custom[c.id] += Number((r.custom || {})[c.id]) || 0)); });
  return t;
}

// Ledger styles shared by the live ledger and processed snapshots
const LG = {
  grp: (bg, color) => ({ background: bg, color, fontWeight: 700, fontSize: 11.5, letterSpacing: ".04em", textTransform: "uppercase", textAlign: "center", padding: "8px 10px", borderBottom: "1px solid var(--border-strong)", borderRight: "1px solid var(--border-strong)" }),
  sub: { fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-2)", fontWeight: 600, padding: "9px 10px", borderBottom: "1px solid var(--border)", background: "var(--surface)", whiteSpace: "nowrap" },
  cell: { padding: "10px 10px", borderBottom: "1px solid var(--border)", fontSize: 12.5, color: "var(--text)", whiteSpace: "nowrap" },
  tot: { padding: "13px 10px", background: "var(--ink)", color: "#fff", fontWeight: 700, whiteSpace: "nowrap" },
};

function Payroll({ ctx }) {
  const [tab, setTab] = useState("salaries");
  const modes = [
    { id: "salaries", label: "Staff Salary Payments", sub: "Monthly salary ledger, payslips & bank report", Icon: Wallet,
      accent: "#2f6f9f", tint: "#e8f1f8", badge: "#2f6f9f" },
    { id: "suppliers", label: "Supplier Schedule Payments", sub: "Procurement payment schedule (WHT & VAT)", Icon: Landmark,
      accent: "#b8860b", tint: "#fbf3da", badge: "#c8951a" },
    ...(can(ctx, "opcosts") ? [{ id: "opcosts", label: "Operating Costs Schedule Payments", sub: "Day-to-day running costs — no tax", Icon: HandCoins,
      accent: "#2f7d5b", tint: "#e6f4ec", badge: "#2f7d5b" }] : []),
  ];
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${modes.length}, minmax(0, 1fr))`, gap: 12, marginBottom: 18, maxWidth: modes.length > 2 ? 1120 : 720 }} className="rep-cols">
        {modes.map((m) => {
          const active = tab === m.id;
          return (
            <button key={m.id} onClick={() => setTab(m.id)}
              style={{
                display: "flex", alignItems: "center", gap: 12, textAlign: "left", cursor: "pointer",
                padding: "13px 15px", borderRadius: 13,
                border: active ? `1.5px solid ${m.accent}` : "1.5px solid var(--border)",
                background: active ? m.tint : "var(--bg-elevated)",
                boxShadow: active ? `0 1px 2px rgba(16,19,26,.04), inset 3px 0 0 ${m.accent}` : "var(--shadow)",
                transition: "background .14s, border-color .14s, box-shadow .14s",
              }}
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.borderColor = m.accent; }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.borderColor = "var(--border)"; }}>
              <span style={{ width: 40, height: 40, flex: "none", borderRadius: 10, display: "grid", placeItems: "center",
                background: active ? m.badge : "var(--surface-2)", color: active ? "#fff" : "var(--muted)", transition: "background .14s, color .14s" }}>
                <m.Icon size={20} />
              </span>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontWeight: 700, fontSize: 14, color: active ? m.accent : "var(--text)" }}>{m.label}</span>
                  {active && <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: ".08em", textTransform: "uppercase", color: "#fff", background: m.badge, padding: "2px 6px", borderRadius: 20 }}>Active</span>}
                </span>
                <span style={{ display: "block", fontSize: 11.5, color: "var(--text-2)", marginTop: 2 }}>{m.sub}</span>
              </span>
            </button>
          );
        })}
      </div>
      {tab === "salaries" ? <StaffSalaries ctx={ctx} /> : tab === "opcosts" ? <SupplierSchedule ctx={ctx} kind="opcost" key="opcost" /> : <SupplierSchedule ctx={ctx} key="supplier" />}
    </>
  );
}

// Sequencing gate: a month may only be processed/paid once every earlier
// processed month has been paid — salaries are settled in order. Months that
// were never run (e.g. before a back-dated month was caught up) don't block.
function previousMonthGate(month, runs) {
  const earlier = (runs || []).filter((r) => r.month < month).sort((a, b) => a.month.localeCompare(b.month));
  const unpaid = earlier.find((r) => r.status !== "Paid");
  if (unpaid) return { ok: false, prev: unpaid.month };
  return { ok: true, prev: earlier.length ? earlier[earlier.length - 1].month : addMonth(month, -1) };
}

function StaffSalaries({ ctx }) {
  const { store, reload, currentEmp } = ctx;
  const runs = store.payrollRuns || [];
  const months = useMemo(() => {
    const curYear = Number(CURRENT_MONTH.split("-")[0]);
    const set = new Set([CURRENT_MONTH, ...runs.map((r) => r.month)]);
    // Full range: three years back through one year ahead, every month.
    for (let y = curYear - 3; y <= curYear + 1; y++)
      for (let m = 1; m <= 12; m++) set.add(`${y}-${String(m).padStart(2, "0")}`);
    return [...set].sort().reverse();
  }, [runs]);
  const [month, setMonth] = useState(CURRENT_MONTH);
  const run = runs.find((r) => r.month === month);
  const cur = month === CURRENT_MONTH;
  // Any month up to the current one can be processed — including a past month
  // that was never run (e.g. catching up August). Future months can't.
  const past = month < CURRENT_MONTH;
  const canProcess = month <= CURRENT_MONTH;
  const processGate = previousMonthGate(month, runs);
  const payGate = run ? previousMonthGate(run.month, runs) : { ok: true };
  const prevRun = runs.find((r) => r.month === addMonth(month, -1));

  const processMonth = async () => {
    if (!canProcess) { alert(`${monthLabel(month)} is in the future — payroll can only be processed for the current or a past month.`); return; }
    if (run && run.status === "Paid") { alert(`${monthLabel(month)} is already paid — a paid payroll is locked.`); return; }
    if (!processGate.ok) { alert(`You must pay ${monthLabel(processGate.prev)} before processing ${monthLabel(month)}.\n\nSalary schedules are settled one month at a time, in order.`); return; }
    const emps = store.employees
      .map((e) => payrollEmployee(e, month))
      .filter((e) => e && !e.payrollExcluded)
      .map((e) => withAdvanceDeductions(e, store.advances, month));
    if (past) {
      const notYet = store.employees.filter((e) => !e.payrollExcluded && !payrollEmployee(e, month) && !isExited(e)).map(fullName);
      const msg = `Process payroll for ${monthLabel(month)} — a past month?\n\n`
        + `• ${emps.length} staff are included: everyone employed in ${monthLabel(month)}, including staff who left later.\n`
        + (notYet.length ? `• Not included (joined after ${monthLabel(month)}): ${notYet.join(", ")}.\n` : "")
        + `• Salaries, bank details and allowance/deduction columns come from the current employee records${prevRun ? `, carrying forward ${monthLabel(prevRun.month)}'s values` : ""}; advance recoveries follow each advance's schedule for ${monthLabel(month)}.\n`
        + (month < "2026-07" ? `• PAYE uses the current rates (effective July 2026) — check it against what applied in ${monthLabel(month)}.\n` : "")
        + `\nYou can review the processed ledger and re-process it before marking it paid.`;
      if (!window.confirm(msg)) return;
    }
    // Carry forward the previous month's schedule: any custom allowance/deduction
    // value entered last month persists into this month unless changed since.
    const prevByEmp = {}; (prevRun?.rows || []).forEach((r) => { prevByEmp[r.empId] = r; });
    const cols = (store.ledgerColumns || []).map((c) => ({ ...c }));
    const rows = emps.map((e, i) => {
      const row = buildLedgerRow(e, i, cols);
      const pv = prevByEmp[e.id];
      if (pv) {
        let changed = false;
        cols.forEach((c) => {
          const curV = (e.custom || {})[c.id];
          const prevV = (pv.custom || {})[c.id];
          const empty = curV === undefined || curV === "" || curV === 0 || curV === null;
          if (empty && prevV !== undefined && prevV !== "" && prevV !== 0 && prevV !== null) { row.custom[c.id] = prevV; changed = true; }
        });
        if (changed) { // recompute net with carried values
          let net = row.gross - row.nssf5 - row.paye - row.advance;
          cols.forEach((c) => { const v = Number(row.custom[c.id]) || 0; if (c.kind === "allowance") net += v; else if (c.kind === "deduction") net -= v; });
          row.net = net;
        }
      }
      return row;
    });
    const totals = sumLedger(rows, cols);
    const rid = run ? run.id : `PR-${month}`;
    const who = currentEmp ? `${currentEmp.firstName} ${currentEmp.lastName} (HR)` : "HR";
    const obj = { id: rid, month, status: "Processed", processedBy: who, processedAt: TODAY, paidAt: "", columns: cols, rows, totals, basedOn: prevRun ? prevRun.month : "", ...(past ? { backdated: true } : {}) };
    if (runs.find((r) => r.id === rid)) await payrollRunsApi.update(rid, obj); else await payrollRunsApi.create(obj);
    await reload();
    alert(`Payroll processed for ${monthLabel(month)} — ${rows.length} staff, net ${ugx(totals.net)}.${prevRun ? `\nCarried forward from ${monthLabel(prevRun.month)}.` : ""}\nThe run is locked; mark it paid once salaries are disbursed.`);
  };
  const markPaid = async () => {
    if (!run) return;
    const g = previousMonthGate(run.month, runs);
    if (!g.ok) { alert(`You must pay ${monthLabel(g.prev)} before paying ${monthLabel(run.month)}.\n\nMonths must be paid in order — settle the earlier month first.`); return; }
    await payrollRunsApi.update(run.id, { status: "Paid", paidAt: TODAY }); await reload();
  };
  const setCheque = async (val) => { if (run && val !== (run.chequeNo || "")) { await payrollRunsApi.update(run.id, { chequeNo: val }); await reload(); } };

  return (
    <>
      <PayrollRunBar month={month} setMonth={setMonth} months={months} run={run} cur={cur} canProcess={canProcess} onProcess={processMonth} onMarkPaid={markPaid} onSetCheque={setCheque}
        processBlocked={!processGate.ok ? monthLabel(processGate.prev) : null}
        payBlocked={run && !payGate.ok ? monthLabel(payGate.prev) : null} />
      <PayrollTracker runs={runs} month={month} setMonth={setMonth} />
      {run ? <LedgerSnapshot run={run} ctx={ctx} onReprocess={(cur || (past && run.status !== "Paid")) ? processMonth : null} />
        : month > CURRENT_MONTH ? <Card style={{ padding: 22, color: "var(--muted)", fontSize: 13.5 }}>{monthLabel(month)} hasn't started yet — payroll can be processed from the current month back.</Card>
        : <LedgerLive ctx={ctx} month={month} prevMonthLabel={prevRun ? monthLabel(prevRun.month) : null} />}
    </>
  );
}

// At-a-glance tracker of which salary months have been processed / paid.
// One row per year (newest first), twelve clickable month cells colour-coded by
// status. Clicking a cell jumps the ledger to that month.
function PayrollTracker({ runs, month, setMonth }) {
  const isMobile = useIsMobile(700);
  const byMonth = {};
  (runs || []).forEach((r) => { byMonth[r.month] = r; });
  const processed = (runs || []).filter((r) => r.status === "Processed" || r.status === "Paid");
  const netOf = (r) => (r && r.totals && r.totals.net != null) ? r.totals.net : (r && r.rows ? r.rows.reduce((s, x) => s + (Number(x.net) || 0), 0) : 0);
  const paidRuns = processed.filter((r) => r.status === "Paid");
  const outstanding = processed.filter((r) => r.status !== "Paid");
  const netPaid = paidRuns.reduce((s, r) => s + netOf(r), 0);

  const curY = Number(CURRENT_MONTH.split("-")[0]);
  const runYears = (runs || []).map((r) => Number(r.month.split("-")[0])).filter((n) => !isNaN(n));
  const minY = Math.min(curY, ...(runYears.length ? runYears : [curY]));
  const years = []; for (let y = curY; y >= minY; y--) years.push(y);

  const palette = {
    paid: ["var(--success)", "color-mix(in srgb, var(--success) 26%, var(--bg-elevated))"],
    processed: ["var(--info)", "color-mix(in srgb, var(--info) 28%, var(--bg-elevated))"],
    current: ["var(--warning)", "color-mix(in srgb, var(--warning) 26%, var(--bg-elevated))"],
    none: ["var(--muted)", "color-mix(in srgb, var(--muted) 14%, var(--bg-elevated))"],
    future: ["var(--muted)", "transparent"],
  };
  const stateOf = (key) => {
    const r = byMonth[key];
    if (r && r.status === "Paid") return "paid";
    if (r && r.status === "Processed") return "processed";
    if (key === CURRENT_MONTH) return "current";
    if (key > CURRENT_MONTH) return "future";
    return "none";
  };
  const monthAbbr = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString("en-US", { month: "short" }));
  const legend = [["Paid", "paid"], ["Processed", "processed"], ["Current (draft)", "current"], ["Not processed", "none"]];

  return (
    <Card style={{ overflow: "hidden", marginBottom: 16 }}>
      <div style={{ padding: "13px 18px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <CalendarCheck size={17} style={{ color: "var(--brand)" }} />
        <h3 style={{ fontSize: 14.5, fontWeight: 700, color: "var(--text)" }}>Processed payroll tracker</h3>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 12, color: "var(--text-2)" }}>
          <b style={{ color: "var(--text)" }}>{processed.length}</b> processed · <b style={{ color: "var(--success)" }}>{paidRuns.length}</b> paid
          {outstanding.length > 0 && <> · <b style={{ color: "var(--warning)" }}>{outstanding.length}</b> awaiting payment</>}
          {netPaid > 0 && <> · net paid <b style={{ color: "var(--text)" }}>{ugxShort(netPaid)}</b></>}
        </span>
      </div>
      <div style={{ padding: "14px 18px", overflowX: "auto" }}>
        {isMobile ? (
          // Phones: each year as month tiles (4 per row) so every month is visible.
          years.map((y) => (
            <div key={y} style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--text)", marginBottom: 6 }}>{y}</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
                {Array.from({ length: 12 }, (_, i) => {
                  const key = `${y}-${String(i + 1).padStart(2, "0")}`;
                  const st = stateOf(key);
                  const [fg, bg] = palette[st];
                  const selected = key === month;
                  return (
                    <button key={i} onClick={() => setMonth(key)}
                      style={{ minHeight: 46, borderRadius: 8, cursor: "pointer", background: bg, color: fg, padding: "5px 4px",
                        border: selected ? "2px solid var(--brand)" : `1px solid ${st === "paid" || st === "processed" ? fg : "var(--border)"}`,
                        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-2)" }}>{monthAbbr[i]}</span>
                      <span style={{ fontSize: 10.5, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 2 }}>
                        {st === "paid" ? <><Check size={11} strokeWidth={3} />Paid</> : st === "processed" ? <><Check size={11} strokeWidth={3} />Processed</> : st === "current" ? "Draft" : "\u00a0"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        ) : (
        <div style={{ minWidth: 760 }}>
          {/* month header */}
          <div style={{ display: "grid", gridTemplateColumns: "48px repeat(12, 1fr)", gap: 5, marginBottom: 6 }}>
            <div />
            {monthAbbr.map((m, i) => <div key={i} style={{ fontSize: 10, textAlign: "center", color: "var(--muted)", fontWeight: 600 }}>{m}</div>)}
          </div>
          {years.map((y) => (
            <div key={y} style={{ display: "grid", gridTemplateColumns: "48px repeat(12, 1fr)", gap: 5, marginBottom: 5 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text)", display: "flex", alignItems: "center" }}>{y}</div>
              {Array.from({ length: 12 }, (_, i) => {
                const key = `${y}-${String(i + 1).padStart(2, "0")}`;
                const st = stateOf(key);
                const [fg, bg] = palette[st];
                const r = byMonth[key];
                const selected = key === month;
                const title = `${monthLabel(key)} — ${st === "paid" ? `Paid ${fmtDate(r.paidAt)}` : st === "processed" ? `Processed ${fmtDate(r.processedAt)} (awaiting payment)` : st === "current" ? "Current month — not yet processed" : st === "future" ? "Upcoming" : "Not processed"}${r ? ` · net ${ugxShort(netOf(r))}` : ""}`;
                return (
                  <button key={i} onClick={() => setMonth(key)} title={title}
                    style={{
                      height: 30, borderRadius: 7, cursor: "pointer", fontSize: 10.5, fontWeight: 700, color: fg,
                      background: bg, border: selected ? `2px solid var(--brand)` : `1px solid ${st === "paid" || st === "processed" ? fg : st === "future" ? "var(--border)" : bg}`,
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 3, padding: "0 4px", whiteSpace: "nowrap", overflow: "hidden", transition: "transform .1s",
                    }}>
                    {/* Each processed month is labelled, not just coloured. */}
                    {st === "paid" ? <><Check size={12} strokeWidth={3} />Paid</> : st === "processed" ? <><Check size={12} strokeWidth={3} />Processed</> : st === "current" ? "Draft" : ""}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        )}
        {/* legend */}
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 12 }}>
          {legend.map(([label, st]) => {
            const [fg, bg] = palette[st];
            return (
              <span key={st} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11.5, color: "var(--text-2)" }}>
                <span style={{ width: 14, height: 14, borderRadius: 4, background: bg, border: `1px solid ${st === "none" ? "var(--border)" : fg}` }} />{label}
              </span>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

/* Bank Template Report — the salary-credit instruction in the layout Stanbic
   Bank supplied, addressed to whichever company account pays the salaries.
   Accounts (bank, branch, account name and number, charges) are kept in
   Settings → General → Company bank accounts; Stanbic is the first. */
const BANK_TEMPLATE_DEFAULTS = { addressee: "The Manager", bankName: "Stanbic Bank", branch: "Garden City Branch", accountName: "", accountNumber: "", chargesBorneBy: "", currency: "UGX" };
const BLANK_BANK_ACCOUNT = { addressee: "The Manager", bankName: "", branch: "", accountName: "", accountNumber: "", chargesBorneBy: "", currency: "UGX", template: "" };
// Template layouts. Each bank account uses one; Stanbic accounts default to
// Stanbic's own form, other banks to the standard GLA salary instruction until
// they supply a form of their own.
const BANK_TEMPLATES = [
  { id: "stanbic", label: "Stanbic Bank form", hint: "The salary-credit form Stanbic Bank supplied" },
  { id: "standard", label: "Standard salary instruction", hint: "GLA letter for banks without their own form" },
];
const templateFor = (a) => (a && BANK_TEMPLATES.some((t) => t.id === a.template)) ? a.template : (/stanbic/i.test((a && a.bankName) || "") ? "stanbic" : "standard");
const templateLabel = (a) => (BANK_TEMPLATES.find((t) => t.id === templateFor(a)) || BANK_TEMPLATES[1]).label;
// Saved accounts, else the single Stanbic account saved before multi-account support.
function normalizeBankAccounts(settings) {
  const st = settings || {};
  const list = Array.isArray(st.bankAccounts) && st.bankAccounts.length ? st.bankAccounts : [st.bankTemplate || {}];
  const out = list.map((x, i) => ({ ...(i === 0 && !(Array.isArray(st.bankAccounts) && st.bankAccounts.length) ? BANK_TEMPLATE_DEFAULTS : BLANK_BANK_ACCOUNT), ...(x && typeof x === "object" ? x : {}), id: (x && x.id) || `BA-${i + 1}` }));
  if (!out.some((x) => x.isDefault)) out[0].isDefault = true;
  return out;
}
let BANK_ACCOUNTS = normalizeBankAccounts({});
function setBankAccounts(settings) {
  const co = (settings && settings.company) || {};
  BANK_ACCOUNTS = normalizeBankAccounts(settings).map((x) => ({ ...x, accountName: String(x.accountName || "").trim() || co.name || COMPANY.name }));
}
const bankTitle = (a) => `${String((a && a.bankName) || "Bank").trim()} Template Report`;
const last4 = (n) => { const d = String(n || "").replace(/\s/g, ""); return d ? (d.length > 4 ? "…" + d.slice(-4) : d) : "no account number"; };
// Salary by default; supplier / operating-cost schedules pass their own wording.
function exportBankTemplate({ month, rows, signatories, account, chequeNo = "", deliveredBy = -1, intro = "", scheduleTitle = "", qrPeriod = "", fileTag = "" }) {
  const bank = { ...(account || BANK_ACCOUNTS.find((x) => x.isDefault) || BANK_ACCOUNTS[0]) };
  const title = bankTitle(bank);
  if (!String(bank.accountNumber || "").trim() && !window.confirm(`The debit account number for ${bank.bankName || "this bank"} isn't set yet (Settings → General → Company bank accounts).\n\nDownload the ${title} with that field blank?`)) return;
  const d = new Date();
  const dateText = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  const paid = (rows || []).filter((r) => (Number(r.amount) || 0) > 0);
  const dv = deliveredBy >= 0 && signatories ? signatories[deliveredBy] : null;
  const deliveredAt = `${dateText} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const slug = (bank.bankName || "Bank").trim().replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "Bank";
  return downloadBankTemplateXlsx({ bank, title, layout: templateFor(bank), chequeNo, deliveredBy: dv, deliveredAt, intro, scheduleTitle, qrPeriod, periodLabel: monthLabel(month), dateText, rows: paid, signatories, filename: `GLA-${slug}-Template-Report-${fileTag || month}.xlsx` });
}
// Bank Template Report for a supplier / operating-cost payment schedule.
const scheduleBankTemplate = (K, { date, rows, chequeNo, signatories }) => (account, deliveredBy) => exportBankTemplate({
  account, deliveredBy, chequeNo, signatories, month: String(date || "").slice(0, 7) || CURRENT_MONTH,
  intro: K.tax
    ? `Please credit our suppliers' accounts for the payment schedule dated ${fmtDate(date)} according to the instructions below.`
    : `Please credit the following accounts for our operating costs payment schedule dated ${fmtDate(date)} according to the instructions below.`,
  scheduleTitle: K.tax ? "Supplier Payment Schedule" : "Operating Costs Payment Schedule",
  qrPeriod: `${K.tax ? "Supplier" : "Operating costs"} schedule: ${fmtDate(date)}`,
  fileTag: `${K.file}-${date}`,
  rows: (rows || []).map((r) => ({ name: r.name, bank: r.bankName, branch: r.bankBranch, account: r.bankAccount, amount: r.net })),
});

// Bank template dropdown: pick the bank account that pays; the report is built
// with that bank's template (Stanbic's own form, or the standard instruction).
let BANK_DELIVERER = -1; // remembered for the session: who delivers the form
function BankTemplateButton({ size, build, signatories = [] }) {
  const [open, setOpen] = useState(false);
  const [deliver, setDeliverState] = useState(BANK_DELIVERER);
  const setDeliver = (i) => { BANK_DELIVERER = i; setDeliverState(i); };
  const signers = (signatories || []).map((x, i) => ({ i, x })).filter(({ x }) => x && x.name && !x.pending && !/^_+$/.test(x.name));
  const ref = React.useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  const accts = BANK_ACCOUNTS;
  return (
    <div ref={ref} style={{ position: "relative", display: "inline-block" }}>
      <Btn size={size} onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} title="Choose the paying bank — its template is used"><Landmark size={14} />Bank Template Report<ChevronDown size={13} /></Btn>
      {open && (
        <div role="menu" style={{ position: "absolute", right: 0, top: "calc(100% + 4px)", zIndex: 60, minWidth: 280, padding: 6, background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: 10, boxShadow: "0 10px 30px rgba(0,0,0,.14)" }}>
          <div style={{ padding: "4px 10px 6px", fontSize: 10.5, letterSpacing: ".05em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 600 }}>Select the paying bank</div>
          {accts.map((a) => (
            <button key={a.id} role="menuitem" onClick={() => { setOpen(false); build(a, deliver); }}
              style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 10px", border: 0, borderRadius: 8, background: "transparent", cursor: "pointer", color: "var(--text)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--surface-2)"; }} onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{bankTitle(a)}{a.isDefault && <span style={{ marginLeft: 6, fontSize: 11, color: "var(--muted)", fontWeight: 500 }}>default</span>}</div>
              <div style={{ fontSize: 11.5, color: "var(--text-2)" }}>{[a.branch, "A/C " + last4(a.accountNumber)].filter(Boolean).join(" · ")}</div>
              <div style={{ fontSize: 11, color: "var(--muted)" }}>Template: {templateLabel(a)}</div>
            </button>
          ))}
          {signers.length > 0 && <>
            <div style={{ borderTop: "1px solid var(--border)", margin: "6px 4px" }} />
            <div style={{ padding: "4px 10px 4px", fontSize: 10.5, letterSpacing: ".05em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 600 }}>Form delivered by</div>
            {[{ i: -1, label: "Leave blank (fill in by hand)" }, ...signers.map(({ i, x }) => ({ i, label: x.name, sub: x.title }))].map((o) => (
              <label key={o.i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 10px", fontSize: 12.5, color: "var(--text)", cursor: "pointer", borderRadius: 8 }}>
                <input type="radio" name="bank-deliverer" checked={deliver === o.i} onChange={() => setDeliver(o.i)} />
                <span>{o.label}{o.sub && <span style={{ color: "var(--muted)", fontSize: 11.5 }}> · {o.sub}</span>}</span>
              </label>
            ))}
          </>}
        </div>
      )}
    </div>
  );
}

function PayrollRunBar({ month, setMonth, months, run, cur, canProcess, onProcess, onMarkPaid, onSetCheque, processBlocked, payBlocked }) {
  const [cheque, setCheque] = useState(run ? (run.chequeNo || "") : "");
  useEffect(() => { setCheque(run ? (run.chequeNo || "") : ""); }, [run && run.id]);
  // PDF exports omit anyone with 0 gross pay (e.g. not paid this month).
  const rowsPaid = (run && run.rows ? run.rows : []).filter((r) => (Number(r.gross) || 0) > 0);
  const statusPill = run
    ? (run.status === "Paid" ? <Pill tone="success">Paid · {fmtDate(run.paidAt)}</Pill> : <Pill tone="info">Processed · {fmtDate(run.processedAt)}</Pill>)
    : <Pill tone="warning">Draft — not processed</Pill>;

  // Excel bank report — a faithful copy of the PDF bank report (same letterhead,
  // title, cheque, table, total and signatories).
  const bankReport = () => downloadBankReportXlsx({
    subtitle: `${monthLabel(run.month)} · net salaries payable`,
    chequeNo: cheque,
    qr: [`Month paid: ${monthLabel(run.month)}`, `Cheque No: ${cheque || "not recorded"}`, `Net payable: UGX ${fmtN(rowsPaid.reduce((s, r) => s + r.net, 0))}`,
      run.status === "Paid" ? `Status: Paid ${fmtDate(run.paidAt)}` : `Status: Processed, awaiting payment`],
    rows: rowsPaid.map((rw, i) => ({ no: i + 1, name: rw.name, account: rw.bankAccount, bank: rw.bankName, branch: rw.bankBranch, net: rw.net })),
    filename: `GLA-Bank-Report-${run.month}.xlsx`,
    signatories: PAYROLL_SIGNATORIES,
  });
  // The processed run's ledger — the PDF and the Excel export are built from
  // the same report so they always match.
  const runReport = (ext) => { const cols = run.columns || []; return {
    filename: `GLA-Payroll-${run.month}.${ext}`,
    eyebrow: "Payroll",
    signatories: PAYROLL_SIGNATORIES,
    title: "Monthly Salary Ledger",
    subtitle: `${monthLabel(run.month)} · processed run (${run.status})`,
    meta: [`Processed by ${run.processedBy || "HR"} · ${fmtDate(run.processedAt)}${run.status === "Paid" ? ` · Paid ${fmtDate(run.paidAt)}` : ""}`],
    head: ["#", "Name", "Account No.", "Bank", "Branch", "TIN", "NSSF No.", "Gross", "NSSF 5%", "PAYE", "Advance", ...cols.map((c) => c.label), "Net Pay", "10% Co."],
    body: rowsPaid.map((r, i) => [i + 1, r.name, r.bankAccount || "", r.bankName || "", r.bankBranch || "", r.tin || "", r.nssfNumber || "", fmtN(r.gross), fmtN(r.nssf5), fmtN(r.paye), fmtN(r.advance), ...cols.map((c) => c.kind === "text" ? ((r.custom || {})[c.id] || "") : fmtN(Number((r.custom || {})[c.id]) || 0)), fmtN(r.net), fmtN(r.contribution)]),
    orientation: "landscape",
  }; };
  const exportRunPdf = () => downloadReportPdf(runReport("pdf"));
  const exportRun = () => downloadReportXlsx(runReport("xlsx"));
  const bankReportPdf = () => downloadReportPdf({
    filename: `GLA-Bank-Report-${run.month}.pdf`,
    eyebrow: "Payment",
    signatories: PAYROLL_SIGNATORIES,
    title: "Staff Bank Payment Schedule Report",
    subtitle: `${monthLabel(run.month)} · net salaries payable`,
    meta: [...(cheque ? [`Cheque No: ${cheque}`] : []), `Total net payable: UGX ${fmtN(rowsPaid.reduce((s, r) => s + r.net, 0))}`],
    qr: [`Month paid: ${monthLabel(run.month)}`, `Cheque No: ${cheque || "not recorded"}`, `Net payable: UGX ${fmtN(rowsPaid.reduce((s, r) => s + r.net, 0))}`,
      run.status === "Paid" ? `Status: Paid ${fmtDate(run.paidAt)}` : `Status: Processed, awaiting payment`],
    head: ["#", "Name", "Account Number", "Bank", "Branch", "Net Pay (UGX)"],
    body: rowsPaid.map((r, i) => [i + 1, r.name, r.bankAccount || "", r.bankName || "", r.bankBranch || "", fmtN(r.net)])
      .concat([["", "TOTAL NET PAYABLE", "", "", "", fmtN(rowsPaid.reduce((s, r) => s + r.net, 0))]]),
  });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
      <span style={{ fontSize: 12, color: "var(--text-2)" }}>Pay month</span>
      {(() => {
        const [selYear, selMonthNum] = month.split("-");
        const curY = Number(CURRENT_MONTH.split("-")[0]);
        const years = (() => { const set = new Set([selYear, ...months.map((m) => m.split("-")[0])]); for (let y = curY - 15; y <= curY + 10; y++) set.add(String(y)); return [...set].sort().reverse(); })();
        const monthOpts = Array.from({ length: 12 }, (_, i) => {
          const mm = String(i + 1).padStart(2, "0");
          return { value: mm, label: new Date(2000, i, 1).toLocaleDateString("en-US", { month: "long" }) };
        });
        const setYM = (y, mm) => setMonth(`${y}-${mm}`);
        return (
          <>
            <Select value={selMonthNum} onChange={(e) => setYM(selYear, e.target.value)} options={monthOpts} style={{ width: "auto" }} />
            <Select value={selYear} onChange={(e) => setYM(e.target.value, selMonthNum)} options={years} style={{ width: "auto" }} />
          </>
        );
      })()}
      {month === CURRENT_MONTH && <Pill tone="info">Current</Pill>}
      {statusPill}
      {run && run.processedBy && <span style={{ fontSize: 12, color: "var(--muted)" }}>by {run.processedBy}</span>}
      <div style={{ flex: 1 }} />
      {canProcess && !run && <Btn variant="primary" onClick={onProcess} disabled={!!processBlocked} title={processBlocked ? `Pay ${processBlocked} first` : undefined} style={processBlocked ? { opacity: 0.5 } : undefined}><CalendarCheck size={15} />{cur ? "Process payroll" : `Process ${monthLabel(month)} payroll`}</Btn>}
      {run && (cur || (canProcess && run.status !== "Paid")) && <Btn onClick={onProcess}><RefreshCw size={14} />Re-process</Btn>}
      {run && run.backdated && <Pill tone="muted">Back-dated</Pill>}
      {run && run.status !== "Paid" && <Btn variant="primary" onClick={onMarkPaid} disabled={!!payBlocked} title={payBlocked ? `Pay ${payBlocked} first` : undefined} style={payBlocked ? { opacity: 0.5 } : undefined}><Check size={15} />Mark as paid</Btn>}
      {payBlocked && run && run.status !== "Paid" && <span style={{ fontSize: 11.5, color: "var(--warning)" }}>Pay {payBlocked} first</span>}
      {processBlocked && canProcess && !run && <span style={{ fontSize: 11.5, color: "var(--warning)" }}>Pay {processBlocked} first</span>}
      {run && <Input value={cheque} onChange={(e) => setCheque(e.target.value)} onBlur={() => onSetCheque && onSetCheque(cheque)} placeholder="Cheque No." title="Cheque number for the bank report (saved on this run)" style={{ width: 118, padding: "6px 9px", fontSize: 12.5 }} />}
      {run && <Btn onClick={bankReportPdf}><Landmark size={14} />Bank report (PDF)</Btn>}
      {run && <Btn onClick={bankReport}><Landmark size={14} />Bank report (Excel)</Btn>}
      {run && <BankTemplateButton signatories={PAYROLL_SIGNATORIES} build={(account, deliveredBy) => exportBankTemplate({ account, deliveredBy, chequeNo: cheque, month: run.month, signatories: PAYROLL_SIGNATORIES, rows: rowsPaid.map((rw) => ({ name: rw.name, bank: rw.bankName, branch: rw.bankBranch, account: rw.bankAccount, amount: rw.net })) })} />}
      {run && <Btn onClick={exportRunPdf}><FileText size={14} />PDF</Btn>}
      {run && <Btn onClick={exportRun}><Download size={14} />Excel</Btn>}
    </div>
  );
}

function LedgerSnapshot({ run, ctx, onReprocess }) {
  const cols = run.columns || [];
  const t = sumLedger(run.rows, cols);
  const grp = LG.grp, sub = LG.sub, subR = { ...sub, textAlign: "right" };
  const cell = LG.cell, cellR = { ...cell, textAlign: "right", fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" };
  const tot = LG.tot, totR = { ...tot, textAlign: "right", fontFamily: "var(--font-mono)" };
  const kindSym = { allowance: "+", deduction: "−" };
  const dash = (v) => v ? v : <span style={{ color: "var(--muted)" }}>—</span>;
  // Stale-snapshot check: does this locked run's advance deduction match what the
  // current advance schedule would recover for its month? If the run was processed
  // before an advance was approved/modified, its figures can be out of date.
  const store = ctx && ctx.store;
  const staleAdvance = store ? run.rows.reduce((n, r) => {
    const emp = store.employees.find((e) => e.id === r.empId);
    if (!emp) return n;
    const expected = (Number(emp.advanceDeductions) || 0) + advanceRepaymentForMonth(store.advances, r.empId, run.month);
    return n + ((Number(r.advance) || 0) !== expected ? 1 : 0);
  }, 0) : 0;
  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={Wallet} label="Gross payroll" value={ugxShort(t.gross)} meta={`${run.rows.length} staff`} tone="brand" />
        <StatCard Icon={FileText} label="PAYE (URA)" value={ugxShort(t.paye)} meta="remitted" tone="accent" />
        <StatCard Icon={Building2} label="NSSF total (15%)" value={ugxShort(t.nssf5 + t.contribution)} meta={`${ugxShort(t.nssf5)} staff + ${ugxShort(t.contribution)} co.`} tone="warning" />
        <StatCard Icon={TrendingUp} label="Advance deductions" value={ugxShort(t.advance)} meta="recovered" tone="accent" />
        <StatCard Icon={Check} label="Net paid" value={ugxShort(t.net)} meta={run.status === "Paid" ? "disbursed" : "to disburse"} tone="success" />
      </div>
      {staleAdvance > 0 && run.status !== "Paid" && (
        <Banner Icon={AlertTriangle} tone="warning">
          This run was processed before the current salary-advance schedule and its advance deductions look out of date ({staleAdvance} {staleAdvance === 1 ? "staff member" : "staff members"}). Approved advances are now auto-recovered — {onReprocess ? "click Re-process to refresh this month's figures." : "re-process this month from the current month view to refresh it."}
          {onReprocess && <> <button onClick={onReprocess} style={{ marginLeft: 8, border: "none", background: "var(--warning)", color: "#fff", fontWeight: 700, fontSize: 12, padding: "5px 11px", borderRadius: 7, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5, verticalAlign: "middle" }}><RefreshCw size={13} />Re-process now</button></>}
        </Banner>
      )}
      <Banner Icon={ShieldCheck}>Processed run for {monthLabel(run.month)} — locked snapshot, {run.status}. Figures reflect the ledger at processing and do not change if staff records are later edited. Approved salary advances were auto-populated into the Advance Ded. column and deducted from net pay.</Banner>
      <Card>
        <CardHead title={`Salary Ledger — ${monthLabel(run.month)}`} right={<Pill tone={run.status === "Paid" ? "success" : "info"}>{run.status}</Pill>} />
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr>
                <th rowSpan={2} style={grp("var(--surface)", "var(--text-2)")}>#</th>
                <th rowSpan={2} style={{ ...grp("var(--surface)", "var(--text-2)"), textAlign: "left" }}>Name</th>
                <th colSpan={3} style={grp("#f2dd83", "#4a3a06")}>Bank Details</th>
                <th colSpan={2} style={grp("#a3c9ea", "#123a54")}>URA Details</th>
                <th colSpan={1} style={grp("#b8e4c6", "#0d3d24")}>NSSF Details</th>
                <th colSpan={6 + cols.length} style={grp("#e0e7f0", "var(--text)")}>Salary Breakdown</th>
              </tr>
              <tr>
                <th style={sub}>Account No.</th><th style={sub}>Bank</th><th style={sub}>Branch</th>
                <th style={sub}>TIN</th><th style={sub}>NIN</th><th style={sub}>NSSF No.</th>
                <th style={subR}>Gross Pay</th><th style={subR}>NSSF 5%</th><th style={subR}>PAYE</th><th style={subR}>Advance Ded.</th>
                {cols.map((c) => <th key={c.id} style={c.kind === "text" ? sub : subR}>{c.label}{kindSym[c.kind] ? ` (${kindSym[c.kind]})` : ""}</th>)}
                <th style={subR}>Net Pay</th><th style={subR}>10% Co. Contrib.</th>
              </tr>
            </thead>
            <tbody>
              {run.rows.map((r) => (
                <tr key={r.empId || r.no}>
                  <td style={{ ...cellR, color: "var(--muted)" }}>{r.no}</td>
                  <td style={cell}><div style={{ fontWeight: 600 }}>{r.name}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{r.empId} · {r.department}</div></td>
                  <td style={{ ...cell, fontFamily: "var(--font-mono)", fontSize: 12 }}>{dash(r.bankAccount)}</td>
                  <td style={cell}>{dash(r.bankName)}</td>
                  <td style={cell}>{dash(r.bankBranch)}</td>
                  <td style={{ ...cell, fontFamily: "var(--font-mono)", fontSize: 12 }}>{dash(r.tin)}</td>
                  <td style={{ ...cell, fontFamily: "var(--font-mono)", fontSize: 12 }}>{dash(r.nationalId)}</td>
                  <td style={{ ...cell, fontFamily: "var(--font-mono)", fontSize: 12 }}>{dash(r.nssfNumber)}</td>
                  <td style={cellR}>{fmtN(r.gross)}</td>
                  <td style={cellR}>{fmtN(r.nssf5)}</td>
                  <td style={cellR}>{fmtN(r.paye)}</td>
                  <td style={{ ...cellR, color: r.advance ? "var(--danger)" : "var(--muted)" }}>{r.advance ? fmtN(r.advance) : "—"}</td>
                  {cols.map((c) => {
                    const v = (r.custom || {})[c.id];
                    if (c.kind === "text") return <td key={c.id} style={cell}>{v || <span style={{ color: "var(--muted)" }}>—</span>}</td>;
                    const n = Number(v) || 0;
                    return <td key={c.id} style={{ ...cellR, color: c.kind === "deduction" ? "var(--danger)" : n ? "var(--success)" : "var(--muted)" }}>{n ? (c.kind === "deduction" ? "−" : "+") + fmtN(n) : "—"}</td>;
                  })}
                  <td style={{ ...cellR, fontWeight: 700, color: "var(--success)" }}>{fmtN(r.net)}</td>
                  <td style={cellR}>{fmtN(r.contribution)}</td>
                </tr>
              ))}
              <tr>
                <td style={tot}></td>
                <td style={tot}>TOTALS · {run.rows.length} staff</td>
                <td style={tot} colSpan={6}></td>
                <td style={totR}>{fmtN(t.gross)}</td>
                <td style={totR}>{fmtN(t.nssf5)}</td>
                <td style={totR}>{fmtN(t.paye)}</td>
                <td style={totR}>{fmtN(t.advance)}</td>
                {cols.map((c) => <td key={c.id} style={totR}>{c.kind === "text" ? "" : fmtN(t.custom[c.id] || 0)}</td>)}
                <td style={{ ...totR, color: "#34d399", fontSize: 13.5 }}>{fmtN(t.net)}</td>
                <td style={totR}>{fmtN(t.contribution)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function LedgerLive({ ctx, prevMonthLabel, month = CURRENT_MONTH }) {
  const { store, setModal, reload } = ctx;
  const [chequeNo, setChequeNo] = useState("");
  const emps = store.employees
    .map((e) => payrollEmployee(e, month))
    .filter((e) => e && !e.payrollExcluded)
    .map((e) => withAdvanceDeductions(e, store.advances, month));
  const excluded = store.employees.filter((e) => e.status !== "Terminated" && e.payrollExcluded);
  const finalPay = emps.filter((e) => e._finalPay);
  const cols = store.ledgerColumns || [];
  const t = emps.reduce((acc, e) => {
    const p = derivePayslip(e);
    acc.g += p.gross; acc.paye += p.paye; acc.ne += p.nssfEmp; acc.nr += p.nssfEr; acc.adv += p.advance; acc.advAuto += (e._advanceRepay || 0); acc.net += ledgerNet(e, cols);
    return acc;
  }, { g: 0, paye: 0, ne: 0, nr: 0, adv: 0, advAuto: 0, net: 0 });
  const colTotal = (c) => emps.reduce((s, e) => s + (Number((e.custom || {})[c.id]) || 0), 0);
  // PDF exports omit anyone with 0 gross pay (e.g. not paid this month); totals
  // are recomputed from the staff that remain.
  const pdfEmps = emps.filter((e) => (derivePayslip(e).gross || 0) > 0);
  const pt = pdfEmps.reduce((acc, e) => { const p = derivePayslip(e); acc.g += p.gross; acc.paye += p.paye; acc.ne += p.nssfEmp; acc.nr += p.nssfEr; acc.adv += p.advance; acc.net += ledgerNet(e, cols); return acc; }, { g: 0, paye: 0, ne: 0, nr: 0, adv: 0, net: 0 });
  const pdfColTotal = (c) => pdfEmps.reduce((s, e) => s + (Number((e.custom || {})[c.id]) || 0), 0);


  const removeCol = async (c) => { if (window.confirm(`Remove the “${c.label}” column?`)) { await ledgerColumnsApi.remove(c.id); await reload(); } };
  const removeFromPayroll = async (e) => {
    if (window.confirm(`Remove ${fullName(e)} from this payroll?\n\nThey stay in the Employees register and can be added back anytime — this only takes them off the salary ledger.`)) {
      await employeesApi.update(e.id, { payrollExcluded: true }); await reload();
    }
  };
  const restoreToPayroll = async (e) => { await employeesApi.update(e.id, { payrollExcluded: false }); await reload(); };
  const bankKey = `staff-${month}`;
  const bankRec = bankApprovalFor(store, bankKey);
  // Excel bank report — a faithful copy of the PDF bank report (same letterhead,
  // title, cheque, table, total and digital signatures).
  const bankReport = () => downloadBankReportXlsx({
    subtitle: `${monthLabel(month)} · net salaries payable`,
    chequeNo,
    signatories: bankSignatories(bankRec),
    qr: [`Month paid: ${monthLabel(month)}`, `Cheque No: ${chequeNo || "not recorded"}`, `Net payable: UGX ${fmtN(pdfEmps.reduce((s, e) => s + ledgerNet(e, cols), 0))}`, "Status: Draft (not processed)"],
    rows: pdfEmps.map((e, i) => ({ no: i + 1, name: fullName(e), account: e.bankAccount, bank: e.bankName, branch: e.bankBranch, net: ledgerNet(e, cols) })), // same staff as the PDF
    filename: "GLA-Bank-Report.xlsx",
  });
  // Personal Report — the PDF and the Excel export are built from the same
  // report (same staff, columns, totals and signatories) so they always match.
  const ledgerReport = (ext) => ({
    filename: `GLA-Monthly-Salary-Ledger.${ext}`,
    eyebrow: "Payroll",
    signatories: PAYROLL_SIGNATORIES,
    title: "Monthly Salary Ledger",
    subtitle: `${monthLabel(month)} · ${pdfEmps.length} staff`,
    meta: [`Gross: UGX ${fmtN(pt.g)}   PAYE: UGX ${fmtN(pt.paye)}   NSSF (5%): UGX ${fmtN(pt.ne)}   Advance: UGX ${fmtN(pt.adv)}   Net: UGX ${fmtN(pt.net)}`],
    head: ["#", "Name", "Account No.", "Bank", "Branch", "TIN", "NSSF No.", "Gross", "NSSF 5%", "PAYE", "Advance", ...cols.map((c) => c.label), "Net Pay", "10% Co."],
    body: pdfEmps.map((e, i) => { const p = derivePayslip(e); return [i + 1, fullName(e), e.bankAccount || "", e.bankName || "", e.bankBranch || "", e.tin || "", e.nssfNumber || "", fmtN(p.gross), fmtN(p.nssfEmp), fmtN(p.paye), fmtN(p.advance), ...cols.map((c) => c.kind === "text" ? ((e.custom || {})[c.id] || "") : fmtN(Number((e.custom || {})[c.id]) || 0)), fmtN(ledgerNet(e, cols)), fmtN(p.nssfEr)]; })
      .concat([["", "TOTALS", "", "", "", "", "", fmtN(pt.g), fmtN(pt.ne), fmtN(pt.paye), fmtN(pt.adv), ...cols.map((c) => c.kind === "text" ? "" : fmtN(pdfColTotal(c))), fmtN(pt.net), fmtN(pt.nr)]]),
    orientation: "landscape",
  });
  const exportPdf = () => downloadReportPdf(ledgerReport("pdf"));
  const exportXlsx = () => downloadReportXlsx(ledgerReport("xlsx"));
  const bankReportPdf = (rec = bankRec) => downloadReportPdf({
    filename: "GLA-Bank-Report.pdf",
    eyebrow: "Payment",
    signatories: bankSignatories(rec),
    title: "Staff Bank Payment Schedule Report",
    subtitle: `${monthLabel(month)} · net salaries payable`,
    meta: [...(chequeNo ? [`Cheque No: ${chequeNo}`] : []), `Total net payable: UGX ${fmtN(pdfEmps.reduce((s, e) => s + ledgerNet(e, cols), 0))}`, ...bankStatusMeta(rec)],
    qr: [`Month paid: ${monthLabel(month)}`, `Cheque No: ${chequeNo || "not recorded"}`, `Net payable: UGX ${fmtN(pdfEmps.reduce((s, e) => s + ledgerNet(e, cols), 0))}`, "Status: Draft (not processed)"],
    head: ["#", "Name", "Account Number", "Bank", "Branch", "Net Pay (UGX)"],
    body: pdfEmps.map((e, i) => [i + 1, fullName(e), e.bankAccount || "", e.bankName || "", e.bankBranch || "", fmtN(ledgerNet(e, cols))])
      .concat([["", "TOTAL NET PAYABLE", "", "", "", fmtN(pdfEmps.reduce((s, e) => s + ledgerNet(e, cols), 0))]]),
  });

  const grp = (bg, color) => ({ background: bg, color, fontWeight: 700, fontSize: 11.5, letterSpacing: ".04em", textTransform: "uppercase", textAlign: "center", padding: "8px 10px", borderBottom: "1px solid var(--border-strong)", borderRight: "1px solid var(--border-strong)" });
  const sub = { fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-2)", fontWeight: 600, padding: "9px 10px", borderBottom: "1px solid var(--border)", background: "var(--surface)", whiteSpace: "nowrap" };
  const subR = { ...sub, textAlign: "right" };
  const cell = { padding: "10px 10px", borderBottom: "1px solid var(--border)", fontSize: 12.5, color: "var(--text)", whiteSpace: "nowrap" };
  const cellR = { ...cell, textAlign: "right", fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" };
  const tot = { padding: "13px 10px", background: "var(--ink)", color: "#fff", fontWeight: 700, whiteSpace: "nowrap" };
  const totR = { ...tot, textAlign: "right", fontFamily: "var(--font-mono)" };
  const kindSym = { allowance: "+", deduction: "−" };

  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={Wallet} label="Gross payroll" value={ugxShort(t.g)} meta={`${emps.length} staff · ${monthLabel(month)}`} tone="brand" />
        <StatCard Icon={FileText} label="PAYE (URA)" value={ugxShort(t.paye)} meta="due by 15th" tone="accent" />
        <StatCard Icon={Building2} label="NSSF total (15%)" value={ugxShort(t.ne + t.nr)} meta={`${ugxShort(t.ne)} staff + ${ugxShort(t.nr)} co.`} tone="warning" />
        <StatCard Icon={TrendingUp} label="Advance deductions" value={ugxShort(t.adv)} meta={t.advAuto ? `${ugxShort(t.advAuto)} auto-recovered from approved advances` : "recovered this month"} tone="accent" />
        <StatCard Icon={Check} label="Net payout" value={ugxShort(t.net)} meta="to staff accounts" tone="success" />
      </div>
      <Banner>Monthly Salary Ledger — <b>derived from employee records</b>. Gross, bank, TIN and NSSF come straight from each staff file (edit them on the employee record, not here); PAYE, NSSF and Net Pay compute automatically.{prevMonthLabel ? <> Carries forward from <b>{prevMonthLabel}</b>.</> : ""} Approved salary advances are recovered here per their repayment schedule. Use <b>Add column</b> for a payroll allowance, deduction or note.</Banner>
      <Card>
        <CardHead title={`Monthly Salary Ledger — ${monthLabel(month)}${month < CURRENT_MONTH ? " (preview — not processed)" : ""}`} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", padding: "12px 20px", borderBottom: "1px solid var(--border)" }}>
          <Btn size="sm" onClick={() => setModal(() => (cc) => <ManagePayrollStaff ctx={cc} />)}><Users size={14} />Manage staff</Btn>
          <Input value={chequeNo} onChange={(e) => setChequeNo(e.target.value)} placeholder="Cheque No." title="Cheque number for the bank report" style={{ width: 120, padding: "6px 9px", fontSize: 12.5 }} />
          <div style={{ flex: 1 }} />
          <BankSignoffButton ctx={ctx} reportKey={bankKey} reportTitle="Staff Bank Payment Schedule Report" onDownload={(rec) => bankReportPdf(rec)} />
          <Btn size="sm" onClick={() => bankReportPdf()}><Landmark size={14} />Bank report (PDF)</Btn>
          <Btn size="sm" onClick={bankReport}><Landmark size={14} />Bank report (Excel)</Btn>
          <BankTemplateButton size="sm" signatories={bankSignatories(bankRec)} build={(account, deliveredBy) => exportBankTemplate({ account, deliveredBy, chequeNo, month, signatories: bankSignatories(bankRec), rows: pdfEmps.map((e) => ({ name: fullName(e), bank: e.bankName, branch: e.bankBranch, account: e.bankAccount, amount: ledgerNet(e, cols) })) })} />
          <Btn size="sm" onClick={exportPdf}><FileText size={14} />Personal Report (PDF)</Btn>
          <Btn size="sm" onClick={exportXlsx}><Download size={14} />Personal Report (Excel)</Btn>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr>
                <th rowSpan={2} style={grp("var(--surface)", "var(--text-2)")}>#</th>
                <th rowSpan={2} style={{ ...grp("var(--surface)", "var(--text-2)"), textAlign: "left" }}>Name</th>
                <th colSpan={3} style={grp("#f2dd83", "#4a3a06")}>Bank Details</th>
                <th colSpan={2} style={grp("#a3c9ea", "#123a54")}>URA Details</th>
                <th colSpan={1} style={grp("#b8e4c6", "#0d3d24")}>NSSF Details</th>
                <th colSpan={6 + cols.length} style={grp("#e0e7f0", "var(--text)")}>Salary Breakdown</th>
                <th rowSpan={2} style={grp("var(--surface)", "var(--text-2)")}></th>
              </tr>
              <tr>
                <th style={sub}>Account No.</th><th style={sub}>Bank</th><th style={sub}>Branch</th>
                <th style={sub}>TIN</th><th style={sub}>NIN</th>
                <th style={sub}>NSSF No.</th>
                <th style={subR}>Gross Pay</th><th style={subR}>NSSF 5%</th><th style={subR}>PAYE</th><th style={subR}>Advance Ded.</th>
                {cols.map((c) => (
                  <th key={c.id} style={c.kind === "text" ? sub : subR}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      {c.label}{kindSym[c.kind] ? <span style={{ color: "var(--muted)" }}>({kindSym[c.kind]})</span> : null}
                      <button onClick={() => removeCol(c)} title="Remove column" style={{ border: "none", background: "none", cursor: "pointer", color: "var(--muted)", padding: 0, fontSize: 14, lineHeight: 1 }}>×</button>
                    </span>
                  </th>
                ))}
                <th style={subR}>Net Pay</th><th style={subR}>10% Co. Contrib.</th>
              </tr>
            </thead>
            <tbody>
              {emps.map((e, i) => {
                const p = derivePayslip(e);
                const dash = (v) => v ? v : <span style={{ color: "var(--muted)" }}>—</span>;
                return (
                  <tr key={e.id} onMouseEnter={(ev) => (ev.currentTarget.style.background = "var(--surface)")} onMouseLeave={(ev) => (ev.currentTarget.style.background = "transparent")}>
                    <td style={{ ...cellR, color: "var(--muted)" }}>{i + 1}</td>
                    <td style={{ ...cell }}><div style={{ fontWeight: 600 }}>{fullName(e)}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{e.id} · {e.department}</div></td>
                    <td style={{ ...cell, fontFamily: "var(--font-mono)", fontSize: 12 }}>{dash(e.bankAccount)}</td>
                    <td style={cell}>{dash(e.bankName)}</td>
                    <td style={cell}>{dash(e.bankBranch)}</td>
                    <td style={{ ...cell, fontFamily: "var(--font-mono)", fontSize: 12 }}>{dash(e.tin)}</td>
                    <td style={{ ...cell, fontFamily: "var(--font-mono)", fontSize: 12 }}>{dash(e.nationalId)}</td>
                    <td style={{ ...cell, fontFamily: "var(--font-mono)", fontSize: 12 }}>{dash(e.nssfNumber)}</td>
                    <td style={cellR}>{fmtN(p.gross)}</td>
                    <td style={cellR}>{nssfApplies(e) ? fmtN(p.nssfEmp) : <OffTag title="NSSF switched off for this staff member (Employees)" />}</td>
                    <td style={cellR}>{payeApplies(e) ? fmtN(p.paye) : <OffTag title="PAYE switched off for this staff member (Employees)" />}</td>
                    <td style={{ ...cellR, color: p.advance ? "var(--danger)" : "var(--muted)", verticalAlign: "top" }}>
                      {p.advance ? fmtN(p.advance) : "—"}
                      {(e._advanceRepay || 0) > 0 && (
                        <div title="Auto-recovered from an approved salary advance for this month" style={{ marginTop: 3, fontFamily: "var(--font-sans)", fontSize: 9.5, fontWeight: 700, letterSpacing: ".03em", textTransform: "uppercase", color: "var(--brand)", display: "flex", alignItems: "center", gap: 3, justifyContent: "flex-end" }}>
                          <RefreshCw size={9} />{(p.advance - e._advanceRepay) > 0 ? <>advance {fmtN(e._advanceRepay)}</> : <>auto · advance</>}
                        </div>
                      )}
                      {(e._advanceRepay || 0) > 0 && (p.advance - e._advanceRepay) > 0 && (
                        <div title="Manual deduction on the staff record" style={{ marginTop: 1, fontFamily: "var(--font-sans)", fontSize: 9.5, fontWeight: 600, letterSpacing: ".03em", textTransform: "uppercase", color: "var(--muted)", textAlign: "right" }}>
                          other {fmtN(p.advance - e._advanceRepay)}
                        </div>
                      )}
                    </td>
                    {cols.map((c) => {
                      const v = (e.custom || {})[c.id];
                      if (c.kind === "text") return <td key={c.id} style={cell}>{v ? v : <span style={{ color: "var(--muted)" }}>—</span>}</td>;
                      const n = Number(v) || 0;
                      return <td key={c.id} style={{ ...cellR, color: c.kind === "deduction" ? "var(--danger)" : n ? "var(--success)" : "var(--muted)" }}>{n ? (c.kind === "deduction" ? "−" : "+") + fmtN(n) : "—"}</td>;
                    })}
                    <td style={{ ...cellR, fontWeight: 700, color: "var(--success)" }}>{fmtN(ledgerNet(e, cols))}</td>
                    <td style={cellR}>{fmtN(p.nssfEr)}</td>
                    <td style={{ ...cell, textAlign: "right" }}>
                      <div style={{ display: "flex", gap: 5, justifyContent: "flex-end" }}>
                        <Btn size="sm" onClick={() => setModal(() => (cc) => <EmployeeForm ctx={cc} id={e.id} />)} title="Edit staff record"><Pencil size={13} /></Btn>
                        {cols.length > 0 && <Btn size="sm" onClick={() => setModal(() => (cc) => <PayrollRowForm ctx={cc} id={e.id} />)} title="Payroll allowances / deductions"><Coins size={13} /></Btn>}
                        <Btn size="sm" onClick={() => setModal(() => (cc) => <PayslipModal ctx={cc} id={e.id} />)} title="Payslip"><Printer size={13} /></Btn>
                        <Btn size="sm" onClick={() => removeFromPayroll(e)} title="Remove from payroll"><Trash2 size={13} /></Btn>
                      </div>
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td style={tot}></td>
                <td style={tot}>TOTALS · {emps.length} staff</td>
                <td style={tot} colSpan={6}></td>
                <td style={totR}>{fmtN(t.g)}</td>
                <td style={totR}>{fmtN(t.ne)}</td>
                <td style={totR}>{fmtN(t.paye)}</td>
                <td style={totR}>{fmtN(t.adv)}</td>
                {cols.map((c) => <td key={c.id} style={totR}>{c.kind === "text" ? "" : fmtN(colTotal(c))}</td>)}
                <td style={{ ...totR, color: "#34d399", fontSize: 13.5 }}>{fmtN(t.net)}</td>
                <td style={totR}>{fmtN(t.nr)}</td>
                <td style={tot}></td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
      {excluded.length > 0 && (
        <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: 12.5, color: "var(--text-2)" }}>
          <AlertTriangle size={15} style={{ color: "var(--warning)" }} />
          <span><b>{excluded.length}</b> {excluded.length === 1 ? "staff member is" : "staff members are"} off this payroll ({excluded.map((e) => fullName(e)).join(", ")}).</span>
          <Btn size="sm" onClick={() => setModal(() => (cc) => <ManagePayrollStaff ctx={cc} />)}><Users size={13} />Manage staff</Btn>
        </div>
      )}
      {finalPay.length > 0 && (
        <div style={{ marginTop: 10, display: "flex", alignItems: "flex-start", gap: 10, fontSize: 12.5, color: "var(--text-2)" }}>
          <UserX size={15} style={{ color: "var(--danger)", flex: "none", marginTop: 1 }} />
          <span><b>Final pay this month:</b> {finalPay.map((e) => `${fullName(e)} (last day ${fmtDate(e.exitDate)}${e._finalPay.fullGross != null ? ` · gross pro-rated ${e._finalPay.days}/${e._finalPay.of} days` : ""})`).join("; ")}. They drop off payroll from next month.</span>
        </div>
      )}
    </>
  );
}

// Add a staff member to the payroll — restore an existing employee who was taken
// off the ledger (searchable), or jump to creating a brand-new staff record.
// Single place to manage who is on the payroll — every active employee with an
// on/off toggle. Toggling off keeps them in the Employees register but off the
// salary ledger; toggling on brings them back. New hires can be created inline.
function ManagePayrollStaff({ ctx }) {
  const { store, reload, setModal } = ctx;
  const active = store.employees.filter((e) => e.status !== "Terminated").sort((a, b) => a.id.localeCompare(b.id));
  const onCount = active.filter((e) => !e.payrollExcluded).length;
  const [q, setQ] = useState("");
  const list = active.filter((e) => !q || `${fullName(e)} ${e.id} ${e.department || ""}`.toLowerCase().includes(q.toLowerCase()));
  const toggle = async (e) => { await employeesApi.update(e.id, { payrollExcluded: !e.payrollExcluded }); await reload(); };
  return (
    <Modal title="Manage staff on payroll" sub={`${onCount} of ${active.length} active staff on this month's ledger`} onClose={() => setModal(null)}
      footer={<Btn variant="primary" onClick={() => setModal(null)}>Done</Btn>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ fontSize: 12.5, color: "var(--text-2)" }}>Turn a staff member off to take them off this payroll (they stay in the Employees register); turn them on to add them back. Changes apply immediately.</div>
        <SearchBox value={q} onChange={setQ} placeholder="Search name, staff ID or department…" />
        <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 380, overflowY: "auto" }}>
          {list.map((e) => {
            const on = !e.payrollExcluded;
            return (
              <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 10, background: "var(--surface)" }}>
                <Avatar emp={e} size={30} />
                <div style={{ lineHeight: 1.2, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{fullName(e)}</div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>{e.id} · {e.department} · gross {fmtN(Number(e.grossSalary) || 0)}</div>
                </div>
                <button type="button" onClick={() => toggle(e)} title={on ? "On payroll — click to remove" : "Off payroll — click to add"}
                  style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, border: "none", background: "transparent", cursor: "pointer" }}>
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: on ? "var(--success)" : "var(--muted)", minWidth: 64, textAlign: "right" }}>{on ? "On payroll" : "Off payroll"}</span>
                  <span style={{ width: 38, height: 22, borderRadius: 20, background: on ? "var(--success)" : "var(--border-strong)", position: "relative", flex: "none", transition: "background .15s" }}>
                    <span style={{ position: "absolute", top: 2, left: on ? 18 : 2, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left .15s", boxShadow: "0 1px 2px rgba(0,0,0,.25)" }} />
                  </span>
                </button>
              </div>
            );
          })}
          {list.length === 0 && <div style={{ padding: "10px 4px", fontSize: 13, color: "var(--muted)" }}>No staff match “{q}”.</div>}
        </div>
      </div>
    </Modal>
  );
}

function AddColumnForm({ ctx }) {
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState("allowance");
  const submit = async () => {
    if (!label.trim()) return alert("Column name is required.");
    await ledgerColumnsApi.add({ label: label.trim(), kind });
    await ctx.reload(); ctx.setModal(null);
  };
  return (
    <Modal title="Add ledger column" sub="A custom column on the salary ledger" onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" onClick={submit}><Check size={15} />Add column</Btn></>}>
      <div style={formGrid}>
        <Field label="Column name" required full><Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Housing Allowance, Loan Repayment, Remarks" /></Field>
        <Field label="Type" full><Select value={kind} onChange={(e) => setKind(e.target.value)} options={[{ value: "allowance", label: "Allowance (+ adds to net)" }, { value: "deduction", label: "Deduction (− subtracts from net)" }, { value: "text", label: "Text / info (no effect on net)" }]} /></Field>
        <div style={{ gridColumn: "1 / -1", fontSize: 12, color: "var(--muted)" }}>Allowance and deduction columns fold into each employee's Net Pay and the column total. Text columns are informational (remarks, signature, etc.).</div>
      </div>
    </Modal>
  );
}

// Payment schedules share one engine: supplier payments (6% WHT / 18% VAT) and
// Operating Costs (funds for day-to-day running costs — no tax applied).
const SCHED_KINDS = {
  supplier: {
    id: "supplier", tax: true, list: "suppliers", lines: "supplierSchedule", runs: "supplierRuns",
    api: suppliersApi, linesApi: supplierScheduleApi, runsApi: supplierRunsApi,
    one: "supplier", many: "suppliers", One: "Supplier", Many: "Suppliers", registerName: "Suppliers register",
    title: "Suppliers Payment Schedule", bankTitle: "Supplier Bank Payment Schedule Report", eyebrow: "Procurement",
    file: "Supplier", csvFile: "supplier", runPrefix: "SPR", bankPrefix: "sup", amount: "Sub Total", amountHint: "Invoice amount before tax",
    adviceTitle: "Supplier Payment Advice", amountLine: "Invoice sub-total", idPrefix: "SUP",
    canManage: (ctx) => canDo(ctx, "manageSuppliers"),
  },
  opcost: {
    id: "opcost", tax: false, list: "opcostBeneficiaries", lines: "opcostSchedule", runs: "opcostRuns",
    api: opcostBeneficiariesApi, linesApi: opcostScheduleApi, runsApi: opcostRunsApi,
    one: "beneficiary", many: "beneficiaries", One: "Beneficiary", Many: "Beneficiaries", registerName: "Operating Costs register",
    title: "Operating Costs Payment Schedule", bankTitle: "Operating Costs Bank Payment Schedule Report", eyebrow: "Operating Costs",
    file: "Operating-Costs", csvFile: "operating-costs", runPrefix: "OPR", bankPrefix: "opc", amount: "Amount", amountHint: "Funds for running costs — no tax applied",
    adviceTitle: "Operating Costs Payment Advice", amountLine: "Amount disbursed", idPrefix: "OPC",
    canManage: (ctx) => isHrOrAdmin(ctx) && can(ctx, "opcosts"),
  },
};

function SupplierSchedule({ ctx, kind }) {
  const K = SCHED_KINDS[kind || "supplier"];
  const { store, reload, currentEmp } = ctx;
  const runs = (store[K.runs] || []).slice().sort((a, b) => (b.scheduleDate + b.processedAt).localeCompare(a.scheduleDate + a.processedAt));
  const [date, setDate] = useState(TODAY);
  const [view, setView] = useState("draft");
  const run = runs.find((r) => r.id === view);

  const processSchedule = async () => {
    const supplierIdSet = new Set((store[K.list] || []).map((s) => s.id));
    const liveLines = (store[K.lines] || []).filter((l) => supplierIdSet.has(l.supplierId));
    // One line per supplier: merge any duplicate lines (sum sub-totals) so a supplier
    // is never paid twice in a single processed run.
    const bySupplier = new Map();
    for (const l of liveLines) {
      const prev = bySupplier.get(l.supplierId);
      if (prev) prev.subTotal = (Number(prev.subTotal) || 0) + (Number(l.subTotal) || 0);
      else bySupplier.set(l.supplierId, { ...l, subTotal: Number(l.subTotal) || 0 });
    }
    const lines = [...bySupplier.values()];
    if (!lines.length) { alert(`Add at least one line before processing the schedule.\n\nUse “Manage ${K.many}” to pick a ${K.one} from the register and enter the ${K.tax ? "invoice amount" : "amount"}.`); return; }
    const frozenIds = new Set((store[K.list] || []).filter((s) => s.status === "Frozen").map((s) => s.id));
    const resolved = lines.map((line) => { const r = resolveScheduleLine(line, store[K.list]); return { ...r, held: frozenIds.has(r.supplierId) }; });
    const held = resolved.filter((r) => r.held);
    const payableLines = resolved.filter((r) => !r.held);
    if (!payableLines.length) { alert(`Every line on this schedule is a frozen ${K.one} (payment held), so there is nothing to pay.\n\nReactivate a ${K.one} in the register, or add a payable line, before processing.`); return; }
    if (held.length && !window.confirm(`${held.length} line(s) are for frozen ${K.many} and will be HELD — excluded from this run and not paid:\n\n${held.map((r) => `• ${r.name}`).join("\n")}\n\nProcess the remaining ${payableLines.length} payable line(s)?`)) return;
    const rows = payableLines.map((r, i) => ({ no: i + 1, supplierId: r.supplierId, name: r.name, tin: r.tin, email: r.email, bankAccount: r.bankAccount, bankName: r.bankName, bankBranch: r.bankBranch, subTotal: r.subTotal, applyWht: r.applyWht, applyVat: r.applyVat, wht: r.wht, vat: r.vat, net: r.net }));
    const totals = rows.reduce((a, r) => ({ subTotal: a.subTotal + r.subTotal, wht: a.wht + r.wht, vat: a.vat + r.vat, net: a.net + r.net }), { subTotal: 0, wht: 0, vat: 0, net: 0 });
    const who = currentEmp ? `${currentEmp.firstName} ${currentEmp.lastName} (HR)` : "HR";
    const id = `${K.runPrefix}-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    // Payment effected: generate a payment advice per payee and "email" it to those with an address on file.
    const emailed = rows.filter((r) => r.email).length;
    await K.runsApi.create({ id, kind: K.id, scheduleDate: date, processedBy: who, processedAt: TODAY, rows, totals, emailedAt: TODAY, emailedCount: emailed });
    await reload();
    setView(id);
    alert(`Payment effected — ${rows.length} ${K.many}, net ${ugx(totals.net)}.\n\nA payment advice has been generated for each ${K.one} and emailed to ${emailed} ${emailed === 1 ? K.one : K.many} with an email on file.\nThe run is saved to history as a locked record.`);
  };

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: "var(--text-2)" }}>Schedule</span>
        <Select value={view} onChange={(e) => setView(e.target.value)} style={{ width: "auto" }}
          options={[{ value: "draft", label: "Current draft" }, ...runs.map((r) => ({ value: r.id, label: `${fmtDate(r.scheduleDate)} · processed` }))]} />
        {run
          ? <Pill tone="info">Processed · {fmtDate(run.processedAt)}{run.processedBy ? ` by ${run.processedBy}` : ""}</Pill>
          : <Pill tone="warning">Draft — not processed</Pill>}
        {runs.length > 0 && <span style={{ fontSize: 11.5, color: "var(--muted)" }}>{runs.length} in history</span>}
        <div style={{ flex: 1 }} />
        {!run && <Btn variant="primary" onClick={processSchedule}><ClipboardCheck size={15} />Process schedule</Btn>}
      </div>
      {run ? <SupplierSnapshot run={run} ctx={ctx} kind={K.id} /> : <SupplierDraft ctx={ctx} date={date} setDate={setDate} kind={K.id} />}
    </>
  );
}

function SupplierSnapshot({ run, ctx, kind }) {
  const K = SCHED_KINDS[kind || "supplier"];
  const rows = run.rows || [];
  const t = run.totals || { subTotal: 0, wht: 0, vat: 0, net: 0 };
  const [cheque, setCheque] = useState(run.chequeNo || "");
  useEffect(() => { setCheque(run.chequeNo || ""); }, [run.id]);
  const saveCheque = async () => { if (cheque !== (run.chequeNo || "") && ctx) { await K.runsApi.update(run.id, { chequeNo: cheque }); ctx.reload && ctx.reload(); } };
  const exportCsv = () => {
    const out = [`"${K.title.toUpperCase()} (PROCESSED)"`, `"Schedule date:","${run.scheduleDate}"`, `"Processed by:","${run.processedBy || "HR"}","on","${run.processedAt}"`,
      ...(cheque ? [`"Cheque No.:","${cheque}"`] : []), ""];
    out.push(["No", "Name", "Account Number", "Bank", "Branch", K.amount, ...(K.tax ? ["(-)6% Income With Holding", "18% VAT (incl.)"] : []), "Net Pay"].join(","));
    rows.forEach((r) => out.push([r.no, r.name, r.bankAccount, r.bankName, r.bankBranch, r.subTotal, ...(K.tax ? [r.wht, r.vat] : []), r.net].map((x) => `"${x ?? ""}"`).join(",")));
    out.push(["", "TOTAL", "", "", "", t.subTotal, ...(K.tax ? [t.wht, t.vat] : []), t.net].map((x) => `"${x}"`).join(","));
    out.push(...signatoryCsvLines(PAYROLL_SIGNATORIES));
    downloadFile(`gla-${K.csvFile}-schedule-${run.scheduleDate}.csv`, out.join("\n"));
  };
  const exportPdf = () => downloadReportPdf({
    filename: `GLA-${K.file}-Schedule-${run.scheduleDate}.pdf`,
    eyebrow: K.eyebrow,
    signatories: PAYROLL_SIGNATORIES,
    title: K.title,
    subtitle: `Schedule date: ${fmtDate(run.scheduleDate)} · processed`,
    meta: [`Processed by ${run.processedBy || "HR"} · ${fmtDate(run.processedAt)}`, ...(cheque ? [`Cheque No: ${cheque}`] : []), K.tax ? `Sub-total: UGX ${fmtN(t.subTotal)}   6% WHT: UGX ${fmtN(t.wht)}   18% VAT: UGX ${fmtN(t.vat)}   Net payable: UGX ${fmtN(t.net)}` : `Total payable: UGX ${fmtN(t.net)} · no tax applied`],
    head: ["#", "Name", "Account Number", "Bank", "Branch", K.amount, ...(K.tax ? ["(-) 6% WHT", "18% VAT (incl.)"] : []), "Net Pay"],
    body: rows.map((r) => [r.no, r.name, r.bankAccount || "", r.bankName || "", r.bankBranch || "", fmtN(r.subTotal), ...(K.tax ? [r.applyWht ? fmtN(r.wht) : "n/a", r.applyVat ? fmtN(r.vat) : "n/a"] : []), fmtN(r.net)])
      .concat([["", "TOTAL", "", "", "", fmtN(t.subTotal), ...(K.tax ? [fmtN(t.wht), fmtN(t.vat)] : []), fmtN(t.net)]]),
    orientation: "landscape",
  });
  const bankKey = `${K.bankPrefix}-run-${run.id}`;
  const bankRec = bankApprovalFor(ctx.store, bankKey);
  const bankReportPdf = (rec = bankRec) => downloadReportPdf({
    filename: `GLA-${K.file}-Bank-Report-${run.scheduleDate}.pdf`,
    eyebrow: K.eyebrow,
    signatories: bankSignatories(rec),
    title: K.bankTitle,
    subtitle: `Schedule date: ${fmtDate(run.scheduleDate)} · net payable to ${K.many}`,
    meta: [`Processed by ${run.processedBy || "HR"} · ${fmtDate(run.processedAt)}`, `Cheque No: ${cheque || "__________________________"}`, `Total net payable: UGX ${fmtN(t.net)}`, ...bankStatusMeta(rec)],
    qr: [`Payment date: ${fmtDate(run.scheduleDate)} (${monthLabel(String(run.scheduleDate || "").slice(0, 7) || CURRENT_MONTH)})`, `Cheque No: ${cheque || "not recorded"}`, `Net payable: UGX ${fmtN(t.net)}`, `Status: Processed ${fmtDate(run.processedAt)}`],
    head: ["#", K.One, "Account Number", "Bank", "Branch", "Net Pay (UGX)"],
    body: rows.map((r) => [r.no, r.name, r.bankAccount || "", r.bankName || "", r.bankBranch || "", fmtN(r.net)])
      .concat([["", "TOTAL NET PAYABLE", "", "", "", fmtN(t.net)]]),
  });
  const bankReportExcel = () => downloadBankReportXlsx({
    title: K.bankTitle, eyebrow: K.eyebrow.toUpperCase(), nameHeader: K.One,
    subtitle: `Schedule date: ${fmtDate(run.scheduleDate)} · net payable to ${K.many}`,
    chequeNo: cheque || "__________________________",
    signatories: bankSignatories(bankRec),
    qr: [`Payment date: ${fmtDate(run.scheduleDate)} (${monthLabel(String(run.scheduleDate || "").slice(0, 7) || CURRENT_MONTH)})`, `Cheque No: ${cheque || "not recorded"}`, `Net payable: UGX ${fmtN(t.net)}`, `Status: Processed ${fmtDate(run.processedAt)}`],
    rows: rows.map((r) => ({ no: r.no, name: r.name, account: r.bankAccount, bank: r.bankName, branch: r.bankBranch, net: r.net })),
    filename: `GLA-${K.file}-Bank-Report-${run.scheduleDate}.xlsx`,
  });
  const grp = (bg, color) => ({ background: bg, color, fontWeight: 700, fontSize: 11.5, letterSpacing: ".04em", textTransform: "uppercase", textAlign: "center", padding: "8px 10px", borderBottom: "1px solid var(--border-strong)", borderRight: "1px solid var(--border-strong)" });
  const sub = { fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-2)", fontWeight: 600, padding: "9px 10px", borderBottom: "1px solid var(--border)", background: "var(--surface)", whiteSpace: "nowrap" };
  const subR = { ...sub, textAlign: "right" };
  const cell = { padding: "10px 10px", borderBottom: "1px solid var(--border)", fontSize: 12.5, color: "var(--text)", whiteSpace: "nowrap" };
  const cellR = { ...cell, textAlign: "right", fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" };
  const tot = { padding: "13px 10px", background: "var(--ink)", color: "#fff", fontWeight: 700, whiteSpace: "nowrap" };
  const totR = { ...tot, textAlign: "right", fontFamily: "var(--font-mono)" };
  const dash = (v) => v ? v : <span style={{ color: "var(--muted)" }}>—</span>;
  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={FileText} label={K.tax ? "Sub-total (invoices)" : "Total amount"} value={ugxShort(t.subTotal)} meta={`${rows.length} ${K.many}`} tone="brand" />
        {K.tax && <StatCard Icon={TrendingUp} label="6% WHT (deducted)" value={ugxShort(t.wht)} meta="income withholding" tone="warning" />}
        {K.tax && <StatCard Icon={Plus} label="18% VAT (net-neutral)" value={ugxShort(t.vat)} meta="collected & remitted" tone="accent" />}
        <StatCard Icon={Check} label="Net payable" value={ugxShort(t.net)} meta={K.tax ? `to ${K.many}` : "no tax applied"} tone="success" />
      </div>
      <Banner Icon={ShieldCheck}>Processed {K.tax ? "supplier" : "Operating Costs"} schedule for {fmtDate(run.scheduleDate)} — locked history record. Figures are a snapshot at processing and do not change if the draft is later edited.</Banner>
      <Banner Icon={Mail} tone="success">Payment effected — a <b>payment advice</b> was generated for each {K.one} and emailed to {run.emailedCount != null ? run.emailedCount : rows.filter((r) => r.email).length} {K.one}(s) with an email on file{run.emailedAt ? ` on ${fmtDate(run.emailedAt)}` : ""}. Open <b>Advice</b> on any row to view, download or re-send it.</Banner>
      <Card>
        <CardHead title={`${K.title} — ${fmtDate(run.scheduleDate)}`} right={<div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <Pill tone="info">Processed</Pill>
          <Input value={cheque} onChange={(e) => setCheque(e.target.value)} onBlur={saveCheque} placeholder="Cheque No." title="Cheque number for the bank report (saved on this run)" style={{ width: 118, padding: "6px 9px", fontSize: 12.5 }} />
          <Btn size="sm" onClick={() => { const n = rows.filter((r) => r.email).length; alert(`Payment advices re-sent by email to ${n} ${n === 1 ? K.one : K.many} with an address on file.`); }}><Mail size={14} />Email all advices</Btn>
          <BankSignoffButton ctx={ctx} reportKey={bankKey} reportTitle={K.bankTitle} onDownload={(rec) => bankReportPdf(rec)} />
          <Btn size="sm" onClick={() => bankReportPdf()}><Landmark size={14} />Bank report (PDF)</Btn>
          <Btn size="sm" onClick={bankReportExcel}><Landmark size={14} />Bank report (Excel)</Btn>
          <BankTemplateButton size="sm" signatories={bankSignatories(bankRec)} build={scheduleBankTemplate(K, { date: run.scheduleDate, rows, chequeNo: cheque, signatories: bankSignatories(bankRec) })} />
          <Btn size="sm" onClick={exportPdf}><FileText size={14} />PDF</Btn>
          <Btn size="sm" onClick={exportCsv}><Download size={14} />Excel/CSV</Btn>
        </div>} />
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr>
                <th rowSpan={2} style={grp("var(--surface)", "var(--text-2)")}>#</th>
                <th rowSpan={2} style={{ ...grp("var(--surface)", "var(--text-2)"), textAlign: "left" }}>Bank / Name</th>
                <th colSpan={3} style={grp("#ffe94d", "#4a3a06")}>Bank Details</th>
                <th colSpan={K.tax ? 3 : 1} style={grp("#ffe94d", "#4a3a06")}>Payment Details</th>
                <th rowSpan={2} style={grp("#b8e4c6", "#0d3d24")}>Net Pay</th>
                <th rowSpan={2} style={grp("var(--surface)", "var(--text-2)")}>Advice</th>
              </tr>
              <tr>
                <th style={sub}>Account Number</th><th style={sub}>Bank</th><th style={sub}>Branch</th>
                <th style={subR}>{K.amount}</th>{K.tax && <><th style={subR}>(−) 6% Withholding</th><th style={subR}>18% VAT (incl.)</th></>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td style={{ ...cellR, color: "var(--muted)" }}>{r.no}</td>
                  <td style={cell}><div style={{ fontWeight: 600 }}>{r.name}</div>{r.email ? <div style={{ fontSize: 11, color: "var(--muted)" }}>{r.email}</div> : null}</td>
                  <td style={{ ...cell, fontFamily: "var(--font-mono)", fontSize: 12 }}>{dash(r.bankAccount)}</td>
                  <td style={cell}>{dash(r.bankName)}</td>
                  <td style={cell}>{dash(r.bankBranch)}</td>
                  <td style={cellR}>{fmtN(r.subTotal)}</td>
                  {K.tax && <td style={{ ...cellR, color: r.applyWht ? "var(--danger)" : "var(--muted)" }}>{r.applyWht ? (r.wht ? "−" + fmtN(r.wht) : "0") : "n/a"}</td>}
                  {K.tax && <td style={{ ...cellR, color: "var(--text-2)" }}>{r.applyVat ? (r.vat ? fmtN(r.vat) : "0") : "n/a"}</td>}
                  <td style={{ ...cellR, fontWeight: 700, color: "var(--success)" }}>{fmtN(r.net)}</td>
                  <td style={{ ...cell, textAlign: "center" }}>
                    <Btn size="sm" onClick={() => ctx && ctx.setModal(() => (cc) => <SupplierPaymentAdvice ctx={cc} run={run} row={r} kind={K.id} />)} title="Payment advice"><FileText size={13} />Advice</Btn>
                  </td>
                </tr>
              ))}
              <tr>
                <td style={tot}></td>
                <td style={tot}>TOTAL · {rows.length} {K.many}</td>
                <td style={tot} colSpan={3}></td>
                <td style={totR}>{fmtN(t.subTotal)}</td>
                {K.tax && <td style={totR}>{fmtN(t.wht)}</td>}
                {K.tax && <td style={totR}>{fmtN(t.vat)}</td>}
                <td style={{ ...totR, color: "#34d399", fontSize: 13.5 }}>{fmtN(t.net)}</td>
                <td style={tot}></td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

/* ================== Bank report digital sign-off (2-step) =================
   A bank report is only "authorized for the bank" once TWO signatures are in
   place, in order: the Director of Engineering CERTIFIES first, then the
   Managing Director AUTHORIZES. The MD's signature is dependent on the
   Director of Engineering's — it is blocked until the first is applied, and
   removing the first removes the second. Signatures carry a name, timestamp
   and a verification code, and are embedded in the exported PDF. */
const BANK_SIGN_STEPS = [
  { key: "engineer", position: "Director Engineering", label: "Director of Engineering", verb: "Certify", role: "Certifies the schedule is correct" },
  { key: "md", position: "Managing Director", label: "Managing Director", verb: "Authorize", role: "Authorizes release to the bank", dependsOn: "engineer" },
];
const genSignCode = () => "GLA-" + Math.random().toString(36).slice(2, 7).toUpperCase() + "-" + Date.now().toString(36).slice(-4).toUpperCase();
// Build the signatory block for a bank-report PDF from a sign-off record.
// Pending slots name the configured payroll signatory expected to sign there
// (e.g. Dr. Kimuli Ismail as Managing Director); a signed slot carries the
// signer's own signature image when they are an approved signatory.
function expectedBankSigner(label) {
  const md = /managing/i.test(label);
  return PAYROLL_SIGNATORIES.find((s) => md ? /managing\s+director/i.test(s.title || "") : /engineer/i.test(s.title || "")) || null;
}
// Each slot prints its approved signatory's signature (and stamp), name, title,
// mobile and email — Abu-Baker Nsubuga (Director of Engineering) and Dr. Kimuli
// Ismail (Managing Director) by default — like the Personal Report. Once signed
// in Bank sign-off, the digital-signature date and code are added beneath.
function bankSignatories(rec) {
  if (!BANK_SIGNOFF) rec = null;
  const mk = (sig, label) => {
    const meta = sig ? `Digitally signed ${fmtDate(sig.at)} · ${sig.code}` : "";
    const who = sig ? signatoryFor(sig.name) : expectedBankSigner(label);
    if (who) return { name: who.name, title: who.title || label, contact: who.contact, email: who.email, signature: isSigImage(who.signature) ? who.signature : "", ...(BANK_SIGNOFF ? { signed: !!sig } : {}), signedMeta: meta };
    // Signed by someone who isn't an approved signatory: their typed e-signature.
    if (sig) return { name: sig.name, title: label, signedText: sig.name, signed: true, signedMeta: meta };
    return { name: "____________________", title: label, pending: "Pending signature" };
  };
  return [mk(rec && rec.engineer, "Director of Engineering"), mk(rec && rec.md, "Managing Director")];
}
const bankApprovalFor = (store, key) => (store.bankApprovals || []).find((r) => r.key === key) || null;
// Bank sign-off (Director of Engineering certifies, Managing Director
// authorizes) is switched off: the button is hidden and bank reports print the
// approved signatories' signatures with no sign-off status. Saved sign-offs are
// kept; set this to true to bring the workflow back.
const BANK_SIGNOFF = false;
const bankStatusMeta = (rec) => BANK_SIGNOFF
  ? [`Status: ${bankApprovalState(rec) === "authorized" ? "AUTHORIZED FOR THE BANK" : bankApprovalState(rec) === "certified" ? "CERTIFIED — awaiting Managing Director authorization" : "DRAFT — awaiting signatures"}`]
  : [];
const bankApprovalState = (rec) => rec && rec.engineer && rec.md ? "authorized" : (rec && rec.engineer ? "certified" : "unsigned");

// Sign-off panel — the dependency workflow for a single bank report.
function BankReportSignoff({ ctx, reportKey, reportTitle, onDownload }) {
  const { store, reload, setModal } = ctx;
  const rec = bankApprovalFor(store, reportKey);
  const empByPosition = (pos) => store.employees.find((e) => e.status !== "Terminated" && e.jobTitle === pos);
  const sign = async (step) => {
    if (step.dependsOn && !(rec && rec[step.dependsOn])) { alert(`The ${BANK_SIGN_STEPS.find((s) => s.key === step.dependsOn).label} must sign first.`); return; }
    const holder = empByPosition(step.position);
    const name = window.prompt(`${step.label} — type your full name to ${step.verb.toLowerCase()} and sign this bank report:`, holder ? fullName(holder) : "");
    if (!name || !name.trim()) return;
    const sig = { name: name.trim(), at: TODAY, code: genSignCode() };
    if (rec) await bankApprovalsApi.update(rec.id, { [step.key]: sig });
    else await bankApprovalsApi.create({ key: reportKey, label: reportTitle, [step.key]: sig });
    await reload();
  };
  const revoke = async (step) => {
    if (!rec) return;
    const alsoMd = step.key === "engineer" && rec.md;
    if (!window.confirm(`Remove the ${step.label} signature?${alsoMd ? " This also removes the Managing Director's authorization." : ""}`)) return;
    const patch = { [step.key]: null }; if (step.key === "engineer") patch.md = null;
    await bankApprovalsApi.update(rec.id, patch); await reload();
  };
  const state = bankApprovalState(rec);
  const statePill = state === "authorized" ? <Pill tone="success">Authorized for the bank</Pill>
    : state === "certified" ? <Pill tone="warning">Certified — awaiting authorization</Pill>
    : <Pill tone="muted">Unsigned</Pill>;
  return (
    <Modal title="Bank report sign-off" sub={reportTitle} onClose={() => setModal(null)}
      footer={<><Btn onClick={() => setModal(null)}>Close</Btn><Btn variant="primary" disabled={state !== "authorized"} onClick={() => { onDownload(rec); }}><Landmark size={15} />Download authorized report</Btn></>}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>{statePill}<span style={{ fontSize: 12.5, color: "var(--text-2)" }}>Two signatures are required, in order. The Managing Director can only authorize after the Director of Engineering certifies.</span></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {BANK_SIGN_STEPS.map((step, i) => {
          const sig = rec && rec[step.key];
          const blocked = step.dependsOn && !(rec && rec[step.dependsOn]);
          const holder = empByPosition(step.position);
          return (
            <div key={step.key} style={{ border: "1px solid var(--border)", borderRadius: 12, padding: 14, background: sig ? "var(--success-dim)" : "var(--surface)", opacity: blocked ? 0.6 : 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span style={{ width: 26, height: 26, flex: "none", borderRadius: "50%", display: "grid", placeItems: "center", background: sig ? "var(--success)" : "var(--surface-2)", color: sig ? "#fff" : "var(--muted)", fontWeight: 700, fontSize: 13 }}>{sig ? <Check size={15} /> : i + 1}</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{step.label}</div>
                  <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{step.role}{holder ? ` · ${fullName(holder)}` : ""}</div>
                </div>
                <div style={{ flex: 1 }} />
                {sig
                  ? <Btn size="sm" variant="danger" onClick={() => revoke(step)}><X size={13} />Revoke</Btn>
                  : <Btn size="sm" variant="primary" disabled={blocked} onClick={() => sign(step)} title={blocked ? "Awaiting the Director of Engineering signature" : ""}><Pencil size={13} />{step.verb} & sign</Btn>}
              </div>
              {sig && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px dashed var(--border)", display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
                  <span style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontWeight: 700, fontSize: 18, color: "var(--success)" }}>{sig.name}</span>
                  <span style={{ fontSize: 11.5, color: "var(--muted)" }}>Digitally signed {fmtDate(sig.at)} · code {sig.code}</span>
                </div>
              )}
              {blocked && !sig && <div style={{ marginTop: 8, fontSize: 11.5, color: "var(--warning)", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}><AlertTriangle size={13} />Locked until the Director of Engineering certifies.</div>}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

// A small status button that opens the bank-report sign-off (shows current state).
function BankSignoffButton({ ctx, reportKey, reportTitle, onDownload }) {
  if (!BANK_SIGNOFF) return null;
  const rec = bankApprovalFor(ctx.store, reportKey);
  const state = bankApprovalState(rec);
  const tone = state === "authorized" ? "var(--success)" : state === "certified" ? "var(--warning)" : "var(--muted)";
  const label = state === "authorized" ? "Signed · authorized" : state === "certified" ? "1 of 2 signed" : "Bank sign-off";
  return (
    <Btn size="sm" onClick={() => ctx.setModal(() => (cc) => <BankReportSignoff ctx={cc} reportKey={reportKey} reportTitle={reportTitle} onDownload={onDownload} />)}>
      <span style={{ width: 8, height: 8, borderRadius: "50%", background: tone, flex: "none" }} />{label}
    </Btn>
  );
}

// Per-supplier payment advice (pay slip) — generated when a schedule is processed
// (payment effected) and "emailed" to the supplier. Viewable, downloadable, resendable.
function SupplierPaymentAdvice({ ctx, run, row, kind }) {
  const K = SCHED_KINDS[kind || "supplier"];
  const company = (ctx.store.settings && ctx.store.settings.company) || {};
  const kv = (label, value) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 14, padding: "6px 0", borderBottom: "1px solid var(--border)", fontSize: 13 }}>
      <span style={{ color: "var(--muted)" }}>{label}</span><span style={{ color: "var(--text)", fontWeight: 500, textAlign: "right" }}>{value || <span style={{ color: "var(--muted)" }}>—</span>}</span>
    </div>
  );
  const amt = (label, value, tone) => (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "5px 0" }}>
      <span style={{ color: "var(--text-2)" }}>{label}</span><span className="mono" style={{ color: tone || "var(--text)" }}>{value}</span>
    </div>
  );
  const downloadPdf = () => downloadReportPdf({
    filename: `GLA-Payment-Advice-${(row.name || K.one).replace(/[^\w]+/g, "-")}-${run.scheduleDate}.pdf`,
    eyebrow: "Remittance",
    signatories: PAYROLL_SIGNATORIES,
    title: K.adviceTitle,
    subtitle: `${row.name}${row.tin ? " · TIN " + row.tin : ""}`,
    meta: [
      `Payment date: ${fmtDate(run.scheduleDate)}   ·   Reference: ${run.id}`,
      `Paid to: ${[row.bankName, row.bankAccount, row.bankBranch].filter(Boolean).join("  ·  ") || "No bank details on file"}`,
      row.email ? `Emailed to: ${row.email}` : "No email on file",
    ],
    head: ["Description", "Amount (UGX)"],
    body: [
      [K.amountLine, fmtN(row.subTotal)],
      ...(K.tax ? [["Less: 6% income withholding tax", row.applyWht ? "(" + fmtN(row.wht) + ")" : "n/a"],
        ["18% VAT (incl., net-neutral)", row.applyVat ? fmtN(row.vat) : "n/a"]] : [["Tax", "None — operating funds"]]),
      ["NET PAID", fmtN(row.net)],
    ],
  });
  const isDraft = run.id === "DRAFT" || !run.emailedAt;
  const resend = () => alert(row.email
    ? `Payment advice ${run.emailedAt ? "re-sent" : "sent"} by email to ${row.name} at ${row.email}.`
    : `${row.name} has no email on file. Add one in the ${K.registerName} to email their advice.`);
  const printAdvice = () => {
    const w = window.open("", "_blank", "width=760,height=980");
    if (!w) { alert("Please allow pop-ups to print the payment advice."); return; }
    // Every value from a record is HTML-escaped so a name or address can never
    // inject markup or script into the print window.
    const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
    const row2 = (l, v, c) => `<tr><td style="padding:7px 0;color:#555;border-bottom:1px solid #eee">${esc(l)}</td><td style="padding:7px 0;text-align:right;font-weight:600;border-bottom:1px solid #eee;color:${c || "#111"}">${esc(v)}</td></tr>`;
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Payment Advice — ${esc(row.name)}</title>
      <style>body{font-family:'Source Sans 3','Segoe UI','Helvetica Neue',Arial,sans-serif;color:#111;margin:36px;max-width:640px}
      .hd{background:#10131a;color:#fff;padding:16px 18px;border-radius:10px}
      .hd h1{font-size:17px;margin:0;font-weight:800}.hd .a{font-size:11px;color:#bcc3cf;margin-top:3px}
      .hd .e{margin-top:9px;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#e0a92b}
      table{width:100%;border-collapse:collapse;font-size:13px;margin-top:14px}
      .box{margin-top:14px;border:1px solid #ddd;border-radius:10px;padding:14px 16px}
      .amt td{font-family:'Courier New',monospace}.net{border-top:2px solid #111;font-weight:800;font-size:15px}
      .sig{margin-top:84px;display:flex;gap:40px}.sig>div{flex:1;border-top:1px solid #999;padding-top:6px;font-size:12px;text-align:center;position:relative}.sig img{position:absolute;left:50%;bottom:calc(100% - 8px);transform:translateX(-50%);height:68px}
      @media print{body{margin:14mm}}</style></head><body>
      <div class="hd"><h1>${esc(company.name || "Global Link Associates Ltd")}</h1><div class="a">${esc(company.address || "")}</div><div class="e">${esc(K.adviceTitle)} · Remittance</div></div>
      <table>
        ${row2(K.One, row.name)}${K.tax ? row2("TIN", row.tin || "—") : ""}
        ${row2("Payment date", fmtDate(run.scheduleDate))}${row2("Reference", run.id)}
        ${row2("Paid to", [row.bankName, row.bankAccount].filter(Boolean).join(" · ") || "—")}${row2("Branch", row.bankBranch || "—")}
      </table>
      <div class="box"><table class="amt">
        ${row2(K.amountLine, fmtN(row.subTotal))}
        ${K.tax ? row2("(−) 6% income withholding tax", row.applyWht ? "−" + fmtN(row.wht) : "n/a", row.applyWht ? "#b3261e" : "#999") : row2("Tax", "None — operating funds", "#999")}
        ${K.tax ? row2("18% VAT (incl.)", row.applyVat ? fmtN(row.vat) : "n/a", "#555") : ""}
        <tr class="net"><td style="padding-top:9px">NET PAID</td><td style="padding-top:9px;text-align:right;font-family:'Courier New',monospace;color:#1b7a43">UGX ${fmtN(row.net)}</td></tr>
      </table></div>
      <div class="sig">${(PAYROLL_SIGNATORIES || []).map((s) => `<div>${isSigImage(s.signature) ? `<img src="${s.signature}" alt="">` : ""}<b>${esc(s.name)}</b>${s.title ? `<br><span style="font-size:11px;font-weight:700;color:#5a3a2a">${esc(s.title)}</span>` : ""}${sigContactLines(s).map((l) => `<br><span style="font-size:11px">${esc(l)}</span>`).join("")}</div>`).join("") || "<div>Approved Signatory</div>"}</div>
      </body></html>`);
    w.document.close(); w.focus();
    // Print from here (an inline handler in the page would be blocked by the security policy).
    setTimeout(() => { try { w.print(); } catch { /* window closed */ } }, 400);
  };
  return (
    <Modal title={K.adviceTitle} sub={`${row.name} · ${fmtDate(run.scheduleDate)}`} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Close</Btn><Btn onClick={printAdvice}><Printer size={15} />Print</Btn><Btn onClick={resend}><Mail size={15} />{row.email ? "Email advice" : "No email on file"}</Btn><Btn variant="primary" onClick={downloadPdf}><FileText size={15} />Download PDF</Btn></>}>
      <div style={{ border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ background: "var(--ink)", color: "#fff", padding: "14px 16px" }}>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15 }}>{company.name || "Global Link Associates Ltd"}</div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,.7)", marginTop: 2 }}>{company.address || ""}</div>
          <div style={{ marginTop: 8, fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--accent)" }}>Payment Advice · Remittance</div>
        </div>
        <div style={{ padding: "14px 16px" }}>
          {row.email && !isDraft && <div style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 7, fontSize: 12, color: "var(--success)", fontWeight: 600 }}><Mail size={14} />Emailed to {row.email}{run.emailedAt ? ` on ${fmtDate(run.emailedAt)}` : ""}</div>}
          {row.email && isDraft && <div style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 7, fontSize: 12, color: "var(--muted)", fontWeight: 600 }}><Mail size={14} />Ready to email to {row.email}</div>}
          {kv(K.One, row.name)}
          {K.tax && kv("TIN", row.tin)}
          {kv("Payment date", fmtDate(run.scheduleDate))}
          {kv("Reference", run.id)}
          {kv("Paid to", [row.bankName, row.bankAccount].filter(Boolean).join(" · "))}
          {kv("Branch", row.bankBranch)}
          <div style={{ marginTop: 12, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 14px" }}>
            {amt(K.amountLine, fmtN(row.subTotal))}
            {K.tax && amt("(−) 6% income withholding tax" + (row.applyWht ? "" : " · n/a"), row.applyWht ? "−" + fmtN(row.wht) : "—", row.applyWht ? "var(--danger)" : "var(--muted)")}
            {K.tax && amt("18% VAT (incl.)" + (row.applyVat ? "" : " · n/a"), row.applyVat ? fmtN(row.vat) : "—", "var(--text-2)")}
            {!K.tax && amt("Tax", "None — operating funds", "var(--muted)")}
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px dashed var(--border)", marginTop: 6, paddingTop: 8, fontWeight: 800 }}><span>Net paid</span><span className="mono" style={{ color: "var(--success)" }}>{ugx(row.net)}</span></div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// Single place to manage which suppliers are on the current schedule — every
// active supplier with an on/off toggle. On adds a line (invoice amount entered
// in the table); off removes all their lines. New suppliers can be created inline.
function ManageScheduleSuppliers({ ctx, kind }) {
  const K = SCHED_KINDS[kind || "supplier"];
  const { store, reload, setModal } = ctx;
  const suppliers = (store[K.list] || []).filter((s) => s.status !== "Inactive").sort((a, b) => a.name.localeCompare(b.name));
  const lines = store[K.lines] || [];
  const lineCount = (sid) => lines.filter((l) => l.supplierId === sid).length;
  const onCount = new Set(lines.map((l) => l.supplierId)).size;
  const [q, setQ] = useState("");
  const list = suppliers.filter((s) => !q || `${s.name} ${s.tin || ""} ${s.category || ""}`.toLowerCase().includes(q.toLowerCase()));
  const toggle = async (s) => {
    const mine = lines.filter((l) => l.supplierId === s.id);
    if (mine.length) { for (const l of mine) await K.linesApi.remove(l.id); }
    else {
      if (s.status === "Frozen") { alert(`“${s.name}” is frozen (payment held) and can't be added to a schedule.\n\nReactivate them in the ${K.registerName} first.`); return; }
      await K.linesApi.create({ supplierId: s.id, subTotal: 0, applyWht: K.tax && s.whtDefault !== false, applyVat: K.tax && s.vatDefault !== false });
    }
    await reload();
  };
  return (
    <Modal title={`Manage ${K.many} on schedule`} sub={`${onCount} of ${suppliers.length} active ${K.many} on this schedule`} onClose={() => setModal(null)}
      footer={<Btn variant="primary" onClick={() => setModal(null)}>Done</Btn>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ fontSize: 12.5, color: "var(--text-2)" }}>{K.tax
          ? "Turn a supplier on to add them to this schedule, off to remove them. Enter each invoice amount in the schedule table (the 6% WHT, 18% VAT and Net Pay fill in automatically)."
          : "Turn a beneficiary on to add them to this schedule, off to remove them. Enter each amount in the schedule table — no tax is applied, so Net Pay equals the amount."}</div>
        <SearchBox value={q} onChange={setQ} placeholder={K.tax ? "Search supplier, TIN or category…" : "Search beneficiary, purpose or bank…"} />
        <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 380, overflowY: "auto" }}>
          {list.map((s) => {
            const n = lineCount(s.id);
            const on = n > 0;
            return (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 10, background: "var(--surface)" }}>
                <span style={{ width: 30, height: 30, flex: "none", borderRadius: 8, display: "grid", placeItems: "center", background: "var(--surface-2)", color: "var(--muted)" }}><Landmark size={15} /></span>
                <div style={{ lineHeight: 1.2, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", display: "flex", alignItems: "center", gap: 6 }}>{s.name}{s.status === "Frozen" && <Pill tone="warning">Frozen</Pill>}</div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>{s.category || "—"}{s.tin ? ` · TIN ${s.tin}` : ""}{on && n > 1 ? ` · ${n} lines` : ""}</div>
                </div>
                <button type="button" onClick={() => toggle(s)} title={on ? "On schedule — click to remove" : "Off schedule — click to add"}
                  style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, border: "none", background: "transparent", cursor: "pointer" }}>
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: on ? "var(--success)" : "var(--muted)", minWidth: 74, textAlign: "right" }}>{on ? "On schedule" : "Off schedule"}</span>
                  <span style={{ width: 38, height: 22, borderRadius: 20, background: on ? "var(--success)" : "var(--border-strong)", position: "relative", flex: "none", transition: "background .15s" }}>
                    <span style={{ position: "absolute", top: 2, left: on ? 18 : 2, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left .15s", boxShadow: "0 1px 2px rgba(0,0,0,.25)" }} />
                  </span>
                </button>
              </div>
            );
          })}
          {list.length === 0 && <div style={{ padding: "10px 4px", fontSize: 13, color: "var(--muted)" }}>No {K.many} match “{q}”.</div>}
        </div>
      </div>
    </Modal>
  );
}

function SupplierDraft({ ctx, date, setDate, kind }) {
  const K = SCHED_KINDS[kind || "supplier"];
  const { store, setModal, reload } = ctx;
  // Drop lines whose supplier no longer exists (deleted supplier) so they never show or get paid.
  const supplierIdSet = new Set((store[K.list] || []).map((s) => s.id));
  const liveLines = (store[K.lines] || []).filter((l) => supplierIdSet.has(l.supplierId));
  // One line per supplier: the schedule relates to the register one-to-one. If a
  // supplier somehow has more than one line (e.g. added twice), merge them — sum the
  // sub-totals, keep the earliest line as the canonical row, and record the extra
  // ids so the duplicates can be cleaned out of storage.
  const bySupplier = new Map();
  for (const l of liveLines) {
    const prev = bySupplier.get(l.supplierId);
    if (prev) { prev.subTotal = (Number(prev.subTotal) || 0) + (Number(l.subTotal) || 0); prev._extraIds.push(l.id); }
    else bySupplier.set(l.supplierId, { ...l, subTotal: Number(l.subTotal) || 0, _extraIds: [] });
  }
  const lines = [...bySupplier.values()];
  // Reconcile storage to one line per supplier, once, when duplicates are present —
  // so the per-row edit/delete act on a single line and the saved data matches the
  // view. A failed cleanup is non-fatal: the in-memory merge above already shows one
  // row per supplier.
  const deduping = useRef(false);
  useEffect(() => {
    const extras = lines.reduce((a, l) => a.concat(l._extraIds), []);
    if (!extras.length || deduping.current) return;
    deduping.current = true;
    (async () => {
      try {
        for (const l of lines) { if (l._extraIds.length) await K.linesApi.update(l.id, { subTotal: l.subTotal }); }
        for (const id of extras) await K.linesApi.remove(id);
        await reload();
      } catch { /* leave the duplicates; the merged view is still correct */ }
      finally { deduping.current = false; }
    })();
  }); // eslint-disable-line react-hooks/exhaustive-deps
  // Resolve each line against the LIVE register (store[K.list]) so names, bank,
  // TIN and freeze state match the current Suppliers list, not the module seed.
  const frozenIds = new Set((store[K.list] || []).filter((s) => s.status === "Frozen").map((s) => s.id));
  const rows = lines.map((line) => { const r = resolveScheduleLine(line, store[K.list]); return { ...r, held: frozenIds.has(r.supplierId) }; });
  const payable = rows.filter((r) => !r.held); // frozen suppliers' lines are held out of payment
  const heldRows = rows.filter((r) => r.held);
  const t = payable.reduce((a, r) => ({ subTotal: a.subTotal + r.subTotal, wht: a.wht + r.wht, vat: a.vat + r.vat, net: a.net + r.net }), { subTotal: 0, wht: 0, vat: 0, net: 0 });
  const hasSuppliers = (store[K.list] || []).some((s) => s.status !== "Inactive");
  const [chequeNo, setChequeNo] = useState("");

  const removeRow = async (r) => {
    if (window.confirm(`Remove “${r.name}” from this schedule?\n\nThis only takes the line off the schedule — the ${K.one} stays in the ${K.registerName}.`)) {
      await K.linesApi.remove(r.id); await reload();
    }
  };
  const exportCsv = () => {
    const out = [];
    out.push([`${K.title.toUpperCase()} : ${date}`].map((x) => `"${x}"`).join(","));
    if (chequeNo) out.push([`Cheque No.:,${chequeNo}`].map((x) => `"${x}"`).join(","));
    out.push(["No", "Name", ...(K.tax ? ["TIN"] : []), "Account Number", "Bank", "Branch", K.amount, ...(K.tax ? ["(-)6% Income With Holding", "18% VAT (incl.)"] : []), "Net Pay"].join(","));
    rows.forEach((r, i) => out.push([i + 1, r.held ? r.name + " (PAYMENT HELD)" : r.name, ...(K.tax ? [r.tin] : []), r.bankAccount, r.bankName, r.bankBranch, r.subTotal, ...(K.tax ? [r.wht, r.vat] : []), r.held ? "HELD" : r.net].map((x) => `"${x ?? ""}"`).join(",")));
    out.push(["", "TOTAL (payable)", ...(K.tax ? [""] : []), "", "", "", t.subTotal, ...(K.tax ? [t.wht, t.vat] : []), t.net].map((x) => `"${x}"`).join(","));
    out.push(...signatoryCsvLines(PAYROLL_SIGNATORIES));
    downloadFile(`gla-${K.csvFile}-schedule-${date}.csv`, out.join("\n"));
  };
  const exportPdf = () => downloadReportPdf({
    filename: `GLA-${K.file}-Schedule-${date}.pdf`,
    eyebrow: K.eyebrow,
    signatories: PAYROLL_SIGNATORIES,
    title: K.title,
    subtitle: `Schedule date: ${fmtDate(date)} · ${rows.length} ${K.many}`,
    meta: [...(chequeNo ? [`Cheque No: ${chequeNo}`] : []), K.tax ? `Sub-total: UGX ${fmtN(t.subTotal)}   6% WHT: UGX ${fmtN(t.wht)}   18% VAT: UGX ${fmtN(t.vat)}   Net payable: UGX ${fmtN(t.net)}` : `Total payable: UGX ${fmtN(t.net)} · no tax applied`],
    head: ["#", "Name", "Account Number", "Bank", "Branch", K.amount, ...(K.tax ? ["(-) 6% WHT", "18% VAT (incl.)"] : []), "Net Pay"],
    body: rows.map((r, i) => [i + 1, r.held ? r.name + " (held)" : r.name, r.bankAccount || "", r.bankName || "", r.bankBranch || "", fmtN(r.subTotal), ...(K.tax ? [r.applyWht ? fmtN(r.wht) : "n/a", r.applyVat ? fmtN(r.vat) : "n/a"] : []), r.held ? "HELD" : fmtN(r.net)])
      .concat([["", "TOTAL (payable)", "", "", "", fmtN(t.subTotal), ...(K.tax ? [fmtN(t.wht), fmtN(t.vat)] : []), fmtN(t.net)]]),
    orientation: "landscape",
  });
  // Supplier bank payment schedule — net payable per supplier, like the staff bank report.
  const bankKey = `${K.bankPrefix}-${date}`;
  const bankRec = bankApprovalFor(store, bankKey);
  const bankReportPdf = (rec = bankRec) => downloadReportPdf({
    filename: `GLA-${K.file}-Bank-Report-${date}.pdf`,
    eyebrow: K.eyebrow,
    signatories: bankSignatories(rec),
    title: K.bankTitle,
    subtitle: `Schedule date: ${fmtDate(date)} · net payable to ${K.many}`,
    meta: [`Cheque No: ${chequeNo || "__________________________"}`, `Total net payable: UGX ${fmtN(t.net)}`, ...bankStatusMeta(rec)],
    qr: [`Payment date: ${fmtDate(date)} (${monthLabel(String(date || "").slice(0, 7) || CURRENT_MONTH)})`, `Cheque No: ${chequeNo || "not recorded"}`, `Net payable: UGX ${fmtN(t.net)}`, "Status: Draft (not processed)"],
    head: ["#", K.One, "Account Number", "Bank", "Branch", "Net Pay (UGX)"],
    body: payable.map((r, i) => [i + 1, r.name, r.bankAccount || "", r.bankName || "", r.bankBranch || "", fmtN(r.net)])
      .concat([["", "TOTAL NET PAYABLE", "", "", "", fmtN(t.net)]]),
  });
  const bankReportExcel = () => downloadBankReportXlsx({
    title: K.bankTitle, eyebrow: K.eyebrow.toUpperCase(), nameHeader: K.One,
    subtitle: `Schedule date: ${fmtDate(date)} · net payable to ${K.many}`,
    chequeNo: chequeNo || "__________________________",
    signatories: bankSignatories(bankRec),
    qr: [`Payment date: ${fmtDate(date)} (${monthLabel(String(date || "").slice(0, 7) || CURRENT_MONTH)})`, `Cheque No: ${chequeNo || "not recorded"}`, `Net payable: UGX ${fmtN(t.net)}`, "Status: Draft (not processed)"],
    rows: payable.map((r, i) => ({ no: i + 1, name: r.name, account: r.bankAccount, bank: r.bankName, branch: r.bankBranch, net: r.net })),
    filename: `GLA-${K.file}-Bank-Report-${date}.xlsx`,
  });

  const grp = (bg, color) => ({ background: bg, color, fontWeight: 700, fontSize: 11.5, letterSpacing: ".04em", textTransform: "uppercase", textAlign: "center", padding: "8px 10px", borderBottom: "1px solid var(--border-strong)", borderRight: "1px solid var(--border-strong)" });
  const sub = { fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-2)", fontWeight: 600, padding: "9px 10px", borderBottom: "1px solid var(--border)", background: "var(--surface)", whiteSpace: "nowrap" };
  const subR = { ...sub, textAlign: "right" };
  const cell = { padding: "10px 10px", borderBottom: "1px solid var(--border)", fontSize: 12.5, color: "var(--text)", whiteSpace: "nowrap" };
  const cellR = { ...cell, textAlign: "right", fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" };
  const tot = { padding: "13px 10px", background: "var(--ink)", color: "#fff", fontWeight: 700, whiteSpace: "nowrap" };
  const totR = { ...tot, textAlign: "right", fontFamily: "var(--font-mono)" };
  const dash = (v) => v ? v : <span style={{ color: "var(--muted)" }}>—</span>;

  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={FileText} label={K.tax ? "Sub-total (invoices)" : "Total amount"} value={ugxShort(t.subTotal)} meta={`${rows.length} ${K.many}`} tone="brand" />
        {K.tax && <StatCard Icon={TrendingUp} label="6% WHT (deducted)" value={ugxShort(t.wht)} meta="income withholding" tone="warning" />}
        {K.tax && <StatCard Icon={Plus} label="18% VAT (net-neutral)" value={ugxShort(t.vat)} meta="collected & remitted" tone="accent" />}
        <StatCard Icon={Check} label="Net payable" value={ugxShort(t.net)} meta={K.tax ? `to ${K.many}` : "no tax applied"} tone="success" />
      </div>
      {K.tax ? <Banner Icon={Landmark}>Suppliers Payment Schedule — lines are picked from the <b>Suppliers</b> register. Net Pay = Sub total − 6% income withholding tax. The sub-total is VAT-inclusive: it is divided by 1.18 to get the VAT-exclusive base, the 6% is charged on that base, and the 18% VAT is added back — so VAT is net-neutral and only the withholding reduces the payment. Use <b>Manage suppliers</b> to add or remove suppliers, then enter each invoice amount on its row; bank details, the 6%, 18% and Net Pay fill in automatically.</Banner>
        : <Banner Icon={Landmark}>Operating Costs Payment Schedule — lines are picked from the <b>Operating Costs</b> register. These are funds for the company's day-to-day running costs, so <b>no tax is applied</b>: Net Pay equals the amount. Use <b>Manage beneficiaries</b> to add or remove beneficiaries, then enter each amount on its row.</Banner>}
      {heldRows.length > 0 && <Banner Icon={Ban} tone="warning">{heldRows.length} line{heldRows.length === 1 ? " is" : "s are"} for frozen {heldRows.length === 1 ? K.one : K.many} ({heldRows.map((r) => r.name).join(", ")}) — marked <b>Payment held</b> and excluded from the net payable, the bank report and processing. Reactivate the {K.one} in the <b>{K.registerName}</b> to pay them.</Banner>}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: "var(--text-2)" }}>Schedule date</span>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: "auto" }} />
      </div>
      <Card>
        <CardHead title={`${K.title} — ${fmtDate(date)}`} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", padding: "12px 20px", borderBottom: "1px solid var(--border)" }}>
          <Btn size="sm" variant="primary" onClick={() => setModal(() => (cc) => <ManageScheduleSuppliers ctx={cc} kind={K.id} />)}><Building2 size={14} />Manage {K.many}</Btn>
          <Input value={chequeNo} onChange={(e) => setChequeNo(e.target.value)} placeholder="Cheque No." title="Cheque number for the bank report" style={{ width: 120, padding: "6px 9px", fontSize: 12.5 }} />
          <div style={{ flex: 1 }} />
          <BankSignoffButton ctx={ctx} reportKey={bankKey} reportTitle={K.bankTitle} onDownload={(rec) => bankReportPdf(rec)} />
          <Btn size="sm" onClick={() => bankReportPdf()}><Landmark size={14} />Bank report (PDF)</Btn>
          <Btn size="sm" onClick={bankReportExcel}><Landmark size={14} />Bank report (Excel)</Btn>
          <BankTemplateButton size="sm" signatories={bankSignatories(bankRec)} build={scheduleBankTemplate(K, { date, rows: payable, chequeNo, signatories: bankSignatories(bankRec) })} />
          <Btn size="sm" onClick={exportPdf}><FileText size={14} />Schedule Report (PDF)</Btn>
          <Btn size="sm" onClick={exportCsv}><Download size={14} />Schedule Report (Excel/CSV)</Btn>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr>
                <th rowSpan={2} style={grp("var(--surface)", "var(--text-2)")}>#</th>
                <th rowSpan={2} style={{ ...grp("var(--surface)", "var(--text-2)"), textAlign: "left" }}>Bank / Name</th>
                <th colSpan={3} style={grp("#ffe94d", "#4a3a06")}>Bank Details</th>
                <th colSpan={K.tax ? 3 : 1} style={grp("#ffe94d", "#4a3a06")}>Payment Details</th>
                <th rowSpan={2} style={grp("#b8e4c6", "#0d3d24")}>Net Pay</th>
                <th rowSpan={2} style={grp("var(--surface)", "var(--text-2)")}></th>
              </tr>
              <tr>
                <th style={sub}>Account Number</th><th style={sub}>Bank</th><th style={sub}>Branch</th>
                <th style={subR}>{K.amount}</th>{K.tax && <><th style={subR}>(−) 6% Withholding</th><th style={subR}>18% VAT (incl.)</th></>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id} onMouseEnter={(ev) => (ev.currentTarget.style.background = "var(--surface)")} onMouseLeave={(ev) => (ev.currentTarget.style.background = "transparent")}>
                  <td style={{ ...cellR, color: "var(--muted)" }}>{i + 1}</td>
                  <td style={{ ...cell, opacity: r.held ? 0.6 : 1 }}><div style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>{r.name}{r.held && <Pill tone="warning">Payment held</Pill>}</div>{r.category ? <div style={{ fontSize: 11, color: "var(--muted)" }}>{r.category}{r.tin ? ` · TIN ${r.tin}` : ""}</div> : null}</td>
                  <td style={{ ...cell, fontFamily: "var(--font-mono)", fontSize: 12, opacity: r.held ? 0.6 : 1 }}>{dash(r.bankAccount)}</td>
                  <td style={{ ...cell, opacity: r.held ? 0.6 : 1 }}>{dash(r.bankName)}</td>
                  <td style={{ ...cell, opacity: r.held ? 0.6 : 1 }}>{dash(r.bankBranch)}</td>
                  <td style={{ ...cellR, opacity: r.held ? 0.6 : 1 }}>{fmtN(r.subTotal)}</td>
                  {K.tax && <td style={{ ...cellR, color: r.applyWht ? "var(--danger)" : "var(--muted)", opacity: r.held ? 0.6 : 1 }}>{r.applyWht ? (r.wht ? "−" + fmtN(r.wht) : "0") : "n/a"}</td>}
                  {K.tax && <td style={{ ...cellR, color: "var(--text-2)", opacity: r.held ? 0.6 : 1 }}>{r.applyVat ? (r.vat ? fmtN(r.vat) : "0") : "n/a"}</td>}
                  <td style={{ ...cellR, fontWeight: 700, color: r.held ? "var(--warning)" : "var(--success)" }}>{r.held ? "HELD" : fmtN(r.net)}</td>
                  <td style={{ ...cell, textAlign: "right" }}>
                    <div style={{ display: "flex", gap: 5, justifyContent: "flex-end" }}>
                      <Btn size="sm" onClick={() => setModal(() => (cc) => <SupplierPaymentAdvice ctx={cc} run={{ id: "DRAFT", scheduleDate: date, emailedAt: "" }} row={r} kind={K.id} />)} title="Payment slip — print or email"><Printer size={13} /></Btn>
                      <Btn size="sm" onClick={() => setModal(() => (cc) => <ScheduleLineForm ctx={cc} id={r.id} kind={K.id} />)} title="Edit line"><Pencil size={13} /></Btn>
                      <Btn size="sm" onClick={() => removeRow(r)} title="Remove from schedule"><Trash2 size={13} /></Btn>
                    </div>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={K.tax ? 10 : 8} style={{ ...cell, textAlign: "center", color: "var(--muted)", padding: "28px 10px" }}>{hasSuppliers ? `No lines yet. Use “Manage ${K.many}” to add ${K.many} to this schedule.` : `No ${K.many} yet. Add ${K.many} in the ${K.registerName} first, then pick them here.`}</td></tr>}
              {rows.length > 0 && (
                <tr>
                  <td style={tot}></td>
                  <td style={tot}>TOTAL · {payable.length} payable{heldRows.length ? ` · ${heldRows.length} held` : ""}</td>
                  <td style={tot} colSpan={3}></td>
                  <td style={totR}>{fmtN(t.subTotal)}</td>
                  {K.tax && <td style={totR}>{fmtN(t.wht)}</td>}
                  {K.tax && <td style={totR}>{fmtN(t.vat)}</td>}
                  <td style={{ ...totR, color: "#34d399", fontSize: 13.5 }}>{fmtN(t.net)}</td>
                  <td style={tot}></td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

// A schedule line: pick a supplier from the register, enter the invoice sub-total,
// and toggle the 6% WHT / 18% VAT (defaulting to the supplier's tax defaults).
function ScheduleLineForm({ ctx, id, kind }) {
  const K = SCHED_KINDS[kind || "supplier"];
  const adding = !id;
  const suppliers = (ctx.store[K.list] || []).filter((s) => s.status !== "Inactive" && s.status !== "Frozen");
  const existing = (ctx.store[K.lines] || []).find((l) => l.id === id);
  const [f, setF] = useState(existing
    ? { supplierId: existing.supplierId, subTotal: existing.subTotal, applyWht: existing.applyWht !== false, applyVat: existing.applyVat !== false }
    : { supplierId: suppliers[0]?.id || "", subTotal: 0, applyWht: suppliers[0]?.whtDefault !== false, applyVat: suppliers[0]?.vatDefault !== false });
  // Resolve against the LIVE register (ctx.store[K.list]), not the module seed,
  // so the preview name/TIN/bank and the tax defaults match the current supplier.
  const liveSupplier = (supplierId) => (ctx.store[K.list] || []).find((s) => s.id === supplierId) || {};
  const sup = liveSupplier(f.supplierId);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggle = (k) => () => setF({ ...f, [k]: !f[k] });
  const pickSupplier = (supplierId) => {
    const s = liveSupplier(supplierId);
    setF((cur) => ({ ...cur, supplierId, applyWht: s.whtDefault !== false, applyVat: s.vatDefault !== false }));
  };
  // Suppliers already on the current draft — flag so users don't add a duplicate line unknowingly.
  const onDraft = new Set((ctx.store[K.lines] || []).filter((l) => l.id !== id).map((l) => l.supplierId));
  const dupe = adding && onDraft.has(f.supplierId);
  const d = deriveSupplier(K.tax ? f : { ...f, applyWht: false, applyVat: false });
  const submit = async () => {
    if (!f.supplierId) return alert(`Pick a ${K.one}. Add one in the ${K.registerName} first if the list is empty.`);
    const payload = { supplierId: f.supplierId, subTotal: Number(f.subTotal) || 0, applyWht: K.tax && !!f.applyWht, applyVat: K.tax && !!f.applyVat };
    // One line per supplier: if adding for a supplier already on the schedule, update
    // their existing line instead of creating a duplicate.
    const existingForSupplier = (ctx.store[K.lines] || []).find((l) => l.supplierId === f.supplierId);
    if (!adding) await K.linesApi.update(id, payload);
    else if (existingForSupplier) await K.linesApi.update(existingForSupplier.id, payload);
    else await K.linesApi.create(payload);
    await ctx.reload(); ctx.setModal(null);
  };
  const Toggle = ({ on, onClick, label, hint }) => (
    <button type="button" onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)", background: on ? "var(--surface)" : "var(--bg-elevated)", cursor: "pointer" }}>
      <span style={{ width: 34, height: 20, borderRadius: 20, background: on ? "var(--success)" : "var(--border-strong)", position: "relative", flex: "none", transition: "background .15s" }}>
        <span style={{ position: "absolute", top: 2, left: on ? 16 : 2, width: 16, height: 16, borderRadius: "50%", background: "#fff", transition: "left .15s", boxShadow: "0 1px 2px rgba(0,0,0,.25)" }} />
      </span>
      <span style={{ minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{label}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{hint}</div></span>
    </button>
  );
  const previewRow = { display: "flex", justifyContent: "space-between", fontSize: 12.5, padding: "4px 0" };
  return (
    <Modal title={adding ? "Add schedule line" : "Edit schedule line"} sub={K.tax ? "Pick a supplier and enter the invoice amount" : "Pick a beneficiary and enter the amount"} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" onClick={submit}><Check size={15} />{adding ? "Add line" : "Save changes"}</Btn></>}>
      {!suppliers.length ? (
        <div style={{ padding: "8px 2px", color: "var(--text-2)", fontSize: 13 }}>No active {K.many} yet. Open the <b>{K.registerName}</b> and add a {K.one} first, then come back to add it to the schedule.</div>
      ) : (
        <div style={formGrid}>
          <FieldsetTitle first>{K.One}</FieldsetTitle>
          <Field label={K.One} required full hint={`Search the ${K.registerName} by name${K.tax ? ", TIN" : ""} or category`}>
            <SupplierSearch suppliers={suppliers} value={f.supplierId} onSelect={pickSupplier} placeholder={K.tax ? undefined : "Search beneficiary or purpose…"} />
          </Field>
          <div style={{ gridColumn: "1 / -1", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 14px", fontSize: 12.5, color: "var(--text-2)" }}>
            <div><b style={{ color: "var(--text)" }}>{sup.name || "—"}</b>{sup.tin ? ` · TIN ${sup.tin}` : ""}</div>
            <div style={{ marginTop: 2 }}>{[sup.bankName, sup.bankAccount, sup.bankBranch].filter(Boolean).join(" · ") || "No bank details on file"}</div>
          </div>
          {dupe && <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 8, background: "var(--warning-dim)", color: "var(--warning)", borderRadius: 10, padding: "9px 12px", fontSize: 12.5, fontWeight: 600 }}><AlertTriangle size={15} />This supplier is already on the current schedule — saving will update their existing line (one line per supplier).</div>}
          <FieldsetTitle>{K.tax ? "Invoice" : "Amount"}</FieldsetTitle>
          <Field label={K.tax ? "Sub total (UGX)" : "Amount (UGX)"} full hint={K.amountHint}><Input type="number" value={f.subTotal} onChange={set("subTotal")} /></Field>
          {K.tax && <Field label="6% income withholding"><Toggle on={f.applyWht} onClick={toggle("applyWht")} label={f.applyWht ? "Applied (−6%)" : "Not applied"} hint="Optional — deducted" /></Field>}
          {K.tax && <Field label="18% VAT"><Toggle on={f.applyVat} onClick={toggle("applyVat")} label={f.applyVat ? "Applied (net-neutral)" : "Not applied"} hint="Reduces the 6% base, then added back" /></Field>}
          <div style={{ gridColumn: "1 / -1", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 14px" }}>
            <div style={previewRow}><span style={{ color: "var(--text-2)" }}>{K.tax ? "Sub total" : "Amount"}</span><span className="mono">{ugx(d.subTotal)}</span></div>
            {K.tax && <div style={previewRow}><span style={{ color: "var(--text-2)" }}>(−) 6% income withholding{f.applyWht ? "" : " · off"}</span><span className="mono" style={{ color: f.applyWht ? "var(--danger)" : "var(--muted)" }}>{f.applyWht ? "−" + ugx(d.wht) : "—"}</span></div>}
            {K.tax && <div style={previewRow}><span style={{ color: "var(--text-2)" }}>18% VAT (incl.){f.applyVat ? "" : " · off"}</span><span className="mono" style={{ color: f.applyVat ? "var(--text-2)" : "var(--muted)" }}>{f.applyVat ? ugx(d.vat) : "—"}</span></div>}
            <div style={{ ...previewRow, borderTop: "1px dashed var(--border)", marginTop: 4, paddingTop: 8, fontWeight: 700 }}><span>Net Pay</span><span className="mono" style={{ color: "var(--success)" }}>{ugx(d.net)}</span></div>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ============================== Suppliers register ============================== */
function Suppliers({ ctx }) {
  const { store, setModal } = ctx;
  const [tab, setTab] = useState(() => (isHrOrAdmin(ctx) && (ctx.store.purchaseOrders || []).some((p) => p.status === "pending_approval")) ? "po" : "register");
  const all = store.suppliers || [];
  const scheduleCount = (sid) => (store.supplierSchedule || []).filter((l) => l.supplierId === sid).length;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const list = all.filter((s) => {
    if (cat && s.category !== cat) return false;
    if (!q) return true;
    return [s.name, s.tin, s.category, s.contactPerson, s.bankName, s.email].join(" ").toLowerCase().includes(q.toLowerCase());
  });
  const active = all.filter((s) => s.status !== "Inactive").length;
  const supplierIdSet = new Set(all.map((s) => s.id));
  const onSchedule = new Set((store.supplierSchedule || []).filter((l) => supplierIdSet.has(l.supplierId)).map((l) => l.supplierId)).size;
  const statusTone = (s) => (s === "Inactive" ? "muted" : s === "Frozen" ? "warning" : "success");
  const addToSchedule = async (s) => {
    if (!canDo(ctx, "manageSuppliers")) return;
    // One line per supplier — never create a second line for a supplier already on the schedule.
    if ((store.supplierSchedule || []).some((l) => l.supplierId === s.id)) { await ctx.reload(); return; }
    await supplierScheduleApi.create({ supplierId: s.id, subTotal: 0, applyWht: s.whtDefault !== false, applyVat: s.vatDefault !== false });
    await ctx.reload();
  };
  // Optimistic status change: flip the badge immediately, persist, then reload;
  // revert and explain if the server call fails (expired session, cold server, etc.).
  const setStatus = async (s, status) => {
    const prev = s.status || "Active";
    ctx.setStore((st) => ({ ...st, suppliers: (st.suppliers || []).map((x) => (x.id === s.id ? { ...x, status } : x)) }));
    try {
      await suppliersApi.update(s.id, { status });
      await ctx.reload();
    } catch (e) {
      ctx.setStore((st) => ({ ...st, suppliers: (st.suppliers || []).map((x) => (x.id === s.id ? { ...x, status: prev } : x)) }));
      alert(`Couldn't ${status === "Frozen" ? "freeze" : "reactivate"} “${s.name}”.\n\n${e && e.message ? e.message : "The server didn't respond. If you've been idle a while, sign out and back in, then try again."}`);
    }
  };
  const toggleFreeze = async (s) => {
    if (s.status === "Frozen") { await setStatus(s, "Active"); return; }
    const onDraft = scheduleCount(s.id) > 0;
    if (window.confirm(`Freeze payments for “${s.name}”?\n\nThey stay in the register but cannot be paid: they can't be added to a schedule${onDraft ? ", and their line already on the current draft will be held (excluded from the net payable, bank report and processing)" : ""}. You can reactivate them any time.`)) {
      await setStatus(s, "Frozen");
    }
  };
  const poCount = (store.purchaseOrders || []).length;
  return (
    <>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
        {[["register", "Supplier register", all.length], ["po", "Purchase orders", poCount]].map(([id, label, count]) => (
          <button key={id} onClick={() => setTab(id)} style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "8px 14px", borderRadius: 999, border: "1px solid " + (tab === id ? "var(--brand)" : "var(--border)"), background: tab === id ? "var(--accent-dim)" : "var(--bg-elevated)", color: "var(--text)", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
            {label}{count > 0 && <span style={{ fontSize: 11, fontWeight: 700, background: "var(--surface-2)", color: "var(--text-2)", borderRadius: 999, padding: "1px 7px" }}>{count}</span>}
          </button>
        ))}
      </div>
      {tab === "po" ? <PurchaseOrders ctx={ctx} /> : (<>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={Building2} label="Suppliers" value={all.length} meta={`${active} active`} tone="brand" />
        <StatCard Icon={ClipboardCheck} label="On current schedule" value={onSchedule} meta="lines in the draft" tone="accent" />
        <StatCard Icon={Landmark} label="With bank details" value={all.filter((s) => s.bankAccount).length} meta="ready for EFT" tone="success" />
        <StatCard Icon={FileText} label="VAT-registered" value={all.filter((s) => s.vatDefault !== false).length} meta="charge 18% VAT" tone="warning" />
      </div>
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Search name, TIN, contact, bank…" />
        <Select value={cat} onChange={(e) => setCat(e.target.value)} options={[{ value: "", label: "All categories" }, ...SUPPLIER_CATEGORIES.map((c) => ({ value: c, label: c }))]} style={{ width: "auto" }} />
        <div style={{ flex: 1 }} />
        {canDo(ctx, "manageSuppliers") && <Btn variant="primary" onClick={() => setModal(() => (cc) => <SupplierForm ctx={cc} id={null} />)}><Plus size={16} />Add supplier</Btn>}
      </Toolbar>
      <Card>
        <DataTable
          columns={[
            { label: "Supplier", render: (s) => (
              <div><div style={{ fontWeight: 600, color: "var(--text)" }}>{s.name}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{s.category || "—"}{s.tin ? ` · TIN ${s.tin}` : ""}</div></div>
            ) },
            { label: "Contact", render: (s) => (
              <div><div>{s.contactPerson || "—"}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{s.phone || s.email || ""}</div></div>
            ) },
            { label: "Bank", render: (s) => s.bankAccount ? <div><div>{s.bankName}</div><div className="mono" style={{ fontSize: 11.5, color: "var(--muted)" }}>{s.bankAccount}</div></div> : <span style={{ color: "var(--muted)" }}>—</span> },
            { label: "Tax", render: (s) => <div style={{ display: "flex", gap: 5 }}>{s.whtDefault !== false && <Tag>6% WHT</Tag>}{s.vatDefault !== false && <Tag>18% VAT</Tag>}{s.whtDefault === false && s.vatDefault === false && <span style={{ color: "var(--muted)" }}>—</span>}</div> },
            { label: "Status", render: (s) => <Pill tone={statusTone(s.status)}>{s.status || "Active"}</Pill> },
            { label: "", render: (s) => (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                <Btn size="sm" onClick={() => setModal(() => (cc) => <SupplierView ctx={cc} id={s.id} />)} title="View supplier"><FileText size={13} /></Btn>
                {canDo(ctx, "manageSuppliers") && scheduleCount(s.id) === 0 && s.status !== "Inactive" && s.status !== "Frozen" && <Btn size="sm" variant="success" onClick={() => addToSchedule(s)} title="Add to payment schedule"><Plus size={13} />Schedule</Btn>}
                {canDo(ctx, "manageSuppliers") && s.status !== "Inactive" && (s.status === "Frozen"
                  ? <Btn size="sm" variant="success" onClick={() => toggleFreeze(s)} title="Reactivate — allow payments"><Check size={13} />Activate</Btn>
                  : <Btn size="sm" variant="warning" onClick={() => toggleFreeze(s)} title="Freeze — hold payments"><Ban size={13} />Freeze</Btn>)}
                {canDo(ctx, "manageSuppliers") && <Btn size="sm" onClick={() => setModal(() => (cc) => <SupplierForm ctx={cc} id={s.id} />)} title="Edit"><Pencil size={13} /></Btn>}
                {canDo(ctx, "deleteRecords") && <Btn size="sm" onClick={() => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={suppliersApi} id={s.id} label={s.name} cleanup={async () => { for (const l of (store.supplierSchedule || []).filter((x) => x.supplierId === s.id)) await supplierScheduleApi.remove(l.id); }} />)} title="Delete"><Trash2 size={13} /></Btn>}
              </div>
            ) },
          ]}
          rows={list}
          empty="No suppliers match your filters. Use “Add supplier” to create one."
        />
      </Card>
      </>)}
    </>
  );
}

/* ============================ Operating Costs ============================ */
// Beneficiaries who receive funds for the company's day-to-day running costs.
// Built on the Suppliers register, without tax: they are not paid for goods or
// services. HR & Admin add and manage them; payments are scheduled under
// Payroll → Operating Costs Schedule Payments.
function OperatingCosts({ ctx }) {
  const K = SCHED_KINDS.opcost;
  const { store, setModal } = ctx;
  const all = store[K.list] || [];
  const lines = store[K.lines] || [];
  const runs = store[K.runs] || [];
  const manage = K.canManage(ctx);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const list = all.filter((s) => (!cat || s.category === cat) && (!q || [s.name, s.category, s.contactPerson, s.bankName, s.bankAccount, s.email, s.phone].join(" ").toLowerCase().includes(q.toLowerCase())))
    .slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const onSchedule = new Set(lines.filter((l) => all.some((s) => s.id === l.supplierId)).map((l) => l.supplierId));
  const yr = TODAY.slice(0, 4);
  const paidThisYear = runs.filter((r) => String(r.scheduleDate || "").startsWith(yr)).reduce((a, r) => a + ((r.totals && r.totals.net) || 0), 0);
  const statusTone = (st) => (st === "Inactive" ? "muted" : st === "Frozen" ? "warning" : "success");
  const addToSchedule = async (s) => {
    if (!manage || onSchedule.has(s.id)) return;
    await K.linesApi.create({ supplierId: s.id, subTotal: 0, applyWht: false, applyVat: false });
    await ctx.reload();
  };
  const setStatus = async (s, status) => {
    try { await K.api.update(s.id, { status }); await ctx.reload(); }
    catch (e) { alert(`Couldn't update “${s.name}”.\n\n${e && e.message ? e.message : ""}`); }
  };
  const toggleFreeze = async (s) => {
    if (s.status === "Frozen") return setStatus(s, "Active");
    if (window.confirm(`Freeze payments to “${s.name}”?\n\nThey stay in the register but can't be paid until reactivated${onSchedule.has(s.id) ? "; their line on the current schedule will be held" : ""}.`)) setStatus(s, "Frozen");
  };
  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={HandCoins} label="Beneficiaries" value={all.length} meta={`${all.filter((s) => s.status !== "Inactive").length} active`} tone="brand" />
        <StatCard Icon={ClipboardCheck} label="On current schedule" value={onSchedule.size} meta="lines in the draft" tone="accent" />
        <StatCard Icon={Landmark} label="With bank details" value={all.filter((s) => s.bankAccount).length} meta="ready for EFT" tone="success" />
        <StatCard Icon={Wallet} label={`Paid in ${yr}`} value={ugxShort(paidThisYear)} meta={`${runs.filter((r) => String(r.scheduleDate || "").startsWith(yr)).length} processed schedule(s) · no tax`} tone="warning" />
      </div>
      <Banner Icon={HandCoins}>Operating Costs beneficiaries receive funds to run the company's daily operations — they are not paid for goods or services, so <b>no tax is applied</b>. Schedule their payments under <b>Payroll → Operating Costs Schedule Payments</b>.</Banner>
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Search name, purpose, contact, bank…" />
        <Select value={cat} onChange={(e) => setCat(e.target.value)} options={[{ value: "", label: "All purposes" }, ...OPCOST_CATEGORIES.map((c) => ({ value: c, label: c }))]} style={{ width: "auto" }} />
        <div style={{ flex: 1 }} />
        {manage && <Btn variant="primary" onClick={() => setModal(() => (cc) => <SupplierForm ctx={cc} id={null} kind="opcost" />)}><Plus size={16} />Add beneficiary</Btn>}
      </Toolbar>
      <Card>
        <DataTable
          columns={[
            { label: "Beneficiary", render: (s) => <div><div style={{ fontWeight: 600, color: "var(--text)", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>{s.name}{s.empId && <Tag>Staff · {s.empId}</Tag>}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{s.category || "—"}</div></div> },
            { label: "Contact", render: (s) => <div><div>{s.contactPerson || "—"}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{s.phone || s.email || ""}</div></div> },
            { label: "Bank", render: (s) => s.bankAccount ? <div><div>{s.bankName}</div><div className="mono" style={{ fontSize: 11.5, color: "var(--muted)" }}>{s.bankAccount}</div></div> : <span style={{ color: "var(--muted)" }}>—</span> },
            { label: "Tax", render: () => <span style={{ fontSize: 12, color: "var(--muted)" }}>None</span> },
            { label: "Status", render: (s) => <Pill tone={statusTone(s.status)}>{s.status || "Active"}</Pill> },
            { label: "", render: (s) => (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                <Btn size="sm" onClick={() => setModal(() => (cc) => <SupplierView ctx={cc} id={s.id} kind="opcost" />)} title="View beneficiary"><FileText size={13} /></Btn>
                {manage && !onSchedule.has(s.id) && s.status !== "Inactive" && s.status !== "Frozen" && <Btn size="sm" variant="success" onClick={() => addToSchedule(s)} title="Add to the Operating Costs payment schedule"><Plus size={13} />Schedule</Btn>}
                {manage && s.status !== "Inactive" && (s.status === "Frozen"
                  ? <Btn size="sm" variant="success" onClick={() => toggleFreeze(s)} title="Reactivate — allow payments"><Check size={13} />Activate</Btn>
                  : <Btn size="sm" variant="warning" onClick={() => toggleFreeze(s)} title="Freeze — hold payments"><Ban size={13} />Freeze</Btn>)}
                {manage && <Btn size="sm" onClick={() => setModal(() => (cc) => <SupplierForm ctx={cc} id={s.id} kind="opcost" />)} title="Edit"><Pencil size={13} /></Btn>}
                {manage && canDo(ctx, "deleteRecords") && <Btn size="sm" onClick={() => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={K.api} id={s.id} label={s.name} cleanup={async () => { for (const l of lines.filter((x) => x.supplierId === s.id)) await K.linesApi.remove(l.id); }} />)} title="Delete"><Trash2 size={13} /></Btn>}
              </div>
            ) },
          ]}
          rows={list}
          empty={all.length ? "No beneficiaries match your filters." : manage ? "No beneficiaries yet. Use “Add beneficiary” to add the first one." : "No beneficiaries yet."}
        />
      </Card>
    </>
  );
}

function nextSupplierId(suppliers, prefix = "SUP") {
  const nums = (suppliers || []).map((s) => parseInt(String(s.id).replace(/\D/g, ""), 10)).filter((n) => !isNaN(n));
  return prefix + "-" + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, "0");
}
// What an Operating Costs beneficiary's funds are for.
const OPCOST_CATEGORIES = ["Petty cash / office imprest", "Office running costs", "Utilities", "Fuel & transport", "Field operations", "Communication (airtime & data)", "Staff welfare", "Repairs & maintenance", "Other running costs"];

// HR & Admin approve (issue) or reject a purchase order awaiting approval.
async function poDecide(ctx, po, ok) {
  const me = ctx.currentEmp ? `${ctx.currentEmp.firstName} ${ctx.currentEmp.lastName}`.trim() : ((ctx.auth && ctx.auth.name) || "HR & Admin");
  const now = new Date().toISOString();
  const by = (ctx.currentEmp && ctx.currentEmp.id) || "";
  if (ok) {
    if (!window.confirm(`Approve and issue purchase order ${po.poNo || po.id} to ${po.supplierName || "the supplier"}?`)) return;
    await purchaseOrdersApi.update(po.id, { status: "issued", approval: { by, name: me, at: now }, rejection: null });
  } else {
    const reason = window.prompt(`Reject purchase order ${po.poNo || po.id}? Give a reason (shown to whoever prepared it):`, "");
    if (reason === null) return;
    await purchaseOrdersApi.update(po.id, { status: "rejected", rejection: { by, name: me, at: now, reason: reason.trim() } });
  }
  await ctx.reload();
  ctx.setModal(null);
}

// Generate & download the branded Purchase Order PDF.
function printPo(ctx, po) {
  try {
    setReportCompany(ctx.store.settings && ctx.store.settings.company);
    setReportSignatories(ctx.store.settings && ctx.store.settings.signatories);
    downloadPurchaseOrderPdf(normalizePurchaseOrder(po));
  } catch (e) { alert("Couldn't generate the purchase order PDF.\n\n" + (e && e.message ? e.message : "")); }
}

// Spell out an integer amount (for the "amount in words" line in the preview).
function poAmountWords(n) {
  n = Math.round(Number(n) || 0);
  if (n === 0) return "Zero";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const below1000 = (x) => {
    let s = "";
    if (x >= 100) { s += ones[Math.floor(x / 100)] + " Hundred"; x %= 100; if (x) s += " "; }
    if (x >= 20) { s += tens[Math.floor(x / 10)]; x %= 10; if (x) s += " " + ones[x]; }
    else if (x > 0) s += ones[x];
    return s;
  };
  const scales = [["Trillion", 1e12], ["Billion", 1e9], ["Million", 1e6], ["Thousand", 1e3]];
  let out = "";
  for (const [name, val] of scales) {
    if (n >= val) { out += (out ? " " : "") + below1000(Math.floor(n / val)) + " " + name; n %= val; }
  }
  if (n > 0) out += (out ? " " : "") + below1000(n);
  return out.trim();
}
const PO_CURRENCY_WORDS = { UGX: "Uganda Shillings", USD: "US Dollars", EUR: "Euros", GBP: "Pounds Sterling", AED: "UAE Dirhams", KES: "Kenya Shillings" };

// On-screen preview of a Purchase Order, mirroring the branded PDF layout so
// staff can review it before printing / downloading.
function PurchaseOrderPreview({ ctx, po: raw }) {
  const { setModal } = ctx;
  // Sync letterhead + signatories with the saved company profile, as printPo does.
  setReportCompany(ctx.store.settings && ctx.store.settings.company);
  setReportSignatories(ctx.store.settings && ctx.store.settings.signatories);
  const po = normalizePurchaseOrder(raw);
  const cur = po.currency || "UGX";
  const t = poTotals(po);
  const poNo = po.poNo || po.id || "";
  const money = (v) => `${cur} ${fmtN(Math.round(Number(v) || 0))}`;
  const isIntl = (po.currency && po.currency !== "UGX") || po.iban || po.swiftCode || po.bankAddress;
  const preparer = (po.issuedBy || "").trim();
  const approver = SIGNATORIES.find((s) => s && s.name && !samePerson(s.name, preparer)) || SIGNATORIES[0] || {};
  const selfApproved = !!(preparer && approver.name && samePerson(preparer, approver.name));
  // Until HR & Admin approve it, the PO is a draft: no approving signature.
  const approved = po.status === "issued";
  const approverSig = !approved ? null : isSigImage(approver.signature) ? approver.signature : signatureFor(approver.name);
  const signBlocks = !approved
    ? [{ title: "Prepared by", name: po.issuedBy, meta: reqDate(po.date), sig: signatureFor(po.issuedBy) }, { title: "Approved signatory", name: approver.name, meta: po.status === "rejected" ? "Rejected by HR & Admin" : "Pending HR & Admin approval", sig: null }]
    : selfApproved
    ? [{ title: "Prepared & approved by", name: approver.name, meta: [approver.title, ...sigContactLines(approver), reqDate(po.date)].filter(Boolean).join(" · "), sig: approverSig }]
    : [{ title: "Prepared by", name: po.issuedBy, meta: reqDate(po.date), sig: signatureFor(po.issuedBy) }, { title: "Approved signatory", name: approver.name, meta: [approver.title, ...sigContactLines(approver)].filter(Boolean).join(" · "), sig: approverSig }];

  const ink = "var(--text)", body = "var(--text-2)", line = "1px solid var(--border)";
  const kv = (k, v) => (
    <div style={{ display: "flex", gap: 10, padding: "7px 0", borderBottom: line, fontSize: 12.5 }}>
      <span style={{ width: 118, minWidth: 110, fontWeight: 600, color: ink }}>{k}</span>
      <span style={{ flex: 1, color: body, wordBreak: "break-word" }}>{v || "—"}</span>
    </div>
  );
  const th = { textAlign: "left", padding: "8px 8px", fontSize: 10.5, letterSpacing: ".04em", textTransform: "uppercase", color: body, borderBottom: "1.5px solid var(--border-strong)", whiteSpace: "nowrap" };
  const td = { padding: "8px 8px", fontSize: 12, color: ink, borderBottom: line, verticalAlign: "top" };
  const rt = { textAlign: "right" };
  const totalRow = (label, val, strong) => (
    <tr>
      <td colSpan={5} style={{ ...td, ...rt, fontWeight: strong ? 700 : 600, color: ink, borderBottom: strong ? "1.5px solid var(--border-strong)" : line }}>{label}</td>
      <td style={{ ...td, ...rt, fontWeight: strong ? 700 : 600, color: ink, borderBottom: strong ? "1.5px solid var(--border-strong)" : line }} className="mono">{money(val)}</td>
    </tr>
  );

  const canDecide = isHrOrAdmin(ctx) && po.status === "pending_approval";
  const footer = (
    <>
      <Btn onClick={() => setModal(null)}>Close</Btn>
      <Btn onClick={() => { setModal(() => (cc) => <PurchaseOrderForm ctx={cc} id={po.id} />); }}><Pencil size={14} />Edit</Btn>
      {canDecide && <Btn variant="danger" onClick={() => poDecide(ctx, raw, false)}><X size={14} />Reject</Btn>}
      {canDecide && <Btn variant="success" onClick={() => poDecide(ctx, raw, true)}><Check size={14} />Approve &amp; issue</Btn>}
      <Btn variant="primary" onClick={() => printPo(ctx, raw)}><Printer size={14} />{approved ? "Download PDF" : "Download draft PDF"}</Btn>
    </>
  );
  const statusBanner = !approved && (
    <div style={{ marginBottom: 12, padding: "10px 14px", borderRadius: 10, fontSize: 12.5, background: po.status === "rejected" ? "var(--danger-dim)" : "var(--info-dim)", color: "var(--text)" }}>
      {po.status === "rejected"
        ? <><b>Rejected by HR &amp; Admin</b>{po.rejection && po.rejection.name ? ` (${po.rejection.name})` : ""}{po.rejection && po.rejection.reason ? ` — ${po.rejection.reason}` : ""}. Edit and resubmit it for approval.</>
        : po.status === "pending_approval"
          ? <><b>Awaiting HR &amp; Admin approval.</b> This is a draft — it isn't valid for supply until approved and issued.</>
          : <><b>{poStatusLabel(po.status)}.</b> Not valid for supply.</>}
    </div>
  );

  return (
    <Modal wide title="Purchase order preview" sub={`${poNo}${po.supplierName ? " · " + po.supplierName : ""}`} onClose={() => setModal(null)} footer={footer}>
      {statusBanner}
      <div style={{ background: "#fff", color: "#1a1a1a", border: line, borderRadius: 12, padding: "26px 28px" }}>
        {/* Letterhead */}
        <div style={{ borderBottom: "2px solid var(--brand)", paddingBottom: 12, marginBottom: 16 }}>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, color: "var(--brand)" }}>{COMPANY.name}</div>
          {(COMPANY.lines || []).map((l, i) => <div key={i} style={{ fontSize: 11, color: "#555" }}>{l}</div>)}
        </div>

        {/* Title + reference */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
          <div>
            <div style={{ fontSize: 10.5, letterSpacing: ".12em", textTransform: "uppercase", color: "#888" }}>Procurement</div>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 22, color: "#1a1a1a", marginTop: 2 }}>PURCHASE ORDER</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11, color: "#888" }}>Reference</div>
            <div className="mono" style={{ fontWeight: 700, fontSize: 14, color: "#1a1a1a" }}>{poNo}</div>
            <div style={{ marginTop: 4 }}><Pill tone={poStatusTone(po.status)}>{poStatusLabel(po.status)}</Pill></div>
          </div>
        </div>

        {/* Supplier & order details */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0 28px", marginBottom: 16 }}>
          <div>
            {kv("Supplier", po.supplierName)}
            {kv("Address", po.supplierAddress)}
            {kv("Contact person", po.contactPerson)}
            {kv("Supplier TIN", po.supplierTin)}
          </div>
          <div>
            {kv("PO No.", poNo)}
            {kv("Date", reqDate(po.date))}
            {kv("Supplier quote no.", po.quoteNo)}
            {kv("Currency", cur)}
          </div>
        </div>

        <div style={{ fontStyle: "italic", fontSize: 11.5, color: "#555", marginBottom: 8 }}>Please arrange to supply the following items as per the quotation referenced above:</div>

        {/* Line items */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
            <thead>
              <tr>
                <th style={th}>Item code</th>
                <th style={th}>Description</th>
                <th style={{ ...th, ...rt }}>Qty</th>
                <th style={th}>Unit</th>
                <th style={{ ...th, ...rt }}>Unit price ({cur})</th>
                <th style={{ ...th, ...rt }}>Amount ({cur})</th>
              </tr>
            </thead>
            <tbody>
              {po.lineItems.map((li, i) => (
                <tr key={i}>
                  <td style={{ ...td }} className="mono">{li.code || "—"}</td>
                  <td style={td}>{li.description || "—"}</td>
                  <td style={{ ...td, ...rt }} className="mono">{fmtN(li.qty)}</td>
                  <td style={td}>{li.unit || "—"}</td>
                  <td style={{ ...td, ...rt }} className="mono">{fmtN(li.unitPrice)}</td>
                  <td style={{ ...td, ...rt }} className="mono">{fmtN((Number(li.qty) || 0) * (Number(li.unitPrice) || 0))}</td>
                </tr>
              ))}
              {t.mode === "inclusive" && (<>{totalRow("Sub-total (excl. VAT)", t.subTotal)}{totalRow(`VAT (${t.rate}%, included)`, t.vat)}{totalRow("GRAND TOTAL (incl. VAT)", t.grand, true)}</>)}
              {t.mode === "exclusive" && (<>{totalRow("Sub-total", t.subTotal)}{totalRow(`VAT (${t.rate}%)`, t.vat)}{totalRow("GRAND TOTAL", t.grand, true)}</>)}
              {t.mode === "none" && totalRow("GRAND TOTAL", t.grand, true)}
            </tbody>
          </table>
        </div>

        {/* Amount in words */}
        <div style={{ background: "var(--surface-2)", borderRadius: 8, padding: "10px 12px", marginTop: 14, fontSize: 12 }}>
          <b style={{ color: ink }}>Amount in words: </b>
          <span style={{ color: "var(--brand)", fontStyle: "italic", fontWeight: 600 }}>{poAmountWords(t.grand)} {PO_CURRENCY_WORDS[cur] || cur} only</span>
        </div>

        {/* Supplier bank details */}
        {(po.bankAccount || po.bankName || (isIntl && (po.iban || po.swiftCode))) && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--brand)", marginBottom: 6 }}>Supplier bank details{isIntl ? ` (${cur})` : ""}</div>
            <div style={{ fontSize: 12, color: body, lineHeight: 1.7 }}>
              {isIntl ? (
                [
                  `Account name: ${po.accountName || po.supplierName || "—"}`,
                  po.bankName && `Bank: ${po.bankName}`,
                  po.bankAddress && `Bank address: ${po.bankAddress}`,
                  po.iban && `IBAN: ${po.iban}`,
                  po.bankAccount && `Account no: ${po.bankAccount}`,
                  po.swiftCode && `SWIFT / BIC: ${po.swiftCode}`,
                ].filter(Boolean).map((l, i) => <div key={i}>{l}</div>)
              ) : (
                <div>{[po.bankName && `Bank: ${po.bankName}`, po.bankBranch && `Branch: ${po.bankBranch}`, po.bankAccount && `Account: ${po.bankAccount}`].filter(Boolean).join("    ") || "—"}</div>
              )}
            </div>
          </div>
        )}

        {/* Notes */}
        {po.notes && String(po.notes).trim() && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--brand)", marginBottom: 6 }}>Notes</div>
            <div style={{ fontSize: 12, color: body, whiteSpace: "pre-wrap" }}>{String(po.notes).trim()}</div>
          </div>
        )}

        {/* Signatories */}
        <div style={{ display: "grid", gridTemplateColumns: signBlocks.length === 1 ? "minmax(0, 340px)" : "1fr 1fr", justifyContent: "center", textAlign: signBlocks.length === 1 ? "center" : "left", gap: 28, marginTop: 34 }}>
          {signBlocks.map((s, i) => (
            <div key={i} style={{ position: "relative", paddingTop: 58 }}>
              {s.sig && <img src={s.sig} alt={`Signature of ${s.name}`} style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", bottom: "calc(100% - 66px)", height: 64, pointerEvents: "none" }} />}
              <div style={{ borderTop: "1px solid #999", paddingTop: 6, fontSize: 12, color: ink, fontWeight: 600, minHeight: 20 }}>{s.name || ""}</div>
              <div style={{ fontSize: 10.5, color: "#888", marginTop: 2 }}>{s.title}{s.meta ? ` · ${s.meta}` : ""}</div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

/* ============================== Quotations ===============================
   Client quotations in the Global Link template: Quote to / Scope of works /
   Location / Attn / Our Ref / Date / Quote validity / Currency, priced items with
   18% VAT added per line, totals, amount in words and the approved signatory.
   ========================================================================== */
const QUOTE_CURRENCY_WORDS = { UGX: "Uganda Shillings", USD: "US Dollars", EUR: "Euros", GBP: "Pounds Sterling", AED: "UAE Dirhams", KES: "Kenya Shillings" };
function printQuote(ctx, q) {
  try {
    setReportCompany(ctx.store.settings && ctx.store.settings.company);
    setReportSignatories(ctx.store.settings && ctx.store.settings.signatories);
    downloadQuotationPdf(normalizeQuotation(q));
  } catch (e) { alert("Couldn't generate the quotation PDF.\n\n" + (e && e.message ? e.message : "")); }
}
function excelQuote(ctx, raw) {
  setReportCompany(ctx.store.settings && ctx.store.settings.company);
  setReportSignatories(ctx.store.settings && ctx.store.settings.signatories);
  const q = normalizeQuotation(raw);
  const t = quoteTotals(q);
  const cur = q.currency || "UGX";
  downloadScheduleXlsx({
    title: `QUOTATION${q.revision ? ` — REVISION ${q.revision}` : ""}${quoteIsDraft(q) ? (q.revision ? " (DRAFT)" : " — DRAFT") : ""}`, eyebrow: "QUOTATION",
    subtitle: `${quoteRef(q)} · ${q.client || ""}`,
    meta: [
      `Quote to: ${q.client || "—"}${q.attn ? "    Attn: " + q.attn : ""}`,
      `Scope of works (Supplies/Services): ${q.scope || "—"}`,
      `Location: ${q.sites || "—"}`,
      ...(q.revision ? [`Revision: Rev. ${q.revision}${q.revisionReason ? ` — ${q.revisionReason}` : ""}. Supersedes all earlier versions of ${q.quoteNo}.`] : []),
      `Our Ref: ${q.revision ? `${q.quoteNo} — Revision ${q.revision}` : (q.quoteNo || "—")}    Date: ${fmtDate(q.date)}    Quote validity: ${q.validityDays} calendar days (to ${fmtDate(quoteValidUntil(q))})    Currency: ${QUOTE_CURRENCY_WORDS[cur] || cur}`,
      `Amount in words: ${poAmountWords(t.grand)} ${QUOTE_CURRENCY_WORDS[cur] || cur} only`,
      ...(() => { const qs = quoteSignatures(q); if (!qs) return [];
        const who = (p, label) => p ? `${label}: ${p.name}${p.title ? ` (${p.title})` : ""}${p.at ? ` · ${fmtDate(String(p.at).slice(0, 10))}` : ""}` : `${label}: pending HR & Admin approval`;
        return [who(qs.preparer, "Prepared by"), who(quoteIsDraft(q) ? null : qs.approver, "Approved by")]; })(),
    ],
    columns: [
      { header: "No", width: 5 }, { header: "Description & Specification", width: 48, wrap: true }, { header: "Item", width: 8 }, { header: "Qty", width: 7 },
      { header: `Rate (${cur})`, money: true }, { header: `Sub total (${cur})`, money: true }, { header: `${t.rate}% VAT`, money: true }, { header: `Total (${cur})`, money: true },
    ],
    rows: [
      ...t.lines.filter((l) => l.section ? l.title : (l.description || l.sub)).map((l) => l.section
        ? [l.label, String(l.title).toUpperCase(), "", "", "", l.sectionSub, l.sectionVat, l.sectionTotal]
        : [l.no, l.description, l.unit, l.qty, l.rate, l.sub, l.vat, l.total]),
      ...(t.discount ? [["", "TOTALS BEFORE DISCOUNT", "", "", "", t.sub, t.lineVat, t.lineTotal], ["", t.discountLabel, "", "", "", -t.discount, -(t.lineVat - t.vat), -(t.lineTotal - t.grand)]] : []),
    ],
    totalsRow: t.discount ? ["", "TOTALS AFTER DISCOUNT", "", "", "", t.netSub, t.vat, t.grand] : ["", "TOTALS", "", "", "", t.sub, t.vat, t.grand],
    filename: `GLA-Quotation-${String(quoteRef(q)).replace(/ Rev\. /, "-Rev").replace(/[/\\]/g, "-").replace(/\s+/g, "")}.xlsx`,
  });
}

// Revisions: a family is the original plus its revisions (same reference).
const quoteFamily = (q) => q.revisionOf || q.id;
const quoteRevisionInProgress = (q, all) => (all || []).some((y) => y.previousId && quoteFamily(y) === quoteFamily(q) && ["draft", "pending_approval"].includes(y.status) && !y.supersededBy);
const quoteCanRevise = (q, all) => !q.supersededBy && ["approved", "sent", "declined", "accepted"].includes(q.status) && !quoteRevisionInProgress(q, all);

// Record the client's decision on an issued quotation: Awarded (with the
// client's order number) or Rejected (with a remark).
const ORDER_NO_RE = /^(?=.*[A-Za-z0-9])[A-Za-z0-9][A-Za-z0-9\-\/.]{0,39}$/;
const quoteCanSetOutcome = (q) => !q.supersededBy && ["approved", "sent"].includes(q.status);
function QuoteOutcomeModal({ ctx, q, outcome }) {
  const award = outcome === "accepted";
  const [val, setVal] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const v = val.trim();
  const ok = award ? ORDER_NO_RE.test(v) : v.length > 0;
  const save = async () => {
    if (!ok) { setErr(award ? "Enter the client's order number — letters and numbers only (- / . allowed, no spaces)." : "Add a remark."); return; }
    setBusy(true); setErr("");
    try {
      await quotationsApi.update(q.id, { status: outcome, ...(award ? { orderNo: v } : { outcomeRemark: v }), updatedAt: new Date().toISOString() });
      await ctx.reload(); ctx.setModal(null);
    } catch (e) { setErr(e.message || "Couldn't save."); setBusy(false); }
  };
  return (
    <Modal title={award ? "Mark quotation as Awarded" : "Mark quotation as Rejected"} sub={`${quoteRef(q)} · ${q.client || ""} · ${q.currency || "UGX"} ${fmtN(quoteTotals(q).grand)}`} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn>
        <Btn variant={award ? "success" : "danger"} disabled={busy || !ok} onClick={save}>{award ? <Check size={15} /> : <X size={15} />}{busy ? "Saving…" : award ? "Mark as Awarded" : "Mark as Rejected"}</Btn></>}>
      {award
        ? <Field label="Client's order number" required hint="As on the client's purchase order / LPO — letters and numbers (- / . allowed, no spaces)">
            <Input value={val} onChange={(e) => setVal(e.target.value.replace(/\s+/g, ""))} placeholder="e.g. PO-2026-0145" autoFocus className="mono" />
          </Field>
        : <Field label="Remark" required hint="Why the client didn't take it up — e.g. price, timing, went with another contractor">
            <Textarea value={val} onChange={(e) => setVal(e.target.value)} placeholder="e.g. Client chose a lower bid" autoFocus />
          </Field>}
      {val && award && !ok && <div style={{ marginTop: 8, fontSize: 12.5, color: "var(--warning)" }}>Use letters and numbers only (you may use - / . between them).</div>}
      {err && <div style={{ marginTop: 10, color: "var(--danger)", fontSize: 13 }}>{err}</div>}
    </Modal>
  );
}

// HR & Admin decide on a quotation another role submitted for approval.
async function quoteDecide(ctx, q, approve) {
  try {
    if (approve) {
      if (!String(q.attn || "").trim()) { alert("Add the Attn before approving this quotation."); return false; }
      if (!window.confirm(`Approve quotation ${quoteRef(q)} for ${q.client}?\n\nIt will carry the approved signatory's signature and can then be sent to the client.`)) return false;
      await quotationsApi.update(q.id, { status: "approved", updatedAt: new Date().toISOString() });
    } else {
      const reason = window.prompt(`Return quotation ${quoteRef(q)} to ${(q.initiatedBy && q.initiatedBy.name) || "the preparer"} as a draft?\n\nReason / what to change:`);
      if (reason == null) return false;
      if (!reason.trim()) { alert("Please give a reason so the preparer knows what to change."); return false; }
      await quotationsApi.update(q.id, { status: "draft", rejectReason: reason.trim(), updatedAt: new Date().toISOString() });
    }
    await ctx.reload();
    return true;
  } catch (e) { alert(e.message || "That didn't work."); return false; }
}

function Quotations({ ctx, clientFilter, setClientFilter }) {
  const { store, setModal } = ctx;
  const [cidLocal, setCidLocal] = useState("");
  const cid = clientFilter !== undefined ? clientFilter : cidLocal;
  const setCid = setClientFilter || setCidLocal;
  const clients = (store.clients || []).map(normalizeClient);
  const all = (store.quotations || []).map(normalizeQuotation).sort((a, b) => String(b.date + b.createdAt).localeCompare(String(a.date + a.createdAt)));
  const [q, setQ] = useState("");
  const [st, setSt] = useState("");
  const [showOld, setShowOld] = useState(false);
  const withStatus = all.map((x) => ({ ...x, _st: quoteDisplayStatus(x, TODAY), _t: quoteTotals(x) }));
  const current = withStatus.filter((x) => !x.supersededBy);
  const oldCount = withStatus.length - current.length;
  let rows = showOld || st === "superseded" ? withStatus : current;
  if (st) rows = rows.filter((x) => x._st === st);
  if (cid) rows = rows.filter((x) => x.clientId === cid);
  if (q.trim()) { const k = q.trim().toLowerCase(); rows = rows.filter((x) => [x.quoteNo, x.client, x.attn, x.scope, x.sites].join(" ").toLowerCase().includes(k)); }
  const ugx = (list) => list.filter((x) => (x.currency || "UGX") === "UGX").reduce((a, x) => a + x._t.grand, 0);
  const open = withStatus.filter((x) => x._st === "sent");
  const won = withStatus.filter((x) => x._st === "accepted");
  const lost = withStatus.filter((x) => x._st === "declined");
  const winRate = won.length + lost.length ? Math.round((won.length / (won.length + lost.length)) * 100) : null;
  const canDel = canDo(ctx, "deleteRecords");
  const approver = isHrOrAdmin(ctx);
  const pending = withStatus.filter((x) => x._st === "pending_approval");
  return (
    <>
      {approver && pending.length > 0 && (
        <Banner Icon={ClipboardCheck}><b>{pending.length} quotation{pending.length === 1 ? "" : "s"} awaiting your approval.</b> They stay drafts (watermarked, unsigned) until you approve them. <span style={{ color: "var(--brand)", fontWeight: 600, cursor: "pointer" }} onClick={() => setSt("pending_approval")}>Show them</span></Banner>
      )}
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={FileSignature} label="Quotations" value={current.length} meta={`${current.filter((x) => x._st === "draft").length} draft · ${pending.length} awaiting approval${oldCount ? ` · ${oldCount} superseded` : ""}`} tone="brand" />
        <StatCard Icon={Send} label="Open (sent)" value={open.length} meta={`${ugxShort(ugx(open))} awaiting reply`} tone="accent" />
        <StatCard Icon={Check} label="Awarded" value={won.length} meta={`${ugxShort(ugx(won))} won`} tone="success" />
        <StatCard Icon={TrendingUp} label="Win rate" value={winRate == null ? "—" : winRate + "%"} meta={`${won.length} awarded · ${lost.length} rejected`} tone="warning" />
      </div>
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Search client, ref, scope or location…" />
        <Select value={cid} onChange={(e) => setCid(e.target.value)} style={{ width: "auto", maxWidth: 240 }} options={[{ value: "", label: "All clients" }, ...clients.slice().sort((x, y) => x.name.localeCompare(y.name)).map((c) => ({ value: c.id, label: c.name }))]} />
        <Select value={st} onChange={(e) => setSt(e.target.value)} style={{ width: "auto" }} options={[{ value: "", label: "All statuses" }, ...[...QUOTE_STATUSES, "expired", "superseded"].map((x) => ({ value: x, label: quoteStatusLabel(x) }))]} />
        {oldCount > 0 && <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--text-2)" }}><input type="checkbox" checked={showOld} onChange={(e) => setShowOld(e.target.checked)} />Show earlier revisions ({oldCount})</label>}
        <div style={{ flex: 1 }} />
        <Btn variant="primary" disabled={!clients.some((c) => c.status !== "Inactive")} title={clients.length ? "Start a quotation for a client" : "Add a client on the Client register first"} onClick={() => setModal(() => (cc) => <QuotationForm ctx={cc} id={null} clientId={cid || undefined} />)}><Plus size={16} />New quotation</Btn>
      </Toolbar>
      <Card>
        <DataTable
          columns={[
            { label: "Our Ref", render: (x) => (
              <div style={{ opacity: x.supersededBy ? 0.6 : 1 }}>
                <span className="mono" style={{ fontWeight: 600, color: "var(--brand)", cursor: "pointer" }} onClick={() => setModal(() => (cc) => <QuotationPreview ctx={cc} q={x} />)} title="Preview quotation">{x.quoteNo || x.id}</span>
                {x.revision > 0 && <div><Tag>Rev. {x.revision}</Tag></div>}
              </div>
            ) },
            { label: "Client", render: (x) => <div><div style={{ fontWeight: 600, color: "var(--text)", cursor: x.clientId ? "pointer" : "default" }} onClick={() => x.clientId && setModal(() => (cc) => <ClientView ctx={cc} id={x.clientId} />)} title={x.clientId ? "View client" : undefined}>{x.client || "—"}</div>{x.attn && <div style={{ fontSize: 11.5, color: "var(--muted)" }}>Attn: {x.attn}</div>}</div> },
            { label: "Scope / Location", render: (x) => <div style={{ maxWidth: 320 }}><div style={{ color: "var(--text)" }}>{x.scope || "—"}</div>{x.sites && <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{x.sites}</div>}</div> },
            { label: "Date", render: (x) => fmtDate(x.date) },
            { label: "Valid until", render: (x) => <span style={{ color: x._st === "expired" ? "var(--warning)" : "var(--text-2)" }}>{fmtDate(quoteValidUntil(x))}</span> },
            { label: "Total", num: true, render: (x) => <div><span className="mono">{x.currency} {fmtN(x._t.grand)}</span>{x._t.discount > 0 && <div style={{ fontSize: 11, color: "var(--success)" }}>{x._t.discountLabel.replace("Less ", "")} applied</div>}</div> },
            { label: "Status", render: (x) => (
              <div>
                <Pill tone={quoteStatusTone(x._st)}>{quoteStatusLabel(x._st)}</Pill>
                {x._st === "pending_approval" && x.initiatedBy && <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 3 }}>from {x.initiatedBy.name}</div>}
                {x.approval && !quoteIsDraft(x) && <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 3 }}>approved by {x.approval.name}</div>}
                {x._st === "draft" && x.rejection && <div style={{ fontSize: 11, color: "var(--danger)", marginTop: 3 }} title={x.rejection.reason}>returned: {String(x.rejection.reason || "").slice(0, 36)}</div>}
                {x.status === "accepted" && x.orderNo && <div className="mono" style={{ fontSize: 11, color: "var(--success)", marginTop: 3 }}>Order {x.orderNo}</div>}
                {x.status === "declined" && x.outcomeRemark && <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 3, maxWidth: 180 }} title={x.outcomeRemark}>{String(x.outcomeRemark).slice(0, 40)}{x.outcomeRemark.length > 40 ? "…" : ""}</div>}
              </div>
            ) },
            { label: "", render: (x) => (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                {approver && x._st === "draft" && !x.needsApproval && <Btn size="sm" variant="success" onClick={() => quoteDecide(ctx, x, true)} title="Approve"><Check size={13} />Approve</Btn>}
                {approver && x._st === "pending_approval" && <>
                  <Btn size="sm" variant="success" onClick={() => quoteDecide(ctx, x, true)} title="Approve"><Check size={13} />Approve</Btn>
                  <Btn size="sm" variant="danger" onClick={() => quoteDecide(ctx, x, false)} title="Return to the preparer as a draft"><X size={13} /></Btn>
                </>}
                <Btn size="sm" onClick={() => setModal(() => (cc) => <QuotationPreview ctx={cc} q={x} />)} title="Preview"><Eye size={13} /></Btn>
                <Btn size="sm" variant="primary" onClick={() => printQuote(ctx, x)} title="Download PDF"><Printer size={13} />PDF</Btn>
                <Btn size="sm" onClick={() => excelQuote(ctx, x)} title="Download Excel"><Download size={13} /></Btn>
                {!x.supersededBy && ["draft", "pending_approval"].includes(x.status) && <Btn size="sm" onClick={() => setModal(() => (cc) => <QuotationForm ctx={cc} id={x.id} />)} title="Edit"><Pencil size={13} /></Btn>}
                {quoteCanSetOutcome(x) && <>
                  <Btn size="sm" variant="success" onClick={() => setModal(() => (cc) => <QuoteOutcomeModal ctx={cc} q={x} outcome="accepted" />)} title="Client awarded it — record their order number"><Check size={13} />Awarded</Btn>
                  <Btn size="sm" variant="danger" onClick={() => setModal(() => (cc) => <QuoteOutcomeModal ctx={cc} q={x} outcome="declined" />)} title="Client rejected it — add a remark"><X size={13} />Rejected</Btn>
                </>}
                {quoteCanRevise(x, all) && <Btn size="sm" onClick={() => setModal(() => (cc) => <QuotationForm ctx={cc} id={null} reviseOf={x.id} />)} title="Revise — e.g. a discount or changed items; keeps the same reference"><RotateCcw size={13} />Revise</Btn>}
                <Btn size="sm" onClick={() => setModal(() => (cc) => <QuotationForm ctx={cc} id={null} copyOf={x.id} />)} title="Duplicate as a new quotation (new reference)"><Copy size={13} /></Btn>
                {canDel && <Btn size="sm" onClick={() => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={quotationsApi} id={x.id} label={x.quoteNo || x.id} />)} title="Delete"><Trash2 size={13} /></Btn>}
              </div>
            ) },
          ]}
          rows={rows}
          empty={all.length ? "No quotations match your filters." : clients.length ? "No quotations yet. Use “Quote” on a client, or “New quotation” here." : "No quotations yet. Add your clients on the Client register first — every quotation is raised against a client."}
        />
      </Card>
    </>
  );
}

// Clients page — set up like Suppliers: a Client register and, under it, the
// Quotations raised against those clients.
function ClientsPage({ ctx }) {
  const { store } = ctx;
  // Land on Quotations when something there needs this user's attention.
  const [tab, setTab] = useState(() => {
    const qs = store.quotations || [];
    const myId = (ctx.currentEmp && ctx.currentEmp.id) || (ctx.auth && ctx.auth.empId) || "";
    const waiting = isHrOrAdmin(ctx) ? qs.some((q) => q.status === "pending_approval") : qs.some((q) => q.status === "draft" && q.rejection && q.initiatedBy && q.initiatedBy.by === myId);
    return waiting ? "quotes" : "register";
  });
  const [clientFilter, setClientFilter] = useState("");
  const clientCount = (store.clients || []).length;
  const quoteCount = (store.quotations || []).length;
  const cnCount = (store.creditNotes || []).length;
  const showQuotes = (cid) => { setClientFilter(cid || ""); setTab("quotes"); };
  return (
    <>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
        {[["register", "Client register", clientCount], ["quotes", "Quotations", quoteCount], ["credit", "Credit notes", cnCount]].map(([id, label, count]) => (
          <button key={id} onClick={() => setTab(id)} style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "8px 14px", borderRadius: 999, border: "1px solid " + (tab === id ? "var(--brand)" : "var(--border)"), background: tab === id ? "var(--accent-dim)" : "var(--bg-elevated)", color: "var(--text)", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
            {label}{count > 0 && <span style={{ fontSize: 11, fontWeight: 700, background: "var(--surface-2)", color: "var(--text-2)", borderRadius: 999, padding: "1px 7px" }}>{count}</span>}
          </button>
        ))}
      </div>
      {tab === "quotes"
        ? <Quotations ctx={{ ...ctx, showClientQuotes: showQuotes }} clientFilter={clientFilter} setClientFilter={setClientFilter} />
        : tab === "credit" ? <CreditNotes ctx={ctx} />
        : <ClientRegister ctx={{ ...ctx, showClientQuotes: showQuotes }} />}
    </>
  );
}

/* ------------------------------ credit notes ------------------------------ */
// Credit notes correct invoices raised outside IHRSM in URA's EFRIS system.
// HR & Admin create, issue and void them; anyone with Clients access can view.
function printCreditNote(ctx, cn) {
  try {
    setReportCompany(ctx.store.settings && ctx.store.settings.company);
    setReportSignatories(ctx.store.settings && ctx.store.settings.signatories);
    const n = normalizeCreditNote(cn);
    const client = (ctx.store.clients || []).map(normalizeClient).find((c) => c.id === n.clientId) || null;
    downloadCreditNotePdf(n, client);
  } catch (e) { alert("Couldn't generate the credit note PDF.\n\n" + (e && e.message ? e.message : "")); }
}
function excelCreditNote(ctx, raw) {
  setReportCompany(ctx.store.settings && ctx.store.settings.company);
  setReportSignatories(ctx.store.settings && ctx.store.settings.signatories);
  const cn = normalizeCreditNote(raw);
  const t = creditNoteTotals(cn);
  const cur = cn.currency || "UGX";
  downloadScheduleXlsx({
    title: `CREDIT NOTE: ${cn.cnNo}${cn.status === "draft" ? " (DRAFT)" : cn.status === "void" ? " (VOID)" : ""}`, eyebrow: "CREDIT NOTE",
    subtitle: `${cn.cnNo} · ${cn.client || ""}`,
    meta: [`BUYER: ${(cn.client || "").toUpperCase()}${cn.buyerTin ? `    TIN: ${cn.buyerTin}` : ""}${cn.attn ? `    Attn: ${cn.attn}` : ""}`, `Issue date: ${fmtDate(cn.date)}    Print date: ${fmtDateLong(TODAY)}`,
      `Amount in words: ${poAmountWords(t.refund)} ${QUOTE_CURRENCY_WORDS[cur] || cur} only`, "Offsets the EFRIS invoices listed; the original invoices are not altered."],
    columns: [
      { header: "No", width: 5 }, { header: "Date", width: 12 }, { header: "FDN", width: 18 }, { header: "TIN", width: 13 }, { header: "Credit Note Remarks", width: 40, wrap: true },
      { header: "Invoiced Amount", money: true }, { header: "Curr", width: 6 }, { header: "GLA Ref", width: 12 }, { header: "Approved invoice Value", money: true }, { header: "Refund Amount", money: true },
    ],
    rows: t.lines.map((l, i) => [i + 1, fmtDate(l.invoiceDate), l.fdn, cn.buyerTin, l.remarks, Number(l.invoicedAmount) || 0, cur, l.glaRef, Number(l.approvedValue) || 0, l.refund]),
    totalsRow: ["", "", "", "", "TOTALS", t.invoiced, "", "", t.approved, t.refund],
    filename: `GLA-Credit-Note-${String(cn.cnNo || cn.id).replace(/[/\\\s]/g, "-")}.xlsx`,
  });
}

function CreditNotes({ ctx }) {
  const { store, setModal } = ctx;
  const manage = isHrOrAdmin(ctx);
  const all = (store.creditNotes || []).map(normalizeCreditNote).sort((a, b) => String(b.date + b.cnNo).localeCompare(String(a.date + a.cnNo)));
  const [q, setQ] = useState("");
  const [st, setSt] = useState("");
  let rows = all.map((c) => ({ ...c, _t: creditNoteTotals(c) }));
  if (st) rows = rows.filter((c) => c.status === st);
  if (q.trim()) { const k = q.trim().toLowerCase(); rows = rows.filter((c) => [c.cnNo, c.client, c.buyerTin, ...c.lines.map((l) => `${l.fdn} ${l.glaRef} ${l.remarks}`)].join(" ").toLowerCase().includes(k)); }
  const issued = all.filter((c) => c.status === "issued");
  const refunded = issued.filter((c) => (c.currency || "UGX") === "UGX").reduce((a, c) => a + creditNoteTotals(c).refund, 0);
  const setStatus = async (c, status) => {
    try {
      if (status === "issued") {
        if (!window.confirm(`Issue credit note ${c.cnNo} to ${c.client}?\n\nRefund: ${c.currency} ${fmtN(creditNoteTotals(c).refund)}. Once issued it is signed and can't be edited (it can only be voided).`)) return;
        await creditNotesApi.update(c.id, { status: "issued", updatedAt: new Date().toISOString() });
      } else {
        const reason = window.prompt(`Void credit note ${c.cnNo}?\n\nIt stays on record, marked VOID. Reason:`);
        if (reason == null) return;
        if (!reason.trim()) { alert("Give a reason for voiding."); return; }
        await creditNotesApi.update(c.id, { status: "void", voidReason: reason.trim(), updatedAt: new Date().toISOString() });
      }
      await ctx.reload();
    } catch (e) { alert(e.message || "That didn't work."); }
  };
  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={FileText} label="Credit notes" value={all.length} meta={`${all.filter((c) => c.status === "draft").length} draft · ${all.filter((c) => c.status === "void").length} void`} tone="brand" />
        <StatCard Icon={Check} label="Issued" value={issued.length} meta="signed and sent to clients" tone="success" />
        <StatCard Icon={Coins} label="Refunded (UGX)" value={ugxShort(refunded)} meta="credited on issued notes" tone="warning" />
        <StatCard Icon={Receipt} label="EFRIS invoices credited" value={issued.reduce((a, c) => a + c.lines.length, 0)} meta="corrected by issued notes" tone="accent" />
      </div>
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Search no., client, FDN, GLA ref…" />
        <Select value={st} onChange={(e) => setSt(e.target.value)} style={{ width: "auto" }} options={[{ value: "", label: "All statuses" }, { value: "draft", label: "Draft" }, { value: "issued", label: "Issued" }, { value: "void", label: "Void" }]} />
        <div style={{ flex: 1 }} />
        {manage && <Btn variant="primary" disabled={!(store.clients || []).some((c) => c.status !== "Inactive")} onClick={() => setModal(() => (cc) => <CreditNoteForm ctx={cc} id={null} />)}><Plus size={16} />New credit note</Btn>}
      </Toolbar>
      <Card>
        <DataTable
          columns={[
            { label: "Credit note", render: (c) => <span className="mono" style={{ fontWeight: 600, color: "var(--brand)", cursor: "pointer" }} onClick={() => setModal(() => (cc) => <CreditNotePreview ctx={cc} cn={c} />)}>{c.cnNo}</span> },
            { label: "Buyer", render: (c) => <div><div style={{ fontWeight: 600, color: "var(--text)" }}>{c.client}</div>{c.buyerTin && <div style={{ fontSize: 11.5, color: "var(--muted)" }}>TIN {c.buyerTin}</div>}</div> },
            { label: "EFRIS invoice(s)", render: (c) => <div style={{ fontSize: 12.5 }}>{c.lines.slice(0, 2).map((l, i) => <div key={i}><span className="mono">{l.fdn || "—"}</span><span style={{ color: "var(--muted)" }}> · {fmtDate(l.invoiceDate)}{l.glaRef ? ` · ${l.glaRef}` : ""}</span></div>)}{c.lines.length > 2 && <div style={{ color: "var(--muted)" }}>+{c.lines.length - 2} more</div>}</div> },
            { label: "Issue date", render: (c) => fmtDate(c.date) },
            { label: "Refund", num: true, render: (c) => <span className="mono" style={{ fontWeight: 600 }}>{c.currency} {fmtN(c._t.refund)}</span> },
            { label: "Status", render: (c) => <div><Pill tone={creditNoteStatusTone(c.status)}>{creditNoteStatusLabel(c.status)}</Pill>{c.status === "issued" && c.issuedBy && <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 3 }}>by {c.issuedBy.name}</div>}{c.status === "void" && c.voided && <div style={{ fontSize: 11, color: "var(--danger)", marginTop: 3 }} title={c.voided.reason}>{String(c.voided.reason).slice(0, 34)}</div>}</div> },
            { label: "", render: (c) => (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                {manage && c.status === "draft" && <Btn size="sm" variant="success" onClick={() => setStatus(c, "issued")} title="Issue (sign and lock)"><Check size={13} />Issue</Btn>}
                <Btn size="sm" onClick={() => setModal(() => (cc) => <CreditNotePreview ctx={cc} cn={c} />)} title="Preview"><Eye size={13} /></Btn>
                <Btn size="sm" variant="primary" onClick={() => printCreditNote(ctx, c)} title="Download PDF"><Printer size={13} />PDF</Btn>
                <Btn size="sm" onClick={() => excelCreditNote(ctx, c)} title="Download Excel"><Download size={13} /></Btn>
                {manage && c.status === "draft" && <Btn size="sm" onClick={() => setModal(() => (cc) => <CreditNoteForm ctx={cc} id={c.id} />)} title="Edit"><Pencil size={13} /></Btn>}
                {manage && c.status === "issued" && <Btn size="sm" variant="danger" onClick={() => setStatus(c, "void")} title="Void (issued in error)"><Ban size={13} />Void</Btn>}
                {manage && canDo(ctx, "deleteRecords") && <Btn size="sm" onClick={() => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={creditNotesApi} id={c.id} label={c.cnNo}
                  warning={c.status === "issued" ? `${c.cnNo} has been issued to ${c.client}. Deleting it removes it from the system completely and frees its number for the next credit note. If it was only issued in error, consider voiding it instead so a record is kept.` : c.status === "void" ? `${c.cnNo} is void. Deleting it removes it from the system completely.` : null} />)} title={c.status === "draft" ? "Delete draft" : "Delete credit note"}><Trash2 size={13} /></Btn>}
              </div>
            ) },
          ]}
          rows={rows}
          empty={all.length ? "No credit notes match your filters." : manage ? "No credit notes yet. Use “New credit note” to correct an invoice raised in EFRIS." : "No credit notes yet."}
        />
      </Card>
    </>
  );
}

function CreditNoteForm({ ctx, id, clientId: presetClientId }) {
  const { store, setModal, reload } = ctx;
  const list = store.creditNotes || [];
  const clients = (store.clients || []).map(normalizeClient);
  const existing = id ? list.find((x) => x.id === id) : null;
  const [f, setF] = useState(() => {
    const base = existing ? normalizeCreditNote(existing) : normalizeCreditNote({ date: TODAY, clientId: presetClientId || "" });
    const c = clients.find((x) => x.id === base.clientId);
    return { ...base, client: c ? c.name : base.client, attn: existing ? base.attn : (base.attn || (c ? c.contactPerson : "")) };
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const setLine = (i, k, v) => setF((s) => ({ ...s, lines: s.lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)) }));
  // Attn defaults to the client's contact person but can be typed over.
  const pickClient = (cid) => setF((s) => {
    const c = clients.find((x) => x.id === cid); const prev = clients.find((x) => x.id === s.clientId);
    const attnWasDefault = !String(s.attn || "").trim() || (prev && s.attn === prev.contactPerson);
    return { ...s, clientId: cid, client: c ? c.name : "", attn: attnWasDefault ? (c ? c.contactPerson : "") : s.attn };
  });
  // The buyer TIN is read straight from the client record (not typed here).
  const selClient = clients.find((x) => x.id === f.clientId) || null;
  const buyerTin = selClient ? String(selClient.tin || "").trim() : "";
  const t = creditNoteTotals(f);
  const cur = f.currency || "UGX";
  // System-generated: the lowest free CN-NNN-YY number (assigned by the server on save).
  const cnNo = existing && f.cnNo && String(f.cnNo).slice(-2) === String(f.date).slice(2, 4) ? f.cnNo : nextCreditNoteNo(list, f.date, existing && existing.id);
  const save = async (issue) => {
    if (!f.clientId) return alert("Choose the buyer (client).");
    if (issue && !String(f.attn || "").trim()) return alert("Enter who the credit note is for at the client (Attn).");
    if (issue && !buyerTin) return alert(`${f.client || "This client"} has no TIN on record.\n\nAdd the TIN in the Client register before issuing the credit note.`);
    for (const [i, l] of f.lines.entries()) {
      const n = i + 1;
      if (!String(l.fdn).trim()) return alert(`Line ${n}: enter the EFRIS invoice number (FDN).`);
      if (!l.invoiceDate) return alert(`Line ${n}: enter the EFRIS invoice date.`);
      if (!(Number(l.invoicedAmount) > 0)) return alert(`Line ${n}: enter the amount invoiced in EFRIS.`);
      if (l.approvedValue === "" || !(Number(l.approvedValue) >= 0)) return alert(`Line ${n}: enter the approved (correct) invoice value.`);
      if (Number(l.approvedValue) >= Number(l.invoicedAmount)) return alert(`Line ${n}: the approved value must be less than the invoiced amount.`);
      if (!String(l.remarks).trim()) return alert(`Line ${n}: say why the invoice is being credited.`);
    }
    // Warn if an EFRIS invoice already has a credit note.
    const others = list.filter((x) => x.id !== (existing && existing.id) && x.status !== "void");
    const dupFdn = f.lines.map((l) => String(l.fdn).trim()).find((fdn) => others.some((x) => (x.lines || []).some((l) => String(l.fdn).trim() === fdn)));
    if (dupFdn && !window.confirm(`EFRIS invoice ${dupFdn} already has a credit note. Credit it again?`)) return;
    if (issue && !window.confirm(`Issue credit note ${cnNo} to ${f.client}?\n\nRefund: ${cur} ${fmtN(t.refund)}. Once issued it is signed and can't be edited (only voided).`)) return;
    setBusy(true);
    try {
      // cnNo is only a hint for the offline demo — the server assigns the real number.
      const payload = { cnNo, clientId: f.clientId, client: f.client, buyerTin, attn: String(f.attn || "").trim(), date: f.date, currency: cur, notes: f.notes || "",
        lines: f.lines.map((l) => ({ ...normalizeCreditNoteLine(l), approvedValue: Number(l.approvedValue) || 0 })), status: issue ? "issued" : "draft", updatedAt: new Date().toISOString() };
      if (existing) await creditNotesApi.update(existing.id, payload);
      else await creditNotesApi.create({ ...payload, createdAt: new Date().toISOString() });
      await reload(); setModal(null);
    } catch (e) { alert("Couldn't save the credit note.\n\n" + (e && e.message ? e.message : "")); setBusy(false); }
  };
  const th = { fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-2)", fontWeight: 600, padding: "8px 6px", textAlign: "left", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" };
  const td = { padding: "5px 6px", borderBottom: "1px solid var(--border)", verticalAlign: "top" };
  return (
    <Modal wide title={existing ? `Edit credit note ${cnNo}` : `New credit note ${cnNo}`} sub="Corrects an invoice raised in URA EFRIS — the original invoice is not changed" onClose={() => setModal(null)}
      footer={<><Btn onClick={() => setModal(null)}>Cancel</Btn><Btn disabled={busy} onClick={() => save(false)}>Save draft</Btn><Btn variant="primary" disabled={busy} onClick={() => save(true)}><Check size={15} />{busy ? "Saving…" : "Save & issue"}</Btn></>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={formGrid}>
          <Field label="Credit note no." required hint={existing ? "Assigned by the system" : "Assigned by the system on save — the lowest free number"}><Input value={cnNo} readOnly disabled className="mono" style={{ fontWeight: 700 }} /></Field>
          <Field label="Issue date" required><Input type="date" value={f.date} onChange={set("date")} /></Field>
          <Field label="Buyer (client)" required><Select value={f.clientId} onChange={(e) => pickClient(e.target.value)} options={[{ value: "", label: "— select client —" }, ...clients.filter((c) => c.status !== "Inactive" || c.id === f.clientId).sort((a, b) => a.name.localeCompare(b.name)).map((c) => ({ value: c.id, label: c.name }))]} /></Field>
          <Field label="Buyer TIN" hint={!f.clientId ? "Filled in from the client record once you choose the buyer" : buyerTin ? "From the client record — edit it in the Client register" : undefined}>
            <Input value={f.clientId ? (buyerTin || "") : ""} readOnly disabled className="mono" placeholder={f.clientId ? "No TIN on record" : "—"} />
            {f.clientId && !buyerTin && <div style={{ marginTop: 6, fontSize: 12, color: "var(--danger, #b42318)" }}>This client has no TIN on record. Add it in the Client register before issuing.</div>}
          </Field>
          <Field label="Attn" required hint="The person at the client this credit note is addressed to"><Input value={f.attn} onChange={set("attn")} placeholder={selClient && selClient.contactPerson ? selClient.contactPerson : "Contact person"} /></Field>
          <Field label="Currency"><Select value={f.currency} onChange={set("currency")} options={PO_CURRENCIES.map((c) => ({ value: c, label: `${c} — ${QUOTE_CURRENCY_WORDS[c] || c}` }))} /></Field>
        </div>
        <Card style={{ padding: 0 }}>
          <CardHead title="EFRIS invoices being credited" sub="One line per invoice. Refund = invoiced amount − approved (correct) value." right={<Btn size="sm" variant="primary" onClick={() => setF((s) => ({ ...s, lines: [...s.lines, normalizeCreditNoteLine({})] }))}><Plus size={14} />Add invoice</Btn>} />
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 980 }}>
              <thead><tr><th style={{ ...th, width: 28 }}>No</th><th style={{ ...th, width: 140 }}>Invoice date</th><th style={{ ...th, width: 150 }}>FDN (EFRIS no.)</th><th style={{ ...th, width: 110 }}>GLA ref</th><th style={th}>Credit note remarks</th><th style={{ ...th, width: 130 }}>Invoiced</th><th style={{ ...th, width: 130 }}>Approved value</th><th style={{ ...th, textAlign: "right", width: 110 }}>Refund</th><th style={{ ...th, width: 30 }} /></tr></thead>
              <tbody>
                {t.lines.map((l, i) => (
                  <tr key={i}>
                    <td style={{ ...td, paddingTop: 12, color: "var(--muted)" }}>{i + 1}</td>
                    <td style={td}><Input type="date" value={l.invoiceDate} onChange={(e) => setLine(i, "invoiceDate", e.target.value)} /></td>
                    <td style={td}><Input value={l.fdn} onChange={(e) => setLine(i, "fdn", e.target.value)} placeholder="1252628500771" className="mono" /></td>
                    <td style={td}><Input value={l.glaRef} onChange={(e) => setLine(i, "glaRef", e.target.value)} placeholder="INV000301" className="mono" /></td>
                    <td style={td}><textarea value={l.remarks} onChange={(e) => setLine(i, "remarks", e.target.value)} rows={2} placeholder="e.g. Over invoiced above the approved engineer's invoice value" style={{ ...controlStyle, resize: "vertical", minHeight: 40, fontSize: 13 }} /></td>
                    <td style={td}><Input type="number" min={0} value={l.invoicedAmount || ""} onChange={(e) => setLine(i, "invoicedAmount", e.target.value)} /></td>
                    <td style={td}><Input type="number" min={0} value={l.approvedValue} onChange={(e) => setLine(i, "approvedValue", e.target.value)} /></td>
                    <td style={{ ...td, paddingTop: 12, textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 700, color: l.refund ? "var(--success)" : "var(--muted)" }}>{fmtN(l.refund)}</td>
                    <td style={{ ...td, paddingTop: 9 }}><button type="button" disabled={f.lines.length === 1} onClick={() => setF((s) => ({ ...s, lines: s.lines.filter((_, j) => j !== i) }))} title="Remove" style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--danger)", padding: 2 }}><X size={14} /></button></td>
                  </tr>
                ))}
                <tr>
                  <td style={td} /><td colSpan={4} style={{ ...td, fontWeight: 700, textAlign: "right", paddingTop: 10 }}>TOTALS</td>
                  <td style={{ ...td, fontFamily: "var(--font-mono)", fontWeight: 700, paddingTop: 10 }}>{fmtN(t.invoiced)}</td><td style={{ ...td, fontFamily: "var(--font-mono)", fontWeight: 700, paddingTop: 10 }}>{fmtN(t.approved)}</td>
                  <td style={{ ...td, textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 800, color: "var(--brand)", paddingTop: 10 }}>{cur} {fmtN(t.refund)}</td><td style={td} />
                </tr>
              </tbody>
            </table>
          </div>
          <div style={{ padding: "10px 16px", fontSize: 12.5, background: "var(--surface-2)", borderTop: "1px solid var(--border)" }}>
            <b>Amount in words: </b><span style={{ color: "var(--brand)", fontStyle: "italic", fontWeight: 600 }}>{poAmountWords(t.refund)} {QUOTE_CURRENCY_WORDS[cur] || cur} only</span>
          </div>
        </Card>
        <Field label="Notes (optional)" full><Textarea value={f.notes} onChange={set("notes")} placeholder="e.g. Refund to be offset against the next invoice" /></Field>
      </div>
    </Modal>
  );
}

function CreditNotePreview({ ctx, cn: raw }) {
  const c = normalizeCreditNote(raw);
  const t = creditNoteTotals(c);
  const manage = isHrOrAdmin(ctx);
  const cell = { padding: "7px 8px", borderBottom: "1px solid var(--border)", fontSize: 12.5, verticalAlign: "top" };
  return (
    <Modal wide title={`Credit Note: ${c.cnNo}`} sub={`${c.client} · ${creditNoteStatusLabel(c.status)}`} onClose={() => ctx.setModal(null)}
      footer={<>
        <Btn onClick={() => ctx.setModal(null)}>Close</Btn>
        {manage && c.status === "draft" && <Btn onClick={() => ctx.setModal(() => (cc) => <CreditNoteForm ctx={cc} id={c.id} />)}><Pencil size={14} />Edit</Btn>}
        <Btn onClick={() => excelCreditNote(ctx, raw)}><Download size={14} />Excel</Btn>
        <Btn variant="primary" onClick={() => printCreditNote(ctx, raw)}><Printer size={14} />Download PDF</Btn>
      </>}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12, alignItems: "center" }}>
        <Pill tone={creditNoteStatusTone(c.status)}>{creditNoteStatusLabel(c.status)}</Pill>
        <span style={{ fontSize: 12.5, color: "var(--text-2)" }}>Issue date {fmtDate(c.date)}{c.buyerTin ? ` · Buyer TIN ${c.buyerTin}` : ""}{c.attn ? ` · Attn ${c.attn}` : ""}{c.issuedBy ? ` · issued by ${c.issuedBy.name} ${fmtDate(c.issuedBy.at)}` : ""}</span>
      </div>
      {c.status === "void" && c.voided && <Banner Icon={Ban} tone="warning"><b>Voided</b> by {c.voided.name} on {fmtDate(c.voided.at)}: {c.voided.reason}</Banner>}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 820 }}>
          <thead><tr style={{ background: "var(--surface-2)" }}>{["No", "Invoice date", "EFRIS FDN", "GLA ref", "Reason for credit", "Invoiced", "Approved/ Correct invoice value", "Credit"].map((h, i) => <th key={h} style={{ ...cell, fontSize: 10.5, textTransform: "uppercase", letterSpacing: ".04em", color: "var(--text-2)", textAlign: i >= 5 ? "right" : "left" }}>{h}</th>)}</tr></thead>
          <tbody>
            {t.lines.map((l, i) => (
              <tr key={i}>
                <td style={cell}>{i + 1}</td><td style={cell}>{fmtDate(l.invoiceDate)}</td><td style={{ ...cell, fontFamily: "var(--font-mono)" }}>{l.fdn}</td><td style={{ ...cell, fontFamily: "var(--font-mono)" }}>{l.glaRef}</td><td style={cell}>{l.remarks}</td>
                <td style={{ ...cell, textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmtN(l.invoicedAmount)}</td>
                <td style={{ ...cell, textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmtN(l.approvedValue)}</td><td style={{ ...cell, textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 700 }}>{fmtN(l.refund)}</td>
              </tr>
            ))}
            <tr style={{ background: "var(--surface-2)", fontWeight: 700 }}>
              <td style={cell} /><td colSpan={4} style={{ ...cell, textAlign: "right" }}>TOTALS</td><td style={{ ...cell, textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmtN(t.invoiced)}</td>
              <td style={{ ...cell, textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmtN(t.approved)}</td><td style={{ ...cell, textAlign: "right", fontFamily: "var(--font-mono)", color: "var(--brand)" }}>{c.currency} {fmtN(t.refund)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style={{ marginTop: 12, fontSize: 12.5, fontStyle: "italic", color: "var(--brand)", fontWeight: 600 }}>{poAmountWords(t.refund)} {QUOTE_CURRENCY_WORDS[c.currency] || c.currency} only</div>
      {c.notes && <div style={{ marginTop: 8, fontSize: 12.5, color: "var(--text-2)" }}><b>Notes:</b> {c.notes}</div>}
      <div style={{ marginTop: 8, fontSize: 11.5, color: "var(--muted)" }}>This credit note offsets the EFRIS invoice(s) listed; the original invoices are not altered.</div>
    </Modal>
  );
}

function nextClientId(clients) {
  const nums = (clients || []).map((c) => /^CLI-\d+$/.test(String(c.id)) ? parseInt(String(c.id).slice(4), 10) : NaN).filter((n) => !isNaN(n));
  return "CLI-" + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, "0");
}

// Per-client quotation figures (UGX values only, like the stat cards).
function clientQuoteStats(c, quotations) {
  const mine = (quotations || []).filter((x) => x.clientId === c.id).map((x) => { const n = normalizeQuotation(x); return { ...n, _st: quoteDisplayStatus(n, TODAY), _t: quoteTotals(n) }; });
  const ugxOf = (l) => l.filter((x) => (x.currency || "UGX") === "UGX").reduce((a, x) => a + x._t.grand, 0);
  // Superseded revisions stay in the history but don't count twice.
  const live = mine.filter((x) => !x.supersededBy);
  return { list: mine, n: live.length, open: live.filter((x) => x._st === "sent").length, quoted: ugxOf(live), won: ugxOf(live.filter((x) => x._st === "accepted")), last: live.map((x) => x.date).sort().pop() || "" };
}

function ClientRegister({ ctx }) {
  const { store, setModal } = ctx;
  const all = (store.clients || []).map(normalizeClient).sort((a, b) => a.name.localeCompare(b.name));
  const quotes = store.quotations || [];
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const list = all.filter((c) => {
    if (cat && c.category !== cat) return false;
    if (!q) return true;
    return [c.name, c.tin, c.category, c.contactPerson, c.phone, c.email, c.sites.join(" ")].join(" ").toLowerCase().includes(q.toLowerCase());
  });
  const stats = Object.fromEntries(all.map((c) => [c.id, clientQuoteStats(c, quotes)]));
  const active = all.filter((c) => c.status !== "Inactive").length;
  const withOpen = all.filter((c) => stats[c.id].open > 0).length;
  const quoted = all.reduce((a, c) => a + stats[c.id].quoted, 0);
  const won = all.reduce((a, c) => a + stats[c.id].won, 0);
  const statusTone = (s) => (s === "Inactive" ? "muted" : "success");
  const manage = isHrOrAdmin(ctx) || can(ctx, "quotations");
  const setStatus = async (c, status) => {
    const prev = c.status;
    ctx.setStore((st) => ({ ...st, clients: (st.clients || []).map((x) => (x.id === c.id ? { ...x, status } : x)) }));
    try { await clientsApi.update(c.id, { status }); await ctx.reload(); }
    catch (e) {
      ctx.setStore((st) => ({ ...st, clients: (st.clients || []).map((x) => (x.id === c.id ? { ...x, status: prev } : x)) }));
      alert(`Couldn't update “${c.name}”.\n\n${e && e.message ? e.message : "The server didn't respond. Sign out and back in, then try again."}`);
    }
  };
  const toggleActive = (c) => {
    if (c.status === "Inactive") return setStatus(c, "Active");
    if (window.confirm(`Deactivate “${c.name}”?\n\nThey stay in the register with all their quotations, but can't be selected for new quotations. You can reactivate them any time.`)) setStatus(c, "Inactive");
  };
  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={Handshake} label="Clients" value={all.length} meta={`${active} active`} tone="brand" />
        <StatCard Icon={Send} label="With open quotes" value={withOpen} meta="awaiting the client's reply" tone="accent" />
        <StatCard Icon={FileSignature} label="Quoted value" value={ugxShort(quoted)} meta={`${quotes.length} quotation${quotes.length === 1 ? "" : "s"}`} tone="warning" />
        <StatCard Icon={Check} label="Won value" value={ugxShort(won)} meta="awarded quotations" tone="success" />
      </div>
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Search name, TIN, contact, location…" />
        <Select value={cat} onChange={(e) => setCat(e.target.value)} options={[{ value: "", label: "All categories" }, ...CLIENT_CATEGORIES.map((c) => ({ value: c, label: c }))]} style={{ width: "auto" }} />
        <div style={{ flex: 1 }} />
        {manage && <Btn variant="primary" onClick={() => setModal(() => (cc) => <ClientForm ctx={cc} id={null} />)}><Plus size={16} />Add client</Btn>}
      </Toolbar>
      <Card>
        <DataTable
          columns={[
            { label: "Client", render: (c) => (
              <div><div style={{ fontWeight: 600, color: "var(--text)" }}>{c.name}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{c.category || "—"}{c.tin ? ` · TIN ${c.tin}` : ""}</div></div>
            ) },
            { label: "Contact", render: (c) => (
              <div><div>{c.contactPerson || "—"}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{c.phone || c.email || ""}</div></div>
            ) },
            { label: "Locations", render: (c) => c.sites.length ? <div style={{ maxWidth: 240, fontSize: 12.5 }}>{c.sites.slice(0, 2).join(", ")}{c.sites.length > 2 && <span style={{ color: "var(--muted)" }}> +{c.sites.length - 2} more</span>}</div> : <span style={{ color: "var(--muted)" }}>—</span> },
            { label: "Quotations", render: (c) => { const st = stats[c.id]; return st.n
              ? <div style={{ cursor: "pointer" }} onClick={() => ctx.showClientQuotes(c.id)} title="Show this client's quotations"><div style={{ color: "var(--brand)", fontWeight: 600 }}>{st.n} · UGX {fmtN(st.quoted)}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{st.open ? `${st.open} open · ` : ""}last {fmtDate(st.last)}</div></div>
              : <span style={{ color: "var(--muted)" }}>None yet</span>; } },
            { label: "Status", render: (c) => <Pill tone={statusTone(c.status)}>{c.status}</Pill> },
            { label: "", render: (c) => (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                <Btn size="sm" onClick={() => setModal(() => (cc) => <ClientView ctx={cc} id={c.id} />)} title="View client"><FileText size={13} /></Btn>
                {c.status !== "Inactive" && <Btn size="sm" variant="success" onClick={() => setModal(() => (cc) => <QuotationForm ctx={cc} id={null} clientId={c.id} />)} title="New quotation for this client"><Plus size={13} />Quote</Btn>}
                {manage && (c.status === "Inactive"
                  ? <Btn size="sm" variant="success" onClick={() => toggleActive(c)} title="Reactivate — allow new quotations"><Check size={13} />Activate</Btn>
                  : <Btn size="sm" variant="warning" onClick={() => toggleActive(c)} title="Deactivate — no new quotations"><Ban size={13} />Deactivate</Btn>)}
                {manage && <Btn size="sm" onClick={() => setModal(() => (cc) => <ClientForm ctx={cc} id={c.id} />)} title="Edit"><Pencil size={13} /></Btn>}
                {isHrOrAdmin(ctx) && canDo(ctx, "deleteRecords") && (stats[c.id].n || (store.creditNotes || []).some((x) => x.clientId === c.id)
                  ? <Btn size="sm" disabled title={stats[c.id].n ? "Has quotations — deactivate instead" : "Has credit notes — deactivate instead"}><Trash2 size={13} /></Btn>
                  : <Btn size="sm" onClick={() => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={clientsApi} id={c.id} label={c.name} />)} title="Delete"><Trash2 size={13} /></Btn>)}
              </div>
            ) },
          ]}
          rows={list}
          empty={all.length ? "No clients match your filters." : "No clients yet. Use “Add client” to create the first one — quotations are raised against clients on this register."}
        />
      </Card>
    </>
  );
}

function ClientForm({ ctx, id }) {
  const adding = !id;
  const existing = id ? (ctx.store.clients || []).find((c) => c.id === id) : null;
  const [f, setF] = useState(() => {
    const c = normalizeClient(existing || { id: nextClientId(ctx.store.clients), category: CLIENT_CATEGORIES[0] });
    return { ...c, id: existing ? existing.id : nextClientId(ctx.store.clients), sites: c.sites.join("\n") };
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggle = (k) => () => setF({ ...f, [k]: !f[k] });
  const submit = async () => {
    const name = String(f.name || "").trim();
    if (!name) return alert("Client name is required.");
    if (!String(f.phone || "").trim()) return alert("A primary contact phone number is required.");
    const clash = (ctx.store.clients || []).find((c) => c.id !== (existing && existing.id) && sameClientName(c.name, name));
    if (clash) return alert(`A client named “${clash.name}” is already on the register (${clash.id}).`);
    setBusy(true);
    try {
      const now = new Date().toISOString();
      const payload = { ...normalizeClient({ ...f, name }), id: f.id, updatedAt: now };
      if (adding) await clientsApi.create({ ...payload, createdAt: now }); else { delete payload.id; await clientsApi.update(id, payload); }
      await ctx.reload(); ctx.setModal(null);
    } catch (e) { alert("Couldn't save the client.\n\n" + (e && e.message ? e.message : "")); setBusy(false); }
  };
  const Toggle = ({ on, onClick, label, hint }) => (
    <button type="button" onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)", background: on ? "var(--surface)" : "var(--bg-elevated)", cursor: "pointer" }}>
      <span style={{ width: 34, height: 20, borderRadius: 20, background: on ? "var(--success)" : "var(--border-strong)", position: "relative", flex: "none", transition: "background .15s" }}>
        <span style={{ position: "absolute", top: 2, left: on ? 16 : 2, width: 16, height: 16, borderRadius: "50%", background: "#fff", transition: "left .15s", boxShadow: "0 1px 2px rgba(0,0,0,.25)" }} />
      </span>
      <span style={{ minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{label}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{hint}</div></span>
    </button>
  );
  return (
    <Modal title={adding ? "Add client" : "Edit client"} sub={adding ? "New client record" : f.id} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" disabled={busy} onClick={submit}><Check size={15} />{busy ? "Saving…" : adding ? "Add client" : "Save changes"}</Btn></>}>
      <div style={formGrid}>
        <FieldsetTitle first>Client</FieldsetTitle>
        <Field label="Name" required full hint="As printed after “Quote to:” on quotations"><Input value={f.name} onChange={set("name")} placeholder="e.g. VIVO ENERGY" /></Field>
        <Field label="Category"><Select value={f.category} onChange={set("category")} options={CLIENT_CATEGORIES} /></Field>
        <Field label="TIN"><Input value={f.tin} onChange={set("tin")} placeholder="Tax Identification No." /></Field>
        <Field label="Status" hint="Inactive clients can't be quoted"><Select value={f.status} onChange={set("status")} options={CLIENT_STATUSES} /></Field>
        <Field label="Address"><Input value={f.address} onChange={set("address")} placeholder="Physical / postal address" /></Field>
        <FieldsetTitle>Contact</FieldsetTitle>
        <Field label="Contact person (Attn)"><Input value={f.contactPerson} onChange={set("contactPerson")} placeholder="Printed after “Attn:”" /></Field>
        <Field label="Primary phone" required><Input value={f.phone} onChange={set("phone")} placeholder="e.g. +256 7XX XXX XXX" /></Field>
        <Field label="Secondary phone"><Input value={f.phone2 || ""} onChange={set("phone2")} placeholder="Optional alternate number" /></Field>
        <Field label="Email"><Input value={f.email} onChange={set("email")} /></Field>
        <FieldsetTitle>Locations</FieldsetTitle>
        <Field label="Locations" full hint="One per line — offered when filling in “Location” on this client's quotations"><Textarea value={f.sites} onChange={set("sites")} placeholder={"SUL Mayuge\nShell Ndeeba"} /></Field>
        <FieldsetTitle>Quotation defaults</FieldsetTitle>
        <Field label="Currency" hint="Default for new quotations"><Select value={f.currency} onChange={set("currency")} options={PO_CURRENCIES.map((c) => ({ value: c, label: `${c} — ${QUOTE_CURRENCY_WORDS[c] || c}` }))} /></Field>
        <Field label="Quote validity (days)" hint="Default for new quotations"><Input type="number" min={1} value={f.validityDays} onChange={set("validityDays")} /></Field>
        <Field label="18% VAT" hint="Default for new quotations"><Toggle on={f.vatDefault} onClick={toggle("vatDefault")} label={f.vatDefault ? "Charged (+18%)" : "Not charged"} hint="Added to each quoted item" /></Field>
        <Field label="Notes" full><Textarea value={f.notes} onChange={set("notes")} /></Field>
      </div>
    </Modal>
  );
}

function ClientView({ ctx, id }) {
  const raw = (ctx.store.clients || []).find((x) => x.id === id);
  if (!raw) return null;
  const c = normalizeClient(raw);
  const st = clientQuoteStats(c, ctx.store.quotations);
  const manage = isHrOrAdmin(ctx) || can(ctx, "quotations");
  const row = (label, value) => (
    <div style={{ display: "grid", gridTemplateColumns: "150px 1fr", gap: "6px 14px", fontSize: 13, padding: "5px 0", borderBottom: "1px solid var(--border)" }} className="stack-dl">
      <span style={{ color: "var(--muted)" }}>{label}</span><span style={{ color: "var(--text)", fontWeight: 500 }}>{value || <span style={{ color: "var(--muted)" }}>—</span>}</span>
    </div>
  );
  const history = st.list.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return (
    <Modal title={c.name} sub={`${c.id}${c.category ? " · " + c.category : ""}`} wide onClose={() => ctx.setModal(null)}
      footer={<>
        <Btn onClick={() => ctx.setModal(null)}>Close</Btn>
        {manage && <Btn onClick={() => ctx.setModal(() => (cc) => <ClientForm ctx={cc} id={c.id} />)}><Pencil size={15} />Edit</Btn>}
        {c.status !== "Inactive" && <Btn variant="primary" onClick={() => ctx.setModal(() => (cc) => <QuotationForm ctx={cc} id={null} clientId={c.id} />)}><Plus size={15} />New quotation</Btn>}
      </>}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
        <Pill tone={c.status === "Inactive" ? "muted" : "success"}>{c.status}</Pill>
        <Tag>{c.currency}</Tag>
        {c.vatDefault && <Tag>18% VAT</Tag>}
        <Tag>{c.validityDays}-day validity</Tag>
      </div>
      {row("TIN", c.tin)}
      {row("Category", c.category)}
      {row("Address", c.address)}
      {row("Contact person", c.contactPerson)}
      {row("Primary phone", c.phone)}
      {c.phone2 && row("Secondary phone", c.phone2)}
      {row("Email", c.email)}
      {row("Locations", c.sites.join(", "))}
      {row("Notes", c.notes)}
      <div style={{ marginTop: 14 }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 6 }}>Quotations · {st.n}{st.n ? ` · UGX ${fmtN(st.quoted)} quoted · UGX ${fmtN(st.won)} won` : ""}</div>
        {history.length === 0 && <div style={{ fontSize: 12.5, color: "var(--muted)" }}>No quotations for this client yet.</div>}
        {history.map((x) => (
          <div key={x.id} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 12.5, padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
            <span className="mono" style={{ fontWeight: 600, color: "var(--brand)", cursor: "pointer", minWidth: 92 }} onClick={() => ctx.setModal(() => (cc) => <QuotationPreview ctx={cc} q={x} />)}>{quoteRef(x)}</span>
            <span style={{ color: "var(--text-2)", minWidth: 84 }}>{fmtDate(x.date)}</span>
            <span style={{ flex: 1, color: "var(--text)", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.scope || "—"}</span>
            <span className="mono" style={{ fontWeight: 600 }}>{x.currency} {fmtN(x._t.grand)}</span>
            <Pill tone={quoteStatusTone(x._st)}>{quoteStatusLabel(x._st)}</Pill>
          </div>
        ))}
      </div>
      {(() => {
        const cns = (ctx.store.creditNotes || []).filter((x) => x.clientId === c.id).map(normalizeCreditNote).sort((x, y) => String(y.date).localeCompare(String(x.date)));
        if (!cns.length) return null;
        return (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 6 }}>Credit notes · {cns.length}</div>
            {cns.map((x) => (
              <div key={x.id} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 12.5, padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
                <span className="mono" style={{ fontWeight: 600, color: "var(--brand)", cursor: "pointer", minWidth: 92 }} onClick={() => ctx.setModal(() => (cc) => <CreditNotePreview ctx={cc} cn={x} />)}>{x.cnNo}</span>
                <span style={{ color: "var(--text-2)", minWidth: 84 }}>{fmtDate(x.date)}</span>
                <span style={{ flex: 1, color: "var(--text)", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>FDN {x.lines.map((l) => l.fdn).join(", ")}</span>
                <span className="mono" style={{ fontWeight: 600 }}>{x.currency} {fmtN(creditNoteTotals(x).refund)}</span>
                <Pill tone={creditNoteStatusTone(x.status)}>{creditNoteStatusLabel(x.status)}</Pill>
              </div>
            ))}
          </div>
        );
      })()}
    </Modal>
  );
}

// Searchable unit-of-measure picker for quotation items: type a code or name
// (e.g. "kg", "metre") and pick from the approved list only. A unit saved on
// an older quotation that isn't in the list is kept and shown until changed.
function UnitPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const [rect, setRect] = useState(null);
  const ref = useRef(null);
  const listRef = useRef(null);
  const known = QUOTE_UNIT_LIST.find((u) => u.code === value);
  const needle = q.trim().toLowerCase();
  const matches = needle ? QUOTE_UNIT_LIST.filter((u) => u.code.toLowerCase().includes(needle) || u.name.toLowerCase().includes(needle) || u.group.toLowerCase().includes(needle)) : QUOTE_UNIT_LIST;
  const show = () => { if (ref.current) setRect(ref.current.getBoundingClientRect()); setQ(""); setHi(Math.max(0, matches.findIndex((u) => u.code === value))); setOpen(true); };
  const pick = (u) => { onChange(u.code); setOpen(false); setQ(""); if (ref.current) ref.current.blur(); };
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (ref.current && ref.current.contains(e.target)) return; if (listRef.current && listRef.current.contains(e.target)) return; setOpen(false); };
    // Follow the field when the dialog or table scrolls (and on resize).
    const onScroll = (e) => { if (listRef.current && listRef.current.contains(e.target)) return; if (ref.current) setRect(ref.current.getBoundingClientRect()); };
    document.addEventListener("mousedown", close); window.addEventListener("scroll", onScroll, true); window.addEventListener("resize", onScroll);
    return () => { document.removeEventListener("mousedown", close); window.removeEventListener("scroll", onScroll, true); window.removeEventListener("resize", onScroll); };
  }, [open]);
  // Keep the highlighted option in view by scrolling the list only (never the page).
  useEffect(() => {
    const box = listRef.current; const el = box && box.querySelector(`[data-i="${hi}"]`);
    if (!el) return;
    if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop - 24;
    else if (el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight + 4;
  }, [hi, open]);
  const onKey = (e) => {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) { e.preventDefault(); show(); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(matches.length - 1, h + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); if (matches[hi]) pick(matches[hi]); }
    else if (e.key === "Escape") { if (open) { e.nativeEvent.stopPropagation(); } setOpen(false); setQ(""); }
    else if (e.key === "Tab") { if (needle && matches[hi]) onChange(matches[hi].code); setOpen(false); setQ(""); }
  };
  let lastGroup = "";
  const below = rect ? window.innerHeight - rect.bottom > 260 : true;
  return (
    <div style={{ position: "relative" }}>
      <input ref={ref} value={open ? q : (value || "")} placeholder={open ? (known ? `${known.code} — ${known.name}` : "Search unit…") : ""} title={known ? `${known.code} — ${known.name}` : value}
        onFocus={show} onClick={() => { if (!open) show(); }} onChange={(e) => { setQ(e.target.value); setHi(0); if (!open) setOpen(true); }} onKeyDown={onKey}
        style={{ ...controlStyle, paddingRight: 24, cursor: "pointer" }} aria-label="Unit of measure" autoComplete="off" />
      <ChevronDown size={14} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", color: "var(--muted)", pointerEvents: "none" }} />
      {open && rect && createPortal(
        <div ref={listRef} role="listbox" style={{ position: "fixed", left: rect.left, width: Math.max(230, rect.width), ...(below ? { top: rect.bottom + 4 } : { bottom: window.innerHeight - rect.top + 4 }), maxHeight: 250, overflowY: "auto", background: "var(--bg-elevated)", border: "1px solid var(--border-strong)", borderRadius: 10, boxShadow: "var(--shadow-lg)", zIndex: 300, padding: 4 }}>
          {matches.length === 0 && <div style={{ padding: "10px 12px", fontSize: 12.5, color: "var(--muted)" }}>No unit matches “{q}”.</div>}
          {matches.map((u, k) => {
            const head = u.group !== lastGroup ? (lastGroup = u.group) : null;
            return (
              <React.Fragment key={u.code}>
                {head && <div style={{ padding: "6px 10px 3px", fontSize: 10, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 700 }}>{head}</div>}
                <div data-i={k} role="option" aria-selected={u.code === value} onMouseDown={(e) => { e.preventDefault(); pick(u); }} onMouseEnter={() => setHi(k)}
                  style={{ display: "flex", gap: 10, alignItems: "center", padding: "6px 10px", borderRadius: 7, cursor: "pointer", fontSize: 12.5, background: k === hi ? "var(--accent-dim)" : "transparent" }}>
                  <span className="mono" style={{ fontWeight: 700, minWidth: 38, color: "var(--brand)" }}>{u.code}</span>
                  <span style={{ flex: 1, color: "var(--text)" }}>{u.name}</span>
                  {u.code === value && <Check size={13} style={{ color: "var(--success)" }} />}
                </div>
              </React.Fragment>
            );
          })}
        </div>, document.body)}
    </div>
  );
}

function QuotationForm({ ctx, id, copyOf, reviseOf, clientId: presetClientId }) {
  const { store, setModal, reload } = ctx;
  const list = store.quotations || [];
  const allClients = (store.clients || []).map(normalizeClient);
  const existing = id ? list.find((x) => x.id === id) : null;
  const revisedFrom = reviseOf ? list.find((x) => x.id === reviseOf) : null;
  const source = copyOf ? list.find((x) => x.id === copyOf) : revisedFrom;
  // Next revision number for this quotation's family (display; the server assigns it).
  const nextRev = revisedFrom ? Math.max(0, ...list.filter((x) => (x.revisionOf || x.id) === (revisedFrom.revisionOf || revisedFrom.id)).map((x) => Number(x.revision) || 0)) + 1 : 0;
  const me = ctx.currentEmp ? `${ctx.currentEmp.firstName} ${ctx.currentEmp.lastName}`.trim() : ((ctx.auth && ctx.auth.name) || "");
  const [f, setF] = useState(() => {
    const base = existing ? normalizeQuotation(existing) : normalizeQuotation({
      ...(source ? { ...source, id: undefined, status: "draft", sentAt: null, decidedAt: null, createdAt: undefined, approval: null, rejection: null, initiatedBy: null, submittedAt: null, needsApproval: false, supersededBy: "", revisionReason: "" } : {}),
      // A revision keeps the reference; a duplicate gets the next one.
      ...(revisedFrom
        ? { quoteNo: revisedFrom.quoteNo, previousId: revisedFrom.id, revision: nextRev, revisionOf: revisedFrom.revisionOf || revisedFrom.id }
        : { quoteNo: nextQuoteNumber(list), previousId: "", revision: 0, revisionOf: "" }),
      date: TODAY, preparedBy: me,
    });
    // Link to the client record (older quotations are matched by name).
    const c = presetClientId ? allClients.find((x) => x.id === presetClientId) : clientOfQuote(base, allClients);
    if (!c) return { ...base, clientId: "" };
    const fresh = !existing && !source; // a brand-new quote takes the client's quotation defaults
    return { ...base, clientId: c.id, client: c.name, attn: base.attn || c.contactPerson, sites: base.sites || (c.sites.length === 1 ? c.sites[0] : ""),
      ...(fresh ? { currency: c.currency, vatRate: c.vatDefault ? 18 : 0, validityDays: c.validityDays } : {}) };
  });
  const lockedClient = (!!presetClientId && !existing) || !!f.previousId; // a revision stays with its client
  // Roles other than HR & Admin prepare quotations for HR & Admin approval.
  const approver = isHrOrAdmin(ctx);
  // Revisions and discounted quotations always need an explicit approval step.
  const needsExplicit = !!f.previousId || Number(f.discountValue) > 0;
  const clientOpts = allClients.filter((c) => c.status !== "Inactive" || c.id === f.clientId).sort((a, b) => a.name.localeCompare(b.name));
  const selClient = allClients.find((c) => c.id === f.clientId) || null;
  // Switch client: Attn and Location follow the client unless they were typed in.
  const applyClient = (s, c) => {
    const prev = allClients.find((x) => x.id === s.clientId);
    const attnWasDefault = !s.attn || (prev && s.attn === prev.contactPerson);
    const sitesWasDefault = !s.sites || (prev && prev.sites.includes(s.sites));
    return { ...s, clientId: c ? c.id : "", client: c ? c.name : "",
      attn: attnWasDefault ? (c ? c.contactPerson : "") : s.attn,
      sites: sitesWasDefault ? (c && c.sites.length === 1 ? c.sites[0] : "") : s.sites,
      ...(c && !existing && !source ? { currency: c.currency, vatRate: c.vatDefault ? 18 : 0, validityDays: c.validityDays } : {}) };
  };
  const pickClient = (cid) => setF((s) => applyClient(s, allClients.find((x) => x.id === cid)));
  const [busy, setBusy] = useState(false);
  const [printAfter, setPrintAfter] = useState(true);
  // Typed work is backed up on this device until the quotation is saved.
  const auto = useAutosave(autosaveKey(ctx, "quote", id || (reviseOf ? "rev-" + reviseOf : copyOf ? "copy-" + copyOf : presetClientId ? "new-" + presetClientId : "new")), f);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const setItem = (i, k, v) => setF((s) => ({ ...s, lineItems: s.lineItems.map((it, j) => (j === i ? { ...it, [k]: v } : it)) }));
  const blankItem = () => ({ description: "", unit: QUOTE_DEFAULT_UNIT, qty: 1, rate: 0 });
  const addItem = () => setF((s) => ({ ...s, lineItems: [...s.lineItems, blankItem()] }));
  // A section (narrative heading) groups the items listed under it. A new
  // section comes with its first item ready to fill in.
  const addSection = () => setF((s) => {
    const rows = s.lineItems;
    const onlyBlank = rows.length === 1 && !isQuoteSection(rows[0]) && !String(rows[0].description || "").trim() && !(Number(rows[0].rate) > 0);
    return { ...s, lineItems: onlyBlank ? [{ kind: "section", title: "" }, rows[0]] : [...rows, { kind: "section", title: "" }, blankItem()] };
  });
  // Add an item at the end of section i (before the next section heading).
  const addItemToSection = (i) => setF((s) => {
    const a = [...s.lineItems]; let j = i + 1;
    while (j < a.length && !isQuoteSection(a[j])) j++;
    a.splice(j, 0, blankItem());
    return { ...s, lineItems: a };
  });
  const rmItem = (i) => setF((s) => {
    const a = s.lineItems.filter((_, j) => j !== i);
    return { ...s, lineItems: a.some((x) => !isQuoteSection(x)) ? a : s.lineItems };
  });
  const moveItem = (i, d) => setF((s) => { const a = [...s.lineItems]; const j = i + d; if (j < 0 || j >= a.length) return s; [a[i], a[j]] = [a[j], a[i]]; return { ...s, lineItems: a }; });
  const t = quoteTotals(f);
  const cur = f.currency || "UGX";
  const save = async (status) => {
    if (!f.clientId || !allClients.some((c) => c.id === f.clientId)) return alert("Select the client this quotation is for. New clients are added on the Client register first.");
    if (!String(f.attn || "").trim()) return alert("Enter who the quotation is for at the client (Attn).");
    if (!String(f.quoteNo).trim()) return alert("Enter the quotation reference (Our Ref).");
    if (f.previousId && !String(f.revisionReason || "").trim()) return alert("Say what changed in this revision (e.g. 5% discount agreed with the client).");
    const valid = f.lineItems.filter((it) => isQuoteSection(it) ? String(it.title || "").trim() : String(it.description || "").trim());
    if (!valid.some((it) => !isQuoteSection(it))) return alert("Add at least one item with a description.");
    if (f.lineItems.some((it) => isQuoteSection(it) && !String(it.title || "").trim()) && !window.confirm("A section has no heading and will be left out. Its items stay in the list. Continue?")) return;
    const dup = !f.previousId && !(existing && existing.previousId) && list.find((x) => x.id !== (existing && existing.id) && (x.revisionOf || x.id) !== (existing && (existing.revisionOf || existing.id)) && String(x.quoteNo).trim().toLowerCase() === String(f.quoteNo).trim().toLowerCase());
    if (dup && !window.confirm(`Reference ${f.quoteNo} is already used by another quotation (${dup.client || dup.id}). Save anyway?`)) return;
    setBusy(true);
    try {
      const now = new Date().toISOString();
      const nextStatus = status || f.status;
      const payload = {
        ...f, client: (selClient && selClient.name) || f.client.trim(), attn: String(f.attn).trim(), quoteNo: f.quoteNo.trim(), validityDays: Number(f.validityDays) || 30, vatRate: Number(f.vatRate) || 0,
        discountType: f.discountType === "amount" ? "amount" : "percent", discountValue: Number(f.discountValue) > 0 ? Number(f.discountValue) : 0, revisionReason: String(f.revisionReason || "").trim(),
        lineItems: valid.map((it) => isQuoteSection(it)
          ? { kind: "section", title: String(it.title).trim() }
          : { description: String(it.description).trim(), unit: String(it.unit || "").trim() || QUOTE_DEFAULT_UNIT, qty: Number(it.qty) || 0, rate: Number(it.rate) || 0 }),
        status: nextStatus, sentAt: nextStatus === "sent" ? (f.sentAt || now) : f.sentAt, preparedBy: f.preparedBy || me, updatedAt: now,
      };
      // Approval fields are stamped by the server, never sent from here.
      ["approval", "rejection", "initiatedBy", "submittedAt", "needsApproval", "revision", "revisionOf", "supersededBy"].forEach((k) => { delete payload[k]; });
      if (existing || !f.previousId) delete payload.previousId;
      if (existing && !["draft", "pending_approval"].includes(existing.status)) { alert("This quotation has been approved, so it can't be changed directly. Use Revise — the revision goes to HR & Admin for approval."); setBusy(false); return; }
      const saved = existing ? await quotationsApi.update(existing.id, payload) : await quotationsApi.create({ ...payload, createdAt: now });
      auto.clear();
      await reload();
      if (printAfter) printQuote(ctx, saved || payload);
      setModal(null);
    } catch (e) { alert("Couldn't save the quotation.\n\n" + (e && e.message ? e.message : "") + "\n\nYour typing is kept on this device — reopen the quotation to restore it if this window closes."); setBusy(false); }
  };
  const th = { fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-2)", fontWeight: 600, padding: "8px 6px", textAlign: "left", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" };
  const td = { padding: "5px 6px", borderBottom: "1px solid var(--border)", verticalAlign: "top" };
  const num = { ...td, textAlign: "right", fontFamily: "var(--font-mono)", fontSize: 12.5, whiteSpace: "nowrap", paddingTop: 12 };
  return (
    <Modal wide title={existing ? (existing.previousId ? `Edit revision ${existing.revision}` : "Edit quotation") : revisedFrom ? `Revise quotation ${revisedFrom.quoteNo}` : source ? "Duplicate quotation" : "New quotation"} sub={`${quoteRef(f)}${selClient ? " · " + selClient.name : ""}`} onClose={() => setModal(null)}
      footer={<>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, marginRight: "auto", color: "var(--text-2)" }}><input type="checkbox" checked={printAfter} onChange={(e) => setPrintAfter(e.target.checked)} />Download PDF after saving</label>
        <Btn onClick={() => setModal(null)}>Cancel</Btn>
        {approver && !needsExplicit ? (() => {
          // HR & Admin: their own plain quotations are approved on saving. A
          // quotation Finance prepared keeps its state (approve it from the list/preview).
          const fromFinance = existing && f.needsApproval && ["draft", "pending_approval"].includes(f.status);
          const fresh = !existing || (f.status === "draft" && !fromFinance);
          return <>
            {fresh
              ? <Btn disabled={busy} onClick={() => save("approved")}><Check size={15} />{busy ? "Saving…" : "Save & approve"}</Btn>
              : <Btn disabled={busy} onClick={() => save(f.status)}><Check size={15} />{busy ? "Saving…" : "Save changes"}</Btn>}
            {fresh && <Btn variant="primary" disabled={busy} onClick={() => save("sent")}><Send size={15} />Save as sent</Btn>}
          </>;
        })() : existing && f.status === "pending_approval" ? (
          // Still awaiting approval: changes keep it in the approval queue.
          <Btn variant="primary" disabled={busy} onClick={() => save("pending_approval")}><Check size={15} />{busy ? "Saving…" : "Save changes"}</Btn>
        ) : <>
          {(!existing || f.status === "draft") && <Btn disabled={busy} onClick={() => save("draft")}>Save draft</Btn>}
          <Btn variant="primary" disabled={busy} onClick={() => save("pending_approval")}><Send size={15} />{busy ? "Saving…" : "Submit for approval"}</Btn>
        </>}
      </>}>
      <AutosaveBanner found={auto.found} what="quotation" onRestore={() => { if (auto.found && auto.found.v) setF(auto.found.v); auto.done(); }} onDiscard={() => { auto.clear(); auto.done(); }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {(revisedFrom || (existing && existing.previousId)) && <Banner Icon={RotateCcw}><b>Revision {f.revision} of {f.quoteNo}.</b> The reference stays the same; “Revision {f.revision}” is printed on the quotation. The previous version is marked superseded once this revision is approved.</Banner>}
        {f.status === "draft" && f.rejection && <Banner Icon={AlertTriangle} tone="warning"><b>Returned by {f.rejection.name}{f.rejection.at ? ` on ${fmtDate(f.rejection.at)}` : ""}:</b> {f.rejection.reason || "no reason given"}. Make the changes, then submit it again.</Banner>}
        {!approver && <Banner Icon={ClipboardCheck}>HR &amp; Admin approve quotations before they're issued. Until then it stays a draft — watermarked and unsigned.</Banner>}
        {approver && needsExplicit && <Banner Icon={ClipboardCheck} tone="warning">{f.previousId ? "Revisions" : "Discounted quotations"} need an explicit HR &amp; Admin approval. Submit it, then approve it with <b>Approve</b> on the quotation — until then it stays a draft.</Banner>}
        {approver && !needsExplicit && !(existing && f.needsApproval && ["draft", "pending_approval"].includes(f.status)) && <Banner Icon={ClipboardCheck}>As HR &amp; Admin, quotations you prepare are approved by you when saved — they print signed, without the DRAFT watermark. Revisions and discounted quotations need a separate approval.</Banner>}
        {!approver && f.status === "pending_approval" && <Banner Icon={ClipboardCheck}>This quotation is awaiting HR &amp; Admin approval. You can still change it — it stays in their approval queue.</Banner>}
        <Card style={{ padding: 0 }}>
          <CardHead title="Quotation details" sub="As printed at the top of the quotation" />
          <div style={{ padding: "16px 20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Field label="Client (Quote to)" required hint={lockedClient ? "Quotation raised under this client" : clientOpts.length ? "Clients come from the Client register" : "No clients yet — add one on the Client register"}>
              <Select value={f.clientId} disabled={lockedClient} onChange={(e) => pickClient(e.target.value)}
                options={[{ value: "", label: "— select client —" }, ...clientOpts.map((c) => ({ value: c.id, label: c.status === "Inactive" ? `${c.name} (inactive)` : c.name }))]} />
            </Field>
            <Field label="Attn" required hint="The person at the client this quotation is addressed to"><Input value={f.attn} onChange={set("attn")} placeholder={selClient && selClient.contactPerson ? selClient.contactPerson : "Contact person"} /></Field>
            <Field label="Scope of works (Supplies/Services)" full><Input value={f.scope} onChange={set("scope")} placeholder="e.g. Repairs to Peripheral area Lighting" /></Field>
            <Field label="Location" full hint={selClient && selClient.sites.length ? `${selClient.name} locations: ${selClient.sites.join(", ")}` : undefined}><Input list="gla-quote-sites" value={f.sites} onChange={set("sites")} placeholder="e.g. SUL Mayuge" /><datalist id="gla-quote-sites">{(selClient ? selClient.sites : []).map((x) => <option key={x} value={x} />)}</datalist></Field>
            <Field label="Our Ref" required hint={f.previousId ? `Same reference — printed as ${f.quoteNo} Rev. ${f.revision}` : "Continues the Gla/NNN/YY series"}><Input value={f.quoteNo} disabled={!!f.previousId} onChange={set("quoteNo")} /></Field>
            {f.previousId && <Field label="What changed in this revision?" required full hint="Printed on the quotation"><Input value={f.revisionReason} onChange={set("revisionReason")} placeholder="e.g. 5% discount agreed with client; item 3 quantity revised" /></Field>}
            <Field label="Date"><Input type="date" value={f.date} onChange={set("date")} /></Field>
            <Field label="Quote validity (calendar days)" hint={`Valid until ${fmtDate(quoteValidUntil(f))}`}><Input type="number" min={1} value={f.validityDays} onChange={set("validityDays")} /></Field>
            <Field label="Currency"><Select value={f.currency} onChange={set("currency")} options={PO_CURRENCIES.map((c) => ({ value: c, label: `${c} — ${QUOTE_CURRENCY_WORDS[c] || c}` }))} /></Field>
            <Field label="VAT"><Select value={String(f.vatRate)} onChange={set("vatRate")} options={[{ value: "18", label: "18% VAT added per item" }, { value: "0", label: "No VAT" }]} /></Field>

          </div>
        </Card>
        <Card style={{ padding: 0 }}>
          <CardHead title="Items" sub="Add a section (narrative heading) to group items under it, or list items directly — totals and VAT are worked out for you" right={<div style={{ display: "flex", gap: 8, flex: "none" }}><Btn size="sm" onClick={addSection} style={{ whiteSpace: "nowrap" }}><Plus size={14} />Add section</Btn><Btn size="sm" variant="primary" onClick={addItem} style={{ whiteSpace: "nowrap" }}><Plus size={14} />Add item</Btn></div>} />
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860 }}>
              <thead><tr>
                <th style={{ ...th, width: 34 }}>No</th><th style={th}>Description &amp; specification</th><th style={{ ...th, width: 92 }}>Item</th><th style={{ ...th, width: 78 }}>Qty</th><th style={{ ...th, width: 118 }}>Rate</th>
                <th style={{ ...th, textAlign: "right" }}>Sub total</th><th style={{ ...th, textAlign: "right" }}>{t.rate}% VAT</th><th style={{ ...th, textAlign: "right" }}>Total</th><th style={{ ...th, width: 64 }} />
              </tr></thead>
              <tbody>
                {f.lineItems.map((it, i) => {
                  const l = t.lines[i] || { sub: 0, vat: 0, total: 0 };
                  const mover = (
                    <>
                      <button type="button" onClick={() => moveItem(i, -1)} disabled={i === 0} title="Move up" style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--muted)", padding: 2 }}><ChevronUp size={14} /></button>
                      <button type="button" onClick={() => moveItem(i, 1)} disabled={i === f.lineItems.length - 1} title="Move down" style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--muted)", padding: 2 }}><ChevronDown size={14} /></button>
                      <button type="button" onClick={() => rmItem(i)} title={isQuoteSection(it) ? "Remove section heading (its items stay)" : "Remove item"} style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--danger)", padding: 2 }}><X size={14} /></button>
                    </>
                  );
                  if (isQuoteSection(it)) return (
                    <tr key={i} style={{ background: "var(--accent-dim)" }}>
                      <td style={{ ...td, paddingTop: 12, fontWeight: 800, color: "var(--brand)" }}>{l.label}</td>
                      <td colSpan={4} style={td}>
                        <textarea value={it.title} onChange={(e) => setItem(i, "title", e.target.value)} rows={2} placeholder="Section heading / narrative — e.g. Electrical installation works at Shell Nasuti" style={{ ...controlStyle, resize: "vertical", minHeight: 40, fontSize: 13, fontWeight: 700 }} />
                        <button type="button" onClick={() => addItemToSection(i)} style={{ marginTop: 6, border: "none", background: "transparent", color: "var(--brand)", cursor: "pointer", fontSize: 12, fontWeight: 600, padding: 0, display: "inline-flex", alignItems: "center", gap: 4 }}><Plus size={12} />Add item to this section</button>
                      </td>
                      <td style={{ ...num, color: "var(--text-2)" }} title="Section sub total">{l.count ? fmtN(l.sectionSub) : ""}</td><td style={{ ...num, color: "var(--text-2)" }}>{l.count ? fmtN(l.sectionVat) : ""}</td><td style={{ ...num, fontWeight: 700, color: "var(--brand)" }}>{l.count ? fmtN(l.sectionTotal) : ""}</td>
                      <td style={{ ...td, whiteSpace: "nowrap", paddingTop: 9 }}>{mover}</td>
                    </tr>
                  );
                  return (
                    <tr key={i}>
                      <td style={{ ...td, paddingTop: 12, color: "var(--muted)" }}>{l.no || i + 1}</td>
                      <td style={td}><textarea value={it.description} onChange={(e) => setItem(i, "description", e.target.value)} rows={2} placeholder="e.g. Supply of 2.5 mm sq XLPE/PVC SWA cable" style={{ ...controlStyle, resize: "vertical", minHeight: 40, fontSize: 13 }} /></td>
                      <td style={td}><UnitPicker value={it.unit} onChange={(v) => setItem(i, "unit", v)} /></td>
                      <td style={td}><Input type="number" min={0} value={it.qty} onChange={(e) => setItem(i, "qty", e.target.value)} /></td>
                      <td style={td}><Input type="number" min={0} value={it.rate} onChange={(e) => setItem(i, "rate", e.target.value)} /></td>
                      <td style={num}>{fmtN(l.sub)}</td><td style={num}>{fmtN(l.vat)}</td><td style={{ ...num, fontWeight: 700 }}>{fmtN(l.total)}</td>
                      <td style={{ ...td, whiteSpace: "nowrap", paddingTop: 9 }}>{mover}</td>
                    </tr>
                  );
                })}
                <tr>
                  <td style={td} /><td style={{ ...td, fontWeight: 700, paddingTop: 10 }}>TOTALS</td><td style={td} /><td style={td} /><td style={td} />
                  <td style={{ ...num, fontWeight: 700 }}>{fmtN(t.sub)}</td><td style={{ ...num, fontWeight: 700 }}>{fmtN(t.lineVat)}</td><td style={{ ...num, fontWeight: 800, color: t.discount ? "var(--text)" : "var(--brand)" }}>{t.discount ? "" : `${cur} `}{fmtN(t.lineTotal)}</td><td style={td} />
                </tr>
                <tr>
                  <td style={td} />
                  <td colSpan={4} style={{ ...td, paddingTop: 8 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <span style={{ fontSize: 12.5, color: "var(--text-2)", fontWeight: 600 }}>Discount</span>
                      <Select value={f.discountType} onChange={set("discountType")} style={{ width: 130, padding: "5px 8px" }} options={[{ value: "percent", label: "Percentage %" }, { value: "amount", label: `Amount (${cur})` }]} />
                      <Input type="number" min={0} value={f.discountValue || ""} onChange={set("discountValue")} placeholder="0" style={{ width: 120, padding: "5px 8px" }} />
                      <span style={{ fontSize: 11.5, color: "var(--muted)" }}>off the sub total, before VAT</span>
                    </div>
                  </td>
                  {t.discount ? <><td style={{ ...num, color: "var(--danger)" }}>−{fmtN(t.discount)}</td><td style={{ ...num, color: "var(--danger)" }}>−{fmtN(t.lineVat - t.vat)}</td><td style={{ ...num, color: "var(--danger)" }}>−{fmtN(t.lineTotal - t.grand)}</td></> : <><td style={td} /><td style={td} /><td style={td} /></>}
                  <td style={td} />
                </tr>
                {t.discount > 0 && <tr>
                  <td style={td} /><td style={{ ...td, fontWeight: 700, paddingTop: 10 }}>TOTALS AFTER DISCOUNT</td><td style={td} /><td style={td} /><td style={td} />
                  <td style={{ ...num, fontWeight: 700 }}>{fmtN(t.netSub)}</td><td style={{ ...num, fontWeight: 700 }}>{fmtN(t.vat)}</td><td style={{ ...num, fontWeight: 800, color: "var(--brand)" }}>{cur} {fmtN(t.grand)}</td><td style={td} />
                </tr>}
              </tbody>
            </table>
          </div>
          <div style={{ padding: "10px 16px", fontSize: 12.5, background: "var(--surface-2)", borderTop: "1px solid var(--border)" }}>
            <b>Amount in words: </b><span style={{ color: "var(--brand)", fontStyle: "italic", fontWeight: 600 }}>{poAmountWords(t.grand)} {QUOTE_CURRENCY_WORDS[cur] || cur} only</span>
          </div>
        </Card>
        <Field label="Notes / terms (optional)" full hint="Printed under the items — e.g. payment terms, exclusions, delivery period">
          <Textarea value={f.notes} onChange={set("notes")} placeholder="e.g. Payment: 50% advance, balance on completion. Excludes civil works not listed." />
        </Field>
      </div>
    </Modal>
  );
}

function QuotationPreview({ ctx, q: raw }) {
  const { setModal } = ctx;
  setReportSignatories(ctx.store.settings && ctx.store.settings.signatories);
  const q = normalizeQuotation(raw);
  const t = quoteTotals(q);
  const cur = q.currency || "UGX";
  const disp = quoteDisplayStatus(q, TODAY);
  const sig = SIGNATORIES[0] || {};
  const sigImg = isSigImage(sig.signature) ? sig.signature : signatureFor(sig.name);
  const qSigs = quoteSignatures(q); // Finance-initiated: "Prepared by" + "Approved by"
  const approver = isHrOrAdmin(ctx);
  const setStatus = async (status) => {
    if (["sent", "pending_approval", "approved"].includes(status) && !String(q.attn || "").trim()) {
      alert("Add the Attn (the person at the client this quotation is addressed to) first.");
      setModal(() => (cc) => <QuotationForm ctx={cc} id={q.id} />);
      return;
    }
    const now = new Date().toISOString();
    try {
      await quotationsApi.update(q.id, { status, ...(status === "sent" ? { sentAt: q.sentAt || now } : {}), ...(status === "accepted" || status === "declined" ? { decidedAt: now } : {}), updatedAt: now });
      await ctx.reload(); setModal(null);
    } catch (e) { alert(e.message || "That didn't work."); }
  };
  const decide = async (ok) => { if (await quoteDecide(ctx, q, ok)) setModal(null); };
  const ink = "var(--text)", body = "var(--text-2)", line = "1px solid var(--border)";
  const kv = (k, v, strong) => (
    <div style={{ display: "flex", borderBottom: line }}>
      <div style={{ width: 220, minWidth: 130, flexShrink: 0, textAlign: "right", padding: "6px 10px", fontWeight: 700, fontSize: 12.5, color: ink, background: "var(--surface-2)" }}>{k}</div>
      <div style={{ flex: 1, padding: "6px 10px", fontSize: 12.5, fontStyle: "italic", fontWeight: strong ? 700 : 400, color: body }}>{v || "—"}</div>
    </div>
  );
  const th = { padding: "8px 6px", fontSize: 10.5, letterSpacing: ".04em", textTransform: "uppercase", color: body, borderBottom: "1.5px solid var(--border-strong)", textAlign: "left", whiteSpace: "nowrap", background: "var(--surface-2)" };
  const td = { padding: "8px 6px", fontSize: 12, color: ink, borderBottom: line, verticalAlign: "top" };
  const rt = { textAlign: "right", fontFamily: "var(--font-mono)" };
  const footer = (
    <>
      <Btn onClick={() => setModal(null)}>Close</Btn>
      {approver && q.status === "pending_approval" && <Btn variant="danger" onClick={() => decide(false)}><X size={14} />Return</Btn>}
      {approver && q.status === "pending_approval" && <Btn variant="success" onClick={() => decide(true)}><Check size={14} />Approve</Btn>}
      {(!approver || q.needsApproval) && q.status === "draft" && <Btn variant="primary" onClick={() => setStatus("pending_approval")}><Send size={14} />Submit for approval</Btn>}
      {!approver && q.status === "pending_approval" && <Btn onClick={() => setStatus("draft")} title="Take it back to make changes"><RotateCcw size={14} />Withdraw</Btn>}
      {approver && q.status === "draft" && !q.needsApproval && <Btn variant="success" onClick={() => setStatus("approved")}><Check size={14} />Approve</Btn>}
      {((approver && q.status === "draft" && !q.needsApproval) || q.status === "approved") && <Btn onClick={() => setStatus("sent")}><Send size={14} />Mark as sent</Btn>}
      {quoteCanSetOutcome(q) && <Btn variant="danger" onClick={() => setModal(() => (cc) => <QuoteOutcomeModal ctx={cc} q={q} outcome="declined" />)}><X size={14} />Rejected</Btn>}
      {quoteCanSetOutcome(q) && <Btn variant="success" onClick={() => setModal(() => (cc) => <QuoteOutcomeModal ctx={cc} q={q} outcome="accepted" />)}><Check size={14} />Awarded</Btn>}
      {!q.supersededBy && ["draft", "pending_approval"].includes(q.status) && <Btn onClick={() => setModal(() => (cc) => <QuotationForm ctx={cc} id={q.id} />)}><Pencil size={14} />Edit</Btn>}
      {quoteCanRevise(q, ctx.store.quotations) && <Btn onClick={() => setModal(() => (cc) => <QuotationForm ctx={cc} id={null} reviseOf={q.id} />)}><RotateCcw size={14} />Revise</Btn>}
      <Btn onClick={() => excelQuote(ctx, raw)}><Download size={14} />Excel</Btn>
      <Btn variant="primary" onClick={() => printQuote(ctx, raw)}><Printer size={14} />Download PDF</Btn>
    </>
  );
  return (
    <Modal wide title={q.revision ? `Quotation preview — Revision ${q.revision}` : "Quotation preview"} sub={`${quoteRef(q)}${q.client ? " · " + q.client : ""}`} onClose={() => setModal(null)} footer={footer}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 10, flexWrap: "wrap" }}>
        <div style={{ fontSize: 12, color: "var(--muted)" }}>
          Prepared by {(q.initiatedBy && q.initiatedBy.name) || q.preparedBy || "—"}{q.submittedAt ? ` · submitted ${fmtDate(q.submittedAt)}` : ""}{q.approval ? ` · approved by ${q.approval.name} ${fmtDate(q.approval.at)}` : ""}{q.sentAt ? ` · sent ${fmtDate(q.sentAt)}` : ""}{q.decidedAt ? ` · ${quoteStatusLabel(q.status).toLowerCase()} ${fmtDate(q.decidedAt)}` : ""}
          {q.status === "draft" && q.rejection && <div style={{ color: "var(--danger)", marginTop: 2 }}>Returned by {q.rejection.name}: {q.rejection.reason}</div>}
          {q.status === "accepted" && <div style={{ color: "var(--success)", marginTop: 2 }}>Awarded{q.outcome && q.outcome.name ? ` (recorded by ${q.outcome.name})` : ""} — client order no. <b className="mono">{q.orderNo || "—"}</b></div>}
          {q.status === "declined" && <div style={{ color: "var(--danger)", marginTop: 2 }}>Rejected{q.outcome && q.outcome.name ? ` (recorded by ${q.outcome.name})` : ""}{q.outcomeRemark ? `: ${q.outcomeRemark}` : ""}</div>}
          {q.supersededBy && (() => { const nx = (ctx.store.quotations || []).find((x) => x.id === q.supersededBy); return <div style={{ color: "var(--warning)", marginTop: 2 }}>Superseded by {nx ? quoteRef(nx) : "a later revision"} — this version is kept for the record.</div>; })()}
        </div>
        <Pill tone={quoteStatusTone(disp)}>{quoteStatusLabel(disp)}</Pill>
      </div>
      <div style={{ border: "1px solid var(--border)", borderRadius: 12, padding: "20px 22px", background: "var(--bg-elevated)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderBottom: "2px solid var(--brand)", paddingBottom: 10, marginBottom: 14 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: "var(--brand)" }}>{COMPANY.name}</div>
            <div style={{ fontSize: 11, color: body, lineHeight: 1.5 }}>{(COMPANY.lines || []).map((l, i) => <div key={i}>{l}</div>)}</div>
          </div>
          <div style={{ fontWeight: 800, fontSize: 20, letterSpacing: ".04em", color: ink }}>QUOTATION</div>
        </div>
        <div style={{ border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden", marginBottom: 16 }}>
          {kv("Quote to:", q.client, true)}{kv("Scope of works (Supplies/Services)", q.scope)}{kv("Location:", q.sites)}{kv("Attn:", q.attn)}
          {kv("Our Ref", q.revision ? `${q.quoteNo} — Revision ${q.revision}` : q.quoteNo, true)}{q.revision > 0 && kv("Revision", `Rev. ${q.revision}${q.revisionReason ? ` — ${q.revisionReason}` : ""}`)}{kv("Date", fmtDateLong(q.date))}{kv("Quote validity", `${q.validityDays} calendar days (valid until ${fmtDate(quoteValidUntil(q))})`, true)}{kv("Currency", QUOTE_CURRENCY_WORDS[cur] || cur)}
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700 }}>
            <thead><tr>
              <th style={th}>No</th><th style={th}>Description &amp; Specification</th><th style={th}>Item</th><th style={{ ...th, textAlign: "right" }}>Qty</th><th style={{ ...th, textAlign: "right" }}>Rate</th>
              <th style={{ ...th, textAlign: "right" }}>Sub total</th><th style={{ ...th, textAlign: "right" }}>{t.rate}% VAT</th><th style={{ ...th, textAlign: "right" }}>Sub total</th>
            </tr></thead>
            <tbody>
              {t.lines.map((l, i) => l.section ? (
                <tr key={i} style={{ background: "var(--accent-dim)" }}>
                  <td style={{ ...td, fontWeight: 800, color: "var(--brand)" }}>{l.label}</td>
                  <td colSpan={4} style={{ ...td, fontWeight: 800, whiteSpace: "pre-wrap" }}>{l.title}</td>
                  <td style={{ ...td, ...rt, color: "var(--text-2)" }}>{l.count ? fmtN(l.sectionSub) : ""}</td><td style={{ ...td, ...rt, color: "var(--text-2)" }}>{l.count ? fmtN(l.sectionVat) : ""}</td><td style={{ ...td, ...rt, fontWeight: 700 }}>{l.count ? fmtN(l.sectionTotal) : ""}</td>
                </tr>
              ) : (
                <tr key={i}>
                  <td style={td}>{l.no}</td><td style={{ ...td, whiteSpace: "pre-wrap" }}>{l.description}</td><td style={td}>{l.unit}</td>
                  <td style={{ ...td, ...rt }}>{fmtN(l.qty)}</td><td style={{ ...td, ...rt }}>{fmtN(l.rate)}</td><td style={{ ...td, ...rt }}>{fmtN(l.sub)}</td><td style={{ ...td, ...rt }}>{fmtN(l.vat)}</td><td style={{ ...td, ...rt, fontWeight: 600 }}>{fmtN(l.total)}</td>
                </tr>
              ))}
              <tr>
                <td style={td} /><td style={{ ...td, fontWeight: 800, fontStyle: "italic" }}>TOTALS</td><td style={td} /><td style={td} /><td style={td} />
                <td style={{ ...td, ...rt, fontWeight: 800 }}>{fmtN(t.sub)}</td><td style={{ ...td, ...rt, fontWeight: 800 }}>{fmtN(t.lineVat)}</td><td style={{ ...td, ...rt, fontWeight: 800, color: t.discount ? ink : "var(--brand)" }}>{fmtN(t.lineTotal)}</td>
              </tr>
              {t.discount > 0 && <>
                <tr>
                  <td style={td} /><td colSpan={4} style={{ ...td, fontWeight: 700, fontStyle: "italic", textAlign: "right", color: "var(--danger)" }}>{t.discountLabel}</td>
                  <td style={{ ...td, ...rt, color: "var(--danger)" }}>−{fmtN(t.discount)}</td><td style={{ ...td, ...rt, color: "var(--danger)" }}>−{fmtN(t.lineVat - t.vat)}</td><td style={{ ...td, ...rt, color: "var(--danger)" }}>−{fmtN(t.lineTotal - t.grand)}</td>
                </tr>
                <tr>
                  <td style={td} /><td colSpan={4} style={{ ...td, fontWeight: 800, fontStyle: "italic", textAlign: "right" }}>TOTALS AFTER DISCOUNT</td>
                  <td style={{ ...td, ...rt, fontWeight: 800 }}>{fmtN(t.netSub)}</td><td style={{ ...td, ...rt, fontWeight: 800 }}>{fmtN(t.vat)}</td><td style={{ ...td, ...rt, fontWeight: 800, color: "var(--brand)" }}>{fmtN(t.grand)}</td>
                </tr>
              </>}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 14, padding: "10px 14px", borderRadius: 8, background: "var(--surface-2)", fontSize: 12.5, textAlign: "center" }}>
          <span style={{ color: "var(--danger)", fontWeight: 700, fontStyle: "italic" }}>{poAmountWords(t.grand)}</span> <span style={{ color: "var(--brand)", fontWeight: 700, fontStyle: "italic" }}>{QUOTE_CURRENCY_WORDS[cur] || cur}</span>
        </div>
        {q.notes && String(q.notes).trim() && <div style={{ marginTop: 14, fontSize: 12, color: body, whiteSpace: "pre-wrap" }}><b style={{ color: ink }}>Notes / terms: </b>{String(q.notes).trim()}</div>}
        {qSigs && (
          <div style={{ marginTop: 24, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
            {[
              { heading: "Prepared by", p: qSigs.preparer, label: "Initiated", note: "Initiated electronically" },
              { heading: "Approved by", p: quoteIsDraft(q) ? null : qSigs.approver, label: "Approved", note: "Approved electronically",
                pending: q.status === "pending_approval" ? "Awaiting HR & Admin approval" : "Not yet submitted for approval" },
            ].map((c) => (
              <div key={c.heading}>
                <div style={{ fontWeight: 700, fontStyle: "italic", fontSize: 12.5, color: ink, marginBottom: 6 }}>{c.heading}</div>
                <div style={{ height: 64, display: "flex", alignItems: "flex-end", borderBottom: "1px solid var(--border)", marginBottom: 6 }}>
                  {c.p && c.p.signature ? <img src={c.p.signature} alt={`Signature of ${c.p.name}`} style={{ height: 60 }} />
                    : c.p ? <div><div style={{ fontStyle: "italic", fontWeight: 700, fontSize: 17, color: "var(--brand)" }}>{c.p.name}</div><div style={{ fontSize: 10.5, color: "var(--muted)", fontStyle: "italic" }}>{c.note}</div></div>
                    : <span style={{ fontSize: 12, color: "var(--muted)", fontStyle: "italic" }}>{c.pending}</span>}
                </div>
                {c.p && <>
                  <div style={{ fontSize: 12.5, color: ink, fontWeight: 600 }}>{c.p.name}</div>
                  {c.p.title && <div style={{ fontSize: 11.5, color: "var(--brand)", fontWeight: 600 }}>{c.p.title}</div>}
                  {sigContactLines(c.p).map((l) => <div key={l} style={{ fontSize: 11.5, color: body }}>{l}</div>)}
                  {c.p.at && <div style={{ fontSize: 11, color: "var(--muted)", fontStyle: "italic" }}>{c.label}: {fmtDate(String(c.p.at).slice(0, 10))}</div>}
                </>}
              </div>
            ))}
          </div>
        )}
        {!qSigs && <div style={{ marginTop: 24, display: "flex", alignItems: "flex-end", gap: 18 }}>
          <div>
            <div style={{ fontWeight: 700, fontStyle: "italic", fontSize: 12.5, color: ink, marginBottom: 6 }}>Approved Signatory</div>
            <div style={{ fontSize: 12.5, color: ink, fontWeight: 600 }}>{sig.name || "—"}</div>
            {sig.title && <div style={{ fontSize: 11.5, color: "var(--brand)", fontWeight: 600 }}>{sig.title}</div>}
            {sigContactLines(sig).map((l) => <div key={l} style={{ fontSize: 11.5, color: body }}>{l}</div>)}
          </div>
          {sigImg && !quoteIsDraft(q) && <img src={sigImg} alt={`Signature of ${sig.name}`} style={{ height: 70 }} />}
          {quoteIsDraft(q) && <span style={{ fontSize: 11.5, color: "var(--muted)", fontStyle: "italic" }}>{q.status === "pending_approval" ? "Draft — awaiting HR & Admin approval; signature added once approved" : approver ? "Draft — signature added once you approve it" : "Draft — signature added once HR & Admin approve it"}</span>}
        </div>}
      </div>
    </Modal>
  );
}

// Where a requisition payment is disbursed from (asked when closing it as paid).
const REQ_FUND_SOURCES = ["Petty cash", "Cash at hand", "Bank transfer", "Cheque", "Mobile money", "Client advance", "Other"];

function PurchaseOrders({ ctx }) {
  const { store, setModal } = ctx;
  const pos = (store.purchaseOrders || []).slice().sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  const totalValue = pos.filter((p) => p.status === "issued" && (p.currency || "UGX") === "UGX").reduce((s, p) => s + poTotals(p).grand, 0);
  const approver = isHrOrAdmin(ctx);
  const decide = (p, ok) => poDecide(ctx, p, ok);
  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={ShoppingCart} label="Purchase orders" value={pos.length} meta={`${pos.filter((p) => p.status === "issued").length} issued · ${pos.filter((p) => p.status === "pending_approval").length} awaiting HR & Admin`} tone="brand" />
        <StatCard Icon={Building2} label="Suppliers ordered from" value={new Set(pos.map((p) => p.supplierId)).size} meta="distinct suppliers" tone="accent" />
        <StatCard Icon={Coins} label="UGX order value" value={ugxShort(totalValue)} meta="issued local POs" tone="success" />
      </div>
      <Toolbar>
        <div style={{ flex: 1 }} />
        <Btn variant="primary" onClick={() => setModal(() => (cc) => <PurchaseOrderForm ctx={cc} id={null} />)}><Plus size={16} />New purchase order</Btn>
      </Toolbar>
      <Card>
        <DataTable
          columns={[
            { label: "PO No.", render: (p) => <span className="mono" style={{ fontWeight: 600, color: "var(--brand)", cursor: "pointer" }} onClick={() => setModal(() => (cc) => <PurchaseOrderPreview ctx={cc} po={p} />)} title="Preview purchase order">{p.poNo || p.id}</span> },
            { label: "Supplier", render: (p) => <div><div style={{ fontWeight: 600, color: "var(--text)" }}>{p.supplierName || "—"}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{p.quoteNo ? `Quote ${p.quoteNo}` : "no quote ref"}</div></div> },
            { label: "Date", render: (p) => reqDate(p.date) },
            { label: "Items", render: (p) => (p.lineItems || []).length },
            { label: "Payment", render: (p) => p.paymentMethod ? <div style={{ fontSize: 12 }}><div style={{ fontWeight: 600 }}>{p.paymentMethod}</div><div style={{ color: "var(--muted)" }}>{poPaymentText(p).replace(/^[^·]*·\s*/, "")}</div></div> : <span style={{ color: "var(--muted)" }}>—</span> },
            { label: "Total", render: (p) => <span className="mono">{(p.currency || "UGX")} {fmtN(poTotals(p).grand)}</span> },
            { label: "Status", render: (p) => <div><Pill tone={poStatusTone(p.status)}>{poStatusLabel(p.status)}</Pill>{p.approval && p.status === "issued" && <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 3 }}>by {p.approval.name}</div>}{p.status === "rejected" && p.rejection && p.rejection.reason && <div style={{ fontSize: 11, color: "var(--danger)", marginTop: 3 }} title={p.rejection.reason}>{String(p.rejection.reason).slice(0, 40)}</div>}</div> },
            { label: "", render: (p) => (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                {approver && p.status === "pending_approval" && <>
                  <Btn size="sm" variant="success" onClick={() => decide(p, true)} title="Approve and issue"><Check size={13} />Approve</Btn>
                  <Btn size="sm" variant="danger" onClick={() => decide(p, false)} title="Reject"><X size={13} /></Btn>
                </>}
                <Btn size="sm" onClick={() => setModal(() => (cc) => <PurchaseOrderPreview ctx={cc} po={p} />)} title="Preview"><Eye size={13} /></Btn>
                <Btn size="sm" variant="primary" onClick={() => printPo(ctx, p)} title="Print / download PDF"><Printer size={13} />PO</Btn>
                <Btn size="sm" onClick={() => setModal(() => (cc) => <PurchaseOrderForm ctx={cc} id={p.id} />)} title="Edit"><Pencil size={13} /></Btn>
                {canDo(ctx, "deleteRecords") && <Btn size="sm" onClick={() => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={purchaseOrdersApi} id={p.id} label={p.poNo || p.id} />)} title="Delete"><Trash2 size={13} /></Btn>}
              </div>
            ) },
          ]}
          rows={pos}
          empty={approver ? "No purchase orders yet. Click “New purchase order” to issue one from a supplier's quotation." : "No purchase orders yet. Click “New purchase order” to prepare one — HR & Admin approve it before it's issued."}
        />
      </Card>
    </>
  );
}

function PurchaseOrderForm({ ctx, id }) {
  const { store, setModal, reload } = ctx;
  const suppliers = (store.suppliers || []).filter((s) => s.status !== "Inactive");
  const existing = id ? (store.purchaseOrders || []).find((p) => p.id === id) : null;
  const [f, setF] = useState(() => existing ? normalizePurchaseOrder(existing) : normalizePurchaseOrder({
    poNo: nextPoNumber(store.purchaseOrders, "UGX"),
    date: localYmd(), currency: "UGX", vatMode: "inclusive",
    lineItems: [{ code: "", description: "", qty: 1, unit: "", unitPrice: 0 }],
    issuedBy: ctx.currentEmp ? `${ctx.currentEmp.firstName} ${ctx.currentEmp.lastName}`.trim() : "",
  }));
  const [busy, setBusy] = useState(false);
  const [printAfter, setPrintAfter] = useState(true);
  // Roles other than HR/Admin (e.g. Finance) prepare POs for HR & Admin approval.
  const needsApproval = !isHrOrAdmin(ctx);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const pickSupplier = (sid) => setF((s) => {
    const sup = suppliers.find((x) => x.id === sid) || {};
    return { ...s, supplierId: sid, supplierName: sup.name || "", supplierAddress: sup.address || "", contactPerson: sup.contactPerson || "", supplierTin: sup.tin || "", bankName: sup.bankName || "", bankBranch: sup.bankBranch || "", bankAccount: sup.bankAccount || "", accountName: sup.accountName || sup.name || "", bankAddress: sup.bankAddress || "", iban: sup.iban || "", swiftCode: sup.swiftCode || "" };
  });
  const setCurrency = (e) => { const currency = e.target.value; setF((s) => ({ ...s, currency, vatMode: currency === "UGX" ? (s.vatMode === "none" ? "inclusive" : s.vatMode) : "none", poNo: (!existing && s.poNo === nextPoNumber(store.purchaseOrders, s.currency)) ? nextPoNumber(store.purchaseOrders, currency) : s.poNo })); };
  const setItem = (i, k, v) => setF((s) => ({ ...s, lineItems: s.lineItems.map((it, j) => (j === i ? { ...it, [k]: v } : it)) }));
  const addItem = () => setF((s) => ({ ...s, lineItems: [...s.lineItems, { code: "", description: "", qty: 1, unit: "", unitPrice: 0 }] }));
  const rmItem = (i) => setF((s) => ({ ...s, lineItems: s.lineItems.length > 1 ? s.lineItems.filter((_, j) => j !== i) : s.lineItems }));
  const tot = poTotals(f);
  const cur = f.currency || "UGX";
  // Payment method → option → extra details. Changing the method clears the
  // option and details; changing the option clears details that no longer apply.
  const [showErr, setShowErr] = useState(false);
  const payErr = poPaymentErrors(f);
  const setPayMethod = (v) => setF((s) => ({ ...s, paymentMethod: v, paymentOption: "", momoProvider: "", chequeNo: "", chequeBank: "", chequeBankOther: "" }));
  const setPayOption = (v) => setF((s) => ({ ...s, paymentOption: v,
    momoProvider: poNeedsMomo(v) ? s.momoProvider : "",
    ...(poNeedsCheque(v) ? {} : { chequeNo: "", chequeBank: "", chequeBankOther: "" }) }));
  const errMsg = (k) => (showErr && payErr[k] ? <span style={{ color: "var(--danger)", fontWeight: 600 }}>{payErr[k]}</span> : undefined);
  const errBox = (k) => (showErr && payErr[k] ? { borderColor: "var(--danger)", boxShadow: "0 0 0 1px var(--danger)" } : {});
  const save = async () => {
    if (!f.supplierId) return alert("Select the supplier this order is for.");
    if (Object.keys(payErr).length) { setShowErr(true); return; }
    const valid = f.lineItems.filter((it) => (it.description || "").trim() && (Number(it.qty) || 0) > 0);
    if (!valid.length) return alert("Add at least one line item with a description and quantity.");
    setBusy(true);
    try {
      const me = ctx.currentEmp ? `${ctx.currentEmp.firstName} ${ctx.currentEmp.lastName}`.trim() : ((ctx.auth && ctx.auth.name) || "");
      const now = new Date().toISOString();
      const payload = {
        ...f, lineItems: valid.map((it) => ({ code: (it.code || "").trim(), description: it.description.trim(), qty: Number(it.qty) || 0, unit: (it.unit || "").trim(), unitPrice: Number(it.unitPrice) || 0 })),
        // Any change by a non-approver (re)submits it for HR & Admin approval.
        ...(needsApproval
          ? { status: "pending_approval", approval: null, rejection: null, submittedAt: now }
          : { status: "issued", rejection: null, approval: (existing && existing.status === "issued" && existing.approval) || { by: (ctx.currentEmp && ctx.currentEmp.id) || "", name: me, at: now } }),
      };
      const saved = existing ? await purchaseOrdersApi.update(id, payload) : await purchaseOrdersApi.create(payload);
      await reload();
      if (printAfter) printPo(ctx, saved || payload);
      setModal(null);
    } catch (e) { alert("Couldn't save the purchase order.\n\n" + (e && e.message ? e.message : "")); setBusy(false); }
  };
  const th = { fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-2)", fontWeight: 600, padding: "8px 8px", textAlign: "left", borderBottom: "1px solid var(--border)" };
  const td = { padding: "5px 8px", borderBottom: "1px solid var(--border)", verticalAlign: "top" };
  return (
    <Modal wide title={existing ? "Edit purchase order" : "New purchase order"} sub={f.poNo} onClose={() => setModal(null)}
      footer={<>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, marginRight: "auto", color: "var(--text-2)" }}><input type="checkbox" checked={printAfter} onChange={(e) => setPrintAfter(e.target.checked)} />{needsApproval ? "Download draft PDF after submitting" : "Download PDF after issuing"}</label>
        <Btn onClick={() => setModal(null)}>Cancel</Btn>
        <Btn variant="primary" disabled={busy} onClick={save}><Send size={15} />{busy ? "Saving…" : needsApproval ? (existing ? "Save & resubmit for approval" : "Submit for HR & Admin approval") : existing ? "Save changes" : "Issue purchase order"}</Btn>
      </>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Card style={{ padding: 0 }}>
          <CardHead title="Supplier & order" sub="Issue against the quotation the supplier shared" />
          <div style={{ padding: "16px 20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Field label="Supplier" required><Select value={f.supplierId} onChange={(e) => pickSupplier(e.target.value)} options={[{ value: "", label: "— select supplier —" }, ...suppliers.map((s) => ({ value: s.id, label: s.name }))]} /></Field>
            <Field label="Supplier quote no." hint="The reference on the quotation they shared"><Input value={f.quoteNo} onChange={set("quoteNo")} placeholder="e.g. CO-P-26-01958" /></Field>
            <Field label="Payment method" required hint={errMsg("paymentMethod")}><Select value={f.paymentMethod} onChange={(e) => setPayMethod(e.target.value)} style={errBox("paymentMethod")} options={[{ value: "", label: "— select payment method —" }, ...PO_PAYMENT_METHODS]} /></Field>
            {f.paymentMethod
              ? <Field label="Payment option" required hint={errMsg("paymentOption")}><Select value={f.paymentOption} onChange={(e) => setPayOption(e.target.value)} style={errBox("paymentOption")} options={[{ value: "", label: "— select payment option —" }, ...(PO_PAYMENT_OPTIONS[f.paymentMethod] || [])]} /></Field>
              : <div />}
            {poNeedsMomo(f.paymentOption) && <Field label="Mobile money provider" required hint={errMsg("momoProvider")}><Select value={f.momoProvider} onChange={set("momoProvider")} style={errBox("momoProvider")} options={[{ value: "", label: "— select provider —" }, ...PO_MOMO_PROVIDERS]} /></Field>}
            {poNeedsMomo(f.paymentOption) && <div />}
            {poNeedsCheque(f.paymentOption) && <Field label="Cheque number" required hint={errMsg("chequeNo")}><Input value={f.chequeNo} onChange={set("chequeNo")} style={errBox("chequeNo")} placeholder="e.g. 001234" /></Field>}
            {poNeedsCheque(f.paymentOption) && <Field label="Bank" required hint={errMsg("chequeBank")}><Select value={f.chequeBank} onChange={(e) => { const v = e.target.value; setF((s) => ({ ...s, chequeBank: v, chequeBankOther: v === "Other" ? s.chequeBankOther : "" })); }} style={errBox("chequeBank")} options={[{ value: "", label: "— select bank —" }, ...PO_CHEQUE_BANKS]} /></Field>}
            {poNeedsCheque(f.paymentOption) && f.chequeBank === "Other" && <><div /><Field label="Bank name" required hint={errMsg("chequeBankOther")}><Input value={f.chequeBankOther} onChange={set("chequeBankOther")} style={errBox("chequeBankOther")} placeholder="Name of the bank" /></Field></>}
            <Field label="PO number"><Input value={f.poNo} onChange={set("poNo")} /></Field>
            <Field label="Date"><Input type="date" value={f.date} onChange={set("date")} /></Field>
            <Field label="Currency"><Select value={f.currency} onChange={setCurrency} options={PO_CURRENCIES.map((c) => ({ value: c, label: c }))} /></Field>
            <Field label="VAT treatment"><Select value={f.vatMode} onChange={set("vatMode")} options={PO_VAT_MODES} /></Field>
            {f.supplierId ? <Field label="Delivery / billing address" full><Input value={f.supplierAddress} onChange={set("supplierAddress")} /></Field> : null}
          </div>
        </Card>
        <Card style={{ padding: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", borderBottom: "1px solid var(--border)" }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Items ordered</div>
            <Btn size="sm" variant="primary" onClick={addItem}><Plus size={14} />Add item</Btn>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead><tr><th style={{ ...th, width: 110 }}>Item code</th><th style={th}>Description</th><th style={{ ...th, width: 64, textAlign: "right" }}>Qty</th><th style={{ ...th, width: 84 }}>Unit</th><th style={{ ...th, width: 120, textAlign: "right" }}>Unit price</th><th style={{ ...th, width: 120, textAlign: "right" }}>Amount</th><th style={{ ...th, width: 34 }}></th></tr></thead>
              <tbody>
                {f.lineItems.map((it, i) => (
                  <tr key={i}>
                    <td style={td}><Input value={it.code} onChange={(e) => setItem(i, "code", e.target.value)} placeholder="Code" /></td>
                    <td style={td}><Input value={it.description} onChange={(e) => setItem(i, "description", e.target.value)} placeholder="Description of works / item" /></td>
                    <td style={td}><Input type="number" value={it.qty} onChange={(e) => setItem(i, "qty", e.target.value)} style={{ textAlign: "right" }} /></td>
                    <td style={td}><Input value={it.unit} onChange={(e) => setItem(i, "unit", e.target.value)} placeholder="Pcs" /></td>
                    <td style={td}><Input type="number" value={it.unitPrice} onChange={(e) => setItem(i, "unitPrice", e.target.value)} style={{ textAlign: "right" }} /></td>
                    <td style={{ ...td, textAlign: "right", fontFamily: "var(--font-mono)", paddingTop: 12 }}>{fmtN((Number(it.qty) || 0) * (Number(it.unitPrice) || 0))}</td>
                    <td style={{ ...td, textAlign: "center", paddingTop: 10 }}><button type="button" onClick={() => rmItem(i)} title="Remove" style={{ border: "none", background: "none", color: "var(--muted)", cursor: "pointer" }}><X size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px 20px", gap: 28, background: "var(--surface)", flexWrap: "wrap" }}>
            {f.vatMode !== "none" && <div style={{ fontSize: 12.5, color: "var(--text-2)" }}>Sub-total: <b className="mono" style={{ color: "var(--text)" }}>{cur} {fmtN(tot.subTotal)}</b></div>}
            {f.vatMode !== "none" && <div style={{ fontSize: 12.5, color: "var(--text-2)" }}>VAT ({tot.rate}%): <b className="mono" style={{ color: "var(--text)" }}>{cur} {fmtN(tot.vat)}</b></div>}
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>Grand total: <span className="mono" style={{ color: "var(--brand)" }}>{cur} {fmtN(tot.grand)}</span></div>
          </div>
        </Card>
        <Card style={{ padding: 0 }}>
          <CardHead title="Supplier bank details" sub={cur === "UGX" ? "Where Global Link settles the invoice — prints on the PO" : `International remittance details (${cur}) — prints on the PO`} />
          <div style={{ padding: "16px 20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            {cur === "UGX" ? (<>
              <Field label="Account number"><Input value={f.bankAccount} onChange={set("bankAccount")} /></Field>
              <Field label="Bank"><Input value={f.bankName} onChange={set("bankName")} placeholder="e.g. Stanbic Bank" /></Field>
              <Field label="Branch" full><Input value={f.bankBranch} onChange={set("bankBranch")} placeholder="e.g. Garden City" /></Field>
            </>) : (<>
              <Field label="Account name"><Input value={f.accountName} onChange={set("accountName")} placeholder="Beneficiary / account holder" /></Field>
              <Field label="Bank name"><Input value={f.bankName} onChange={set("bankName")} placeholder="e.g. HSBC Bank Middle East" /></Field>
              <Field label="Bank address" full><Input value={f.bankAddress} onChange={set("bankAddress")} placeholder="e.g. Bur-Dubai Branch, P.O. Box 66, Dubai, UAE" /></Field>
              <Field label="IBAN"><Input value={f.iban} onChange={set("iban")} placeholder="e.g. AE54 0200 0000 2009 0106 101" /></Field>
              <Field label="Account number"><Input value={f.bankAccount} onChange={set("bankAccount")} placeholder="e.g. 020-090106-101" /></Field>
              <Field label="SWIFT / BIC"><Input value={f.swiftCode} onChange={set("swiftCode")} placeholder="e.g. BBMEAEAD" /></Field>
            </>)}
          </div>
        </Card>
        <Field label="Notes / delivery instructions" full><textarea value={f.notes} onChange={set("notes")} rows={2} style={{ ...controlStyle, minHeight: 54, resize: "vertical" }} placeholder="e.g. Delivery within 14 days; original VAT invoice required on delivery." /></Field>
      </div>
    </Modal>
  );
}

// Searchable staff picker: type a name, staff ID, job title or department and
// pick an employee. `taken` maps employee IDs that can't be chosen to a reason.
function StaffPicker({ employees, value, onChange, taken = {} }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const [rect, setRect] = useState(null);
  const ref = useRef(null);
  const listRef = useRef(null);
  const cur = employees.find((e) => e.id === value);
  const needle = q.trim().toLowerCase();
  const matches = (needle ? employees.filter((e) => [fullName(e), e.id, e.jobTitle, e.department, e.phone].join(" ").toLowerCase().includes(needle)) : employees).slice(0, 200);
  const show = () => { if (ref.current) setRect(ref.current.getBoundingClientRect()); setQ(""); setHi(Math.max(0, matches.findIndex((e) => e.id === value))); setOpen(true); };
  const pick = (e) => { if (taken[e.id]) return; onChange(e); setOpen(false); setQ(""); if (ref.current) ref.current.blur(); };
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (ref.current && ref.current.contains(e.target)) return; if (listRef.current && listRef.current.contains(e.target)) return; setOpen(false); };
    const onScroll = (e) => { if (listRef.current && listRef.current.contains(e.target)) return; if (ref.current) setRect(ref.current.getBoundingClientRect()); };
    document.addEventListener("mousedown", close); window.addEventListener("scroll", onScroll, true); window.addEventListener("resize", onScroll);
    return () => { document.removeEventListener("mousedown", close); window.removeEventListener("scroll", onScroll, true); window.removeEventListener("resize", onScroll); };
  }, [open]);
  useEffect(() => {
    const box = listRef.current; const el = box && box.querySelector(`[data-i="${hi}"]`);
    if (!el) return;
    if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop - 4;
    else if (el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight + 4;
  }, [hi, open]);
  const onKey = (e) => {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) { e.preventDefault(); show(); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(matches.length - 1, h + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); if (matches[hi]) pick(matches[hi]); }
    else if (e.key === "Escape") { if (open) e.nativeEvent.stopPropagation(); setOpen(false); setQ(""); }
    else if (e.key === "Tab") { setOpen(false); setQ(""); }
  };
  const below = rect ? window.innerHeight - rect.bottom > 300 : true;
  return (
    <div style={{ position: "relative" }}>
      <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--muted)", pointerEvents: "none" }} />
      <input ref={ref} value={open ? q : (cur ? `${fullName(cur)} · ${cur.id}` : "")} placeholder={open && cur ? `${fullName(cur)} · ${cur.id}` : "Search staff by name, ID, job title…"}
        onFocus={show} onClick={() => { if (!open) show(); }} onChange={(e) => { setQ(e.target.value); setHi(0); if (!open) setOpen(true); }} onKeyDown={onKey}
        style={{ ...controlStyle, paddingLeft: 30, paddingRight: 26, cursor: "pointer" }} aria-label="Staff member" autoComplete="off" />
      <ChevronDown size={14} style={{ position: "absolute", right: 9, top: "50%", transform: "translateY(-50%)", color: "var(--muted)", pointerEvents: "none" }} />
      {open && rect && createPortal(
        <div ref={listRef} role="listbox" style={{ position: "fixed", left: rect.left, width: Math.max(280, rect.width), ...(below ? { top: rect.bottom + 4 } : { bottom: window.innerHeight - rect.top + 4 }), maxHeight: 290, overflowY: "auto", background: "var(--bg-elevated)", border: "1px solid var(--border-strong)", borderRadius: 10, boxShadow: "var(--shadow-lg)", zIndex: 300, padding: 4 }}>
          {matches.length === 0 && <div style={{ padding: "10px 12px", fontSize: 12.5, color: "var(--muted)" }}>No staff match “{q}”.</div>}
          {matches.map((e, k) => {
            const why = taken[e.id];
            return (
              <div key={e.id} data-i={k} role="option" aria-selected={e.id === value} aria-disabled={!!why} onMouseDown={(ev) => { ev.preventDefault(); pick(e); }} onMouseEnter={() => setHi(k)}
                style={{ display: "flex", gap: 10, alignItems: "center", padding: "7px 10px", borderRadius: 7, cursor: why ? "not-allowed" : "pointer", opacity: why ? 0.5 : 1, background: k === hi && !why ? "var(--accent-dim)" : "transparent" }}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{fullName(e)}</div>
                  <div style={{ fontSize: 11.5, color: "var(--muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{[e.jobTitle, e.department].filter(Boolean).join(" · ") || "—"}{why ? ` — ${why}` : ""}</div>
                </span>
                <span className="mono" style={{ fontSize: 11.5, color: "var(--brand)", fontWeight: 700 }}>{e.id}</span>
                {e.id === value && <Check size={13} style={{ color: "var(--success)" }} />}
              </div>
            );
          })}
        </div>, document.body)}
    </div>
  );
}

function SupplierForm({ ctx, id, kind }) {
  const K = SCHED_KINDS[kind || "supplier"];
  const adding = !id;
  const existing = (ctx.store[K.list] || []).find((s) => s.id === id);
  const [f, setF] = useState(existing
    ? { whtDefault: existing.whtDefault !== false, vatDefault: existing.vatDefault !== false, ...existing }
    : { id: nextSupplierId(ctx.store[K.list], K.idPrefix), name: "", tin: "", category: K.tax ? SUPPLIER_CATEGORIES[0] : OPCOST_CATEGORIES[0], contactPerson: "", phone: "", phone2: "", email: "", bankName: "", bankAccount: "", bankBranch: "", accountName: "", bankAddress: "", iban: "", swiftCode: "", address: "", whtDefault: true, vatDefault: true, status: "Active", notes: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggle = (k) => () => setF({ ...f, [k]: !f[k] });
  // Operating Costs beneficiaries can be an existing staff member (details are
  // copied from the employee record and stay editable) or someone else.
  const staffMode = !K.tax;
  const [fromStaff, setFromStaff] = useState(staffMode && (adding || !!(existing && existing.empId)));
  const staffList = staffMode ? (ctx.store.employees || []).filter((e) => !isExited(e) || e.id === f.empId).slice().sort((a, b) => fullName(a).localeCompare(fullName(b))) : [];
  const taken = {};
  if (staffMode) (ctx.store[K.list] || []).forEach((b) => { if (b.empId && b.id !== f.id) taken[b.empId] = `already a beneficiary (${b.id})`; });
  const STAFF_KEYS = ["name", "contactPerson", "phone", "phone2", "email", "address", "bankName", "bankAccount", "bankBranch", "accountName"];
  const pickStaff = (e) => setF((s) => ({ ...s, empId: e.id, name: fullName(e), contactPerson: fullName(e), accountName: fullName(e),
    phone: e.phone || "", phone2: e.phone2 || "", email: e.email || "", address: e.address || "", bankName: e.bankName || "", bankAccount: e.bankAccount || "", bankBranch: e.bankBranch || "" }));
  const chooseMode = (staff) => {
    if (staff === fromStaff) return;
    setFromStaff(staff);
    // Switching away from a picked staff member clears the copied details.
    if (!staff && f.empId) setF((s) => { const n = { ...s, empId: "" }; STAFF_KEYS.forEach((k) => { n[k] = ""; }); return n; });
  };
  const submit = async () => {
    if (!K.canManage(ctx)) return alert(`Your role doesn't allow adding or editing ${K.many}.`);
    if (staffMode && fromStaff && !f.empId) return alert("Choose the staff member, or switch to “Someone else”.");
    if (staffMode && f.empId && taken[f.empId]) return alert(`This staff member is ${taken[f.empId]}.`);
    if (!f.name.trim()) return alert(`${K.One} name is required.`);
    if (!String(f.phone || "").trim()) return alert("A primary contact phone number is required.");
    const payload = K.tax ? { ...f, whtDefault: !!f.whtDefault, vatDefault: !!f.vatDefault } : { ...f, empId: fromStaff ? (f.empId || "") : "", tin: "", whtDefault: false, vatDefault: false };
    if (adding) await K.api.create(payload); else await K.api.update(id, payload);
    await ctx.reload(); ctx.setModal(null);
  };
  const Toggle = ({ on, onClick, label, hint }) => (
    <button type="button" onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)", background: on ? "var(--surface)" : "var(--bg-elevated)", cursor: "pointer" }}>
      <span style={{ width: 34, height: 20, borderRadius: 20, background: on ? "var(--success)" : "var(--border-strong)", position: "relative", flex: "none", transition: "background .15s" }}>
        <span style={{ position: "absolute", top: 2, left: on ? 16 : 2, width: 16, height: 16, borderRadius: "50%", background: "#fff", transition: "left .15s", boxShadow: "0 1px 2px rgba(0,0,0,.25)" }} />
      </span>
      <span style={{ minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{label}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{hint}</div></span>
    </button>
  );
  return (
    <Modal title={adding ? `Add ${K.one}` : `Edit ${K.one}`} sub={adding ? (K.tax ? "New vendor record" : "Receives funds for day-to-day running costs — no tax applied") : f.id} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" onClick={submit}><Check size={15} />{adding ? `Add ${K.one}` : "Save changes"}</Btn></>}>
      <div style={formGrid}>
        <FieldsetTitle first>{K.One}</FieldsetTitle>
        {staffMode && <Field label="Beneficiary is" full>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, padding: 4, borderRadius: 10, border: "1px solid var(--border)", background: "var(--bg-elevated)" }}>
            {[[true, "An existing staff member", Users], [false, "Someone else", UserPlus]].map(([v, label, Ico]) => (
              <button key={label} type="button" onClick={() => chooseMode(v)} aria-pressed={fromStaff === v}
                style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "8px 10px", borderRadius: 7, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600,
                  background: fromStaff === v ? "var(--brand)" : "transparent", color: fromStaff === v ? "#fff" : "var(--text-2)" }}>
                <Ico size={14} />{label}
              </button>
            ))}
          </div>
        </Field>}
        {staffMode && fromStaff && <Field label="Staff member" required full hint="Name, phone, email, address and bank details are copied from the employee record — you can still edit them below.">
          <StaffPicker employees={staffList} value={f.empId || ""} onChange={pickStaff} taken={taken} />
        </Field>}
        <Field label="Name" required full><Input value={f.name} onChange={set("name")} placeholder={K.tax ? "e.g. Nsubuga Technical Supplies Ltd" : "e.g. Head Office petty cash — Abubaker Nsubuga"} /></Field>
        <Field label={K.tax ? "Category" : "Purpose"}><Select value={f.category} onChange={set("category")} options={K.tax ? SUPPLIER_CATEGORIES : OPCOST_CATEGORIES} /></Field>
        {K.tax && <Field label="TIN"><Input value={f.tin} onChange={set("tin")} placeholder="Tax Identification No." /></Field>}
        <Field label="Status"><Select value={f.status} onChange={set("status")} options={SUPPLIER_STATUSES} /></Field>
        <Field label="Address"><Input value={f.address} onChange={set("address")} placeholder="Physical / postal address" /></Field>
        <FieldsetTitle>Contact</FieldsetTitle>
        <Field label="Contact person"><Input value={f.contactPerson} onChange={set("contactPerson")} /></Field>
        <Field label="Primary phone" required><Input value={f.phone} onChange={set("phone")} placeholder="e.g. +256 7XX XXX XXX" /></Field>
        <Field label="Secondary phone"><Input value={f.phone2 || ""} onChange={set("phone2")} placeholder="Optional alternate number" /></Field>
        <Field label="Email"><Input value={f.email} onChange={set("email")} /></Field>
        <FieldsetTitle>Bank details</FieldsetTitle>
        <Field label="Account number"><Input value={f.bankAccount} onChange={set("bankAccount")} /></Field>
        <Field label="Bank"><Input value={f.bankName} onChange={set("bankName")} placeholder="e.g. Stanbic Bank" /></Field>
        <Field label="Branch" full><Input value={f.bankBranch} onChange={set("bankBranch")} placeholder="e.g. Garden City" /></Field>
        {K.tax && <><FieldsetTitle>International remittance <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0, color: "var(--muted)" }}>— for foreign-currency suppliers; optional</span></FieldsetTitle>
        <Field label="Account name"><Input value={f.accountName || ""} onChange={set("accountName")} placeholder="Beneficiary (defaults to supplier name)" /></Field>
        <Field label="SWIFT / BIC"><Input value={f.swiftCode || ""} onChange={set("swiftCode")} placeholder="e.g. BBMEAEAD" /></Field>
        <Field label="IBAN" full><Input value={f.iban || ""} onChange={set("iban")} placeholder="e.g. AE54 0200 0000 2009 0106 101" /></Field>
        <Field label="Bank address" full><Input value={f.bankAddress || ""} onChange={set("bankAddress")} placeholder="e.g. Bur-Dubai Branch, P.O. Box 66, Dubai, UAE" /></Field>
        <FieldsetTitle>Tax defaults</FieldsetTitle>
        <Field label="6% income withholding" hint="Default for new schedule lines"><Toggle on={f.whtDefault} onClick={toggle("whtDefault")} label={f.whtDefault ? "Applies (−6%)" : "Not applied"} hint="Deducted from payment" /></Field>
        <Field label="18% VAT" hint="Default for new schedule lines"><Toggle on={f.vatDefault} onClick={toggle("vatDefault")} label={f.vatDefault ? "Applies (+18%)" : "Not applied"} hint="Added to payment" /></Field></>}
        <Field label="Notes" full><Textarea value={f.notes} onChange={set("notes")} /></Field>
      </div>
    </Modal>
  );
}

function SupplierView({ ctx, id, kind }) {
  const K = SCHED_KINDS[kind || "supplier"];
  const s = (ctx.store[K.list] || []).find((x) => x.id === id);
  if (!s) return null;
  const runs = (ctx.store[K.runs] || []).filter((r) => (r.rows || []).some((row) => row.supplierId === id || row.name === s.name));
  const row = (label, value) => (
    <div style={{ display: "grid", gridTemplateColumns: "150px 1fr", gap: "6px 14px", fontSize: 13, padding: "5px 0", borderBottom: "1px solid var(--border)" }} className="stack-dl">
      <span style={{ color: "var(--muted)" }}>{label}</span><span style={{ color: "var(--text)", fontWeight: 500 }}>{value || <span style={{ color: "var(--muted)" }}>—</span>}</span>
    </div>
  );
  return (
    <Modal title={s.name} sub={`${s.id}${s.category ? " · " + s.category : ""}`} wide onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Close</Btn>{K.canManage(ctx) && <Btn variant="primary" onClick={() => ctx.setModal(() => (cc) => <SupplierForm ctx={cc} id={s.id} kind={K.id} />)}><Pencil size={15} />Edit</Btn>}</>}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <Pill tone={s.status === "Inactive" ? "muted" : "success"}>{s.status || "Active"}</Pill>
        {K.tax && s.whtDefault !== false && <Tag>6% WHT</Tag>}
        {K.tax && s.vatDefault !== false && <Tag>18% VAT</Tag>}
        {!K.tax && <Tag>No tax — operating funds</Tag>}
        {!K.tax && s.empId && <Tag>Staff · {s.empId}</Tag>}
      </div>
      {!K.tax && s.empId && row("Staff member", (() => { const e = ctx.empById(s.empId); return e ? `${fullName(e)} · ${s.empId}${e.jobTitle ? " · " + e.jobTitle : ""}` : s.empId; })())}
      {K.tax && row("TIN", s.tin)}
      {row(K.tax ? "Category" : "Purpose", s.category)}
      {row("Address", s.address)}
      {row("Contact person", s.contactPerson)}
      {row("Primary phone", s.phone)}
      {s.phone2 && row("Secondary phone", s.phone2)}
      {row("Email", s.email)}
      {row("Bank", s.bankName)}
      {row("Account number", s.bankAccount)}
      {row("Branch", s.bankBranch)}
      {row("Notes", s.notes)}
      {runs.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 6 }}>Payment history</div>
          {runs.map((r) => { const rr = (r.rows || []).find((x) => x.supplierId === id || x.name === s.name); return (
            <div key={r.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, padding: "5px 0", borderBottom: "1px solid var(--border)" }}>
              <span style={{ color: "var(--text-2)" }}>{fmtDate(r.scheduleDate)}</span>
              <span className="mono" style={{ fontWeight: 600 }}>{ugx(rr ? rr.net : 0)}</span>
            </div>
          ); })}
        </div>
      )}
    </Modal>
  );
}

// Payroll allowances / deductions for one employee — the payroll overlay only.
// Salary, bank and statutory details are read-only here (edited on the employee record).
function PayrollRowForm({ ctx, id }) {
  const existing = ctx.empById(id);
  const cols = ctx.store.ledgerColumns || [];
  const base = existing || {};
  const [f, setF] = useState({ custom: { ...(base.custom || {}) } });
  const setCustom = (cid) => (ev) => setF((s) => ({ ...s, custom: { ...s.custom, [cid]: ev.target.value } }));
  const previewEmp = { ...base, custom: f.custom };
  const preview = derivePayslip(previewEmp);
  const previewNet = ledgerNet(previewEmp, cols);
  const submit = async () => {
    const custom = {};
    cols.forEach((c) => { const v = f.custom[c.id]; custom[c.id] = c.kind === "text" ? (v || "") : (Number(v) || 0); });
    await employeesApi.update(id, { custom });
    await ctx.reload(); ctx.setModal(null);
  };
  if (!existing) return null;
  return (
    <Modal title="Payroll allowances / deductions" sub={fullName(existing)} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" onClick={submit}><Check size={15} />Save adjustments</Btn></>}>
      <div style={{ fontSize: 12.5, color: "var(--text-2)", marginBottom: 14 }}>
        Gross salary, bank and statutory details are read-only here — they come from the staff record. Edit those on the employee record. This dialog sets only the payroll allowance / deduction columns for this staff member.
      </div>
      <div style={formGrid}>
        {cols.length === 0 && <div style={{ gridColumn: "1 / -1", fontSize: 13, color: "var(--muted)" }}>No allowance or deduction columns yet. Use “Add column” on the ledger to create one.</div>}
        {cols.map((c) => (
          <Field key={c.id} label={c.label + (c.kind === "allowance" ? " (+)" : c.kind === "deduction" ? " (−)" : "")} full>
            {c.kind === "text"
              ? <Input value={f.custom[c.id] || ""} onChange={setCustom(c.id)} />
              : <Input type="number" value={f.custom[c.id] || 0} onChange={setCustom(c.id)} />}
          </Field>
        ))}
        <div style={{ gridColumn: "1 / -1", marginTop: 4, padding: "12px 14px", borderRadius: 10, background: "var(--surface)", border: "1px solid var(--border)", display: "flex", gap: 18, flexWrap: "wrap", fontSize: 13 }}>
          <span>Gross: <b className="mono">{ugx(preview.gross)}</b></span>
          <span>PAYE: <b className="mono">{ugx(preview.paye)}</b></span>
          <span>NSSF 5%: <b className="mono">{ugx(preview.nssfEmp)}</b></span>
          <span>Net pay: <b className="mono" style={{ color: "var(--success)" }}>{ugx(previewNet)}</b></span>
        </div>
      </div>
    </Modal>
  );
}

function PayslipModal({ ctx, id }) {
  const base = ctx.empById(id);
  if (!base) return null;
  const e = withAdvanceDeductions(base, ctx.store.advances, CURRENT_MONTH);
  const p = derivePayslip(e);
  const Row = ({ label, amount, deduct, total }) => (
    <div style={{ display: "flex", justifyContent: "space-between", padding: total ? "13px 16px" : "10px 16px", borderBottom: "1px solid var(--border)", fontSize: 13.5, background: total ? "var(--ink)" : "transparent", fontWeight: total ? 700 : 400 }}>
      <span style={{ color: total ? "rgba(255,255,255,.85)" : "var(--text-2)" }}>{label}</span>
      <span className="mono" style={{ color: total ? "#34d399" : deduct ? "var(--danger)" : "var(--text)", fontSize: total ? 15 : 13.5 }}>{amount}</span>
    </div>
  );
  return (
    <Modal title="Payslip" sub={`${fullName(e)} — September 2026`} onClose={() => ctx.setModal(null)}
      footer={<Btn variant="primary" onClick={() => window.print()}><Printer size={15} />Print</Btn>}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16, color: "var(--text)" }}>Global Link Associates Ltd</div>
          <div style={{ color: "var(--muted)", fontSize: 12 }}>Plot 100, Gaba Road, Kampala · Payslip Sept 2026</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontWeight: 700, color: "var(--text)" }}>{fullName(e)}</div>
          <div style={{ color: "var(--muted)", fontSize: 12 }}>{e.id} · {e.jobTitle}</div>
        </div>
      </div>
      <div style={{ border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
        <Row label="Basic gross salary" amount={ugx(p.gross)} />
        <Row label={payeApplies(e) ? "PAYE (URA)" : "PAYE (URA) — not deducted"} amount={"− " + ugx(p.paye)} deduct />
        <Row label={nssfApplies(e) ? "NSSF employee (5%)" : "NSSF employee — not deducted"} amount={"− " + ugx(p.nssfEmp)} deduct />
        {(e._advanceRepay || 0) > 0 && <Row label="Salary advance repayment" amount={"− " + ugx(e._advanceRepay)} deduct />}
        {(p.advance - (e._advanceRepay || 0)) > 0 && <Row label="Other deductions" amount={"− " + ugx(p.advance - (e._advanceRepay || 0))} deduct />}
        <Row label="Net pay" amount={ugx(p.net)} total />
      </div>
      <div style={{ marginTop: 14, border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "10px 16px", background: "var(--surface)", fontWeight: 600, fontSize: 13, color: "var(--text)" }}>Employer contributions</div>
        <Row label={nssfApplies(e) ? "NSSF employer (10%)" : "NSSF employer — not applicable"} amount={ugx(p.nssfEr)} />
        <Row label="Total cost to company" amount={ugx(p.costToCompany)} />
      </div>
      <dl style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: "6px 14px", marginTop: 16, fontSize: 12 }}>
        <dt style={{ color: "var(--text-2)" }}>TIN</dt><dd style={{ margin: 0, color: "var(--text)" }}>{e.tin || "—"}</dd>
        <dt style={{ color: "var(--text-2)" }}>NSSF no.</dt><dd style={{ margin: 0, color: "var(--text)" }}>{e.nssfNumber || "—"}</dd>
        <dt style={{ color: "var(--text-2)" }}>Bank</dt><dd style={{ margin: 0, color: "var(--text)" }}>{e.bankName} · {e.bankAccount}</dd>
      </dl>
    </Modal>
  );
}

/* ============================== Appraisals ============================== */
function Appraisals({ ctx }) {
  const { store, empById, setModal } = ctx;
  const list = [...store.appraisals].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  if (!list.length) {
    return <Card pad><div style={{ padding: "40px 20px", textAlign: "center", color: "var(--muted)" }}><Star size={30} style={{ opacity: 0.5, marginBottom: 8 }} /><div>No appraisals recorded. Use “New appraisal” to add one.</div></div></Card>;
  }
  const ratingPill = (ov) => ov >= 4.5 ? ["success", "Excellent"] : ov >= 3.5 ? ["info", "Strong"] : ov >= 2.5 ? ["warning", "Fair"] : ["danger", "Needs support"];
  return (
    <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))" }}>
      {list.map((a) => {
        const e = empById(a.empId);
        const ov = appraisalOverall(a);
        const [tone, text] = ratingPill(ov);
        return (
          <Card key={a.id}>
            <CardHead title={<EmpCell emp={e} />} right={<Tag>{a.period}</Tag>} />
            <div style={{ padding: "18px 20px" }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 12 }}>
                <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 26, color: "var(--text)" }}>{ov.toFixed(1)}</div>
                <div style={{ color: "var(--muted)", fontSize: 12 }}>/ 5 overall</div>
                <div style={{ marginLeft: "auto" }}><Pill tone={tone}>{text}</Pill></div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                {APPRAISAL_METRICS.map(([k, lab]) => (
                  <div key={k} style={{ display: "grid", gridTemplateColumns: "1fr auto", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 12.5, color: "var(--text-2)" }}>{lab}</span>
                    <Rating value={Number(a[k]) || 0} />
                  </div>
                ))}
              </div>
              {a.comments && <div style={{ marginTop: 12, fontSize: 12.5, color: "var(--text-2)", borderTop: "1px solid var(--border)", paddingTop: 10 }}>“{a.comments}”</div>}
              <div style={{ marginTop: 12, display: "flex", gap: 6, alignItems: "center" }}>
                <span style={{ fontSize: 11.5, color: "var(--muted)", marginRight: "auto" }}>Reviewer: {a.reviewer || "—"}</span>
                {canDo(ctx, "deleteRecords") && <Btn size="sm" variant="danger" onClick={() => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={appraisalsApi} id={a.id} label={a.id} />)}><Trash2 size={13} />Delete</Btn>}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function AppraisalForm({ ctx }) {
  const emps = ctx.store.employees;
  const [f, setF] = useState({ empId: emps[0]?.id || "", period: "", reviewer: "", comments: "", technical: 3, safety: 3, teamwork: 3, punctuality: 3, delivery: 3 });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const submit = async () => {
    if (!f.empId || !f.period) return alert("Employee and period are required.");
    const rec = { ...f, date: TODAY };
    APPRAISAL_METRICS.forEach(([k]) => (rec[k] = Number(f[k]) || 3));
    await appraisalsApi.create(rec);
    await ctx.reload();
    ctx.setModal(null);
  };
  return (
    <Modal wide title="New appraisal" sub="Competency review (1–5 scale)" onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" onClick={submit}><Check size={15} />Save appraisal</Btn></>}>
      <div style={formGrid}>
        <Field label="Employee" required><Select value={f.empId} onChange={set("empId")} options={emps.map((e) => ({ value: e.id, label: fullName(e) }))} /></Field>
        <Field label="Review period" required><Input value={f.period} onChange={set("period")} placeholder="e.g. H2 2026" /></Field>
        <Field label="Reviewer" full><Input value={f.reviewer} onChange={set("reviewer")} /></Field>
        {APPRAISAL_METRICS.map(([k, lab]) => (
          <Field key={k} label={lab}><Select value={f[k]} onChange={set(k)} options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: `${n} / 5` }))} /></Field>
        ))}
        <Field label="Comments" full><Textarea value={f.comments} onChange={set("comments")} /></Field>
      </div>
    </Modal>
  );
}

/* ========================= Electronic Staff File ======================== */
const na = (v) => (v == null || v === "" ? "N/A" : v);
const fmtDateLong = (s) => {
  if (!s) return "N/A";
  const d = new Date(s + "T00:00:00");
  return isNaN(d) ? s : d.toLocaleDateString("en-US", { month: "long", day: "2-digit", year: "numeric" }).replace(",", "");
};

function SFSection({ title, Icon, children, right }) {
  return (
    <Card style={{ overflow: "hidden" }}>
      <div style={{ padding: "15px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
        {Icon && <Icon size={18} style={{ color: "var(--brand)" }} />}
        <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>{title}</h3>
        <div style={{ flex: 1 }} />
        {right}
      </div>
      <div>{children}</div>
    </Card>
  );
}
function SFKV({ rows, cols = 2 }) {
  const mobile = useIsMobile();
  const n = mobile ? 1 : cols;
  const lastRowStart = rows.length - ((rows.length % n) || n);
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, fontSize: 13.5 }}>
      {rows.map(([k, v], i) => {
        const col = i % n;
        return (
          <div key={i} style={{
            display: "flex", gap: 14, padding: "10px 16px", alignItems: "baseline",
            borderBottom: i >= lastRowStart ? "none" : "1px solid var(--border)",
            borderRight: !mobile && col < n - 1 ? "1px solid var(--border)" : "none",
          }}>
            <div style={{ width: 150, minWidth: 120, fontWeight: 600, color: "var(--text)" }}>{k}</div>
            <div style={{ flex: 1, minWidth: 0, color: "var(--text-2)", wordBreak: "break-word" }}>{v == null || v === "" ? "N/A" : v}</div>
          </div>
        );
      })}
    </div>
  );
}
function SFEmpty({ Icon, title, sub }) {
  return (
    <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--muted)" }}>
      <Icon size={30} style={{ opacity: 0.5, marginBottom: 10 }} />
      <div style={{ color: "var(--text-2)", fontWeight: 600 }}>{title}</div>
      {sub && <div style={{ fontSize: 12.5, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}
function TypeBadge({ children }) {
  return <span style={{ padding: "4px 12px", borderRadius: 20, background: "var(--success)", color: "#ffffff", fontSize: 11, fontWeight: 700, letterSpacing: ".04em", textTransform: "uppercase" }}>{children}</span>;
}
const qualStatusTone = { "Pending Approval": "warning", Approved: "success", Rejected: "danger" };

function StaffFile({ ctx, id, onBack, backLabel = "Employees" }) {
  const e = ctx.empById(id);
  // List data carries attachment names only; fetch the full record for the bytes.
  const [fullQuals, setFullQuals] = useState(null);
  const [docErr, setDocErr] = useState("");
  const needsDocs = !!(e && (e.academicQualifications || []).some((q) => isDocValue(q.document) && !q.document.dataUrl));
  const docSig = e ? (e.academicQualifications || []).map((q) => (isDocValue(q.document) ? q.document.name + q.document.size : "")).join("|") : "";
  useEffect(() => {
    let alive = true;
    setFullQuals(null); setDocErr("");
    if (!needsDocs) return;
    (async () => {
      try { const full = await employeesApi.get(id); if (alive && full) setFullQuals(full.academicQualifications || []); }
      catch { if (alive) setDocErr("Couldn't load the attached documents. Check your connection and try again."); }
    })();
    return () => { alive = false; };
  }, [id, needsDocs, docSig]);
  if (!e) return <Card pad><div style={{ padding: 24, color: "var(--muted)" }}>Staff member not found.</div></Card>;
  const back = onBack || (() => ctx.setView("employees"));
  const ps = derivePayslip(e);
  const openEdit = () => ctx.setModal(() => (cc) => <EmployeeForm ctx={cc} id={e.id} />);
  const docFor = (q, i) => {
    const d = q && q.document;
    if (!isDocValue(d)) return null;
    if (d.dataUrl) return d;
    const same = (x) => isDocValue(x) && x.name === d.name && (Number(x.size) || 0) === (Number(d.size) || 0);
    const docs = (fullQuals || []).map((x) => x && x.document);
    const f = same(docs[i]) ? docs[i] : docs.find(same);
    return f && f.dataUrl ? f : { ...d, pending: !docErr };
  };

  const exportPdf = () => {
    const or = e.origin || {}, re = e.residence || {}, co = e.contact || {}, tm = e.terms || {};
    downloadDocumentPdf({
      filename: `GLA-Staff-File-${e.id}.pdf`,
      eyebrow: "Personnel",
      title: "Electronic Staff File",
      subtitle: `${fullName(e)} · ${e.id}${e.position || e.jobTitle ? " · " + (e.position || e.jobTitle) : ""}`,
      meta: [`File No: ${na(e.fileNumber)}`],
      sections: [
        { heading: "Bio Data Information", type: "kv", rows: [
          ["Email", na(e.email)], ["Gender", na(e.gender)],
          ["Date of Birth", fmtDateLong(e.dob)], ["Year Joined", fmtDateLong(e.employmentDate)], ["Nationality", na(e.nationality)],
          ["NIN", na(e.nationalId)], ["TIN", na(e.tin)], ["Marital Status", na(e.maritalStatus)], ["Religion", na(e.religion)], ["Disability", na(e.disability)],
          ["Region of Origin", na(or.region)], ["District of Origin", na(or.district)], ["County of Origin", na(or.county)], ["Village of Origin", na(or.village)],
          ["Residence District", na(re.district)], ["Residence County", na(re.county)], ["Residence Sub County", na(re.subCounty)], ["Residence Parish", na(re.parish)], ["Residence Village", na(re.village)],
        ] },
        { heading: "Contact Information", type: "kv", rows: [
          ["Postal Address", na(co.postalAddress)], ["Telephone", na(co.telephone)], ["Mobile", na(co.mobile)],
          ...(co.email && co.email !== e.email ? [["Alt. Email", na(co.email)]] : []), ["District", na(co.district)],
        ] },
        { heading: "Bank Details", type: "table", head: ["Bank", "Account Name", "Account Number", "Branch"],
          body: (e.bankDetails || []).map((r) => [na(r.bankName), na(r.accountName), na(r.accountNumber), na(r.branch)]), empty: "No bank details on record" },
        { heading: "Employment History", type: "table", head: ["Position", "Employer", "Start", "End"],
          body: (e.employmentHistory || []).map((r) => [na(r.position), na(r.employer), fmtDateLong(r.startDate), fmtDateLong(r.endDate)]), empty: "No employment history on record" },
        { heading: "Academic Qualifications", type: "table", head: ["Qualification", "Institution", "Award Date", "Highest", "Status"],
          body: (e.academicQualifications || []).map((r) => [na(r.title), na(r.institution), fmtDateLong(r.awardDate), r.highest || "No", na(r.status)]), empty: "No academic records on record" },
        { heading: "Terms of Employment", type: "kv", rows: [
          ["Terms of Employment", na(tm.terms)], ["Start Date", fmtDateLong(tm.startDate)], ["End Date", fmtDateLong(tm.endDate)],
          ...((seesPay(ctx) || (ctx.currentEmp && ctx.currentEmp.id === e.id)) ? [["Entry Salary", na(tm.entrySalary)]] : []), ["Appointment Authority", na(tm.appointmentAuthority)], ["Source of Payment", na(tm.sourceOfPayment)],
          ["Employer Type (PAYE)", e.employerType === "secondary" ? "Secondary employer — 40% flat" : "Primary employer — progressive PAYE"],
        ] },
        ...(isExited(e) ? [{ heading: "Exit", type: "kv", rows: [
          ["Type of exit", na(e.exitType)], ["Notice given", fmtDateLong(e.noticeDate)], ["Last working day", fmtDateLong(e.exitDate)],
          ["Length of service", serviceLabel(e.employmentDate, e.exitDate)], ["Reason", na(e.exitReason)], ["Final dues & handover", na(e.exitNotes)], ["Recorded by", na(e.terminatedBy)],
        ] }] : []),
        { heading: "Professional Specialization", type: "table", head: ["Specialization", "Institution", "Year"],
          body: (e.professionalSpecialization || []).map((r) => [na(r.area), na(r.institution), na(r.year)]), empty: "No specialization on record" },
        { heading: "Professional Membership", type: "table", head: ["Organization", "Membership Number", "Date Joined", "Status"],
          body: (e.professionalMembership || []).map((r) => [na(r.organization), na(r.membershipNumber), fmtDateLong(r.dateJoined), na(r.status)]), empty: "No membership on record" },
        { heading: "Children / Dependants", type: "table", head: ["Name", "Relationship", "Date of Birth", "Gender"],
          body: (e.children || []).map((r) => [na(r.name), na(r.relationship), fmtDateLong(r.dob), na(r.gender)]), empty: "No dependants on record" },
        { heading: "Next of Kin", type: "table", head: ["Surname", "Other Names", "Relationship", "Contact", "Address"],
          body: (e.nextOfKin || []).map((r) => [na(r.surname), na(r.otherNames), na(r.relationship), na(r.contact), na(r.address)]), empty: "No next of kin on record" },
      ],
    });
  };

  return (
    <div className="sf-print" style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 1040 }}>
      {/* breadcrumb + actions */}
      <div className="no-print" style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ fontSize: 13, color: "var(--text-2)" }}>
          <span style={{ color: "var(--brand)", cursor: "pointer", fontWeight: 600 }} onClick={back}>{backLabel}</span>
          <span style={{ margin: "0 6px" }}>/</span>Staff File
        </div>
        <div style={{ flex: 1 }} />
        <Btn onClick={back}><ChevronLeft size={16} />Back</Btn>
        <Btn onClick={exportPdf}><FileText size={15} />Download PDF</Btn>
        <Btn onClick={() => window.print()}><Printer size={15} />Print</Btn>
        {isExited(e) && <Btn onClick={() => downloadServiceCertificatePdf(e)}><Award size={15} />Certificate of service</Btn>}
        {canDo(ctx, "editEmployees") && !isExited(e) && !(ctx.currentEmp && ctx.currentEmp.id === e.id) && <Btn variant="danger" onClick={() => ctx.setModal(() => (cc) => <TerminateEmployee ctx={cc} id={e.id} />)}><UserX size={15} />Terminate</Btn>}
        {canDo(ctx, "editEmployees") && isExited(e) && <Btn onClick={() => ctx.setModal(() => (cc) => <ReinstateEmployee ctx={cc} id={e.id} />)}><RotateCcw size={15} />Reinstate</Btn>}
        {canDo(ctx, "editEmployees") && <Btn variant="primary" onClick={openEdit}><Pencil size={15} />Update Staff File</Btn>}
      </div>
      {isExited(e) && <div className="no-print"><ExitBanner ctx={ctx} e={e} /></div>}

      {/* print-only letterhead */}
      <div className="print-only sf-letterhead">
        <div className="sf-lh-name">GLOBAL LINK ASSOCIATES LTD</div>
        <div className="sf-lh-sub">Human Resource Department · Electronic Staff File</div>
        <div className="sf-lh-contact">www.glassociates.co.ug · Kampala, Uganda</div>
        <div className="sf-lh-meta">Printed {fmtDateLong(TODAY)} · File No. {na(e.fileNumber)}</div>
      </div>

      {/* header banner */}
      <Card style={{ background: "var(--surface)", padding: "22px 24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
          <Avatar emp={e} size={56} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 22, color: "var(--text)" }}>{fullName(e).toUpperCase()}</div>
            <div style={{ color: "var(--text-2)", marginTop: 6, fontSize: 13 }}>{na(e.position || e.jobTitle)} · File No. {na(e.fileNumber)}</div>
          </div>
        </div>
      </Card>

      {/* Bio Data */}
      <SFSection title="Bio Data Information" Icon={IdCard}>
        <SFKV rows={[
          ["Email", na(e.email)],
          ["Gender", na(e.gender)],
          ["Date of Birth", fmtDateLong(e.dob)],
          ["Year Joined", fmtDateLong(e.employmentDate)],
          ["Nationality", na(e.nationality)],
          ["NIN", na(e.nationalId)],
          ["TIN", na(e.tin)],
          ["Marital Status", na(e.maritalStatus)],
          ["Religion", na(e.religion)],
          ["Disability", na(e.disability)],
          ["Region of Origin", na(e.origin.region)],
          ["District of Origin", na(e.origin.district)],
          ["County of Origin", na(e.origin.county)],
          ["Village of Origin", na(e.origin.village)],
          ["Residence District", na(e.residence.district)],
          ["Residence County", na(e.residence.county)],
          ["Residence Sub County", na(e.residence.subCounty)],
          ["Residence Parish", na(e.residence.parish)],
          ["Residence Village", na(e.residence.village)],
        ]} />
      </SFSection>

      {/* Contact */}
      <SFSection title="Contact Information" Icon={Contact}>
        <SFKV rows={[
          ["Postal Address", na(e.contact.postalAddress)],
          ["Telephone", na(e.contact.telephone)],
          ["Mobile", na(e.contact.mobile)],
          ...(e.contact.email && e.contact.email !== e.email ? [["Alt. Email", na(e.contact.email)]] : []),
          ["District", na(e.contact.district)],
        ]} />
      </SFSection>

      {/* Bank Details */}
      <SFSection title="Bank Details" Icon={Landmark}>
        {e.bankDetails.length ? (
          <DataTable
            columns={[
              { label: "Bank", render: (r) => na(r.bankName) },
              { label: "Account Name", render: (r) => na(r.accountName) },
              { label: "Account Number", render: (r) => na(r.accountNumber) },
              { label: "Branch", render: (r) => na(r.branch) },
            ]}
            rows={e.bankDetails}
          />
        ) : <SFEmpty Icon={Landmark} title="No bank details found" sub="Bank account information will be displayed here once records are added." />}
      </SFSection>

      {/* Employment History */}
      <SFSection title="Employment History" Icon={Briefcase}>
        {e.employmentHistory.length ? (
          <DataTable
            columns={[
              { label: "Position", render: (r) => na(r.position) },
              { label: "Employer", render: (r) => na(r.employer) },
              { label: "Start", render: (r) => fmtDateLong(r.startDate) },
              { label: "End", render: (r) => fmtDateLong(r.endDate) },
            ]}
            rows={e.employmentHistory}
          />
        ) : <SFEmpty Icon={History} title="No employment history found" sub="Employment history will be displayed here once records are added." />}
      </SFSection>

      {/* Academic Qualifications */}
      <SFSection title="Academic Qualifications" Icon={GraduationCap}>
        {e.academicQualifications.length ? (
          <div style={{ padding: "18px 20px" }}>
            {e.academicQualifications.map((q, i, arr) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "22px 1fr", gap: 12 }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{ width: 12, height: 12, borderRadius: "50%", background: "var(--success)", marginTop: 8, flex: "none" }} />
                  {i < arr.length - 1 && <div style={{ flex: 1, width: 2, background: "var(--border)" }} />}
                </div>
                <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: "14px 16px", marginBottom: 14, background: "var(--surface)" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ fontWeight: 700, color: "var(--text)", flex: 1 }}>{q.title}</div>
                    {q.type && <TypeBadge>{q.type}</TypeBadge>}
                  </div>
                  <div style={{ marginTop: 10, fontSize: 13, color: "var(--text-2)", display: "flex", flexDirection: "column", gap: 5 }}>
                    <div><b style={{ color: "var(--text)" }}>Institution:</b> {na(q.institution)}</div>
                    <div><b style={{ color: "var(--text)" }}>Award Date:</b> {fmtDateLong(q.awardDate)}</div>
                    {q.highest !== "" && q.highest != null && <div><b style={{ color: "var(--text)" }}>Highest Qualification:</b> {q.highest || "No"}</div>}
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}><b style={{ color: "var(--text)" }}>Document:</b> {(() => {
                      const d = docFor(q, i);
                      if (!d) return <span style={{ color: "var(--muted)" }}>No document attached</span>;
                      if (!d.dataUrl) return <span style={{ color: "var(--muted)" }}>{d.pending ? "Loading…" : docErr}</span>;
                      return (<>
                        <Btn size="sm" onClick={() => openStoredDoc(d)}><FileText size={13} />View Document</Btn>
                        <a href={d.dataUrl} download={d.name} title={`Download ${d.name}`} style={{ color: "var(--brand)", display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12.5, textDecoration: "none" }}><Download size={13} />Download</a>
                        <span style={{ fontSize: 11.5, color: "var(--muted)" }}>{d.name} · {docSizeLabel(d.size)}</span>
                      </>);
                    })()}</div>
                  </div>
                  {q.status && <div style={{ marginTop: 10 }}><Pill tone={qualStatusTone[q.status] || "muted"}>{q.status}</Pill></div>}
                </div>
              </div>
            ))}
          </div>
        ) : <SFEmpty Icon={GraduationCap} title="No academic qualifications found" sub="Academic records will be displayed here once added." />}
      </SFSection>

      {/* Terms of Employment */}
      <SFSection title="Terms of Employment" Icon={FileCheck}>
        <SFKV rows={[
          ["Terms of Employment", na(e.terms.terms)],
          ["Start Date", fmtDateLong(e.terms.startDate)],
          ["End Date", fmtDateLong(e.terms.endDate)],
          ...((seesPay(ctx) || (ctx.currentEmp && ctx.currentEmp.id === e.id)) ? [["Entry Salary", na(e.terms.entrySalary)]] : []),
          ["Appointment Authority", na(e.terms.appointmentAuthority)],
          ["Source of Payment", na(e.terms.sourceOfPayment)],
          ["Employer Type (PAYE)", e.employerType === "secondary" ? "Secondary employer — 40% flat" : "Primary employer — progressive PAYE"],
        ]} />
      </SFSection>

      {/* Professional Specialization */}
      <SFSection title="Professional Specialization" Icon={Award}>
        {e.professionalSpecialization.length ? (
          <DataTable
            columns={[
              { label: "Specialization", render: (r) => na(r.area) },
              { label: "Institution", render: (r) => na(r.institution) },
              { label: "Year", render: (r) => na(r.year) },
            ]}
            rows={e.professionalSpecialization}
          />
        ) : <SFEmpty Icon={Award} title="No professional specialization found" sub="Professional specialization will be displayed here once records are added." />}
      </SFSection>

      {/* Professional Membership */}
      <SFSection title="Professional Membership" Icon={ShieldCheck}>
        {e.professionalMembership.length ? (
          <DataTable
            columns={[
              { label: "Organization", render: (r) => na(r.organization) },
              { label: "Membership Number", render: (r) => na(r.membershipNumber) },
              { label: "Date Joined", render: (r) => fmtDateLong(r.dateJoined) },
              { label: "Status", render: (r) => na(r.status) },
            ]}
            rows={e.professionalMembership}
          />
        ) : <SFEmpty Icon={ShieldCheck} title="No professional membership found" sub="Membership records will be displayed here once added." />}
      </SFSection>

      {/* Children / Dependants */}
      <SFSection title="Children / Dependants" Icon={Baby}>
        {e.children.length ? (
          <DataTable
            columns={[
              { label: "Name", render: (r) => na(r.name) },
              { label: "Relationship", render: (r) => na(r.relationship) },
              { label: "Date of Birth", render: (r) => fmtDateLong(r.dob) },
              { label: "Gender", render: (r) => na(r.gender) },
            ]}
            rows={e.children}
          />
        ) : <SFEmpty Icon={Baby} title="No dependants found" sub="Children and dependants will be displayed here once added." />}
      </SFSection>

      {/* Next of Kin */}
      <SFSection title="Next of Kin" Icon={HeartHandshake}>
        {e.nextOfKin.length ? (
          <DataTable
            columns={[
              { label: "Surname", render: (r) => na(r.surname) },
              { label: "Other Names", render: (r) => na(r.otherNames) },
              { label: "Relationship", render: (r) => na(r.relationship) },
              { label: "Contact", render: (r) => na(r.contact) },
              { label: "Address", render: (r) => na(r.address) },
            ]}
            rows={e.nextOfKin}
          />
        ) : <SFEmpty Icon={HeartHandshake} title="No next of kin found" sub="Next of kin will be displayed here once added." />}
      </SFSection>
    </div>
  );
}

/* ============================== Repeater ================================ */
// Staff-file attachments (certificates, transcripts): read into a data: URL and
// kept on the row as { name, size, type, dataUrl }. Viewing/downloading uses
// openStoredDoc. List views carry metadata only (stored: true); the server puts
// the bytes back on save, so an untouched attachment is never lost.
// Attachments open in the browser only when they are a PDF or a photo; any
// other type is downloaded instead, so a file can never run inside the app.
const INLINE_VIEW_TYPES = new Set(["application/pdf", "image/png", "image/jpeg", "image/jpg", "image/gif", "image/webp", "image/bmp"]);
const safeViewType = (mime) => (INLINE_VIEW_TYPES.has(String(mime || "").toLowerCase()) ? mime : "application/octet-stream");
const MAX_STAFF_DOC_MB = 5;
const isDocValue = (d) => !!(d && typeof d === "object" && d.name);
const docSizeLabel = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round((n || 0) / 1024))} KB`);
function openStoredDoc(d) {
  if (!d || !d.dataUrl) return false;
  try {
    const [meta, b64] = String(d.dataUrl).split(",");
    const mime = (meta.match(/data:([^;]+)/) || [])[1] || d.type || "application/octet-stream";
    const bin = atob(b64); const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    if (safeViewType(mime) !== mime) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([u8], { type: "application/octet-stream" })); a.download = d.name || "document"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); return true; }
    const url = URL.createObjectURL(new Blob([u8], { type: mime }));
    // No "noopener" here: with it window.open always returns null, so a blocked
    // pop-up couldn't be told apart. The opener link is cut straight after.
    const w = window.open(url, "_blank");
    if (w) { try { w.opener = null; } catch { /* ignore */ } }
    else { const a = document.createElement("a"); a.href = url; a.download = d.name || "document"; document.body.appendChild(a); a.click(); a.remove(); }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch { return false; }
  return true;
}
function RepeaterFile({ value, onChange }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async (ev) => {
    const file = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    if (!file) return;
    if (file.size > MAX_STAFF_DOC_MB * 1024 * 1024) return alert(`"${file.name}" is ${(file.size / 1048576).toFixed(1)} MB — documents must be ${MAX_STAFF_DOC_MB} MB or less.`);
    setBusy(true);
    try {
      const dataUrl = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error); fr.readAsDataURL(file); });
      onChange({ name: file.name, size: file.size, type: file.type || "", dataUrl });
    } catch { alert(`Couldn't read "${file.name}". Please try again.`); }
    finally { setBusy(false); }
  };
  const has = isDocValue(value);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 34, flexWrap: "wrap" }}>
      <input ref={ref} type="file" accept="application/pdf,image/*,.doc,.docx" onChange={pick} style={{ display: "none" }} />
      {has ? (
        <>
          <FileText size={14} style={{ color: "var(--muted)", flex: "none" }} />
          <span style={{ fontSize: 12.5, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 220 }} title={value.name}>{value.name}</span>
          <span style={{ fontSize: 11, color: "var(--muted)" }}>{docSizeLabel(value.size)}</span>
          {value.dataUrl && <Btn size="sm" onClick={() => openStoredDoc(value)}>View</Btn>}
          <Btn size="sm" onClick={() => ref.current && ref.current.click()} disabled={busy}>Replace</Btn>
          <Btn size="sm" variant="danger" onClick={() => onChange("")}><X size={12} /></Btn>
        </>
      ) : (
        <Btn size="sm" onClick={() => ref.current && ref.current.click()} disabled={busy}><Paperclip size={13} />{busy ? "Reading…" : "Attach file"}</Btn>
      )}
      {!has && <span style={{ fontSize: 11, color: "var(--muted)" }}>PDF or image · up to {MAX_STAFF_DOC_MB} MB</span>}
    </div>
  );
}

function Repeater({ label, Icon, value, onChange, fields }) {
  const rows = value || [];
  const update = (i, key, val) => onChange(rows.map((r, ri) => (ri === i ? { ...r, [key]: val } : r)));
  const add = () => onChange([...rows, Object.fromEntries(fields.map((f) => [f.key, ""]))]);
  const remove = (i) => onChange(rows.filter((_, ri) => ri !== i));
  return (
    <div style={{ gridColumn: "1 / -1" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "8px 0 10px", paddingTop: 8, borderTop: "1px dashed var(--border)" }}>
        {Icon && <Icon size={14} style={{ color: "var(--muted)" }} />}
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--muted)" }}>{label}</span>
        <div style={{ flex: 1 }} />
        <Btn size="sm" onClick={add}><Plus size={13} />Add</Btn>
      </div>
      {rows.length === 0 && <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>None added.</div>}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {rows.map((r, i) => (
          <div key={i} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12, background: "var(--surface)" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
              {fields.map((f) => (
                <div key={f.key} style={{ display: "flex", flexDirection: "column", gap: 5, gridColumn: f.width ? `span ${f.width}` : "auto" }}>
                  <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-2)" }}>{f.label}</label>
                  {f.type === "file"
                    ? <RepeaterFile value={r[f.key]} onChange={(v) => update(i, f.key, v)} />
                    : f.type === "select"
                    ? <Select value={r[f.key] ?? ""} onChange={(e) => update(i, f.key, e.target.value)} options={[""].concat(f.options)} style={{ padding: "7px 9px", fontSize: 12.5 }} />
                    : <Input type={f.type || "text"} value={r[f.key] ?? ""} onChange={(e) => update(i, f.key, e.target.value)} style={{ padding: "7px 9px", fontSize: 12.5 }} />}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
              <Btn size="sm" variant="danger" onClick={() => remove(i)}><Trash2 size={12} />Remove</Btn>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================== Stock Management ============================ */
const stockStatusTone = { Healthy: "success", OK: "info", Low: "warning", "Out of stock": "danger" };
// Format days-of-cover (∞ when there's no recent usage).
const fmtCover = (d) => (d === Infinity || d == null ? "—" : d >= 999 ? "999+ d" : Math.round(d) + " d");

/* ------------------------------- stock reports -----------------------------
   Branded PDF (via downloadReportPdf) + CSV for each stock view. All values use
   the moving weighted-average cost (itemValuation), matching the module. */
const REPORT_DATE = () => fmtDate(TODAY);

function stockValuationReport(items, movements) {
  const sorted = [...items].sort((a, b) => (a.category + a.name).localeCompare(b.category + b.name));
  const byCat = {};
  let grand = 0;
  const body = sorted.map((it, i) => {
    const v = itemValuation(it, movements);
    grand += v.value; byCat[it.category] = (byCat[it.category] || 0) + v.value;
    return [i + 1, it.category, it.code, it.name, `${fmtN(v.qty)} ${it.unit}`, fmtN(Math.round(v.avgCost)), fmtN(v.value)];
  });
  body.push(["", "", "", "GRAND TOTAL", "", "", fmtN(grand)]);
  const meta = Object.entries(byCat).sort().map(([c, v]) => `${c}: UGX ${fmtN(v)}`);
  meta.unshift(`Valuation basis: moving weighted-average cost · ${items.length} items · as at ${REPORT_DATE()}`);
  downloadReportPdf({
    filename: "GLA-Stock-Valuation-Report.pdf", eyebrow: "Inventory", signatories: SIGNATORIES,
    title: "Stock Valuation Report", subtitle: `Total stock value: UGX ${fmtN(grand)}`,
    meta, head: ["#", "Category", "Code", "Item", "Qty on hand", "Avg cost", "Value (UGX)"],
    body, orientation: "landscape",
  });
}
function stockValuationCsv(items, movements) {
  const sorted = [...items].sort((a, b) => (a.category + a.name).localeCompare(b.category + b.name));
  const lines = ['"Stock Valuation Report"', `"Valuation basis: moving weighted-average cost as at ${REPORT_DATE()}"`, "",
    ["No", "Category", "Code", "Item", "Unit", "Qty on hand", "Avg cost (UGX)", "Value (UGX)"].join(",")];
  let grand = 0;
  sorted.forEach((it, i) => { const v = itemValuation(it, movements); grand += v.value; lines.push([i + 1, it.category, it.code, it.name, it.unit, v.qty, Math.round(v.avgCost), v.value].map((x) => `"${x ?? ""}"`).join(",")); });
  lines.push(["", "", "", "GRAND TOTAL", "", "", "", grand].map((x) => `"${x}"`).join(","));
  lines.push(...signatoryCsvLines());
  downloadFile("gla-stock-valuation.csv", lines.join("\n"));
}

function reorderReport(items, movements) {
  const low = items.filter((i) => itemBalance(i, movements) <= (Number(i.reorderLevel) || 0))
    .sort((a, b) => itemBalance(a, movements) - itemBalance(b, movements));
  let est = 0;
  const body = low.map((it, i) => {
    const bal = itemBalance(it, movements); const sug = suggestedOrderQty(it, movements);
    const v = itemValuation(it, movements); const orderVal = Math.round(sug * v.avgCost); est += orderVal;
    return [i + 1, it.code, it.name, `${fmtN(bal)} ${it.unit}`, fmtN(it.reorderLevel), fmtN(Math.max(0, it.reorderLevel - bal)), fmtN(sug), fmtN(orderVal)];
  });
  body.push(["", "", "ESTIMATED REPLENISHMENT", "", "", "", "", fmtN(est)]);
  downloadReportPdf({
    filename: "GLA-Reorder-Report.pdf", eyebrow: "Inventory", signatories: SIGNATORIES,
    title: "Reorder / Low-Stock Report", subtitle: `${low.length} item(s) at or below reorder level`,
    meta: [`As at ${REPORT_DATE()} · target replenishment brings stock to 2× the reorder level`],
    head: ["#", "Code", "Item", "Balance", "Reorder level", "Shortfall", "Suggested order", "Est. value (UGX)"],
    body, orientation: "landscape",
  });
}
function reorderCsv(items, movements) {
  const low = items.filter((i) => itemBalance(i, movements) <= (Number(i.reorderLevel) || 0)).sort((a, b) => itemBalance(a, movements) - itemBalance(b, movements));
  const lines = ['"Reorder / Low-Stock Report"', `"As at ${REPORT_DATE()}"`, "",
    ["No", "Code", "Item", "Unit", "Balance", "Reorder level", "Shortfall", "Suggested order", "Est. value (UGX)"].join(",")];
  let est = 0;
  low.forEach((it, i) => { const bal = itemBalance(it, movements); const sug = suggestedOrderQty(it, movements); const v = itemValuation(it, movements); const ov = Math.round(sug * v.avgCost); est += ov; lines.push([i + 1, it.code, it.name, it.unit, bal, it.reorderLevel, Math.max(0, it.reorderLevel - bal), sug, ov].map((x) => `"${x ?? ""}"`).join(",")); });
  lines.push(["", "", "ESTIMATED REPLENISHMENT", "", "", "", "", "", est].map((x) => `"${x}"`).join(","));
  lines.push(...signatoryCsvLines());
  downloadFile("gla-reorder-report.csv", lines.join("\n"));
}

function movementReport(rows, items, label) {
  const itemById = (id) => items.find((i) => i.id === id) || {};
  let inVal = 0, outVal = 0;
  const body = rows.map((m) => {
    const it = itemById(m.itemId); const val = (Number(m.qty) || 0) * (Number(m.unitCost) || 0);
    const d = movementDelta(m);
    if (d >= 0) inVal += Math.abs(val); else outVal += Math.abs(val);
    return [fmtDate(m.date), m.reference || "—", it.name || "—", MOVEMENT_LABELS[m.type] || m.type,
      `${d >= 0 ? "+" : "−"}${fmtN(Math.abs(m.qty))} ${it.unit || ""}`, fmtN(m.unitCost), fmtN(Math.abs(val)),
      m.type === "IN" ? (m.party || "—") : (m.issuedTo || m.party || "—"), m.approvedBy || "—"];
  });
  downloadReportPdf({
    filename: "GLA-Stock-Movement-Report.pdf", eyebrow: "Inventory", signatories: SIGNATORIES,
    title: "Stock Movement Report", subtitle: label,
    meta: [`${rows.length} movement(s) · Receipts: UGX ${fmtN(inVal)} · Issues/adjustments: UGX ${fmtN(outVal)} · generated ${REPORT_DATE()}`],
    head: ["Date", "Reference", "Item", "Type", "Qty", "Unit cost", "Value (UGX)", "Supplier / Issued to", "Approved by"],
    body, orientation: "landscape",
  });
}
function movementCsv(rows, items, label) {
  const itemById = (id) => items.find((i) => i.id === id) || {};
  const lines = [`"Stock Movement Report"`, `"${label}"`, "",
    ["Date", "Reference", "Item", "Code", "Type", "Qty", "Unit", "Unit cost", "Value", "Supplier / Issued to", "Approved by", "Notes"].join(",")];
  rows.forEach((m) => { const it = itemById(m.itemId); const d = movementDelta(m); lines.push([fmtDate(m.date), m.reference || "", it.name || "", it.code || "", MOVEMENT_LABELS[m.type] || m.type, `${d >= 0 ? "+" : "-"}${Math.abs(m.qty)}`, it.unit || "", m.unitCost, Math.abs((Number(m.qty) || 0) * (Number(m.unitCost) || 0)), m.type === "IN" ? (m.party || "") : (m.issuedTo || m.party || ""), m.approvedBy || "", m.reason || m.notes || ""].map((x) => `"${x ?? ""}"`).join(",")); });
  lines.push(...signatoryCsvLines());
  downloadFile("gla-stock-movements.csv", lines.join("\n"));
}

function stockCardReport(item, movements) {
  const ms = sortedMovements(movements.filter((m) => m.itemId === item.id));
  let bal = Number(item.openingStock) || 0;
  const body = [["", "Opening balance", "", "", "", fmtN(bal), ""]];
  ms.forEach((m) => {
    const d = movementDelta(m); bal += d;
    body.push([fmtDate(m.date), m.reference || "—", MOVEMENT_LABELS[m.type] || m.type,
      d > 0 ? "+" + fmtN(Math.abs(m.qty)) : "", d < 0 ? "−" + fmtN(Math.abs(m.qty)) : "",
      fmtN(bal), fmtN(m.unitCost)]);
  });
  const v = itemValuation(item, movements);
  body.push(["", "CLOSING BALANCE", "", "", "", `${fmtN(v.qty)} ${item.unit}`, ""]);
  downloadReportPdf({
    filename: `GLA-Stock-Card-${item.code}.pdf`, eyebrow: "Inventory · Bin Card", signatories: SIGNATORIES,
    title: "Stock Card", subtitle: `${item.name} · ${item.code}`,
    meta: [`Category: ${item.category} · Unit: ${item.unit} · Reorder level: ${fmtN(item.reorderLevel)} ${item.unit}`,
      `Balance on hand: ${fmtN(v.qty)} ${item.unit} · Avg cost: UGX ${fmtN(Math.round(v.avgCost))} · Value: UGX ${fmtN(v.value)} · as at ${REPORT_DATE()}`],
    head: ["Date", "Reference", "Type", "In", "Out", "Balance", "Unit cost"],
    body, orientation: "landscape",
  });
}

function monthEndReport(rows, monthKey, closed) {
  let val = 0;
  const body = rows.map(({ it, opening, inQty, outQty, closing }) => {
    const v = closing * (Number(it.unitCost) || 0); val += v;
    return [it.code, it.name, fmtN(opening), "+" + fmtN(inQty), "−" + fmtN(outQty), fmtN(closing), it.unit, fmtN(v)];
  });
  const tot = rows.reduce((a, r) => ({ o: a.o + r.opening, i: a.i + r.inQty, u: a.u + r.outQty, c: a.c + r.closing }), { o: 0, i: 0, u: 0, c: 0 });
  body.push(["", "TOTALS", fmtN(tot.o), "+" + fmtN(tot.i), "−" + fmtN(tot.u), fmtN(tot.c), "", fmtN(val)]);
  downloadReportPdf({
    filename: `GLA-Stock-MonthEnd-${monthKey}.pdf`, eyebrow: "Inventory", signatories: SIGNATORIES,
    title: "Month-End Stock Balance Report", subtitle: `${monthLabel(monthKey)} · ${closed ? "Closed" : "Open (draft)"}`,
    meta: [`Closing = Opening + In − Out (stock-take adjustments folded into In/Out) · closing value UGX ${fmtN(val)}`],
    head: ["Code", "Item", "Opening", "In", "Out", "Closing", "Unit", "Value (UGX)"],
    body, orientation: "landscape",
  });
}
function monthEndCsv(rows, monthKey) {
  const lines = [`"Month-End Stock Balance Report"`, `"${monthLabel(monthKey)}"`, "",
    ["Code", "Item", "Opening", "In", "Out", "Closing", "Unit", "Value (UGX)"].join(",")];
  let val = 0;
  rows.forEach(({ it, opening, inQty, outQty, closing }) => { const v = closing * (Number(it.unitCost) || 0); val += v; lines.push([it.code, it.name, opening, inQty, outQty, closing, it.unit, v].map((x) => `"${x ?? ""}"`).join(",")); });
  const tot = rows.reduce((a, r) => ({ o: a.o + r.opening, i: a.i + r.inQty, u: a.u + r.outQty, c: a.c + r.closing }), { o: 0, i: 0, u: 0, c: 0 });
  lines.push(["", "TOTALS", tot.o, tot.i, tot.u, tot.c, "", val].map((x) => `"${x}"`).join(","));
  downloadFile(`gla-stock-monthend-${monthKey}.csv`, lines.join("\n"));
}

function Stock({ ctx }) {
  const [tab, setTab] = useState("overview");
  const tabs = [["overview", "Overview", Boxes], ["movements", "Movements", History], ["monthend", "Month-end balance", ClipboardCheck]];
  return (
    <>
      <div style={{ display: "inline-flex", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 10, padding: 3, gap: 3, marginBottom: 16 }}>
        {tabs.map(([id, label, Icon]) => (
          <button key={id} onClick={() => setTab(id)}
            style={{ display: "flex", alignItems: "center", gap: 7, padding: "7px 14px", borderRadius: 8, border: "none", fontWeight: 600, fontSize: 13, background: tab === id ? "var(--bg-elevated)" : "transparent", color: tab === id ? "var(--text)" : "var(--text-2)", boxShadow: tab === id ? "var(--shadow)" : "none" }}>
            <Icon size={15} />{label}
          </button>
        ))}
      </div>
      {tab === "overview" && <StockOverview ctx={ctx} />}
      {tab === "movements" && <StockMovements ctx={ctx} />}
      {tab === "monthend" && <StockMonthEnd ctx={ctx} />}
    </>
  );
}

function StockOverview({ ctx }) {
  const { store, setModal } = ctx;
  const items = store.stockItems, movements = store.stockMovements;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const totalVal = totalStockValue(items, movements);
  const low = items.filter((i) => itemBalance(i, movements) <= i.reorderLevel).length;
  const inThis = movements.filter((m) => m.type === "IN" && monthKeyOf(m.date) === CURRENT_MONTH).reduce((s, m) => s + Number(m.qty), 0);
  const outThis = movements.filter((m) => m.type === "OUT" && monthKeyOf(m.date) === CURRENT_MONTH).reduce((s, m) => s + Number(m.qty), 0);
  const list = items.filter((i) => {
    if (cat && i.category !== cat) return false;
    if (!q) return true;
    return [i.name, i.code, i.category].join(" ").toLowerCase().includes(q.toLowerCase());
  });
  const openMove = (type, itemId) => setModal(() => (cc) => <MovementForm ctx={cc} type={type} itemId={itemId} />);
  return (
    <>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={Boxes} label="Stock items" value={items.length} meta={`${STOCK_CATEGORIES.length} categories`} tone="brand" />
        <StatCard Icon={Wallet} label="Stock value" value={ugxShort(totalVal)} meta="weighted-average cost" tone="success" />
        <StatCard Icon={AlertTriangle} label="Low / out" value={low} meta="at or below reorder level" tone="warning" />
        <StatCard Icon={TrendingUp} label="This month" value={`${fmtN(inThis)} / ${fmtN(outThis)}`} meta="units in / out · Sept 2026" tone="accent" />
      </div>
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Search item, code or category…" />
        <Select value={cat} onChange={(e) => setCat(e.target.value)} options={[{ value: "", label: "All categories" }, ...STOCK_CATEGORIES.map((c) => ({ value: c, label: c }))]} style={{ width: "auto" }} />
        <div style={{ flex: 1 }} />
        <Btn variant="success" onClick={() => openMove("IN")}><PackagePlus size={16} />Stock In</Btn>
        <Btn variant="danger" onClick={() => openMove("OUT")}><PackageMinus size={16} />Stock Out</Btn>
        <Btn onClick={() => openMove("ADJUST")}><ClipboardCheck size={16} />Stock take</Btn>
        <Btn variant="primary" onClick={() => setModal(() => (cc) => <StockItemForm ctx={cc} />)}><Plus size={16} />Add item</Btn>
      </Toolbar>
      <ReportBar label="Reports">
        <Btn size="sm" onClick={() => stockValuationReport(items, movements)}><FileText size={14} />Valuation (PDF)</Btn>
        <Btn size="sm" onClick={() => stockValuationCsv(items, movements)}><Download size={14} />Valuation (CSV)</Btn>
        <Btn size="sm" onClick={() => reorderReport(items, movements)}><FileText size={14} />Reorder (PDF)</Btn>
        <Btn size="sm" onClick={() => reorderCsv(items, movements)}><Download size={14} />Reorder (CSV)</Btn>
      </ReportBar>
      <Card>
        <DataTable
          columns={[
            { label: "Item", render: (i) => (
              <div><div style={{ fontWeight: 600, color: "var(--text)" }}>{i.name}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }} className="mono">{i.code}</div></div>
            ) },
            { label: "Category", render: (i) => <Tag>{i.category}</Tag> },
            { label: "Balance", num: true, render: (i) => `${fmtN(itemBalance(i, movements))} ${i.unit}` },
            { label: "Reorder / suggested", num: true, render: (i) => { const sug = suggestedOrderQty(i, movements); return <span>{fmtN(i.reorderLevel)}{sug > 0 ? <span style={{ color: "var(--warning)", fontWeight: 600 }}> · order {fmtN(sug)}</span> : ""}</span>; } },
            { label: "Cover", num: true, render: (i) => fmtCover(daysOfCover(i, movements)) },
            { label: "Avg cost", num: true, render: (i) => fmtN(Math.round(itemValuation(i, movements).avgCost)) },
            { label: "Value (UGX)", num: true, render: (i) => fmtN(itemValuation(i, movements).value) },
            { label: "Status", render: (i) => { const s = stockStatus(itemBalance(i, movements), i.reorderLevel); return <Pill tone={stockStatusTone[s]}>{s}</Pill>; } },
            { label: "", render: (i) => (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                <Btn size="sm" variant="success" onClick={() => openMove("IN", i.id)}><PackagePlus size={13} />In</Btn>
                <Btn size="sm" variant="danger" onClick={() => openMove("OUT", i.id)}><PackageMinus size={13} />Out</Btn>
                <Btn size="sm" onClick={() => stockCardReport(i, movements)} title="Stock card (PDF)"><Printer size={13} /></Btn>
                <Btn size="sm" onClick={() => setModal(() => (cc) => <StockItemForm ctx={cc} id={i.id} />)}><Pencil size={13} /></Btn>
                {canDo(ctx, "deleteRecords") && <Btn size="sm" onClick={() => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={stockItemsApi} id={i.id} label={i.name} />)}><Trash2 size={13} /></Btn>}
              </div>
            ) },
          ]}
          rows={list}
          empty="No stock items match your filters."
        />
      </Card>
    </>
  );
}

// A slim labelled bar for report/export buttons, used across the stock views.
function ReportBar({ label, children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", margin: "0 0 14px", padding: "9px 12px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10 }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, letterSpacing: ".05em", textTransform: "uppercase", color: "var(--text-2)" }}><FileBarChart size={14} />{label}</span>
      <div style={{ width: 1, alignSelf: "stretch", background: "var(--border)" }} />
      {children}
    </div>
  );
}

function StockMovements({ ctx }) {
  const { store, setModal } = ctx;
  const items = store.stockItems, movements = store.stockMovements;
  const itemById = (id) => items.find((i) => i.id === id);
  const [type, setType] = useState("");
  const [itemF, setItemF] = useState("");
  const months = [...new Set(movements.map((m) => monthKeyOf(m.date)))].sort().reverse();
  const [month, setMonth] = useState("");
  let list = [...movements].sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
  if (type) list = list.filter((m) => m.type === type);
  if (itemF) list = list.filter((m) => m.itemId === itemF);
  if (month) list = list.filter((m) => monthKeyOf(m.date) === month);
  const typeTone = { IN: "success", OUT: "info", ADJUST: "warning" };
  const filterLabel = [month ? monthLabel(month) : "All periods", type ? MOVEMENT_LABELS[type] : "all types", itemF ? (itemById(itemF) || {}).name : "all items"].join(" · ");
  return (
    <>
      <Toolbar>
        <Btn variant="success" onClick={() => setModal(() => (cc) => <MovementForm ctx={cc} type="IN" />)}><PackagePlus size={16} />Stock In</Btn>
        <Btn variant="danger" onClick={() => setModal(() => (cc) => <MovementForm ctx={cc} type="OUT" />)}><PackageMinus size={16} />Stock Out</Btn>
        <Btn onClick={() => setModal(() => (cc) => <MovementForm ctx={cc} type="ADJUST" />)}><ClipboardCheck size={16} />Stock take</Btn>
        <div style={{ flex: 1 }} />
        <Select value={type} onChange={(e) => setType(e.target.value)} options={[{ value: "", label: "All types" }, { value: "IN", label: "Stock In" }, { value: "OUT", label: "Stock Out" }, { value: "ADJUST", label: "Stock Take" }]} style={{ width: "auto" }} />
        <Select value={itemF} onChange={(e) => setItemF(e.target.value)} options={[{ value: "", label: "All items" }, ...items.map((i) => ({ value: i.id, label: i.name }))]} style={{ width: "auto" }} />
        <Select value={month} onChange={(e) => setMonth(e.target.value)} options={[{ value: "", label: "All months" }, ...months.map((m) => ({ value: m, label: monthLabel(m) }))]} style={{ width: "auto" }} />
      </Toolbar>
      <ReportBar label="Reports">
        <span style={{ fontSize: 12, color: "var(--muted)" }}>{list.length} movement(s) · {filterLabel}</span>
        <div style={{ flex: 1 }} />
        <Btn size="sm" onClick={() => movementReport(list, items, filterLabel)}><FileText size={14} />Movement report (PDF)</Btn>
        <Btn size="sm" onClick={() => movementCsv(list, items, filterLabel)}><Download size={14} />CSV</Btn>
      </ReportBar>
      <Card>
        <DataTable
          columns={[
            { label: "Date", render: (m) => fmtDate(m.date) },
            { label: "Reference", render: (m) => <span className="mono" style={{ fontSize: 12.5 }}>{m.reference || "—"}</span> },
            { label: "Item", render: (m) => { const it = itemById(m.itemId); return it ? <span>{it.name}</span> : <Tag>Unknown</Tag>; } },
            { label: "Type", render: (m) => <Pill tone={typeTone[m.type] || "info"}>{MOVEMENT_LABELS[m.type] || m.type}</Pill> },
            { label: "Qty", num: true, render: (m) => { const it = itemById(m.itemId); const d = movementDelta(m); return `${d >= 0 ? "+" : "−"}${fmtN(Math.abs(m.qty))} ${it ? it.unit : ""}`; } },
            { label: "Unit cost", num: true, render: (m) => fmtN(m.unitCost) },
            { label: "Value", num: true, render: (m) => fmtN(Math.abs((Number(m.qty) || 0) * (Number(m.unitCost) || 0))) },
            { label: "Supplier / Issued to", render: (m) => m.type === "IN" ? (m.party || "—") : m.type === "ADJUST" ? (m.reason || "Stock take") : (m.issuedTo || m.party || "—") },
            { label: "Approved by", render: (m) => m.type === "IN" ? "—" : (m.approvedBy || "—") },
            { label: "", render: (m) => <div style={{ display: "flex", justifyContent: "flex-end" }}>{canDo(ctx, "deleteRecords") && <Btn size="sm" onClick={() => setModal(() => (cc) => <ConfirmDelete ctx={cc} api={stockMovementsApi} id={m.id} label={m.reference || m.id} />)}><Trash2 size={13} /></Btn>}</div> },
          ]}
          rows={list}
          empty="No stock movements match your filters."
        />
      </Card>
    </>
  );
}

function StockMonthEnd({ ctx }) {
  const { store, reload } = ctx;
  const items = store.stockItems, movements = store.stockMovements, closings = store.stockClosings;
  const keys = [...new Set([...movements.map((m) => monthKeyOf(m.date)), ...closings.map((c) => c.month)])].sort();
  const first = keys[0] || CURRENT_MONTH;
  const months = [];
  for (let k = first; k <= CURRENT_MONTH; k = addMonth(k, 1)) months.push(k);
  const closedMonths = months.filter((m) => monthIsClosed(m, closings));
  const [month, setMonth] = useState(closedMonths.length ? closedMonths[closedMonths.length - 1] : prevMonthKey(CURRENT_MONTH));
  const closed = monthIsClosed(month, closings);
  const closedAt = closed ? (closings.find((c) => c.month === month) || {}).closedAt : null;
  const rows = items.map((it) => ({ it, ...monthLedgerRow(it, month, movements, closings) }));
  const totals = rows.reduce((a, r) => ({ opening: a.opening + r.opening, inQty: a.inQty + r.inQty, outQty: a.outQty + r.outQty, closing: a.closing + r.closing, value: a.value + r.closing * (Number(r.it.unitCost) || 0) }), { opening: 0, inQty: 0, outQty: 0, closing: 0, value: 0 });

  const canPrev = months.indexOf(month) > 0;
  const canNext = months.indexOf(month) < months.length - 1;

  const runClose = async () => {
    for (const { it, opening, inQty, outQty, closing } of rows) {
      const id = `CLS-${month}-${it.id}`;
      const rec = { id, month, itemId: it.id, opening, in: inQty, out: outQty, closing, closedAt: TODAY };
      const existing = closings.find((c) => c.id === id);
      if (existing) await stockClosingsApi.update(id, rec); else await stockClosingsApi.create(rec);
    }
    await reload();
    alert(`Month-end close completed for ${monthLabel(month)}.\nClosing balances now roll forward automatically as the opening balance for ${monthLabel(addMonth(month, 1))}.`);
  };

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <Btn size="sm" onClick={() => canPrev && setMonth(addMonth(month, -1))} style={{ opacity: canPrev ? 1 : 0.4 }}><ChevronLeft size={15} /></Btn>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, minWidth: 150, textAlign: "center" }}>{monthLabel(month)}</div>
        <Btn size="sm" onClick={() => canNext && setMonth(addMonth(month, 1))} style={{ opacity: canNext ? 1 : 0.4 }}><ChevronRight size={15} /></Btn>
        {closed ? <Pill tone="success">Closed · {fmtDate(closedAt)}</Pill> : <Pill tone="warning">Open</Pill>}
        <div style={{ flex: 1 }} />
        <Btn variant="primary" onClick={runClose}><RefreshCw size={15} />{closed ? "Re-run month-end close" : "Run month-end close"}</Btn>
      </div>
      <ReportBar label="Reports">
        <span style={{ fontSize: 12, color: "var(--muted)" }}>{monthLabel(month)} · closing value UGX {fmtN(totals.value)}</span>
        <div style={{ flex: 1 }} />
        <Btn size="sm" onClick={() => monthEndReport(rows, month, closed)}><FileText size={14} />Balance report (PDF)</Btn>
        <Btn size="sm" onClick={() => monthEndCsv(rows, month)}><Download size={14} />CSV</Btn>
      </ReportBar>
      <Banner Icon={ClipboardCheck}>Opening is carried automatically from the previous month's closing balance. Closing = Opening + Stock In − Stock Out (stock-take adjustments fold into In / Out), and rolls forward to next month on close.</Banner>
      <Card>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>{["Item", "Opening", "In", "Out", "Closing", "Unit", "Value (UGX)"].map((h, i) => (
                <th key={i} style={{ textAlign: i >= 1 && i !== 5 ? "right" : "left", fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--text-2)", fontWeight: 600, padding: "11px 16px", borderBottom: "1px solid var(--border)", background: "var(--surface)", whiteSpace: "nowrap" }}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {rows.map(({ it, opening, inQty, outQty, closing }) => (
                <tr key={it.id}>
                  <td style={{ padding: "11px 16px", borderBottom: "1px solid var(--border)" }}><div style={{ fontWeight: 600, color: "var(--text)" }}>{it.name}</div><div className="mono" style={{ fontSize: 11.5, color: "var(--muted)" }}>{it.code}</div></td>
                  <td className="mono" style={{ padding: "11px 16px", borderBottom: "1px solid var(--border)", textAlign: "right", color: "var(--text-2)" }}>{fmtN(opening)}</td>
                  <td className="mono" style={{ padding: "11px 16px", borderBottom: "1px solid var(--border)", textAlign: "right", color: "var(--success)" }}>+{fmtN(inQty)}</td>
                  <td className="mono" style={{ padding: "11px 16px", borderBottom: "1px solid var(--border)", textAlign: "right", color: "var(--danger)" }}>−{fmtN(outQty)}</td>
                  <td className="mono" style={{ padding: "11px 16px", borderBottom: "1px solid var(--border)", textAlign: "right", fontWeight: 700, color: "var(--text)" }}>{fmtN(closing)}</td>
                  <td style={{ padding: "11px 16px", borderBottom: "1px solid var(--border)", color: "var(--text-2)" }}>{it.unit}</td>
                  <td className="mono" style={{ padding: "11px 16px", borderBottom: "1px solid var(--border)", textAlign: "right", color: "var(--text)" }}>{fmtN(closing * (Number(it.unitCost) || 0))}</td>
                </tr>
              ))}
              <tr style={{ fontWeight: 700, background: "var(--ink)", color: "#fff" }}>
                <td style={{ padding: "14px 16px" }}>Totals · {items.length} items</td>
                <td className="mono" style={{ padding: "14px 16px", textAlign: "right", color: "rgba(255,255,255,.85)" }}>{fmtN(totals.opening)}</td>
                <td className="mono" style={{ padding: "14px 16px", textAlign: "right", color: "#34d399" }}>+{fmtN(totals.inQty)}</td>
                <td className="mono" style={{ padding: "14px 16px", textAlign: "right", color: "#f0a58f" }}>−{fmtN(totals.outQty)}</td>
                <td className="mono" style={{ padding: "14px 16px", textAlign: "right", color: "#fff" }}>{fmtN(totals.closing)}</td>
                <td />
                <td className="mono" style={{ padding: "14px 16px", textAlign: "right", color: "#34d399" }}>{fmtN(totals.value)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function nextStockId(items) {
  const nums = items.map((i) => parseInt(String(i.id).replace(/\D/g, ""), 10)).filter((n) => !isNaN(n));
  return "STK-" + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, "0");
}
function StockItemForm({ ctx, id }) {
  const existing = id ? ctx.store.stockItems.find((i) => i.id === id) : null;
  const [f, setF] = useState(existing ? { ...existing } : { id: nextStockId(ctx.store.stockItems), code: "", name: "", category: STOCK_CATEGORIES[0], unit: "pcs", unitCost: 0, reorderLevel: 0, openingStock: 0 });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const submit = async () => {
    if (!f.name || !f.code) return alert("Item name and code are required.");
    const out = { ...f, unitCost: Number(f.unitCost) || 0, reorderLevel: Number(f.reorderLevel) || 0, openingStock: Number(f.openingStock) || 0 };
    if (existing) await stockItemsApi.update(id, out); else await stockItemsApi.create(out);
    await ctx.reload(); ctx.setModal(null);
  };
  return (
    <Modal title={existing ? "Edit stock item" : "Add stock item"} sub={existing ? existing.id : "New catalogue item"} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" onClick={submit}><Check size={15} />{existing ? "Save changes" : "Add item"}</Btn></>}>
      <div style={formGrid}>
        <Field label="Item name" required full><Input value={f.name} onChange={set("name")} /></Field>
        <Field label="Item code" required><Input value={f.code} onChange={set("code")} placeholder="e.g. CBL-4CU" /></Field>
        <Field label="Category"><Select value={f.category} onChange={set("category")} options={STOCK_CATEGORIES} /></Field>
        <Field label="Unit"><Select value={f.unit} onChange={set("unit")} options={STOCK_UNITS} /></Field>
        <Field label="Unit cost (UGX)"><Input type="number" value={f.unitCost} onChange={set("unitCost")} /></Field>
        <Field label="Reorder level"><Input type="number" value={f.reorderLevel} onChange={set("reorderLevel")} /></Field>
        <Field label="Opening stock" hint="Balance before the first movement"><Input type="number" value={f.openingStock} onChange={set("openingStock")} /></Field>
      </div>
    </Modal>
  );
}

function MovementForm({ ctx, type, itemId }) {
  const items = ctx.store.stockItems;
  const initItem = items.find((i) => i.id === itemId) || items[0] || {};
  const isIn = type === "IN";
  const isAdjust = type === "ADJUST";
  const curItem = (id) => items.find((i) => i.id === id) || {};
  const balOf = (id) => (id ? itemBalance(curItem(id), ctx.store.stockMovements) : 0);
  const [f, setF] = useState({
    itemId: initItem.id || "", date: TODAY,
    qty: "", counted: isAdjust ? String(balOf(initItem.id)) : "",
    unitCost: initItem.unitCost || 0, reference: "", party: "", issuedTo: "", approvedBy: "", reason: "", notes: "",
  });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const pickItem = (e) => { const it = curItem(e.target.value); setF((s) => ({ ...s, itemId: e.target.value, unitCost: it.unitCost ?? s.unitCost, counted: isAdjust ? String(itemBalance(it, ctx.store.stockMovements)) : s.counted })); };
  const bal = balOf(f.itemId);
  const unit = curItem(f.itemId).unit || "";
  const adjDelta = isAdjust ? (Number(f.counted) || 0) - bal : 0;
  const overIssue = !isIn && !isAdjust && Number(f.qty) > bal;

  const submit = async () => {
    if (!f.itemId || !f.date) return alert("Item and date are required.");
    if (isAdjust) {
      if (f.counted === "" || isNaN(Number(f.counted)) || Number(f.counted) < 0) return alert("Enter the counted quantity (0 or more).");
      if (adjDelta === 0) return alert("The counted quantity matches the system balance — no adjustment needed.");
      if (!f.reason) return alert("A reason is required for a stock-take adjustment.");
    } else {
      if (!f.qty || Number(f.qty) <= 0) return alert("Enter a quantity greater than zero.");
      if (!isIn && !f.issuedTo) return alert("“Issued to” is required for a stock out.");
      if (overIssue) return alert(`Cannot issue ${fmtN(Number(f.qty))} ${unit} — only ${fmtN(bal)} ${unit} in stock.\n\nStock cannot go negative. Receive more stock first, or reduce the quantity issued.`);
    }
    const rec = { itemId: f.itemId, type, date: f.date, unitCost: Number(f.unitCost) || 0, reference: f.reference, notes: f.notes };
    if (isIn) { rec.qty = Number(f.qty) || 0; rec.party = f.party; }
    else if (isAdjust) { rec.qty = adjDelta; rec.counted = Number(f.counted) || 0; rec.reason = f.reason; rec.approvedBy = f.approvedBy; rec.party = "Physical stock take"; }
    else { rec.qty = Number(f.qty) || 0; rec.issuedTo = f.issuedTo; rec.approvedBy = f.approvedBy; rec.party = f.issuedTo; }
    await stockMovementsApi.create(rec);
    await ctx.reload(); ctx.setModal(null);
  };
  const title = isIn ? "Stock In — receipt" : isAdjust ? "Stock Take — adjustment" : "Stock Out — issue";
  const sub = isIn ? "Add stock received into the store" : isAdjust ? "Reconcile the system balance to a physical count" : "Issue stock out to a job or staff member";
  const submitBtn = isIn ? "Add stock in" : isAdjust ? "Post adjustment" : "Issue stock out";
  return (
    <Modal title={title} sub={sub} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant={isIn ? "success" : isAdjust ? "primary" : "danger"} onClick={submit}>{isIn ? <PackagePlus size={15} /> : isAdjust ? <ClipboardCheck size={15} /> : <PackageMinus size={15} />}{submitBtn}</Btn></>}>
      <div style={formGrid}>
        <Field label="Item" required full>
          <Select value={f.itemId} onChange={pickItem} options={items.map((i) => ({ value: i.id, label: `${i.name} · ${i.code} (${fmtN(itemBalance(i, ctx.store.stockMovements))} ${i.unit})` }))} />
        </Field>
        <Field label="Date" required><Input type="date" value={f.date} onChange={set("date")} /></Field>
        {isAdjust ? (
          <Field label={`Counted quantity${unit ? " (" + unit + ")" : ""}`} required hint={`System balance: ${fmtN(bal)} ${unit}`}><Input type="number" value={f.counted} onChange={set("counted")} /></Field>
        ) : (
          <Field label={`Quantity${unit ? " (" + unit + ")" : ""}`} required hint={!isIn ? `Available: ${fmtN(bal)} ${unit}` : undefined}><Input type="number" value={f.qty} onChange={set("qty")} /></Field>
        )}
        <Field label={isAdjust ? "Valuation cost (UGX)" : "Unit cost (UGX)"}><Input type="number" value={f.unitCost} onChange={set("unitCost")} /></Field>
        <Field label={isIn ? "Reference (GRN / delivery)" : isAdjust ? "Reference (stock-take)" : "Reference (issue / job)"}><Input value={f.reference} onChange={set("reference")} placeholder={isIn ? "GRN-…" : isAdjust ? "STK-CT-…" : "ISS-…"} /></Field>
        {isIn && <Field label="Supplier"><Input value={f.party} onChange={set("party")} /></Field>}
        {!isIn && !isAdjust && <Field label="Issued to" required><Input value={f.issuedTo} onChange={set("issuedTo")} placeholder="Staff member or job / site" /></Field>}
        {isAdjust && (
          <Field label="Reason" required full><Input value={f.reason} onChange={set("reason")} placeholder="e.g. physical count variance, damage, correction" /></Field>
        )}
        {!isIn && (
          <Field label="Approved by" full>
            <Select value={f.approvedBy} onChange={set("approvedBy")}
              options={[{ value: "", label: "— select approver —" }, ...ctx.store.employees.map((e) => ({ value: `${e.firstName} ${e.lastName}`, label: `${e.firstName} ${e.lastName} · ${e.jobTitle}` }))]} />
          </Field>
        )}
        <Field label="Notes" full><Textarea value={f.notes} onChange={set("notes")} /></Field>
      </div>
      {isAdjust && f.counted !== "" && adjDelta !== 0 && (
        <Banner Icon={ClipboardCheck} tone={adjDelta < 0 ? "warning" : "info"}>
          Adjustment: <b>{adjDelta > 0 ? "+" : "−"}{fmtN(Math.abs(adjDelta))} {unit}</b> — system balance {fmtN(bal)} → counted {fmtN(Number(f.counted) || 0)}. {adjDelta < 0 ? "A shortfall will be written off." : "Surplus stock will be added in."}
        </Banner>
      )}
      {overIssue && (
        <Banner Icon={AlertTriangle} tone="danger">Cannot issue more than the available balance ({fmtN(bal)} {unit}). Stock is not allowed to go negative.</Banner>
      )}
    </Modal>
  );
}

/* ============================= HR Reports =============================== */
const CAT = ["#8a5640", "#b08070", "#12894e", "#8a5cc8", "#c85a7d", "#3ba39a", "#b9791a", "#5a7fd6"];
const yearsBetween = (iso, to = TODAY) => { if (!iso) return null; const a = new Date(iso + "T00:00:00"), b = new Date(to + "T00:00:00"); if (isNaN(a) || isNaN(b)) return null; return (b - a) / (365.25 * 24 * 3600 * 1000); };
const avgOf = (arr) => (arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : 0);

function Donut({ segments, size = 132, thickness = 20 }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2, cx = size / 2, cy = size / 2, C = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flex: "none" }}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={thickness} />
        {segments.map((s, i) => {
          const dash = (s.value / total) * C;
          const el = <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth={thickness} strokeDasharray={`${dash} ${C - dash}`} strokeDashoffset={-offset} transform={`rotate(-90 ${cx} ${cy})`} />;
          offset += dash; return el;
        })}
        <text x={cx} y={cy - 1} textAnchor="middle" fontSize="21" fontWeight="800" fill="var(--text)" style={{ fontFamily: "var(--font-display)" }}>{Math.round((segments[0].value / total) * 100)}%</text>
        <text x={cx} y={cy + 15} textAnchor="middle" fontSize="9" fill="var(--muted)">{segments[0].label}</text>
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 7, minWidth: 130 }}>
        {segments.map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: s.color, flex: "none" }} />
            <span style={{ color: "var(--text-2)" }}>{s.label}</span>
            <span className="mono" style={{ marginLeft: "auto", fontWeight: 600 }}>{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HBars({ items, max }) {
  const m = max || Math.max(1, ...items.map((i) => i.value));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {items.map((it, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "130px 1fr 50px", alignItems: "center", gap: 12 }}>
          <div style={{ fontSize: 12.5, color: "var(--text-2)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={it.label}>{it.label}</div>
          <div style={{ height: 12, background: "var(--surface-2)", borderRadius: 6, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${(it.value / m) * 100}%`, background: it.color || "var(--brand)", borderRadius: 6 }} />
          </div>
          <div className="mono" style={{ fontSize: 12.5, textAlign: "right" }}>{it.display != null ? it.display : it.value}</div>
        </div>
      ))}
    </div>
  );
}

function AreaTrend({ points, color = "var(--brand)", height = 168 }) {
  const w = 640, h = height, padL = 26, padB = 22, padT = 12, padR = 10;
  const maxY = Math.max(1, ...points.map((p) => p.value));
  const iw = w - padL - padR, ih = h - padT - padB;
  const X = (i) => padL + (points.length <= 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const Y = (v) => padT + ih - (v / maxY) * ih;
  const line = points.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(p.value).toFixed(1)}`).join(" ");
  const area = `${line} L${X(points.length - 1).toFixed(1)},${(padT + ih).toFixed(1)} L${X(0).toFixed(1)},${(padT + ih).toFixed(1)} Z`;
  const xIdx = [...new Set([0, Math.floor(points.length / 2), points.length - 1])];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" style={{ display: "block" }} aria-label="Daily attendance trend">
      {[0, 0.5, 1].map((f, i) => { const y = padT + ih - f * ih; return (
        <g key={i}><line x1={padL} y1={y} x2={w - padR} y2={y} stroke="var(--border)" strokeWidth="1" /><text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9" fill="var(--muted)">{Math.round(f * maxY)}</text></g>
      ); })}
      <path d={area} fill={color} opacity="0.13" />
      <path d={line} fill="none" stroke={color} strokeWidth="2" />
      {points.map((p, i) => <circle key={i} cx={X(i)} cy={Y(p.value)} r={i === points.length - 1 ? 4 : 2.4} fill={color} />)}
      {xIdx.map((idx) => <text key={idx} x={X(idx)} y={h - 6} textAnchor="middle" fontSize="9" fill="var(--muted)">{points[idx] && points[idx].label}</text>)}
    </svg>
  );
}

function Reports({ ctx }) {
  // Each report tab needs the module it reports on (payroll reports need Payroll).
  const TAB_MODULE = { attendance: "attendance", daily: "attendance", "geo-map": "attendance", workforce: "employees", leave: "leave",
    payroll: "payroll", statement: "payroll", paye: "payroll", nssf: "payroll",
    "supplier-statement": "suppliers", "stock-reports": "stock" };
  const allGroups = [
    { key: "staff", label: "Staff reports", accent: "#2f6f9f", GroupIcon: Users, tabs: [
      ["attendance", "Attendance", Clock], ["daily", "Daily Register", ClipboardCheck], ["geo-map", "Clock-in Map", MapPin], ["workforce", "Workforce", Users], ["leave", "Leave", CalendarDays],
      ["payroll", "Payroll", Wallet], ["statement", "Statement", Banknote], ["paye", "PAYE", FileText], ["nssf", "NSSF", Building2],
    ] },
    { key: "suppliers", label: "Supplier reports", accent: "#b8860b", GroupIcon: Landmark, tabs: [
      ["supplier-statement", "Statement of Account", Landmark],
    ] },
    { key: "stock", label: "Stock reports", accent: "#12894e", GroupIcon: Boxes, tabs: [
      ["stock-reports", "Inventory", Boxes],
    ] },
  ];
  // Roles with only "Attendance reports" (e.g. Finance) see just Attendance,
  // Daily Register and the Clock-in Map.
  const ATTENDANCE_ONLY = new Set(["attendance", "daily", "geo-map"]);
  const limited = canAttendanceReportsOnly(ctx);
  const groups = allGroups
    .map((g) => ({ ...g, tabs: g.tabs.filter(([id]) => can(ctx, TAB_MODULE[id] || id) && (!limited || ATTENDANCE_ONLY.has(id))) }))
    .filter((g) => g.tabs.length);
  const firstTab = (groups[0] && groups[0].tabs[0] && groups[0].tabs[0][0]) || "";
  const [tabState, setTab] = useState(firstTab);
  const tab = groups.some((g) => g.tabs.some(([id]) => id === tabState)) ? tabState : firstTab;
  if (!groups.length) return <Card pad><div style={{ padding: 24, color: "var(--muted)" }}>No reports are available for your role.</div></Card>;
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginBottom: 18, alignItems: "stretch" }}>
        {groups.map((g) => (
          <div key={g.key} style={{ border: `1.5px solid ${g.accent}44`, borderTop: `3px solid ${g.accent}`, borderRadius: 12, padding: "11px 13px 12px", background: `${g.accent}0d` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 9 }}>
              <g.GroupIcon size={14} style={{ color: g.accent }} />
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".09em", textTransform: "uppercase", color: g.accent, fontWeight: 700 }}>{g.label}</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {g.tabs.map(([id, label, Icon]) => {
                const active = tab === id;
                return (
                  <button key={id} onClick={() => setTab(id)}
                    style={{ display: "flex", alignItems: "center", gap: 7, padding: "7px 13px", borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: "pointer",
                      border: active ? `1px solid ${g.accent}` : "1px solid var(--border)",
                      background: active ? g.accent : "var(--bg-elevated)",
                      color: active ? "#fff" : "var(--text-2)",
                      boxShadow: active ? "var(--shadow)" : "none", transition: "background .12s, color .12s" }}>
                    <Icon size={15} />{label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {tab === "attendance" && <AttendanceReport ctx={ctx} />}
      {tab === "daily" && <DailyRegister ctx={ctx} />}
      {tab === "geo-map" && <GeoMapReport ctx={ctx} />}
      {tab === "workforce" && <WorkforceReport ctx={ctx} />}
      {tab === "leave" && <LeaveReport ctx={ctx} />}
      {tab === "payroll" && <PayrollReport ctx={ctx} />}
      {tab === "statement" && <PaymentStatement ctx={ctx} />}
      {tab === "paye" && <PayeReport ctx={ctx} />}
      {tab === "nssf" && <NssfReport ctx={ctx} />}
      {tab === "supplier-statement" && <SupplierStatement ctx={ctx} />}
      {tab === "stock-reports" && <StockReports ctx={ctx} />}
    </>
  );
}

// Stock reports hub under Reports — the same inventory reports offered in the
// Stock module, grouped for auditors: valuation, reorder, movement, stock card
// and month-end balance.
function StockReports({ ctx }) {
  const { store } = ctx;
  const items = store.stockItems || [];
  const movements = store.stockMovements || [];
  const closings = store.stockClosings || [];

  const monthKeys = [...new Set([...movements.map((m) => monthKeyOf(m.date)), ...closings.map((c) => c.month), CURRENT_MONTH])].sort();
  const minMonth = monthKeys[0] || CURRENT_MONTH;
  const [meMonth, setMeMonth] = useState(prevMonthKey(CURRENT_MONTH));
  const [cardId, setCardId] = useState(items[0]?.id || "");
  const cardItem = items.find((i) => i.id === cardId) || null;

  const meRows = items.map((it) => ({ it, ...monthLedgerRow(it, meMonth, movements, closings) }));
  const meClosed = monthIsClosed(meMonth, closings);
  const totalValue = items.reduce((s, it) => s + itemValuation(it, movements).value, 0);
  const lowCount = items.filter((i) => itemBalance(i, movements) <= (Number(i.reorderLevel) || 0)).length;

  const cardStyle = { padding: 16 };
  const rTitle = { fontWeight: 700, fontSize: 14, color: "var(--text)" };
  const rDesc = { fontSize: 12.5, color: "var(--text-2)", margin: "4px 0 12px" };

  return (
    <>
      <ReportKpis items={[
        <StatCard key="1" Icon={Boxes} label="Stock items" value={items.length} meta="in register" tone="brand" />,
        <StatCard key="2" Icon={Warehouse} label="Total stock value" value={ugxShort(totalValue)} meta="weighted-average cost" tone="accent" />,
        <StatCard key="3" Icon={PackageMinus} label="At / below reorder" value={lowCount} meta="need replenishment" tone={lowCount ? "warning" : "success"} />,
        <StatCard key="4" Icon={ClipboardCheck} label="Months closed" value={closings.length ? [...new Set(closings.map((c) => c.month))].length : 0} meta="month-end runs" tone="success" />,
      ]} />
      <Banner Icon={Boxes}>Inventory reports for audit — valuation and month-end balances use moving weighted-average cost; stock cards give a full bin-card movement history per item. Pick a month or item where needed, then export PDF or CSV.</Banner>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }} className="rep-cols">
        <Card style={cardStyle}>
          <div style={rTitle}>Stock Valuation</div>
          <div style={rDesc}>Every item's quantity on hand, average cost and total value, grouped by category.</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Btn size="sm" onClick={() => stockValuationReport(items, movements)}><FileText size={14} />PDF</Btn>
            <Btn size="sm" onClick={() => stockValuationCsv(items, movements)}><Download size={14} />CSV</Btn>
          </div>
        </Card>
        <Card style={cardStyle}>
          <div style={rTitle}>Reorder / Low-Stock</div>
          <div style={rDesc}>Items at or below their reorder level, with suggested order quantities and estimated cost.</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Btn size="sm" onClick={() => reorderReport(items, movements)}><FileText size={14} />PDF</Btn>
            <Btn size="sm" onClick={() => reorderCsv(items, movements)}><Download size={14} />CSV</Btn>
          </div>
        </Card>
        <Card style={cardStyle}>
          <div style={rTitle}>Stock Movement</div>
          <div style={rDesc}>All receipts, issues and adjustments across the register, with running values.</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Btn size="sm" onClick={() => movementReport(sortedMovements(movements), items, "All movements")}><FileText size={14} />PDF</Btn>
            <Btn size="sm" onClick={() => movementCsv(sortedMovements(movements), items, "All movements")}><Download size={14} />CSV</Btn>
          </div>
        </Card>
        <Card style={cardStyle}>
          <div style={rTitle}>Stock Card (Bin Card)</div>
          <div style={rDesc}>A single item's full movement history and running balance.</div>
          <div style={{ marginBottom: 10 }}>
            <Select value={cardId} onChange={(e) => setCardId(e.target.value)}
              options={items.map((i) => ({ value: i.id, label: `${i.code} · ${i.name}` }))} />
          </div>
          <Btn size="sm" disabled={!cardItem} onClick={() => cardItem && stockCardReport(cardItem, movements)}><Printer size={14} />Stock card (PDF)</Btn>
        </Card>
        <Card style={cardStyle}>
          <div style={rTitle}>Month-End Balance</div>
          <div style={rDesc}>Opening + In − Out = Closing per item for a chosen month, with closing value.</div>
          <div style={{ marginBottom: 10, maxWidth: 220 }}>
            <MonthYearPicker value={meMonth} onChange={setMeMonth} min={minMonth} max={CURRENT_MONTH} />
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <Btn size="sm" onClick={() => monthEndReport(meRows, meMonth, meClosed)}><FileText size={14} />PDF</Btn>
            <Btn size="sm" onClick={() => monthEndCsv(meRows, meMonth)}><Download size={14} />CSV</Btn>
            {meClosed ? <Pill tone="success">Closed</Pill> : <Pill tone="warning">Open (draft)</Pill>}
          </div>
        </Card>
      </div>
    </>
  );
}

// Searchable supplier picker (type-ahead). Filters by name, TIN or category.
function SupplierSearch({ suppliers, value, onSelect, placeholder = "Search supplier, TIN or category…" }) {
  const selected = suppliers.find((s) => s.id === value) || null;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const boxRef = useRef(null);
  useEffect(() => {
    const onDoc = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);
  const q = query.trim().toLowerCase();
  const matches = suppliers.filter((s) => !q || `${s.name} ${s.tin || ""} ${s.category || ""}`.toLowerCase().includes(q)).slice(0, 8);
  const pick = (s) => { onSelect(s.id); setQuery(""); setOpen(false); };
  const display = open ? query : (selected ? selected.name : "");
  return (
    <div ref={boxRef} style={{ position: "relative" }}>
      <div style={{ position: "relative" }}>
        <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--muted)", pointerEvents: "none" }} />
        <input
          value={display}
          placeholder={selected ? selected.name : placeholder}
          onFocus={() => { setOpen(true); setQuery(""); setHi(0); }}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setHi(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, matches.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
            else if (e.key === "Enter") { e.preventDefault(); if (matches[hi]) pick(matches[hi]); }
            else if (e.key === "Escape") { setOpen(false); }
          }}
          style={{ ...controlStyle, paddingLeft: 32 }}
        />
      </div>
      {open && (
        <div style={{ position: "absolute", zIndex: 30, top: "calc(100% + 4px)", left: 0, right: 0, background: "var(--surface)", border: "1px solid var(--border-strong)", borderRadius: "var(--radius-sm)", boxShadow: "var(--shadow-lg, 0 8px 24px rgba(0,0,0,.14))", maxHeight: 264, overflowY: "auto", padding: 4 }}>
          {matches.length === 0 && <div style={{ padding: "10px 12px", fontSize: 13, color: "var(--muted)" }}>No suppliers match “{query}”.</div>}
          {matches.map((s, i) => (
            <button key={s.id} type="button"
              onMouseEnter={() => setHi(i)}
              onMouseDown={(ev) => { ev.preventDefault(); pick(s); }}
              style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "8px 10px", borderRadius: 7, border: "none", cursor: "pointer", background: i === hi ? "var(--surface-2)" : "transparent" }}>
              <span style={{ width: 28, height: 28, flex: "none", borderRadius: 8, display: "grid", placeItems: "center", background: "var(--surface-2)", color: "var(--muted)" }}><Landmark size={15} /></span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: "var(--text)" }}>{s.name}{s.status === "Inactive" && <span style={{ color: "var(--muted)", fontWeight: 500 }}> · inactive</span>}</div>
                <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{s.category || "—"}{s.tin ? ` · TIN ${s.tin}` : ""}</div>
              </div>
              {s.id === value && <Check size={15} style={{ marginLeft: "auto", color: "var(--success)" }} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Supplier Statement of Account — an audit-ready ledger of every processed payment
// to one supplier over a date range, drawn from the locked supplier run history.
function SupplierStatement({ ctx }) {
  const { store } = ctx;
  const suppliers = (store.suppliers || []).slice().sort((a, b) => a.name.localeCompare(b.name));
  const runs = (store.supplierRuns || []);
  const runDates = runs.map((r) => r.scheduleDate).sort();
  const minDate = runDates[0] || "2026-01-01";
  const maxDate = runDates[runDates.length - 1] || TODAY;

  const [supId, setSupId] = useState(suppliers[0]?.id || "");
  const [from, setFrom] = useState(minDate);
  const [to, setTo] = useState(maxDate);
  const sup = suppliers.find((s) => s.id === supId) || null;
  const lo = from <= to ? from : to;
  const hi = from <= to ? to : from;

  // Match a processed run row to this supplier by id (new rows) or name (legacy rows).
  const matches = (row) => sup && (row.supplierId === sup.id || row.name === sup.name);
  const lines = runs
    .filter((r) => r.scheduleDate >= lo && r.scheduleDate <= hi)
    .sort((a, b) => a.scheduleDate.localeCompare(b.scheduleDate))
    .flatMap((r) => (r.rows || []).filter(matches).map((row) => ({
      date: r.scheduleDate, ref: r.id, processedBy: r.processedBy || "",
      subTotal: row.subTotal || 0, applyWht: row.applyWht, applyVat: row.applyVat,
      wht: row.wht || 0, vat: row.vat || 0, net: row.net || 0,
    })));

  const t = lines.reduce((a, l) => ({ subTotal: a.subTotal + l.subTotal, wht: a.wht + l.wht, vat: a.vat + l.vat, net: a.net + l.net }),
    { subTotal: 0, wht: 0, vat: 0, net: 0 });
  const rangeLbl = `${fmtDate(lo)} – ${fmtDate(hi)}`;
  const supLbl = sup ? `${sup.name}${sup.tin ? " · TIN " + sup.tin : ""}` : "—";
  const detailMeta = sup ? [
    `Supplier: ${sup.name}   TIN: ${sup.tin || "—"}   Category: ${sup.category || "—"}`,
    `Bank: ${[sup.bankName, sup.bankAccount, sup.bankBranch].filter(Boolean).join("  ·  ") || "No bank details on file"}`,
    `Period: ${rangeLbl}   Payments: ${lines.length}   Net paid: UGX ${fmtN(t.net)}`,
  ] : [];
  const fileTag = (sup?.name || "supplier").replace(/[^\w]+/g, "-");

  const exportCsv = () => {
    const out = ['"SUPPLIER STATEMENT OF ACCOUNT"',
      `"Supplier:","${sup?.name || ""}","TIN:","${sup?.tin || ""}"`,
      `"Category:","${sup?.category || ""}"`,
      `"Bank:","${sup?.bankName || ""}","Account:","${sup?.bankAccount || ""}","Branch:","${sup?.bankBranch || ""}"`,
      `"Period:","${rangeLbl}"`, "",
      ["Date", "Reference", "Invoice Sub-total", "6% WHT", "18% VAT", "Net Paid"].join(",")];
    lines.forEach((l) => out.push([l.date, l.ref, l.subTotal, l.applyWht ? l.wht : 0, l.applyVat ? l.vat : 0, l.net].map((x) => `"${x ?? ""}"`).join(",")));
    out.push(["", "TOTALS", t.subTotal, t.wht, t.vat, t.net].map((x) => `"${x}"`).join(","));
    downloadFile(`gla-supplier-statement-${fileTag}-${lo}_${hi}.csv`, out.join("\n"));
  };
  const exportPdf = () => downloadReportPdf({
    filename: `GLA-Supplier-Statement-${fileTag}-${lo}_${hi}.pdf`,
    eyebrow: "Procurement · Statement of Account",
    signatories: SIGNATORIES,
    title: "Supplier Statement of Account",
    subtitle: `${supLbl} · ${rangeLbl}`,
    meta: detailMeta,
    head: ["Date", "Reference", "Sub-total", "6% WHT", "18% VAT", "Net Paid"],
    body: lines.map((l) => [fmtDate(l.date), l.ref, fmtN(l.subTotal), l.applyWht ? fmtN(l.wht) : "n/a", l.applyVat ? fmtN(l.vat) : "n/a", fmtN(l.net)])
      .concat([["", "TOTALS", fmtN(t.subTotal), fmtN(t.wht), fmtN(t.vat), fmtN(t.net)]]),
    orientation: "landscape",
  });
  const exportExcel = () => downloadScheduleXlsx({
    title: "Supplier Statement of Account", eyebrow: "PROCUREMENT · STATEMENT OF ACCOUNT",
    subtitle: `${supLbl} · ${rangeLbl}`,
    meta: detailMeta,
    columns: [
      { header: "Date", width: 14 }, { header: "Reference", width: 14 },
      { header: "Invoice Sub-total", money: true }, { header: "6% WHT", money: true },
      { header: "18% VAT", money: true }, { header: "Net Paid", money: true },
    ],
    rows: lines.map((l) => [fmtDate(l.date), l.ref, l.subTotal, l.applyWht ? l.wht : 0, l.applyVat ? l.vat : 0, l.net]),
    totalsRow: ["", "TOTALS", t.subTotal, t.wht, t.vat, t.net],
    filename: `GLA-Supplier-Statement-${fileTag}-${lo}_${hi}.xlsx`,
  });

  const canExport = lines.length > 0 && sup;
  return (
    <>
      <Card>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px 16px", alignItems: "end" }}>
          <Field label="Supplier">
            <SupplierSearch suppliers={suppliers} value={supId} onSelect={setSupId} />
          </Field>
          <Field label="From date"><Input type="date" value={from} min={minDate} max={maxDate} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To date"><Input type="date" value={to} min={minDate} max={maxDate} onChange={(e) => setTo(e.target.value)} /></Field>
        </div>
      </Card>
      <ReportKpis items={[
        <StatCard key="1" Icon={CalendarCheck} label="Payments in range" value={lines.length} meta={rangeLbl} tone="brand" />,
        <StatCard key="2" Icon={FileText} label="Invoiced (sub-total)" value={ugxShort(t.subTotal)} meta="before tax" tone="accent" />,
        <StatCard key="3" Icon={TrendingUp} label="6% WHT withheld" value={ugxShort(t.wht)} meta="remitted to URA" tone="warning" />,
        <StatCard key="4" Icon={Landmark} label="Net paid" value={ugxShort(t.net)} meta="to supplier" tone="success" />,
      ]} />
      <Banner Icon={Landmark}>Statement of Account for <b>{supLbl}</b> — every processed payment with a schedule date between <b>{fmtDate(lo)}</b> and <b>{fmtDate(hi)}</b>, with the 6% WHT and 18% VAT breakdown per invoice. Pick a supplier and date range above, then export the audit-ready statement.{lines.length === 0 ? " No processed payments fall in this range for this supplier." : ""}</Banner>
      <Card>
        <CardHead title={`Statement of Account — ${sup ? sup.name : "—"}`} sub={rangeLbl} right={<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Btn size="sm" disabled={!canExport} onClick={exportPdf}><FileText size={14} />PDF</Btn>
          <Btn size="sm" disabled={!canExport} onClick={exportExcel}><Download size={14} />Excel</Btn>
          <Btn size="sm" disabled={!canExport} onClick={exportCsv}><Download size={14} />CSV</Btn>
        </div>} />
        {sup && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 22px", padding: "0 4px 12px", fontSize: 12.5, color: "var(--text-2)" }}>
            <span><b style={{ color: "var(--muted)", fontWeight: 600 }}>TIN</b> {sup.tin || "—"}</span>
            <span><b style={{ color: "var(--muted)", fontWeight: 600 }}>Category</b> {sup.category || "—"}</span>
            <span><b style={{ color: "var(--muted)", fontWeight: 600 }}>Bank</b> {sup.bankName || "—"} {sup.bankAccount || ""}</span>
            <span><b style={{ color: "var(--muted)", fontWeight: 600 }}>Branch</b> {sup.bankBranch || "—"}</span>
          </div>
        )}
        <DataTable
          columns={[
            { label: "Date", render: (l) => <div><div style={{ fontWeight: 600 }}>{fmtDate(l.date)}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{l.processedBy || "Processed"}</div></div> },
            { label: "Reference", render: (l) => <span className="mono" style={{ fontSize: 12 }}>{l.ref}</span> },
            { label: "Sub-total", num: true, render: (l) => fmtN(l.subTotal) },
            { label: "6% WHT", num: true, render: (l) => l.applyWht ? <span style={{ color: "var(--danger)" }}>−{fmtN(l.wht)}</span> : <span style={{ color: "var(--muted)" }}>n/a</span> },
            { label: "18% VAT", num: true, render: (l) => l.applyVat ? <span style={{ color: "var(--success)" }}>+{fmtN(l.vat)}</span> : <span style={{ color: "var(--muted)" }}>n/a</span> },
            { label: "Net paid", num: true, render: (l) => <span style={{ fontWeight: 700, color: "var(--success)" }}>{fmtN(l.net)}</span> },
          ]}
          rows={lines}
          empty="No processed payments in the selected range."
        />
        {lines.length > 0 && (
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 24, padding: "12px 6px 2px", fontSize: 13, flexWrap: "wrap" }}>
            <span style={{ color: "var(--muted)" }}>Invoiced <b style={{ color: "var(--text)" }}>{fmtN(t.subTotal)}</b></span>
            <span style={{ color: "var(--muted)" }}>WHT <b style={{ color: "var(--danger)" }}>{fmtN(t.wht)}</b></span>
            <span style={{ color: "var(--muted)" }}>VAT <b style={{ color: "var(--success)" }}>{fmtN(t.vat)}</b></span>
            <span style={{ color: "var(--muted)" }}>Net paid <b style={{ color: "var(--success)" }}>{fmtN(t.net)}</b></span>
          </div>
        )}
      </Card>
    </>
  );
}

// Normalised per-staff statutory figures for a given month. When that month has a
// processed/paid payroll run, the locked snapshot is used; otherwise the figures
// are derived live from the current staff records (a projection for months not
// yet processed).
function staffStatutoryRows(store, month) {
  const run = (store.payrollRuns || []).find((r) => r.month === month);
  if (run) {
    return {
      source: run.status, // "Paid" | "Processed"
      rows: (run.rows || []).map((row) => ({
        id: row.empId, name: row.name, tin: row.tin || "", nssfNumber: row.nssfNumber || "",
        department: row.department || "", gross: row.gross || 0, paye: row.paye || 0,
        nssfEmp: row.nssf5 || 0, nssfEr: row.contribution || Math.round((row.gross || 0) * 0.1),
      })),
    };
  }
  const emps = store.employees.filter((e) => e.status !== "Terminated");
  return {
    source: "live",
    rows: emps.map((e) => {
      const p = derivePayslip(e);
      return { id: e.id, name: fullName(e), tin: e.tin || "", nssfNumber: e.nssfNumber || "", department: e.department || "", gross: p.gross, paye: p.paye, nssfEmp: p.nssfEmp, nssfEr: p.nssfEr };
    }),
  };
}

// Custom month + year picker (popover). A grid of the twelve months plus
// calendar-style year navigation (‹ year ›, or tap the year for a year grid).
// Value is a "YYYY-MM" string. Not a native date input.
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function MonthYearPicker({ value, onChange, min = "2000-01", max = "2999-12", width = 210 }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("month"); // "month" | "year"
  const ref = useRef(null);
  const [selY, selM] = value.split("-").map(Number);
  const [viewYear, setViewYear] = useState(selY);
  useEffect(() => { setViewYear(selY); }, [value]);
  useEffect(() => {
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) { setOpen(false); setMode("month"); } };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const [minY, minM] = min.split("-").map(Number);
  const [maxY, maxM] = max.split("-").map(Number);
  const monthOk = (y, m) => { const k = y * 12 + m; return k >= minY * 12 + minM && k <= maxY * 12 + maxM; };
  const yearHasAny = (y) => monthOk(y, 1) || monthOk(y, 12) || (y > minY && y < maxY);
  const label = new Date(selY, selM - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const pickMonth = (m) => { if (!monthOk(viewYear, m)) return; onChange(`${viewYear}-${String(m).padStart(2, "0")}`); setOpen(false); setMode("month"); };
  const yearStart = viewYear - (((viewYear % 12) + 12) % 12); // 12-year block
  const years = Array.from({ length: 12 }, (_, i) => yearStart + i);

  const navBtn = (dir, disabled, onClick) => (
    <button type="button" disabled={disabled} onClick={onClick}
      style={{ display: "grid", placeItems: "center", width: 30, height: 30, borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface)", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.4 : 1, color: "var(--text)" }}>
      {dir === "prev" ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
    </button>
  );

  return (
    <div ref={ref} style={{ position: "relative", width }}>
      <button type="button" onClick={() => setOpen((o) => !o)}
        style={{ ...controlStyle, display: "flex", alignItems: "center", gap: 8, cursor: "pointer", textAlign: "left" }}>
        <CalendarDays size={15} style={{ color: "var(--muted)", flex: "none" }} />
        <span style={{ flex: 1, fontWeight: 600 }}>{label}</span>
        <ChevronDown size={15} style={{ color: "var(--muted)", flex: "none", transform: open ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
      </button>
      {open && (
        <div style={{ position: "absolute", zIndex: 40, top: "calc(100% + 6px)", left: 0, width: 260, background: "var(--surface)", border: "1px solid var(--border-strong)", borderRadius: 12, boxShadow: "var(--shadow-lg, 0 10px 30px rgba(0,0,0,.16))", padding: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            {mode === "month"
              ? navBtn("prev", viewYear <= minY, () => setViewYear((y) => Math.max(minY, y - 1)))
              : navBtn("prev", yearStart <= minY, () => setViewYear((y) => y - 12))}
            <button type="button" onClick={() => setMode((mo) => (mo === "month" ? "year" : "month"))}
              style={{ border: "none", background: "transparent", fontWeight: 700, fontSize: 14, color: "var(--text)", cursor: "pointer", padding: "4px 10px", borderRadius: 8 }}>
              {mode === "month" ? viewYear : `${years[0]} – ${years[11]}`}
            </button>
            {mode === "month"
              ? navBtn("next", viewYear >= maxY, () => setViewYear((y) => Math.min(maxY, y + 1)))
              : navBtn("next", yearStart + 12 > maxY, () => setViewYear((y) => y + 12))}
          </div>
          {mode === "month" ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
              {MONTHS_SHORT.map((mlabel, i) => {
                const m = i + 1;
                const sel = viewYear === selY && m === selM;
                const ok = monthOk(viewYear, m);
                return (
                  <button key={m} type="button" disabled={!ok} onClick={() => pickMonth(m)}
                    style={{ padding: "9px 0", borderRadius: 8, border: "1px solid " + (sel ? "var(--accent)" : "transparent"), background: sel ? "var(--accent)" : "transparent", color: sel ? "#fff" : ok ? "var(--text)" : "var(--muted)", fontWeight: 600, fontSize: 13, cursor: ok ? "pointer" : "not-allowed", opacity: ok ? 1 : 0.4 }}>
                    {mlabel}
                  </button>
                );
              })}
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
              {years.map((yy) => {
                const sel = yy === selY;
                const ok = yearHasAny(yy);
                return (
                  <button key={yy} type="button" disabled={!ok} onClick={() => { setViewYear(yy); setMode("month"); }}
                    style={{ padding: "9px 0", borderRadius: 8, border: "1px solid " + (sel ? "var(--accent)" : "transparent"), background: sel ? "var(--accent)" : "transparent", color: sel ? "#fff" : ok ? "var(--text)" : "var(--muted)", fontWeight: 600, fontSize: 13, cursor: ok ? "pointer" : "not-allowed", opacity: ok ? 1 : 0.4 }}>
                    {yy}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Month/year picker shared by the statutory schedules. Lists processed months
// plus the current month, using the custom MonthYearPicker popover.
function ReportMonthPicker({ month, setMonth, store, source }) {
  const runMonths = (store.payrollRuns || []).map((r) => r.month);
  const minMonth = runMonths.slice().sort()[0] || CURRENT_MONTH;
  const maxMonth = [...runMonths, CURRENT_MONTH].sort().slice(-1)[0];
  const tag = source === "live"
    ? { label: "Live projection", tone: "info", note: "not yet processed — figures from current staff records" }
    : source === "Paid" ? { label: "Paid run", tone: "success", note: "locked from the processed & paid payroll" }
    : { label: "Processed run", tone: "info", note: "locked from the processed payroll" };
  return (
    <Card>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "end", gap: "12px 20px" }}>
        <Field label="Month & year">
          <MonthYearPicker value={month} onChange={(v) => setMonth(v || CURRENT_MONTH)} min={minMonth} max={maxMonth} />
        </Field>
        <div style={{ display: "flex", alignItems: "center", gap: 8, paddingBottom: 9 }}>
          <Pill tone={tag.tone}>{tag.label}</Pill>
          <span style={{ fontSize: 12, color: "var(--muted)" }}>{tag.note}</span>
        </div>
      </div>
    </Card>
  );
}

// NSSF Contributions Schedule — the monthly NSSF return for all staff:
// employee 5% + employer 10% = 15% total, keyed by NSSF number.
function NssfReport({ ctx }) {
  const [month, setMonth] = useState(CURRENT_MONTH);
  const rate = ctx.store.settings?.payroll || { nssfEmp: 5, nssfEr: 10 };
  const snap = staffStatutoryRows(ctx.store, month);
  const rows = snap.rows.map((r, i) => ({ no: i + 1, id: r.id, name: r.name, nssfNumber: r.nssfNumber, department: r.department, gross: r.gross, emp: r.nssfEmp, er: r.nssfEr, total: r.nssfEmp + r.nssfEr }));
  const t = rows.reduce((a, r) => ({ gross: a.gross + r.gross, emp: a.emp + r.emp, er: a.er + r.er, total: a.total + r.total }), { gross: 0, emp: 0, er: 0, total: 0 });
  const missing = rows.filter((r) => !r.nssfNumber).length;
  const monthLbl = monthLabel(month);

  const exportCsv = () => {
    const lines = ['"NSSF CONTRIBUTIONS SCHEDULE"', `"Period:","${monthLbl}"`, "",
      ["No", "NSSF Number", "Name", "Staff ID", "Department", "Gross Pay", `Employee ${rate.nssfEmp}%`, `Employer ${rate.nssfEr}%`, `Total ${rate.nssfEmp + rate.nssfEr}%`].join(",")];
    rows.forEach((r) => lines.push([r.no, r.nssfNumber, r.name, r.id, r.department, r.gross, r.emp, r.er, r.total].map((x) => `"${x ?? ""}"`).join(",")));
    lines.push(["", "", "TOTALS", "", "", t.gross, t.emp, t.er, t.total].map((x) => `"${x}"`).join(","));
    downloadFile(`gla-nssf-schedule-${month}.csv`, lines.join("\n"));
  };
  const exportPdf = () => downloadReportPdf({
    filename: `GLA-NSSF-Schedule-${month}.pdf`,
    eyebrow: "Statutory · NSSF",
    signatories: SIGNATORIES,
    title: "NSSF Contributions Schedule",
    subtitle: `${monthLbl} · ${rows.length} staff`,
    meta: [`Employee (${rate.nssfEmp}%): UGX ${fmtN(t.emp)}    Employer (${rate.nssfEr}%): UGX ${fmtN(t.er)}    Total (${rate.nssfEmp + rate.nssfEr}%): UGX ${fmtN(t.total)}`],
    head: ["#", "NSSF Number", "Name", "Gross Pay", `Employee ${rate.nssfEmp}%`, `Employer ${rate.nssfEr}%`, `Total ${rate.nssfEmp + rate.nssfEr}%`],
    body: rows.map((r) => [r.no, r.nssfNumber || "—", r.name, fmtN(r.gross), fmtN(r.emp), fmtN(r.er), fmtN(r.total)])
      .concat([["", "", "TOTALS", fmtN(t.gross), fmtN(t.emp), fmtN(t.er), fmtN(t.total)]]),
    orientation: "landscape",
  });
  const exportExcel = () => downloadScheduleXlsx({
    title: "NSSF Contributions Schedule", eyebrow: "STATUTORY · NSSF",
    subtitle: `${monthLbl} · employee ${rate.nssfEmp}% + employer ${rate.nssfEr}% = ${rate.nssfEmp + rate.nssfEr}% of gross`,
    meta: [`Total remittable to NSSF: UGX ${t.total.toLocaleString("en-US")}`],
    columns: [
      { header: "#", width: 5 }, { header: "NSSF Number", width: 16 }, { header: "Name", width: 24 },
      { header: "Gross Pay", money: true }, { header: `Employee ${rate.nssfEmp}%`, money: true },
      { header: `Employer ${rate.nssfEr}%`, money: true }, { header: `Total ${rate.nssfEmp + rate.nssfEr}%`, money: true },
    ],
    rows: rows.map((r) => [r.no, r.nssfNumber || "—", r.name, r.gross, r.emp, r.er, r.total]),
    totalsRow: ["", "", "TOTALS", t.gross, t.emp, t.er, t.total],
    filename: `GLA-NSSF-Schedule-${month}.xlsx`,
  });

  return (
    <>
      <ReportMonthPicker month={month} setMonth={setMonth} store={ctx.store} source={snap.source} />
      <ReportKpis items={[
        <StatCard key="1" Icon={Users} label="Staff on schedule" value={rows.length} meta={monthLbl} tone="brand" />,
        <StatCard key="2" Icon={Building2} label={`Employee (${rate.nssfEmp}%)`} value={ugxShort(t.emp)} meta="deducted from staff" tone="accent" />,
        <StatCard key="3" Icon={Building2} label={`Employer (${rate.nssfEr}%)`} value={ugxShort(t.er)} meta="company contribution" tone="warning" />,
        <StatCard key="4" Icon={Check} label={`Total (${rate.nssfEmp + rate.nssfEr}%)`} value={ugxShort(t.total)} meta="remit to NSSF" tone="success" />,
      ]} />
      <Banner Icon={Building2}>NSSF Contributions Schedule for <b>{monthLbl}</b> — every active staff member's NSSF contribution: employee {rate.nssfEmp}% + employer {rate.nssfEr}% = {rate.nssfEmp + rate.nssfEr}% of gross, remitted monthly by the 15th.{missing ? ` ${missing} staff have no NSSF number on file — add it on their employee record.` : ""}</Banner>
      <Card>
        <CardHead title={`NSSF Contributions Schedule — ${monthLbl}`} right={<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Btn size="sm" onClick={exportPdf}><FileText size={14} />PDF</Btn>
          <Btn size="sm" onClick={exportExcel}><Download size={14} />Excel</Btn>
          <Btn size="sm" onClick={exportCsv}><Download size={14} />CSV</Btn>
        </div>} />
        <DataTable
          columns={[
            { label: "NSSF Number", render: (r) => r.nssfNumber ? <span className="mono" style={{ fontSize: 12 }}>{r.nssfNumber}</span> : <span style={{ color: "var(--danger)", fontSize: 12 }}>Missing</span> },
            { label: "Name", render: (r) => <div><div style={{ fontWeight: 600 }}>{r.name}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{r.id} · {r.department}</div></div> },
            { label: "Gross pay", num: true, render: (r) => fmtN(r.gross) },
            { label: `Employee ${rate.nssfEmp}%`, num: true, render: (r) => fmtN(r.emp) },
            { label: `Employer ${rate.nssfEr}%`, num: true, render: (r) => fmtN(r.er) },
            { label: `Total ${rate.nssfEmp + rate.nssfEr}%`, num: true, render: (r) => <span style={{ fontWeight: 700, color: "var(--success)" }}>{fmtN(r.total)}</span> },
          ]}
          rows={rows}
          empty="No active staff."
        />
      </Card>
    </>
  );
}

// Searchable staff picker (type-ahead combobox). Filters by name or staff ID;
// click or Enter to select. Falls back to the full list when the box is empty.
function EmployeeSearch({ employees, value, onSelect, placeholder = "Search name or staff ID…" }) {
  const selected = employees.find((e) => e.id === value) || null;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const boxRef = useRef(null);

  useEffect(() => {
    const onDoc = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const q = query.trim().toLowerCase();
  const matches = employees.filter((e) => {
    if (!q) return true;
    return `${fullName(e)} ${e.id} ${e.department || ""}`.toLowerCase().includes(q);
  }).slice(0, 8);

  const pick = (e) => { onSelect(e.id); setQuery(""); setOpen(false); };
  const display = open ? query : (selected ? `${fullName(selected)} · ${selected.id}` : "");

  return (
    <div ref={boxRef} style={{ position: "relative" }}>
      <div style={{ position: "relative" }}>
        <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--muted)", pointerEvents: "none" }} />
        <input
          value={display}
          placeholder={selected ? `${fullName(selected)} · ${selected.id}` : placeholder}
          onFocus={() => { setOpen(true); setQuery(""); setHi(0); }}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setHi(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, matches.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
            else if (e.key === "Enter") { e.preventDefault(); if (matches[hi]) pick(matches[hi]); }
            else if (e.key === "Escape") { setOpen(false); }
          }}
          style={{ ...controlStyle, paddingLeft: 32 }}
        />
      </div>
      {open && (
        <div style={{ position: "absolute", zIndex: 30, top: "calc(100% + 4px)", left: 0, right: 0, background: "var(--surface)", border: "1px solid var(--border-strong)", borderRadius: "var(--radius-sm)", boxShadow: "var(--shadow-lg, 0 8px 24px rgba(0,0,0,.14))", maxHeight: 264, overflowY: "auto", padding: 4 }}>
          {matches.length === 0 && <div style={{ padding: "10px 12px", fontSize: 13, color: "var(--muted)" }}>No staff match “{query}”.</div>}
          {matches.map((e, i) => (
            <button key={e.id} type="button"
              onMouseEnter={() => setHi(i)}
              onMouseDown={(ev) => { ev.preventDefault(); pick(e); }}
              style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "8px 10px", borderRadius: 7, border: "none", cursor: "pointer", background: i === hi ? "var(--surface-2)" : "transparent" }}>
              <Avatar emp={e} size={28} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: "var(--text)" }}>{fullName(e)}{e.status === "Terminated" && <span style={{ color: "var(--muted)", fontWeight: 500 }}> · exited</span>}</div>
                <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{e.id} · {e.department || "—"}</div>
              </div>
              {e.id === value && <Check size={15} style={{ marginLeft: "auto", color: "var(--success)" }} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Payment Statement — a per-employee statement of every salary payment made
// within a selected date range, drawn from the locked/processed payroll runs.
function PaymentStatement({ ctx }) {
  const { store } = ctx;
  const emps = store.employees.slice().sort((a, b) => a.id.localeCompare(b.id));
  const runs = (store.payrollRuns || []).filter((r) => r.status === "Paid" || r.status === "Processed");
  const runDate = (r) => r.paidAt || r.processedAt || `${r.month}-01`;
  const runDates = runs.map(runDate).sort();
  const minDate = runDates[0] || `${CURRENT_MONTH}-01`;
  const maxDate = runDates[runDates.length - 1] || TODAY;

  const [empId, setEmpId] = useState(emps.find((e) => e.status !== "Terminated")?.id || emps[0]?.id || "");
  const [from, setFrom] = useState(minDate);
  const [to, setTo] = useState(maxDate);

  const emp = emps.find((e) => e.id === empId) || null;
  const lo = from <= to ? from : to;
  const hi = from <= to ? to : from;

  // One statement line per run whose pay date falls in the selected date range.
  const lines = runs
    .filter((r) => { const d = runDate(r); return d >= lo && d <= hi; })
    .sort((a, b) => runDate(a).localeCompare(runDate(b)))
    .map((r) => {
      const row = (r.rows || []).find((x) => x.empId === empId);
      if (!row) return null;
      const cols = r.columns || [];
      let allow = 0, other = 0;
      cols.forEach((c) => {
        const v = Number((row.custom || {})[c.id]) || 0;
        if (c.kind === "allowance") allow += v; else if (c.kind === "deduction") other += v;
      });
      return {
        month: r.month, label: monthLabel(r.month), status: r.status,
        paidAt: r.paidAt || r.processedAt || "", runId: r.id,
        gross: row.gross || 0, allow, nssf5: row.nssf5 || 0, paye: row.paye || 0,
        advance: row.advance || 0, other, net: row.net || 0,
      };
    })
    .filter(Boolean);

  const t = lines.reduce((a, l) => ({
    gross: a.gross + l.gross, allow: a.allow + l.allow, nssf5: a.nssf5 + l.nssf5,
    paye: a.paye + l.paye, advance: a.advance + l.advance, other: a.other + l.other, net: a.net + l.net,
  }), { gross: 0, allow: 0, nssf5: 0, paye: 0, advance: 0, other: 0, net: 0 });
  const totalDed = t.nssf5 + t.paye + t.advance + t.other;
  const rangeLbl = `${fmtDate(lo)} – ${fmtDate(hi)}`;
  const empLbl = emp ? `${fullName(emp)} · ${emp.id}` : "—";
  const detailMeta = emp ? [
    `Employee: ${fullName(emp)}   Staff ID: ${emp.id}   Department: ${emp.department || "—"}`,
    `TIN: ${emp.tin || "—"}   NSSF No: ${emp.nssfNumber || "—"}   Bank: ${emp.bankName || "—"} ${emp.bankAccount || ""}`.trim(),
    `Period: ${rangeLbl}   Payments: ${lines.length}   Net received: UGX ${fmtN(t.net)}`,
  ] : [];

  const exportCsv = () => {
    const out = ['"STAFF PAYMENT STATEMENT"',
      `"Employee:","${emp ? fullName(emp) : ""}","Staff ID:","${emp?.id || ""}"`,
      `"TIN:","${emp?.tin || ""}","NSSF No:","${emp?.nssfNumber || ""}"`,
      `"Bank:","${emp?.bankName || ""}","Account:","${emp?.bankAccount || ""}"`,
      `"Period:","${rangeLbl}"`, "",
      ["Period", "Status", "Paid On", "Gross", "Allowances", "NSSF 5%", "PAYE", "Advance", "Other Deductions", "Net Paid"].join(",")];
    lines.forEach((l) => out.push([l.label, l.status, l.paidAt, l.gross, l.allow, l.nssf5, l.paye, l.advance, l.other, l.net].map((x) => `"${x ?? ""}"`).join(",")));
    out.push(["TOTALS", "", "", t.gross, t.allow, t.nssf5, t.paye, t.advance, t.other, t.net].map((x) => `"${x}"`).join(","));
    downloadFile(`gla-payment-statement-${emp?.id || "staff"}-${lo}_${hi}.csv`, out.join("\n"));
  };
  const exportPdf = () => downloadReportPdf({
    filename: `GLA-Payment-Statement-${emp?.id || "staff"}-${lo}_${hi}.pdf`,
    eyebrow: "Payroll · Payment Statement",
    signatories: PAYROLL_SIGNATORIES,
    title: "Staff Payment Statement",
    subtitle: `${empLbl} · ${rangeLbl}`,
    meta: detailMeta,
    head: ["Period", "Status", "Gross", "Allow.", "NSSF 5%", "PAYE", "Advance", "Other", "Net Paid"],
    body: lines.map((l) => [l.label, l.status, fmtN(l.gross), fmtN(l.allow), fmtN(l.nssf5), fmtN(l.paye), fmtN(l.advance), fmtN(l.other), fmtN(l.net)])
      .concat([["TOTALS", "", fmtN(t.gross), fmtN(t.allow), fmtN(t.nssf5), fmtN(t.paye), fmtN(t.advance), fmtN(t.other), fmtN(t.net)]]),
    orientation: "landscape",
  });
  const exportExcel = () => downloadScheduleXlsx({
    title: "Staff Payment Statement", eyebrow: "PAYROLL · PAYMENT STATEMENT",
    subtitle: `${empLbl} · ${rangeLbl}`,
    meta: detailMeta,
    columns: [
      { header: "Period", width: 18 }, { header: "Status", width: 12 }, { header: "Paid On", width: 13 },
      { header: "Gross", money: true }, { header: "Allowances", money: true }, { header: "NSSF 5%", money: true },
      { header: "PAYE", money: true }, { header: "Advance", money: true }, { header: "Other Ded.", money: true }, { header: "Net Paid", money: true },
    ],
    rows: lines.map((l) => [l.label, l.status, l.paidAt, l.gross, l.allow, l.nssf5, l.paye, l.advance, l.other, l.net]),
    totalsRow: ["TOTALS", "", "", t.gross, t.allow, t.nssf5, t.paye, t.advance, t.other, t.net],
    filename: `GLA-Payment-Statement-${emp?.id || "staff"}-${lo}_${hi}.xlsx`,
    signatories: PAYROLL_SIGNATORIES,
  });

  const canExport = lines.length > 0 && emp;
  return (
    <>
      <Card>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px 16px", alignItems: "end" }}>
          <Field label="Staff member">
            <EmployeeSearch employees={emps} value={empId} onSelect={setEmpId} />
          </Field>
          <Field label="From date"><Input type="date" value={from} min={minDate} max={maxDate} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To date"><Input type="date" value={to} min={minDate} max={maxDate} onChange={(e) => setTo(e.target.value)} /></Field>
        </div>
      </Card>
      <ReportKpis items={[
        <StatCard key="1" Icon={CalendarCheck} label="Payments in range" value={lines.length} meta={rangeLbl} tone="brand" />,
        <StatCard key="2" Icon={Wallet} label="Total gross" value={ugxShort(t.gross)} meta="earnings" tone="accent" />,
        <StatCard key="3" Icon={Coins} label="Total deductions" value={ugxShort(totalDed)} meta="NSSF + PAYE + advances + other" tone="warning" />,
        <StatCard key="4" Icon={Banknote} label="Net received" value={ugxShort(t.net)} meta="paid to bank" tone="success" />,
      ]} />
      <Banner Icon={Banknote}>Payment Statement for <b>{empLbl}</b> — every salary payment with a pay date between <b>{fmtDate(lo)}</b> and <b>{fmtDate(hi)}</b>, with the full earnings and deductions breakdown per month. Search for a staff member and pick the date range above, then export the branded statement.{lines.length === 0 ? " No processed payments fall in this range for this staff member." : ""}</Banner>
      <Card>
        <CardHead title={`Payment Statement — ${emp ? fullName(emp) : "—"}`} sub={rangeLbl} right={<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Btn size="sm" disabled={!canExport} onClick={exportPdf}><FileText size={14} />PDF</Btn>
          <Btn size="sm" disabled={!canExport} onClick={exportExcel}><Download size={14} />Excel</Btn>
          <Btn size="sm" disabled={!canExport} onClick={exportCsv}><Download size={14} />CSV</Btn>
        </div>} />
        {emp && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 22px", padding: "0 4px 12px", fontSize: 12.5, color: "var(--text-2)" }}>
            <span><b style={{ color: "var(--muted)", fontWeight: 600 }}>TIN</b> {emp.tin || "—"}</span>
            <span><b style={{ color: "var(--muted)", fontWeight: 600 }}>NSSF</b> {emp.nssfNumber || "—"}</span>
            <span><b style={{ color: "var(--muted)", fontWeight: 600 }}>Bank</b> {emp.bankName || "—"} {emp.bankAccount || ""}</span>
            <span><b style={{ color: "var(--muted)", fontWeight: 600 }}>Dept</b> {emp.department || "—"}</span>
          </div>
        )}
        <DataTable
          columns={[
            { label: "Period", render: (l) => <div><div style={{ fontWeight: 600 }}>{l.label}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{l.status === "Paid" ? `Paid ${fmtDate(l.paidAt)}` : "Processed"}</div></div> },
            { label: "Gross", num: true, render: (l) => fmtN(l.gross) },
            { label: "Allow.", num: true, render: (l) => l.allow ? <span style={{ color: "var(--success)" }}>{fmtN(l.allow)}</span> : "—" },
            { label: "NSSF 5%", num: true, render: (l) => fmtN(l.nssf5) },
            { label: "PAYE", num: true, render: (l) => fmtN(l.paye) },
            { label: "Advance", num: true, render: (l) => l.advance ? fmtN(l.advance) : "—" },
            { label: "Other", num: true, render: (l) => l.other ? fmtN(l.other) : "—" },
            { label: "Net paid", num: true, render: (l) => <span style={{ fontWeight: 700, color: "var(--success)" }}>{fmtN(l.net)}</span> },
          ]}
          rows={lines}
          empty="No payments in the selected range."
        />
        {lines.length > 0 && (
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 24, padding: "12px 6px 2px", fontSize: 13, flexWrap: "wrap" }}>
            <span style={{ color: "var(--muted)" }}>Total gross <b style={{ color: "var(--text)" }}>{fmtN(t.gross)}</b></span>
            <span style={{ color: "var(--muted)" }}>Total deductions <b style={{ color: "var(--warning)" }}>{fmtN(totalDed)}</b></span>
            <span style={{ color: "var(--muted)" }}>Net received <b style={{ color: "var(--success)" }}>{fmtN(t.net)}</b></span>
          </div>
        )}
      </Card>
    </>
  );
}

// PAYE Deduction Schedule — the monthly PAYE (income tax) return for all staff,
// computed from each employee's gross using the URA resident individual bands.
function PayeReport({ ctx }) {
  const [month, setMonth] = useState(CURRENT_MONTH);
  const snap = staffStatutoryRows(ctx.store, month);
  const rows = snap.rows.map((r, i) => {
    const rate = r.gross ? r.paye / r.gross : 0;
    return { no: i + 1, id: r.id, name: r.name, tin: r.tin, department: r.department, gross: r.gross, paye: r.paye, rate };
  });
  const t = rows.reduce((a, r) => ({ gross: a.gross + r.gross, paye: a.paye + r.paye }), { gross: 0, paye: 0 });
  const effRate = t.gross ? t.paye / t.gross : 0;
  const taxpayers = rows.filter((r) => r.paye > 0).length;
  const missing = rows.filter((r) => !r.tin).length;
  const monthLbl = monthLabel(month);
  const pct = (r) => `${(r * 100).toFixed(1)}%`;

  const exportCsv = () => {
    const lines = ['"PAYE DEDUCTION SCHEDULE"', `"Period:","${monthLbl}"`, "",
      ["No", "TIN", "Name", "Staff ID", "Department", "Gross Pay", "PAYE", "Effective Rate"].join(",")];
    rows.forEach((r) => lines.push([r.no, r.tin, r.name, r.id, r.department, r.gross, r.paye, pct(r.rate)].map((x) => `"${x ?? ""}"`).join(",")));
    lines.push(["", "", "TOTALS", "", "", t.gross, t.paye, pct(effRate)].map((x) => `"${x}"`).join(","));
    downloadFile(`gla-paye-schedule-${month}.csv`, lines.join("\n"));
  };
  const exportPdf = () => downloadReportPdf({
    filename: `GLA-PAYE-Schedule-${month}.pdf`,
    eyebrow: "Statutory · PAYE",
    signatories: SIGNATORIES,
    title: "PAYE Deduction Schedule",
    subtitle: `${monthLbl} · ${rows.length} staff · ${taxpayers} taxable`,
    meta: [`Total PAYE remittable to URA: UGX ${fmtN(t.paye)}    Total gross: UGX ${fmtN(t.gross)}    Effective rate: ${pct(effRate)}`],
    head: ["#", "TIN", "Name", "Gross Pay", "PAYE", "Rate"],
    body: rows.map((r) => [r.no, r.tin || "—", r.name, fmtN(r.gross), fmtN(r.paye), pct(r.rate)])
      .concat([["", "", "TOTALS", fmtN(t.gross), fmtN(t.paye), pct(effRate)]]),
    orientation: "landscape",
  });
  const exportExcel = () => downloadScheduleXlsx({
    title: "PAYE Deduction Schedule", eyebrow: "STATUTORY · PAYE",
    subtitle: `${monthLbl} · income tax on emoluments, URA resident individual bands`,
    meta: [`Total PAYE remittable to URA: UGX ${t.paye.toLocaleString("en-US")}`],
    columns: [
      { header: "#", width: 5 }, { header: "TIN", width: 16 }, { header: "Name", width: 24 },
      { header: "Department", width: 20 }, { header: "Gross Pay", money: true },
      { header: "PAYE", money: true }, { header: "Effective Rate", align: "right", width: 14 },
    ],
    rows: rows.map((r) => [r.no, r.tin || "—", r.name, r.department, r.gross, r.paye, pct(r.rate)]),
    totalsRow: ["", "", "TOTALS", "", t.gross, t.paye, pct(effRate)],
    filename: `GLA-PAYE-Schedule-${month}.xlsx`,
  });

  return (
    <>
      <ReportMonthPicker month={month} setMonth={setMonth} store={ctx.store} source={snap.source} />
      <ReportKpis items={[
        <StatCard key="1" Icon={Users} label="Staff on schedule" value={rows.length} meta={`${taxpayers} above tax-free threshold`} tone="brand" />,
        <StatCard key="2" Icon={Wallet} label="Total gross" value={ugxShort(t.gross)} meta={monthLbl} tone="accent" />,
        <StatCard key="3" Icon={FileText} label="Total PAYE" value={ugxShort(t.paye)} meta="remit to URA" tone="warning" />,
        <StatCard key="4" Icon={Check} label="Effective rate" value={pct(effRate)} meta="PAYE ÷ gross" tone="success" />,
      ]} />
      <Banner Icon={FileText}>PAYE Deduction Schedule for <b>{monthLbl}</b> — income tax withheld from every active staff member's emoluments, computed on the URA resident individual bands (tax-free up to UGX 335,000; then 20% / 25% / 30%, plus 10% on taxable income above UGX 10m) under the Income Tax (Amendment) Act, 2026, effective 1 July 2026. Staff for whom Global Link is a secondary employer are taxed at a flat 40% (set per person on their employee record). Remit to URA by the 15th.{missing ? ` ${missing} staff have no TIN on file — add it on their employee record.` : ""}</Banner>
      <Card>
        <CardHead title={`PAYE Deduction Schedule — ${monthLbl}`} right={<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Btn size="sm" onClick={exportPdf}><FileText size={14} />PDF</Btn>
          <Btn size="sm" onClick={exportExcel}><Download size={14} />Excel</Btn>
          <Btn size="sm" onClick={exportCsv}><Download size={14} />CSV</Btn>
        </div>} />
        <DataTable
          columns={[
            { label: "TIN", render: (r) => r.tin ? <span className="mono" style={{ fontSize: 12 }}>{r.tin}</span> : <span style={{ color: "var(--danger)", fontSize: 12 }}>Missing</span> },
            { label: "Name", render: (r) => <div><div style={{ fontWeight: 600 }}>{r.name}</div><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{r.id} · {r.department}</div></div> },
            { label: "Gross pay", num: true, render: (r) => fmtN(r.gross) },
            { label: "PAYE", num: true, render: (r) => <span style={{ fontWeight: 700, color: "var(--warning)" }}>{fmtN(r.paye)}</span> },
            { label: "Rate", num: true, render: (r) => <span style={{ color: "var(--muted)", fontSize: 12 }}>{pct(r.rate)}</span> },
          ]}
          rows={rows}
          empty="No active staff."
        />
      </Card>
    </>
  );
}

// Deep-dive analysis of ONE staff member's attendance over the report period:
// headline stats, an arrival-time trend against the late threshold, and a
// leave-aware day-by-day breakdown, with per-person PDF/CSV export.
function StaffAttendanceAnalysis({ ctx, emp, start, end, weekdays, periodLabel, onClose }) {
  const recsAll = (ctx.store.attendance || []).filter((a) => a.empId === emp.id && a.date >= start && a.date <= end);
  const leaveFor = (dt) => (ctx.store.leave || []).find((l) => l.empId === emp.id && l.status === "Approved" && dt >= l.startDate && dt <= l.endDate);
  // Shared GLA rules: Mon–Sat, first clock-in by 08:30, inside a fence.
  const R = analyseAttendance({ recs: recsAll, days: weekdays.filter((dt) => dt <= TODAY), leaveFor, employmentDate: emp.employmentDate || "" });
  const days = R.days.map((d) => ({ ...d, first: d.ins[0] || null, lastOut: d.ins.map((x) => x.clockOut).filter(Boolean).sort().pop() || "" }));
  const has = (...st) => (d) => st.includes(d.status);
  const presentDays = days.filter((d) => d.ins.length);
  const lateDays = days.filter(has("Late"));
  const leaveDays = days.filter(has("Leave"));
  const absentDays = days.filter(has("Absent"));
  const expected = R.expected, rate = R.rate, punct = R.punct;
  const inMins = R.inMins;
  const avgIn = R.avgInMin == null ? "—" : minutesToTime(R.avgInMin);
  const earliest = inMins.length ? minutesToTime(Math.min(...inMins)) : "—";
  const latest = inMins.length ? minutesToTime(Math.max(...inMins)) : "—";
  const otTotal = recsAll.reduce((t, a) => t + (Number(a.overtime) || 0), 0);
  const geoPct = R.geoPct;
  let streak = 0, best = 0;
  days.forEach((d) => { if (d.attended) { streak++; best = Math.max(best, streak); } else if (d.status !== "Leave") streak = 0; });

  const tone = { "On time": "success", Late: "warning", "Outside fence": "info", Leave: "muted", Absent: "danger" };
  const wd = (dt) => new Date(dt + "T00:00:00").toLocaleDateString("en-US", { weekday: "short" });

  // Arrival-time dot chart (06:00–11:00 window) with the late-after line.
  const Chart = () => {
    const y0 = 360, y1 = 660, padL = 38, padR = 10, padT = 10, padB = 22, H = 158;
    const W = Math.max(360, days.length * 26 + padL + padR);
    const yOf = (m) => padT + (H - padT - padB) * (Math.max(y0, Math.min(y1, m)) - y0) / (y1 - y0);
    const xOf = (i) => padL + (days.length <= 1 ? (W - padL - padR) / 2 : (W - padL - padR) * i / (days.length - 1));
    const thrY = yOf(LATE_THRESHOLD_MIN);
    return (
      <div style={{ overflowX: "auto" }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: "block" }}>
          {[420, 480, 540, 600].map((m) => (
            <g key={m}>
              <line x1={padL} y1={yOf(m)} x2={W - padR} y2={yOf(m)} stroke="var(--border)" strokeWidth="1" />
              <text x={padL - 6} y={yOf(m) + 3} textAnchor="end" fontSize="9" fill="var(--muted)">{minutesToTime(m)}</text>
            </g>
          ))}
          <line x1={padL} y1={thrY} x2={W - padR} y2={thrY} stroke="var(--warning)" strokeWidth="1.2" strokeDasharray="4 3" />
          <text x={W - padR} y={thrY - 4} textAnchor="end" fontSize="8.5" fill="var(--warning)" fontWeight="700">late after {minutesToTime(LATE_THRESHOLD_MIN)}</text>
          {days.map((d, i) => {
            const x = xOf(i);
            if (d.inMin != null) {
              const col = d.status === "Late" ? "var(--warning)" : d.status === "Outside fence" ? "var(--info)" : "var(--success)";
              return <circle key={i} cx={x} cy={yOf(d.inMin)} r="4" fill={col} stroke="#fff" strokeWidth="1"><title>{`${fmtDate(d.dt)} · in ${minutesToTime(d.inMin)} · ${d.status}`}</title></circle>;
            }
            const col = d.status === "Leave" ? "var(--muted)" : "var(--danger)";
            return <g key={i}><rect x={x - 3} y={H - padB - 6} width="6" height="6" rx="1.5" fill={col} opacity="0.75"><title>{`${fmtDate(d.dt)} · ${d.status}`}</title></rect></g>;
          })}
        </svg>
      </div>
    );
  };

  const exportCsv = () => {
    const head = ["Date", "Day", "First clock-in", "Last clock-out", "Site", "Geo-fence", "Status", "OT (h)"];
    const lines = [head.join(",")].concat(days.map((d) => [d.dt, wd(d.dt), d.first?.clockIn || "", d.lastOut, d.a?.geoSite || d.a?.site || (d.status === "Leave" ? `${d.lv?.type} leave` : ""), d.a ? (geoVerdictOf(d.a) || "") : "", d.status, d.a?.overtime || 0].map((x) => `"${x ?? ""}"`).join(",")));
    downloadFile(`GLA-Attendance-${emp.id}-${start}_to_${end}.csv`, lines.join("\n"));
  };
  const geoWord = { in: "Within", near: "Weak GPS", out: "Outside" };
  const exportPdf = () => downloadReportPdf({
    filename: `GLA-Attendance-${emp.id}-${start}_to_${end}.pdf`,
    eyebrow: "Attendance",
    title: `Attendance Analysis — ${fullName(emp)}`,
    subtitle: `${emp.id} · ${emp.jobTitle || emp.position || ""} · ${fmtDate(start)} → ${fmtDate(end)}`,
    meta: [`Attendance ${rate}% (${R.attended}/${expected} days on time, in fence)   Punctuality ${punct}%   Avg in ${avgIn}   Late ${lateDays.length}   Outside fence ${R.outside}   Absent ${absentDays.length}   Leave ${leaveDays.length}   Geo ${geoPct == null ? "—" : geoPct + "%"}   OT ${otTotal.toFixed(1)}h`],
    head: ["Date", "Day", "In", "Out", "Site", "Geo", "Status", "OT"],
    body: days.map((d) => [fmtDate(d.dt), wd(d.dt), d.first?.clockIn || "—", d.lastOut || "—", d.a?.geoSite || d.a?.site || (d.status === "Leave" ? `${d.lv?.type} leave` : "—"), d.a ? (geoWord[geoVerdictOf(d.a)] || "—") : "—", d.status, d.a?.overtime ? String(d.a.overtime) : "—"]),
    orientation: "landscape",
  });

  const footer = (
    <>
      <Btn onClick={onClose}>Close</Btn>
      <Btn onClick={exportCsv}><Download size={14} />CSV</Btn>
      <Btn variant="primary" onClick={exportPdf}><FileText size={14} />PDF</Btn>
    </>
  );
  const th = { textAlign: "left", padding: "8px 10px", fontSize: 10.5, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-2)", borderBottom: "1.5px solid var(--border-strong)", position: "sticky", top: 0, background: "var(--bg-elevated)", whiteSpace: "nowrap" };
  const td = { padding: "8px 10px", fontSize: 12.5, color: "var(--text)", borderBottom: "1px solid var(--border)", verticalAlign: "middle" };

  return (
    <Modal wide title="Attendance analysis" sub={`${fullName(emp)} · ${emp.id} · ${periodLabel}`} onClose={onClose} footer={footer}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <Avatar emp={emp} size={44} />
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text)" }}>{fullName(emp)}</div>
          <div style={{ fontSize: 12.5, color: "var(--text-2)" }}>{emp.jobTitle || emp.position || "—"} · {emp.department || "—"}</div>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ fontSize: 12, color: "var(--text-2)", textAlign: "right" }}>{fmtDate(start)} → {fmtDate(end)}<div style={{ color: "var(--muted)" }}>{days.length} working days (Mon–Sat)</div></div>
      </div>

      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={Check} label="Attendance rate" value={rate + "%"} meta={`${R.attended} of ${expected} days on time, in fence`} tone={rate >= 90 ? "success" : rate >= 75 ? "warning" : "danger"} />
        <StatCard Icon={Timer} label="Punctuality" value={punct + "%"} meta={`${lateDays.length} late of ${presentDays.length} days worked`} tone={punct >= 85 ? "success" : "warning"} />
        <StatCard Icon={Clock} label="Avg clock-in" value={avgIn} meta={`${earliest}–${latest} range`} tone="brand" />
        <StatCard Icon={TrendingUp} label="Overtime" value={otTotal.toFixed(1) + " h"} meta={`best streak ${best} day${best === 1 ? "" : "s"}`} tone="accent" />
        <StatCard Icon={LocateFixed} label="Geo-verified" value={geoPct == null ? "—" : geoPct + "%"} meta={`${R.geoIn} of ${R.clockIns} clock-ins inside · ${absentDays.length} absent`} tone={geoPct == null ? "muted" : geoPct >= 90 ? "success" : "warning"} />
      </div>

      <Card style={{ marginBottom: 16 }}>
        <CardHead title="Arrival-time trend" right={<span style={{ fontSize: 11, color: "var(--muted)" }}>clock-in time each working day</span>} />
        <div style={{ padding: "12px 16px" }}>
          {inMins.length ? <Chart /> : <div style={{ color: "var(--muted)", fontSize: 13, padding: "10px 0" }}>No clock-ins recorded in this period.</div>}
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 8, fontSize: 11.5, color: "var(--text-2)" }}>
            {[["On time", "var(--success)"], ["Late", "var(--warning)"], ["Outside fence", "var(--info)"], ["Absent", "var(--danger)"]].map(([l, c]) => (
              <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 9, height: 9, borderRadius: "50%", background: c }} />{l}</span>
            ))}
          </div>
        </div>
      </Card>

      <Card>
        <CardHead title="Day-by-day" right={<span style={{ fontSize: 11, color: "var(--muted)" }}>{days.length} working days</span>} />
        <div style={{ maxHeight: 320, overflowY: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr><th style={th}>Date</th><th style={th}>In</th><th style={th}>Out</th><th style={th}>Site</th><th style={th}>Geo-fence</th><th style={th}>Status</th><th style={{ ...th, textAlign: "right" }}>OT</th></tr>
            </thead>
            <tbody>
              {days.slice().reverse().map((d, i) => (
                <tr key={i} style={{ background: d.status === "Absent" ? "color-mix(in srgb, var(--danger) 7%, transparent)" : undefined }}>
                  <td style={td}><span style={{ fontWeight: 600 }}>{wd(d.dt)}</span> <span style={{ color: "var(--text-2)" }}>{fmtDate(d.dt)}</span></td>
                  <td style={td} className="mono">{d.first?.clockIn || "—"}{d.ins.length > 1 && <span style={{ color: "var(--muted)", fontSize: 11 }}> +{d.ins.length - 1}</span>}</td>
                  <td style={td} className="mono">{d.lastOut || "—"}</td>
                  <td style={td}>{d.a?.geoSite || d.a?.site || (d.status === "Leave" ? <span style={{ color: "var(--text-2)" }}>{d.lv?.type} leave</span> : "—")}</td>
                  <td style={td}>{d.a ? <GeoPill a={d.a} short /> : <span style={{ color: "var(--muted)" }}>—</span>}</td>
                  <td style={td}><Pill tone={tone[d.status] || "muted"}>{d.status}</Pill></td>
                  <td style={{ ...td, textAlign: "right" }} className="mono">{d.a?.overtime ? Number(d.a.overtime).toFixed(1) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </Modal>
  );
}

/* ------------------------- Daily clock-in register ------------------------
   Every staff member's attendance for ONE chosen day: who clocked in and when,
   clock-out, hours, site and geo-fence result — plus who is on leave and who
   hasn't clocked in. Exports to PDF, Excel and CSV, or prints. */
const geoVerdictText = (a) => {
  if (!a || a.lat == null) return "No GPS";
  const v = geoVerdictOf(a);
  return v === "in" ? "Within fence" : v === "near" ? "Within (weak GPS)" : "Outside fence";
};
function DailyRegister({ ctx }) {
  const { store } = ctx;
  const [date, setDate] = useState(TODAY);
  const [filter, setFilter] = useState("all");
  const [dept, setDept] = useState("");
  const [q, setQ] = useState("");
  const [sortBy, setSortBy] = useState("time");

  const shift = (n) => { const d = new Date(date + "T00:00:00"); d.setDate(d.getDate() + n); const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; if (iso <= TODAY) setDate(iso); };
  const wd = new Date(date + "T00:00:00").getDay();
  const weekend = wd === 0; // Sunday is the only non-working day (Mon–Sat)
  const dayLabel = new Date(date + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });

  // Staff on the register that day: not terminated, and employed by then.
  const emps = store.employees.filter((e) => e.status !== "Terminated" && (!e.employmentDate || e.employmentDate <= date));
  const dayRecs = (store.attendance || []).filter((a) => a.date === date);
  const byEmp = {};
  dayRecs.forEach((a) => { (byEmp[a.empId] = byEmp[a.empId] || []).push(a); });
  // Records for people no longer on the register still belong on the day's list.
  const extraIds = Object.keys(byEmp).filter((id) => !emps.some((e) => e.id === id));

  const leaveOn = (empId) => (store.leave || []).find((l) => l.empId === empId && l.status === "Approved" && l.startDate <= date && date <= l.endDate);
  const rowFor = (empId, e) => {
    const rs = (byEmp[empId] || []).slice().sort((a, b) => String(a.clockIn || "99").localeCompare(String(b.clockIn || "99")));
    const ins = rs.filter((a) => a.clockIn && a.status !== "Absent");
    const first = ins[0] || null;
    const outs = rs.map((a) => a.clockOut).filter(Boolean).sort();
    const lastOut = outs.length ? outs[outs.length - 1] : "";
    const lv = leaveOn(empId);
    let status, tone, rank;
    if (first) {
      const late = timeToMinutes(first.clockIn) > LATE_THRESHOLD_MIN;
      status = late ? "Late" : "On time"; tone = late ? "warning" : "success"; rank = 0;
    } else if (rs.some((a) => a.status === "Absent")) { status = "Absent"; tone = "danger"; rank = 2; }
    else if (lv) { status = LEAVE_TYPES[lv.type]?.duty ? `On duty · ${lv.type}` : `On leave · ${lv.type}`; tone = "info"; rank = 1; }
    else if (weekend) { status = "Sunday (day off)"; tone = "muted"; rank = 3; }
    else { status = "Not clocked in"; tone = "danger"; rank = 2; }
    const mins = first && lastOut ? timeToMinutes(lastOut) - timeToMinutes(first.clockIn) : null;
    return {
      empId, e, name: e ? fullName(e) : `${empId} (not on register)`, dept: e ? e.department : "", job: e ? e.jobTitle : "",
      rec: first, clockIn: first ? first.clockIn : "", clockOut: lastOut, hours: mins != null && mins > 0 ? (mins / 60).toFixed(1) : "",
      site: first ? (first.geoSite || first.site || "") : "", geo: first ? geoVerdictText(first) : "",
      dist: first && first.distanceM != null ? Math.round(first.distanceM) : "", acc: first && first.accuracy != null ? Math.round(first.accuracy) : "",
      count: ins.length, status, tone, rank, late: status === "Late", outside: !!(first && first.lat != null && geoVerdictOf(first) === "out"),
      confirmed: !!(first && first.siteConfirmedByUser),
    };
  };
  const all = [...emps.map((e) => rowFor(e.id, e)), ...extraIds.map((id) => rowFor(id, null))];

  const clocked = all.filter((r) => r.rank === 0);
  const sum = {
    staff: emps.length, clocked: clocked.length,
    onTime: clocked.filter((r) => !r.late).length, late: clocked.filter((r) => r.late).length,
    leave: all.filter((r) => r.rank === 1).length, notIn: all.filter((r) => r.status === "Not clocked in" || r.status === "Absent").length,
    outside: all.filter((r) => r.outside).length,
  };
  const avgIn = clocked.length ? minutesToTime(clocked.reduce((s, r) => s + timeToMinutes(r.clockIn), 0) / clocked.length) : "—";

  let rows = all;
  if (filter === "clocked") rows = rows.filter((r) => r.rank === 0);
  if (filter === "late") rows = rows.filter((r) => r.late);
  if (filter === "notin") rows = rows.filter((r) => r.status === "Not clocked in" || r.status === "Absent");
  if (filter === "leave") rows = rows.filter((r) => r.rank === 1);
  if (filter === "outside") rows = rows.filter((r) => r.outside);
  if (dept) rows = rows.filter((r) => r.dept === dept);
  if (q.trim()) { const t = q.trim().toLowerCase(); rows = rows.filter((r) => [r.name, r.empId, r.job, r.site].join(" ").toLowerCase().includes(t)); }
  rows = rows.slice().sort(sortBy === "name"
    ? (a, b) => a.name.localeCompare(b.name)
    : (a, b) => a.rank - b.rank || String(a.clockIn || "99").localeCompare(String(b.clockIn || "99")) || a.name.localeCompare(b.name));

  const filterLabel = { all: "All staff", clocked: "Clocked in", late: "Late arrivals", notin: "Not clocked in", leave: "On leave / duty", outside: "Outside geo-fence" }[filter];
  const scope = [filterLabel, dept].filter(Boolean).join(" · ");
  const summaryLine = `On register: ${sum.staff}   Clocked in: ${sum.clocked} (on time ${sum.onTime}, late ${sum.late})   On leave: ${sum.leave}   Not clocked in: ${sum.notIn}   Outside fence: ${sum.outside}   Avg clock-in: ${avgIn}`;
  const fileTag = `${date}${filter !== "all" ? "-" + filter : ""}`;

  const exportCsv = () => {
    const head = ["#", "Staff ID", "Name", "Department", "Job title", "Status", "Clock in", "Clock out", "Hours", "Site", "Site chosen by staff", "Geo-fence", "Distance (m)", "GPS accuracy (m)", "Clock-ins that day"];
    const lines = [`"Daily Clock-in Register — ${dayLabel}"`, `"${scope}"`, `"${summaryLine}"`, "", head.join(",")]
      .concat(rows.map((r, i) => [i + 1, r.empId, r.name, r.dept, r.job, r.status, r.clockIn, r.clockOut, r.hours, r.site, r.confirmed ? "Yes" : "", r.geo, r.dist, r.acc, r.count || ""].map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")));
    downloadFile(`gla-daily-register-${fileTag}.csv`, lines.join("\n"));
  };
  const exportPdf = () => downloadReportPdf({
    filename: `GLA-Daily-Register-${fileTag}.pdf`,
    eyebrow: "Attendance · Daily Register",
    title: "Daily Clock-in Register",
    subtitle: `${dayLabel} · ${scope}`,
    meta: [summaryLine, ...(weekend ? ["Sunday - attendance not expected."] : [])],
    head: ["#", "Staff ID", "Name", "Department", "Status", "In", "Out", "Hours", "Site", "Geo-fence"],
    body: rows.map((r, i) => [i + 1, r.empId, r.name, r.dept, r.status, r.clockIn || "—", r.clockOut || "—", r.hours || "—", r.site || "—", r.geo || "—"]),
    orientation: "landscape",
  });
  const exportExcel = () => downloadScheduleXlsx({
    title: "Daily Clock-in Register", eyebrow: "ATTENDANCE · DAILY REGISTER",
    subtitle: `${dayLabel} · ${scope}`,
    meta: [summaryLine],
    columns: [
      { header: "#", width: 5 }, { header: "Staff ID", width: 11 }, { header: "Name", width: 26 }, { header: "Department", width: 28 },
      { header: "Status", width: 22 }, { header: "Clock in", width: 10 }, { header: "Clock out", width: 10 }, { header: "Hours", width: 8 },
      { header: "Site", width: 28 }, { header: "Geo-fence", width: 18 },
    ],
    rows: rows.map((r, i) => [i + 1, r.empId, r.name, r.dept, r.status, r.clockIn || "—", r.clockOut || "—", r.hours || "—", r.site || "—", r.geo || "—"]),
    signatories: false,
    filename: `GLA-Daily-Register-${fileTag}.xlsx`,
  });
  const depts = [...new Set(all.map((r) => r.dept).filter(Boolean))].sort();

  return (
    <>
      <Toolbar>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Btn size="sm" onClick={() => shift(-1)} title="Previous day"><ChevronLeft size={15} /></Btn>
          <Input type="date" value={date} max={TODAY} onChange={(e) => e.target.value && setDate(e.target.value > TODAY ? TODAY : e.target.value)} style={{ width: 160 }} />
          <Btn size="sm" onClick={() => shift(1)} disabled={date >= TODAY} title="Next day"><ChevronRight size={15} /></Btn>
          {date !== TODAY && <Btn size="sm" onClick={() => setDate(TODAY)}>Today</Btn>}
        </div>
        <div style={{ fontSize: 13, color: "var(--text-2)" }}><b style={{ color: "var(--text)" }}>{dayLabel}</b>{weekend && <span style={{ marginLeft: 8 }}><Pill tone="muted">Sunday · day off</Pill></span>}</div>
        <div style={{ flex: 1 }} />
        <Btn onClick={exportPdf}><FileText size={15} />PDF</Btn>
        <Btn onClick={exportExcel}><Download size={15} />Excel</Btn>
        <Btn onClick={exportCsv}><Download size={15} />CSV</Btn>
        <Btn onClick={() => window.print()}><Printer size={15} />Print</Btn>
      </Toolbar>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={Users} label="On register" value={sum.staff} meta="active staff that day" tone="brand" />
        <StatCard Icon={Check} label="Clocked in" value={sum.clocked} meta={`avg ${avgIn}`} tone="success" />
        <StatCard Icon={Timer} label="Late" value={sum.late} meta={`after ${minutesToTime(LATE_THRESHOLD_MIN)}`} tone={sum.late ? "warning" : "success"} />
        <StatCard Icon={CalendarDays} label="On leave / duty" value={sum.leave} meta="approved leave" tone="accent" />
        <StatCard Icon={X} label="Not clocked in" value={sum.notIn} meta={weekend ? "Sunday" : "no record"} tone={sum.notIn && !weekend ? "danger" : "brand"} />
        <StatCard Icon={LocateFixed} label="Outside fence" value={sum.outside} meta="clock-ins off-site" tone={sum.outside ? "warning" : "success"} />
      </div>

      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Search name, ID, job or site…" />
        <Select value={filter} onChange={(e) => setFilter(e.target.value)} style={{ width: "auto" }} options={[
          { value: "all", label: `All staff (${all.length})` }, { value: "clocked", label: `Clocked in (${sum.clocked})` },
          { value: "late", label: `Late arrivals (${sum.late})` }, { value: "notin", label: `Not clocked in (${sum.notIn})` },
          { value: "leave", label: `On leave / duty (${sum.leave})` }, { value: "outside", label: `Outside geo-fence (${sum.outside})` },
        ]} />
        {depts.length > 1 && <Select value={dept} onChange={(e) => setDept(e.target.value)} style={{ width: "auto" }} options={[{ value: "", label: "All departments" }, ...depts]} />}
        <Select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ width: "auto" }} options={[{ value: "time", label: "Sort: clock-in time" }, { value: "name", label: "Sort: name" }]} />
      </Toolbar>

      <Card>
        <CardHead title={`Daily Clock-in Register — ${fmtDate(date)}`} right={<span style={{ fontSize: 12, color: "var(--muted)" }}>{rows.length} of {all.length} staff · {scope}</span>} />
        <DataTable
          columns={[
            { label: "#", render: (r) => <span className="mono" style={{ color: "var(--muted)" }}>{rows.indexOf(r) + 1}</span> },
            { label: "Employee", render: (r) => r.e ? <EmpCell emp={r.e} /> : <span style={{ color: "var(--muted)" }}>{r.name}</span> },
            { label: "Status", render: (r) => <Pill tone={r.tone}>{r.status}</Pill> },
            { label: "Clock in", render: (r) => <span className="mono" style={{ fontWeight: 600, color: r.late ? "var(--warning)" : "var(--text)" }}>{r.clockIn || "—"}</span> },
            { label: "Clock out", render: (r) => <span className="mono">{r.clockOut || "—"}</span> },
            { label: "Hours", num: true, render: (r) => r.hours || "—" },
            { label: "Site", render: (r) => <span style={{ color: "var(--text-2)" }}>{r.site || "—"}{r.confirmed ? <span style={{ color: "var(--muted)" }} title={(r.rec && r.rec.nearbySites || []).map((x) => `${x.name} (${x.distanceM} m)`).join("\n")}> · chosen by staff</span> : null}{r.count > 1 ? <span style={{ color: "var(--muted)" }}> · {r.count} clock-ins</span> : null}</span> },
            { label: "Geo-fence", render: (r) => r.rec ? <GeoPill a={r.rec} /> : <span style={{ color: "var(--muted)" }}>—</span> },
          ]}
          rows={rows}
          empty={filter === "all" ? "No staff on the register for this day." : "No staff match this filter for the day."}
        />
      </Card>
    </>
  );
}

function AttendanceReport({ ctx }) {
  const { store } = ctx;
  const emps = store.employees.filter((e) => e.status !== "Terminated");
  const [period, setPeriod] = useState("14");
  const dISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  // Custom range: defaults to the first of this month → today; both ends are
  // clamped so "from" never passes "to" and nothing goes beyond today.
  const [custom, setCustom] = useState({ from: TODAY.slice(0, 7) + "-01", to: TODAY });
  const setFrom = (v) => v && setCustom((c) => ({ from: v > TODAY ? TODAY : v, to: c.to < v ? (v > TODAY ? TODAY : v) : c.to }));
  const setTo = (v) => v && setCustom((c) => ({ to: v > TODAY ? TODAY : v, from: c.from > v ? v : c.from }));

  let startD, endD = new Date(TODAY + "T00:00:00");
  if (period === "custom") { startD = new Date(custom.from + "T00:00:00"); endD = new Date(custom.to + "T00:00:00"); }
  else if (period === "month") startD = new Date(TODAY.slice(0, 7) + "-01T00:00:00");
  else if (period === "lastmonth") { startD = new Date(endD.getFullYear(), endD.getMonth() - 1, 1); endD = new Date(endD.getFullYear(), endD.getMonth(), 0); }
  else { startD = new Date(endD); startD.setDate(endD.getDate() - (Number(period) - 1)); }
  const start = dISO(startD), end = dISO(endD);

  // Working days Mon–Sat up to today; each person is judged with the shared
  // GLA rules (first clock-in by 08:30, inside a fence) — see analyseAttendance.
  const weekdays = workdaysBetween(start, end < TODAY ? end : TODAY);
  const workingDays = weekdays.length || 1;
  const recs = store.attendance.filter((a) => a.date >= start && a.date <= end);
  const leaveOf = (empId) => (dt) => (store.leave || []).find((l) => l.empId === empId && l.status === "Approved" && dt >= l.startDate && dt <= l.endDate);
  const byEmp = {};
  recs.forEach((a) => { (byEmp[a.empId] = byEmp[a.empId] || []).push(a); });

  const empStats = emps.map((e) => {
    const rs = byEmp[e.id] || [];
    const r = analyseAttendance({ recs: rs, days: weekdays, leaveFor: leaveOf(e.id), employmentDate: e.employmentDate || "" });
    return {
      e, r, presentDays: r.present, onTimeDays: r.attended, lateDays: r.late, outsideDays: r.outside, absentDays: r.absent, leaveDays: r.leave,
      avgIn: r.avgInMin == null ? "—" : minutesToTime(r.avgInMin),
      ot: rs.reduce((t, a) => t + (Number(a.overtime) || 0), 0),
      geoPct: r.geoPct, rate: r.rate,
    };
  }).sort((a, b) => b.rate - a.rate || b.presentDays - a.presentDays);

  const sum = (k) => empStats.reduce((t, x) => t + x.r[k], 0);
  const expectedAll = sum("expected"), attendedAll = sum("attended"), presentAll = sum("present");
  const lateAll = sum("late"), outsideDaysAll = sum("outside"), absentAll = sum("absent");
  const clockInsAll = sum("clockIns"), geoInAll = sum("geoIn");
  const allIns = empStats.flatMap((x) => x.r.days.flatMap((d) => d.ins));
  const noGps = allIns.filter((a) => a.lat == null).length;
  const outsideAll = clockInsAll - geoInAll - noGps;
  const otAll = empStats.reduce((t, x) => t + x.ot, 0);
  const attendanceRate = expectedAll ? Math.round((attendedAll / expectedAll) * 100) : 0;
  const punctuality = presentAll ? Math.round(((presentAll - lateAll) / presentAll) * 100) : 0;
  const allMins = empStats.flatMap((x) => x.r.inMins);
  const avgInAll = allMins.length ? minutesToTime(allMins.reduce((t, x) => t + x, 0) / allMins.length) : "—";
  const geoCompliance = clockInsAll ? Math.round((geoInAll / clockInsAll) * 100) : 0;

  const trend = weekdays.map((dt) => ({ label: dt.slice(8) + "/" + dt.slice(5, 7), value: empStats.filter((x) => x.r.days.some((d) => d.dt === dt && d.attended)).length }));

  const deptBars = DEPARTMENTS.filter((d) => emps.some((e) => e.department === d)).map((d, i) => {
    const ds = empStats.filter((x) => x.e.department === d);
    const exp = ds.reduce((t, x) => t + x.r.expected, 0), att = ds.reduce((t, x) => t + x.r.attended, 0);
    const pct = exp ? Math.round((att / exp) * 100) : 0;
    return { label: d, value: pct, display: pct + "%", color: CAT[i % CAT.length] };
  }).sort((a, b) => b.value - a.value);

  const siteCount = {};
  recs.forEach((a) => { const s = a.geoSite || a.site; if (a.clockIn && s && s !== "—") siteCount[s] = (siteCount[s] || 0) + 1; });
  const siteBars = Object.entries(siteCount).map(([s, c], i) => ({ label: s, value: c, color: CAT[i % CAT.length] })).sort((a, b) => b.value - a.value);

  const exportCsv = () => {
    const cols = ["Staff ID", "Name", "Department", "Working days", "Present days", "On time (in fence)", "Late days", "Outside fence days", "Absent days", "Leave days", "Avg first clock-in", "Overtime hrs", "Geo-verified %", "Attendance %"];
    const lines = [cols.join(",")].concat(empStats.map((s) => [s.e.id, fullName(s.e), s.e.department, s.r.expected, s.presentDays, s.onTimeDays, s.lateDays, s.outsideDays, s.absentDays, s.leaveDays, s.avgIn, s.ot, s.geoPct == null ? "" : s.geoPct, s.rate].map((x) => `"${x}"`).join(",")));
    downloadFile(`gla-attendance-report-${start}_to_${end}.csv`, lines.join("\n"));
  };
  const exportPdf = () => downloadReportPdf({
    filename: `GLA-Attendance-Report-${start}_to_${end}.pdf`,
    eyebrow: "Attendance",
    title: "Attendance Report",
    subtitle: `${fmtDate(start)} → ${fmtDate(end)} · ${weekdays.length} working days (Mon–Sat)`,
    meta: [`Attendance rate: ${attendanceRate}%   Punctuality: ${punctuality}%   Avg clock-in: ${avgInAll}   Geo-compliance: ${geoCompliance}%`, `Attended = first clock-in by ${minutesToTime(LATE_THRESHOLD_MIN)} inside a station geofence. Late and outside-fence days don't count. Approved leave is excluded.`],
    head: ["Staff ID", "Name", "Present", "On time", "Late", "Outside", "Absent", "Leave", "Avg In", "OT hrs", "Geo %", "Attend %"],
    body: empStats.map((s) => [s.e.id, fullName(s.e), s.presentDays, s.onTimeDays, s.lateDays, s.outsideDays, s.absentDays, s.leaveDays, s.avgIn, s.ot, s.geoPct == null ? "—" : s.geoPct + "%", s.rate + "%"]),
    orientation: "landscape",
  });
  const periodLabel = period === "month" ? "This month" : period === "lastmonth" ? "Last month" : period === "custom" ? `${fmtDate(start)} – ${fmtDate(end)}` : `Last ${period} days`;
  const analyse = (e) => ctx.setModal(() => (cc) => <StaffAttendanceAnalysis ctx={cc} emp={e} start={start} end={end} weekdays={weekdays} periodLabel={periodLabel} onClose={() => cc.setModal(null)} />);

  return (
    <>
      <Toolbar>
        <div style={{ fontSize: 13, color: "var(--text-2)" }}>Period <b style={{ color: "var(--text)" }}>{fmtDate(start)} → {fmtDate(end)}</b> · {weekdays.length} working day{weekdays.length === 1 ? "" : "s"}</div>
        <div style={{ flex: 1 }} />
        <Select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Report period" options={[{ value: "7", label: "Last 7 days" }, { value: "14", label: "Last 14 days" }, { value: "30", label: "Last 30 days" }, { value: "month", label: "This month" }, { value: "lastmonth", label: "Last month" }, { value: "custom", label: "Custom range…" }]} style={{ width: "auto" }} />
        {period === "custom" && (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Input type="date" aria-label="From date" value={custom.from} max={TODAY} onChange={(e) => setFrom(e.target.value)} style={{ width: "auto" }} />
            <span style={{ color: "var(--muted)", fontSize: 13 }}>to</span>
            <Input type="date" aria-label="To date" value={custom.to} min={custom.from} max={TODAY} onChange={(e) => setTo(e.target.value)} style={{ width: "auto" }} />
          </div>
        )}
        <Btn onClick={exportPdf}><FileText size={15} />PDF</Btn>
        <Btn onClick={exportCsv}><Download size={15} />Export CSV</Btn>
        <Btn onClick={() => window.print()}><Printer size={15} />Print</Btn>
      </Toolbar>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={Check} label="Attendance rate" value={attendanceRate + "%"} meta={`${attendedAll} of ${expectedAll} days on time, in fence`} tone={attendanceRate >= 90 ? "success" : attendanceRate >= 75 ? "warning" : "danger"} />
        <StatCard Icon={Timer} label="Punctuality" value={punctuality + "%"} meta={`${lateAll} late of ${presentAll} days worked`} tone={punctuality >= 85 ? "success" : "warning"} />
        <StatCard Icon={Clock} label="Avg clock-in" value={avgInAll} meta={`late after ${minutesToTime(LATE_THRESHOLD_MIN)}`} tone="brand" />
        <StatCard Icon={LocateFixed} label="Geo-compliance" value={geoCompliance + "%"} meta={`${geoInAll} of ${clockInsAll} clock-ins inside`} tone={geoCompliance >= 90 ? "success" : "warning"} />
        <StatCard Icon={TrendingUp} label="Overtime" value={otAll.toFixed(1) + " h"} meta={`${absentAll} absent days`} tone="accent" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 16, marginBottom: 16 }} className="rep-cols">
        <Card>
          <CardHead title="Daily attendance trend" right={<span style={{ fontSize: 11.5, color: "var(--muted)" }}>staff on time, in fence, per working day</span>} />
          <div style={{ padding: "14px 18px" }}><AreaTrend points={trend} /></div>
        </Card>
        <Card>
          <CardHead title="Punctuality" />
          <div style={{ padding: "18px 20px" }}>
            <Donut segments={[
              { label: "On time", value: attendedAll, color: "var(--success)" },
              { label: "Late", value: lateAll, color: "var(--warning)" },
              { label: "Outside fence", value: outsideDaysAll, color: "var(--info)" },
              { label: "Absent", value: absentAll, color: "var(--danger)" },
            ]} />
          </div>
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, marginBottom: 16 }}>
        <Card>
          <CardHead title="Attendance rate by department" />
          <div style={{ padding: "18px 20px" }}>{deptBars.length ? <HBars items={deptBars} max={100} /> : <div style={{ color: "var(--muted)", fontSize: 13 }}>No data.</div>}</div>
        </Card>
        <Card>
          <CardHead title="Geo-fence compliance" />
          <div style={{ padding: "18px 20px" }}>
            <Donut segments={[
              { label: "Within fence", value: geoInAll, color: "var(--success)" },
              { label: "Outside / weak GPS", value: outsideAll, color: "var(--danger)" },
              { label: "No GPS", value: noGps, color: "var(--muted)" },
            ]} />
          </div>
        </Card>
        <Card>
          <CardHead title="Clock-ins by site" />
          <div style={{ padding: "18px 20px" }}>{siteBars.length ? <HBars items={siteBars} /> : <div style={{ color: "var(--muted)", fontSize: 13 }}>No data.</div>}</div>
        </Card>
      </div>

      <Card>
        <CardHead title={`Per-employee attendance summary — ${periodLabel}`} right={<span style={{ fontSize: 11.5, color: "var(--muted)" }}>select a staff member to analyse</span>} />
        <DataTable
          columns={[
            { label: "Employee", render: (s) => <span style={{ cursor: "pointer" }} onClick={() => analyse(s.e)}><EmpCell emp={s.e} /></span> },
            { label: "Dept", render: (s) => s.e.department },
            { label: "Present", num: true, render: (s) => s.presentDays },
            { label: "On time", num: true, render: (s) => s.onTimeDays },
            { label: "Late", num: true, render: (s) => s.lateDays ? <span style={{ color: "var(--warning)", fontWeight: 600 }}>{s.lateDays}</span> : 0 },
            { label: "Outside", num: true, render: (s) => s.outsideDays ? <span style={{ color: "var(--info)", fontWeight: 600 }}>{s.outsideDays}</span> : 0 },
            { label: "Absent", num: true, render: (s) => s.absentDays ? <span style={{ color: "var(--danger)", fontWeight: 600 }}>{s.absentDays}</span> : 0 },
            { label: "Avg in", render: (s) => s.avgIn },
            { label: "OT (h)", num: true, render: (s) => s.ot.toFixed(1) },
            { label: "Geo %", num: true, render: (s) => s.geoPct == null ? "—" : s.geoPct + "%" },
            { label: "Attendance", num: true, render: (s) => (
              <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "flex-end" }}>
                <div style={{ width: 54, height: 7, background: "var(--surface-2)", borderRadius: 5, overflow: "hidden" }}><div style={{ height: "100%", width: `${s.rate}%`, background: s.rate >= 90 ? "var(--success)" : s.rate >= 75 ? "var(--warning)" : "var(--danger)" }} /></div>
                <span className="mono" style={{ fontWeight: 600 }}>{s.rate}%</span>
              </div>
            ) },
            { label: "", render: (s) => <Btn size="sm" onClick={() => analyse(s.e)} title="Analyse this staff member"><BarChart3 size={13} />Analyse</Btn> },
          ]}
          rows={empStats}
          empty="No attendance in this period."
        />
      </Card>
    </>
  );
}

// Clock-in geo-distribution: every GPS-tagged clock-in plotted on a real map,
// coloured green (inside a site geofence) or red (outside), over the site
// geofence circles. Uses Leaflet + OpenStreetMap tiles.
function GeoMapReport({ ctx }) {
  const { store } = ctx;
  const [period, setPeriod] = useState("14");

  const dISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const endD = new Date(TODAY + "T00:00:00");
  let startD;
  if (period === "month") startD = new Date(TODAY.slice(0, 7) + "-01T00:00:00");
  else if (period === "all") startD = new Date("2000-01-01T00:00:00");
  else { startD = new Date(endD); startD.setDate(endD.getDate() - (Number(period) - 1)); }
  const start = dISO(startD), end = TODAY;

  // GPS-tagged clock-ins in range, newest first.
  const points = useMemo(() => store.attendance
    .filter((a) => a.lat != null && a.lng != null && a.date >= start && a.date <= end)
    .map((a) => {
      const emp = store.employees.find((e) => e.id === a.empId);
      return { ...a, emp, name: emp ? fullName(emp) : (a.empId || "Unknown") };
    })
    .sort((a, b) => (b.date === a.date ? (b.clockIn || "").localeCompare(a.clockIn || "") : b.date.localeCompare(a.date))),
    [store.attendance, store.employees, start, end]);

  const within = points.filter((p) => p.withinFence).length;
  const outside = points.length - within;
  const sitesCovered = new Set(points.map((p) => p.geoSite).filter(Boolean)).size;
  const offSite = points.filter((p) => !p.withinFence);

  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    let map = null, t = null, cancelled = false;
    (async () => {
    const L = (await import("leaflet")).default;
    if (cancelled || !containerRef.current) return;
    map = L.map(containerRef.current, { scrollWheelZoom: false, zoomControl: true });

    // Base map tiles. OpenStreetMap's own tile servers block embedded apps, so
    // we use key-free providers that permit embedding, with an automatic
    // fallback if the first one ever fails to serve tiles.
    const PROVIDERS = [
      { url: "https://{s}.basemap.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", opts: { maxZoom: 20, subdomains: "abcd", attribution: "&copy; OpenStreetMap contributors &copy; CARTO" } },
      { url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", opts: { maxZoom: 19, attribution: "Tiles &copy; Esri" } },
    ];
    let baseLayer = null;
    const useProvider = (i) => {
      if (baseLayer) baseLayer.remove();
      const pr = PROVIDERS[i];
      let errs = 0;
      baseLayer = L.tileLayer(pr.url, pr.opts).addTo(map);
      baseLayer.on("tileerror", () => { if (++errs >= 4 && i + 1 < PROVIDERS.length) useProvider(i + 1); });
    };
    useProvider(0);

    const bounds = L.latLngBounds([]);

    // Site geofence circles (metres) + a small centre dot.
    getGeofences().forEach((g) => {
      L.circle([g.lat, g.lng], { radius: g.radius, color: "#8a5640", weight: 1.5, opacity: 0.75, fillColor: "#8a5640", fillOpacity: 0.07, dashArray: "5 4" })
        .addTo(map).bindPopup(`<b>${g.name}</b><br>Site geofence · ${g.radius} m radius`);
      L.circleMarker([g.lat, g.lng], { radius: 3, color: "#8a5640", fillColor: "#8a5640", fillOpacity: 1, weight: 1 }).addTo(map);
      // Note: site geofences are NOT added to `bounds` — with hundreds of sites
      // nationwide, the map focuses on the actual clock-ins instead.
    });

    // Clock-in markers, coloured by geofence compliance (green = within,
    // amber = within range but weak GPS, red = outside).
    points.forEach((p) => {
      const s = geoVerdictOf(p);
      const col = s === "in" ? "#12894e" : s === "near" ? "#c9991e" : "#c23a29";
      const label = s === "in" ? "✓ Within" : s === "near" ? "◐ Within · weak GPS" : "✗ Outside";
      L.circleMarker([p.lat, p.lng], { radius: 6, color: "#fff", weight: 1.5, fillColor: col, fillOpacity: 0.9 })
        .addTo(map)
        .bindPopup(
          `<div style="min-width:172px;line-height:1.5">` +
          `<b>${p.name}</b><br>` +
          `${fmtDate(p.date)} · ${p.clockIn || "—"}<br>` +
          `<span style="color:${col};font-weight:600">${label}</span> ${p.geoSite || p.site || ""}` +
          `${p.distanceM != null ? ` · ${formatDistance(p.distanceM)}` : ""}<br>` +
          `<span style="font-family:monospace;font-size:11px">${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}</span> · ±${Math.round(p.accuracy || 0)} m` +
          `</div>`
        );
      bounds.extend([p.lat, p.lng]);
    });

    if (bounds.isValid()) map.fitBounds(bounds.pad(0.18));
    else map.setView([0.3136, 32.5811], 12); // Kampala fallback

    t = setTimeout(() => map.invalidateSize(), 60);
    })();
    return () => { cancelled = true; if (t) clearTimeout(t); if (map) map.remove(); };
  }, [points]);

  const exportCsv = () => {
    const cols = ["Staff ID", "Name", "Date", "Clock-in", "Nearest site", "Within fence", "Distance (m)", "Latitude", "Longitude", "Accuracy (m)", "Method"];
    const lines = [cols.join(",")].concat(points.map((p) => [
      p.empId, p.name, p.date, p.clockIn || "", p.geoSite || p.site || "", p.withinFence ? "Yes" : "No",
      p.distanceM == null ? "" : p.distanceM, p.lat, p.lng, Math.round(p.accuracy || 0), p.method || "",
    ].map((x) => `"${x}"`).join(",")));
    downloadFile(`gla-clockin-geo-${start}_to_${end}.csv`, lines.join("\n"));
  };

  const legendDot = (color, label) => (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-2)" }}>
      <span style={{ width: 12, height: 12, borderRadius: "50%", background: color, border: "1.5px solid #fff", boxShadow: "0 0 0 1px var(--border)" }} />{label}
    </span>
  );

  return (
    <>
      <Toolbar>
        <div style={{ fontSize: 13, color: "var(--text-2)" }}>Period <b style={{ color: "var(--text)" }}>{fmtDate(start)} → {fmtDate(end)}</b></div>
        <div style={{ flex: 1 }} />
        <Select value={period} onChange={(e) => setPeriod(e.target.value)} options={[{ value: "7", label: "Last 7 days" }, { value: "14", label: "Last 14 days" }, { value: "month", label: "This month" }, { value: "all", label: "All time" }]} style={{ width: "auto" }} />
        <Btn onClick={exportCsv}><Download size={15} />Export CSV</Btn>
        <Btn onClick={() => window.print()}><Printer size={15} />Print</Btn>
      </Toolbar>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", marginBottom: 16 }}>
        <StatCard Icon={MapPin} label="Geo-tagged clock-ins" value={points.length} meta="plotted on the map" tone="brand" />
        <StatCard Icon={ShieldCheck} label="Within a geofence" value={within} meta={points.length ? Math.round((within / points.length) * 100) + "% of plotted" : "—"} tone="success" />
        <StatCard Icon={AlertTriangle} label="Outside any fence" value={outside} meta="off-site clock-ins" tone={outside ? "warning" : "success"} />
        <StatCard Icon={Navigation} label="Sites covered" value={sitesCovered} meta={`of ${getGeofences().length} geofenced sites`} tone="accent" />
      </div>

      <Card>
        <CardHead title="Clock-in geo-distribution" right={<span style={{ fontSize: 11.5, color: "var(--muted)" }}>drag to pan · scroll inside to zoom</span>} />
        <div style={{ padding: 14 }}>
          {points.length === 0 && (
            <Banner Icon={MapPin}>No GPS-tagged clock-ins in this period. Clock-ins captured on a phone with location on will appear here as points.</Banner>
          )}
          <div ref={containerRef} style={{ height: 480, width: "100%", borderRadius: 12, overflow: "hidden", border: "1px solid var(--border)", isolation: "isolate", position: "relative", zIndex: 0, background: "var(--surface-2)" }} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 18, alignItems: "center", marginTop: 12, padding: "0 2px" }}>
            {legendDot("#12894e", "Within site geofence")}
            {legendDot("#c23a29", "Outside any geofence")}
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-2)" }}>
              <span style={{ width: 14, height: 14, borderRadius: "50%", border: "1.5px dashed #8a5640", background: "rgba(138,86,64,.1)" }} />Site geofence
            </span>
            <span style={{ fontSize: 11.5, color: "var(--muted)", marginLeft: "auto" }}>Map data © OpenStreetMap contributors</span>
          </div>
        </div>
      </Card>

      {offSite.length > 0 && (
        <Card style={{ marginTop: 16 }}>
          <CardHead title={`Off-site clock-ins (${offSite.length})`} right={<span style={{ fontSize: 11.5, color: "var(--muted)" }}>captured outside every site geofence</span>} />
          <DataTable
            columns={[
              { label: "Employee", render: (p) => <EmpCell emp={p.emp} /> },
              { label: "Date", render: (p) => fmtDate(p.date) },
              { label: "In", render: (p) => p.clockIn || "—" },
              { label: "Nearest site", render: (p) => p.geoSite || p.site || "—" },
              { label: "Distance", num: true, render: (p) => formatDistance(p.distanceM) },
              { label: "Coordinates", render: (p) => <span className="mono" style={{ fontSize: 12 }}>{p.lat.toFixed(6)}, {p.lng.toFixed(6)}</span> },
              { label: "Acc.", num: true, render: (p) => "±" + Math.round(p.accuracy || 0) + " m" },
            ]}
            rows={offSite}
            empty="No off-site clock-ins."
          />
        </Card>
      )}
    </>
  );
}

function ReportKpis({ items }) {
  return <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", marginBottom: 16 }}>{items}</div>;
}
function ChartRow({ children }) {
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, marginBottom: 16 }}>{children}</div>;
}

function WorkforceReport({ ctx }) {
  const emps = ctx.store.employees;
  const active = emps.filter((e) => e.status === "Active").length;
  const tenures = emps.map((e) => yearsBetween(e.employmentDate)).filter((x) => x != null);
  const ages = emps.map((e) => yearsBetween(e.dob)).filter((x) => x != null);
  const perm = emps.filter((e) => e.contractType === "Permanent").length;
  const female = emps.filter((e) => e.gender === "Female").length;

  const deptBars = DEPARTMENTS.filter((d) => emps.some((e) => e.department === d)).map((d, i) => ({ label: d, value: emps.filter((e) => e.department === d).length, color: CAT[i % CAT.length] })).sort((a, b) => b.value - a.value);
  const contract = CONTRACT_TYPES.map((c, i) => ({ label: c, value: emps.filter((e) => e.contractType === c).length, color: CAT[i % CAT.length] })).filter((x) => x.value);
  const gender = [{ label: "Male", value: emps.filter((e) => e.gender === "Male").length, color: CAT[0] }, { label: "Female", value: female, color: CAT[4] }];
  const bands = [["< 2 yrs", (t) => t < 2], ["2–5 yrs", (t) => t >= 2 && t < 5], ["5–10 yrs", (t) => t >= 5 && t < 10], ["10+ yrs", (t) => t >= 10]];
  const tenureBars = bands.map(([label, fn], i) => ({ label, value: tenures.filter(fn).length, color: CAT[i % CAT.length] }));

  return (
    <>
      <ReportKpis items={[
        <StatCard key="1" Icon={Users} label="Total staff" value={emps.length} meta={`${active} active`} tone="brand" />,
        <StatCard key="2" Icon={ShieldCheck} label="Permanent" value={`${Math.round((perm / emps.length) * 100)}%`} meta={`${perm} of ${emps.length}`} tone="success" />,
        <StatCard key="3" Icon={Timer} label="Avg tenure" value={avgOf(tenures).toFixed(1) + " yrs"} meta="since date joined" tone="accent" />,
        <StatCard key="4" Icon={CalendarCheck} label="Avg age" value={Math.round(avgOf(ages)) + " yrs"} meta={`${Math.round((female / emps.length) * 100)}% female`} tone="warning" />,
      ]} />
      <ChartRow>
        <Card><CardHead title="Headcount by department" /><div style={{ padding: "18px 20px" }}><HBars items={deptBars} /></div></Card>
        <Card><CardHead title="Contract type" /><div style={{ padding: "18px 20px" }}><Donut segments={contract} /></div></Card>
        <Card><CardHead title="Gender split" /><div style={{ padding: "18px 20px" }}><Donut segments={gender} /></div></Card>
      </ChartRow>
      <div style={{ marginBottom: 16 }}>
        <Card><CardHead title="Tenure distribution" /><div style={{ padding: "18px 20px" }}><HBars items={tenureBars} /></div></Card>
      </div>
      <Card>
        <CardHead title="Staff register" />
        <DataTable
          columns={[
            { label: "Employee", render: (e) => <EmpCell emp={e} /> },
            { label: "Department", render: (e) => e.department },
            { label: "Contract", render: (e) => <Tag>{e.contractType}</Tag> },
            { label: "Status", render: (e) => <Pill tone={statusTone[e.status]}>{e.status}</Pill> },
            { label: "Joined", render: (e) => fmtDate(e.employmentDate) },
            { label: "Tenure", num: true, render: (e) => { const t = yearsBetween(e.employmentDate); return t == null ? "—" : t.toFixed(1) + " y"; } },
            { label: "Age", num: true, render: (e) => { const a = yearsBetween(e.dob); return a == null ? "—" : Math.floor(a); } },
          ]}
          rows={emps}
          empty="No staff."
        />
      </Card>
    </>
  );
}

function LeaveReport({ ctx }) {
  const emps = ctx.store.employees;
  const leave = ctx.store.leave;
  const approved = leave.filter((l) => l.status === "Approved");
  const pending = leave.filter((l) => l.status === "Pending");
  const rejected = leave.filter((l) => l.status === "Rejected");
  const daysApproved = approved.reduce((s, l) => s + (l.days || 0), 0);

  const byType = Object.keys(LEAVE_TYPES).map((t, i) => ({ label: t, value: leave.filter((l) => l.type === t).length, color: CAT[i % CAT.length] })).filter((x) => x.value);
  const statusDonut = [
    { label: "Approved", value: approved.length, color: "var(--success)" },
    { label: "Pending", value: pending.length, color: "var(--warning)" },
    { label: "Rejected", value: rejected.length, color: "var(--danger)" },
  ];
  const daysByDept = DEPARTMENTS.filter((d) => emps.some((e) => e.department === d)).map((d, i) => {
    const ids = emps.filter((e) => e.department === d).map((e) => e.id);
    return { label: d, value: approved.filter((l) => ids.includes(l.empId)).reduce((s, l) => s + (l.days || 0), 0), color: CAT[i % CAT.length] };
  }).filter((x) => x.value).sort((a, b) => b.value - a.value);
  const util = Math.round(avgOf(emps.map((e) => ((e.annualUsed || 0) / LEAVE_TYPES.Annual.entitlement) * 100)));

  const rows = emps.map((e) => {
    const a = deriveLeaveBalance(e, "Annual");
    const reqs = leave.filter((l) => l.empId === e.id);
    return { e, annualUsed: a.used, annualLeft: a.remaining, sickUsed: e.sickUsed || 0, reqs: reqs.length, daysApproved: reqs.filter((l) => l.status === "Approved").reduce((s, l) => s + (l.days || 0), 0) };
  }).sort((x, y) => y.daysApproved - x.daysApproved);

  return (
    <>
      <ReportKpis items={[
        <StatCard key="1" Icon={CalendarDays} label="Total requests" value={leave.length} meta={`${pending.length} pending`} tone="brand" />,
        <StatCard key="2" Icon={Check} label="Approved" value={approved.length} meta={`${daysApproved} days`} tone="success" />,
        <StatCard key="3" Icon={X} label="Rejected" value={rejected.length} meta="this period" tone="warning" />,
        <StatCard key="4" Icon={Timer} label="Annual utilisation" value={util + "%"} meta={`of ${LEAVE_TYPES.Annual.entitlement}-day entitlement`} tone="accent" />,
      ]} />
      <ChartRow>
        <Card><CardHead title="Requests by leave type" /><div style={{ padding: "18px 20px" }}>{byType.length ? <HBars items={byType} /> : <div style={{ color: "var(--muted)", fontSize: 13 }}>No data.</div>}</div></Card>
        <Card><CardHead title="Request status" /><div style={{ padding: "18px 20px" }}><Donut segments={statusDonut} /></div></Card>
        <Card><CardHead title="Approved days by department" /><div style={{ padding: "18px 20px" }}>{daysByDept.length ? <HBars items={daysByDept} /> : <div style={{ color: "var(--muted)", fontSize: 13 }}>No approved leave yet.</div>}</div></Card>
      </ChartRow>
      <Card>
        <CardHead title="Per-employee leave summary" />
        <DataTable
          columns={[
            { label: "Employee", render: (r) => <EmpCell emp={r.e} /> },
            { label: "Department", render: (r) => r.e.department },
            { label: "Annual used", num: true, render: (r) => r.annualUsed },
            { label: "Annual left", num: true, render: (r) => r.annualLeft },
            { label: "Sick used", num: true, render: (r) => r.sickUsed },
            { label: "Requests", num: true, render: (r) => r.reqs },
            { label: "Days approved", num: true, render: (r) => r.daysApproved },
          ]}
          rows={rows}
          empty="No leave data."
        />
      </Card>
    </>
  );
}

function PayrollReport({ ctx }) {
  const emps = ctx.store.employees.filter((e) => e.status !== "Terminated");
  const t = emps.reduce((acc, e) => { const p = derivePayslip(e); acc.g += p.gross; acc.paye += p.paye; acc.ne += p.nssfEmp; acc.nr += p.nssfEr; acc.net += p.net; acc.ctc += p.costToCompany; return acc; }, { g: 0, paye: 0, ne: 0, nr: 0, net: 0, ctc: 0 });

  const costByDept = DEPARTMENTS.filter((d) => emps.some((e) => e.department === d)).map((d, i) => ({ label: d, value: emps.filter((e) => e.department === d).reduce((s, e) => s + (Number(e.grossSalary) || 0), 0), color: CAT[i % CAT.length] })).sort((a, b) => b.value - a.value);
  const costByDeptDisplay = costByDept.map((x) => ({ ...x, display: ugxShort(x.value) }));
  const bands = [["< 1.5M", (g) => g < 1500000], ["1.5–2.5M", (g) => g >= 1500000 && g < 2500000], ["2.5–4M", (g) => g >= 2500000 && g < 4000000], ["4M +", (g) => g >= 4000000]];
  const salaryBands = bands.map(([label, fn], i) => ({ label, value: emps.filter((e) => fn(Number(e.grossSalary) || 0)).length, color: CAT[i % CAT.length] }));
  const split = [
    { label: "Net pay", value: t.net, color: "var(--success)" },
    { label: "PAYE", value: t.paye, color: "var(--warning)" },
    { label: "NSSF (employee)", value: t.ne, color: "var(--brand)" },
  ];

  const exportCsv = () => {
    const cols = ["Staff ID", "Name", "Department", "Gross", "PAYE", "NSSF_Employee", "NSSF_Employer", "Net", "Cost_to_company"];
    const lines = [cols.join(",")].concat(emps.map((e) => { const p = derivePayslip(e); return [e.id, fullName(e), e.department, p.gross, p.paye, p.nssfEmp, p.nssfEr, p.net, p.costToCompany].map((x) => `"${x}"`).join(","); }));
    downloadFile("gla-payroll-cost-report.csv", lines.join("\n"));
  };
  const exportPdf = () => downloadReportPdf({
    filename: "GLA-Payroll-Cost-Report.pdf",
    eyebrow: "Payroll",
    title: "Payroll Cost Report",
    subtitle: `${monthLabel(CURRENT_MONTH)} · ${emps.length} staff`,
    meta: [`Gross: UGX ${fmtN(t.g)}   PAYE: UGX ${fmtN(t.paye)}   NSSF total: UGX ${fmtN(t.ne + t.nr)}   Net: UGX ${fmtN(t.net)}   Cost to company: UGX ${fmtN(t.ctc)}`],
    head: ["Staff ID", "Name", "Gross", "PAYE", "NSSF 5%", "NSSF 10%", "Net", "Cost to Co."],
    body: emps.map((e) => { const p = derivePayslip(e); return [e.id, fullName(e), fmtN(p.gross), fmtN(p.paye), fmtN(p.nssfEmp), fmtN(p.nssfEr), fmtN(p.net), fmtN(p.costToCompany)]; })
      .concat([["", "TOTALS", fmtN(t.g), fmtN(t.paye), fmtN(t.ne), fmtN(t.nr), fmtN(t.net), fmtN(t.ctc)]]),
    orientation: "landscape",
  });

  return (
    <>
      <ReportKpis items={[
        <StatCard key="1" Icon={Wallet} label="Monthly gross" value={ugxShort(t.g)} meta={`${emps.length} staff`} tone="brand" />,
        <StatCard key="2" Icon={FileText} label="PAYE (URA)" value={ugxShort(t.paye)} meta="monthly remittance" tone="accent" />,
        <StatCard key="3" Icon={Building2} label="NSSF total" value={ugxShort(t.ne + t.nr)} meta="15% of gross" tone="warning" />,
        <StatCard key="4" Icon={Check} label="Net payout" value={ugxShort(t.net)} meta="to staff accounts" tone="success" />,
        <StatCard key="5" Icon={TrendingUp} label="Cost to company" value={ugxShort(t.ctc)} meta="gross + employer NSSF" tone="brand" />,
      ]} />
      <ChartRow>
        <Card><CardHead title="Payroll cost by department" /><div style={{ padding: "18px 20px" }}><HBars items={costByDeptDisplay} /></div></Card>
        <Card><CardHead title="Net vs deductions" /><div style={{ padding: "18px 20px" }}><Donut segments={split} /></div></Card>
        <Card><CardHead title="Salary distribution (UGX)" /><div style={{ padding: "18px 20px" }}><HBars items={salaryBands} /></div></Card>
      </ChartRow>
      <Card>
        <CardHead title="Payroll cost summary" right={<div style={{ display: "flex", gap: 8 }}><Btn size="sm" onClick={exportPdf}><FileText size={14} />PDF</Btn><Btn size="sm" onClick={exportCsv}><Download size={14} />CSV</Btn></div>} />
        <DataTable
          columns={[
            { label: "Employee", render: (e) => <EmpCell emp={e} /> },
            { label: "Department", render: (e) => e.department },
            { label: "Gross", num: true, render: (e) => fmtN(derivePayslip(e).gross) },
            { label: "PAYE", num: true, render: (e) => fmtN(derivePayslip(e).paye) },
            { label: "NSSF (5%)", num: true, render: (e) => fmtN(derivePayslip(e).nssfEmp) },
            { label: "Net", num: true, render: (e) => fmtN(derivePayslip(e).net) },
            { label: "Cost to co.", num: true, render: (e) => fmtN(derivePayslip(e).costToCompany) },
          ]}
          rows={emps}
          empty="No active staff."
        />
      </Card>
    </>
  );
}

/* ========================= Settings Management ========================= */
function Switch({ on, onClick, disabled }) {
  return (
    <button type="button" onClick={disabled ? undefined : onClick} disabled={disabled}
      style={{ width: 34, height: 20, borderRadius: 20, border: "none", padding: 0, background: on ? "var(--success)" : "var(--border-strong)", position: "relative", flex: "none", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.55 : 1 }}>
      <span style={{ position: "absolute", top: 2, left: on ? 16 : 2, width: 16, height: 16, borderRadius: "50%", background: "#fff", transition: "left .14s", boxShadow: "0 1px 2px rgba(0,0,0,.25)" }} />
    </button>
  );
}

function SettingsView({ ctx }) {
  const s = ctx.store.settings;
  const [tab, setTab] = useState("general");
  if (!s) return null;
  const readOnly = !canDo(ctx, "manageSettings");
  const tabs = [["general", "General", Building], ["departments", "Departments", Building2], ["sites", "Sites & Geofences", MapPin], ["roles", "Roles & Permissions", ShieldCheckIcon], ["announcements", "Announcements", Megaphone]];
  return (
    <>
      <div style={{ display: "inline-flex", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 10, padding: 3, gap: 3, marginBottom: 16, flexWrap: "wrap" }}>
        {tabs.map(([id, label, Icon]) => (
          <button key={id} onClick={() => setTab(id)}
            style={{ display: "flex", alignItems: "center", gap: 7, padding: "7px 14px", borderRadius: 8, border: "none", fontWeight: 600, fontSize: 13, background: tab === id ? "var(--bg-elevated)" : "transparent", color: tab === id ? "var(--text)" : "var(--text-2)", boxShadow: tab === id ? "var(--shadow)" : "none" }}>
            <Icon size={15} />{label}
          </button>
        ))}
      </div>
      {readOnly && <Banner Icon={ShieldQuestion}>Your role has read-only access to settings. Ask an administrator to make changes.</Banner>}
      {tab === "general" && <SettingsGeneral ctx={ctx} readOnly={readOnly} />}
      {tab === "departments" && <SettingsDepartments ctx={ctx} readOnly={readOnly} />}
      {tab === "sites" && <SettingsSites ctx={ctx} readOnly={readOnly} />}
      {tab === "roles" && <SettingsRoles ctx={ctx} readOnly={readOnly} />}
      {tab === "announcements" && <SettingsAnnouncements ctx={ctx} readOnly={readOnly} />}
    </>
  );
}

// Departments & positions manager — admin adds/removes departments and, within
// each, adds/removes positions. Drives the department + job-title pickers on the
// employee form. Persisted to settings.departments.
function SettingsDepartments({ ctx, readOnly }) {
  const s = ctx.store.settings;
  const [depts, setDepts] = useState(() => JSON.parse(JSON.stringify(s.departments || [])));
  const [newDept, setNewDept] = useState("");
  const [newPos, setNewPos] = useState({});
  const [saved, setSaved] = useState(false);
  const dirty = JSON.stringify(depts) !== JSON.stringify(s.departments || []);
  const empCount = (name) => (ctx.store.employees || []).filter((e) => e.department === name && e.status !== "Terminated").length;

  const save = async () => { await settingsApi.update({ departments: depts }); await ctx.reload(); setSaved(true); setTimeout(() => setSaved(false), 2500); };
  const addDept = () => {
    const name = newDept.trim();
    if (!name) return;
    if (depts.some((d) => d.name.toLowerCase() === name.toLowerCase())) return alert("A department with that name already exists.");
    setDepts([...depts, { id: `dept-${Date.now().toString(36)}`, name, positions: [] }]);
    setNewDept("");
  };
  const removeDept = (i) => {
    const d = depts[i];
    if (empCount(d.name) > 0) return alert(`${d.name} still has ${empCount(d.name)} active staff assigned. Reassign them first.`);
    if (window.confirm(`Remove the “${d.name}” department?`)) setDepts(depts.filter((_, idx) => idx !== i));
  };
  const renameDept = (i, name) => setDepts(depts.map((d, idx) => idx === i ? { ...d, name } : d));
  const addPos = (i) => {
    const p = (newPos[i] || "").trim();
    if (!p) return;
    if (depts[i].positions.some((x) => x.toLowerCase() === p.toLowerCase())) return;
    setDepts(depts.map((d, idx) => idx === i ? { ...d, positions: [...d.positions, p] } : d));
    setNewPos({ ...newPos, [i]: "" });
  };
  const removePos = (i, p) => setDepts(depts.map((d, idx) => idx === i ? { ...d, positions: d.positions.filter((x) => x !== p) } : d));

  return (
    <>
      <Banner Icon={Building2}>Departments &amp; positions for the organisation. Positions listed here appear as job-title options on each staff record. Add a department or position any time — changes take effect once you save.</Banner>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {depts.map((d, i) => (
          <Card key={d.id || i} style={{ padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
              <Building2 size={18} style={{ color: "var(--accent)", flex: "none" }} />
              <Input value={d.name} onChange={(e) => renameDept(i, e.target.value)} disabled={readOnly} style={{ fontWeight: 700, fontSize: 14, maxWidth: 460 }} />
              <span style={{ fontSize: 12, color: "var(--muted)" }}>{d.positions.length} position{d.positions.length === 1 ? "" : "s"} · {empCount(d.name)} staff</span>
              <div style={{ flex: 1 }} />
              {!readOnly && <Btn size="sm" variant="danger" onClick={() => removeDept(i)}><Trash2 size={13} />Remove department</Btn>}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: readOnly ? 0 : 10 }}>
              {d.positions.map((p) => (
                <span key={p} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 10px", borderRadius: 20, background: "var(--surface-2)", border: "1px solid var(--border)", fontSize: 12.5, fontWeight: 600, color: "var(--text)" }}>
                  {p}
                  {!readOnly && <button type="button" onClick={() => removePos(i, p)} title="Remove position" style={{ border: "none", background: "none", cursor: "pointer", color: "var(--muted)", padding: 0, fontSize: 15, lineHeight: 1 }}>×</button>}
                </span>
              ))}
              {d.positions.length === 0 && <span style={{ fontSize: 12.5, color: "var(--muted)" }}>No positions yet.</span>}
            </div>
            {!readOnly && (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Input value={newPos[i] || ""} onChange={(e) => setNewPos({ ...newPos, [i]: e.target.value })}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addPos(i); } }}
                  placeholder="Add a position…" style={{ maxWidth: 320 }} />
                <Btn size="sm" onClick={() => addPos(i)}><Plus size={14} />Add position</Btn>
              </div>
            )}
          </Card>
        ))}
      </div>
      {!readOnly && (
        <Card style={{ padding: 16, marginTop: 14 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Add a department</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Input value={newDept} onChange={(e) => setNewDept(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addDept(); } }}
              placeholder="New department name…" style={{ maxWidth: 420 }} />
            <Btn onClick={addDept}><Plus size={15} />Add department</Btn>
          </div>
        </Card>
      )}
      {!readOnly && (
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 16 }}>
          <Btn variant="primary" disabled={!dirty} onClick={save}><Check size={15} />Save changes</Btn>
          {saved && <span style={{ fontSize: 13, color: "var(--success)", fontWeight: 600 }}>Saved.</span>}
          {dirty && !saved && <span style={{ fontSize: 12.5, color: "var(--muted)" }}>Unsaved changes</span>}
        </div>
      )}
    </>
  );
}

function SettingsGeneral({ ctx, readOnly }) {
  const s = ctx.store.settings;
  const [c, setC] = useState({ ...s.company });
  const [p, setP] = useState({ ...s.payroll });
  const [accts, setAccts] = useState(() => normalizeBankAccounts(s).map((x) => ({ ...x, accountName: x.accountName || (s.company && s.company.name) || COMPANY.name })));
  const setA = (i, k) => (e) => { const v = e.target.value; setAccts((cur) => cur.map((x, j) => (j === i ? { ...x, [k]: v } : x))); setSaved(false); };
  const addAcct = () => { setAccts((cur) => [...cur, { ...BLANK_BANK_ACCOUNT, accountName: (c && c.name) || COMPANY.name, id: `BA-${Date.now().toString(36)}` }]); setSaved(false); };
  const removeAcct = (i) => { if (!window.confirm(`Remove ${accts[i].bankName || "this bank account"}${accts[i].accountNumber ? " (A/C " + accts[i].accountNumber + ")" : ""} from the company bank accounts?`)) return; setAccts((cur) => { const next = cur.filter((_, j) => j !== i); if (next.length && !next.some((x) => x.isDefault)) next[0] = { ...next[0], isDefault: true }; return next; }); setSaved(false); };
  const makeDefault = (i) => { setAccts((cur) => cur.map((x, j) => ({ ...x, isDefault: j === i }))); setSaved(false); };
  const [acctErr, setAcctErr] = useState("");
  const [sigs, setSigs] = useState(() => {
    const d = (Array.isArray(s.signatories) && s.signatories.length) ? s.signatories : ALL_SIGNATORIES;
    return [0, 1, 2].map((i) => ({ name: (d[i] && d[i].name) || "", title: (d[i] && d[i].title) || "", contact: (d[i] && d[i].contact) || "", email: (d[i] && d[i].email) || "", scope: (d[i] && d[i].scope === "payroll") ? "payroll" : "all", signature: (d[i] && isSigImage(d[i].signature) && d[i].signature) || "" }));
  });
  const [saved, setSaved] = useState(false);
  const setCo = (k) => (e) => { setC({ ...c, [k]: e.target.value }); setSaved(false); };
  const setPa = (k) => (e) => { setP({ ...p, [k]: e.target.value }); setSaved(false); };
  const setSig = (i, k) => (e) => { setSigs(sigs.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x))); setSaved(false); };
  const [sigErr, setSigErr] = useState("");
  const pickSigImage = (i) => (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpe?g)$/i.test(file.type)) { setSigErr("Use a PNG or JPG image of the signature / stamp."); return; }
    if (file.size > 400 * 1024) { setSigErr("Signature image is too large — keep it under 400 KB."); return; }
    const rd = new FileReader();
    rd.onload = () => { setSigErr(""); setSigs((cur) => cur.map((x, j) => (j === i ? { ...x, signature: String(rd.result || "") } : x))); setSaved(false); };
    rd.readAsDataURL(file);
  };
  const clearSigImage = (i) => () => { setSigs(sigs.map((x, j) => (j === i ? { ...x, signature: "" } : x))); setSaved(false); };
  const save = async () => {
    const payroll = { ...p, nssfEmp: Number(p.nssfEmp) || 0, nssfEr: Number(p.nssfEr) || 0, wht: Number(p.wht) || 0, vat: Number(p.vat) || 0, payDay: Number(p.payDay) || 1 };
    const signatories = sigs.filter((x) => (x.name || "").trim()).map((x) => ({ name: x.name.trim(), title: (x.title || "").trim(), contact: (x.contact || "").trim(), email: (x.email || "").trim(), scope: x.scope === "payroll" ? "payroll" : "all", signature: isSigImage(x.signature) ? x.signature : "" }));
    const bankAccounts = accts.map((x) => ({ id: x.id, isDefault: !!x.isDefault, ...Object.fromEntries(["addressee", "bankName", "branch", "accountName", "accountNumber", "chargesBorneBy", "currency", "template"].map((k) => [k, String(x[k] || "").trim()])) }));
    const unnamed = bankAccounts.findIndex((x) => !x.bankName);
    if (unnamed >= 0) { const m = `Bank account ${unnamed + 1} needs a bank name.`; setAcctErr(m); alert(m); return; }
    const dupe = bankAccounts.find((x, i) => x.accountNumber && bankAccounts.findIndex((y) => y.accountNumber === x.accountNumber) !== i);
    if (dupe) { const m = `Account number ${dupe.accountNumber} is listed twice.`; setAcctErr(m); alert(m); return; }
    setAcctErr("");
    await settingsApi.update({ company: c, payroll, signatories, bankAccounts });
    setBankAccounts({ bankAccounts, company: c });
    setReportCompany(c);
    setReportSignatories(signatories);
    await ctx.reload(); setSaved(true);
  };
  return (
    <>
      <Banner Icon={Building}>Company profile appears on the report letterhead; statutory rates drive PAYE/NSSF and supplier WHT/VAT calculations across payroll. Changes take effect immediately — no developer needed.</Banner>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }} className="rep-cols">
        <Card>
          <CardHead title="Company profile" />
          <div style={{ padding: 20, display: "grid", gap: 12 }}>
            <Field label="Company name"><Input value={c.name || ""} onChange={setCo("name")} disabled={readOnly} /></Field>
            <Field label="Tagline"><Input value={c.tagline || ""} onChange={setCo("tagline")} disabled={readOnly} /></Field>
            <Field label="Postal address"><Input value={c.address || ""} onChange={setCo("address")} disabled={readOnly} /></Field>
            <Field label="Tel / fax"><Input value={c.telephone || ""} onChange={setCo("telephone")} disabled={readOnly} /></Field>
            <Field label="Cell"><Input value={c.cell || ""} onChange={setCo("cell")} disabled={readOnly} /></Field>
            <Field label="Email"><Input value={c.email || ""} onChange={setCo("email")} disabled={readOnly} /></Field>
          </div>
        </Card>
        <Card>
          <CardHead title="Statutory rates & payroll" />
          <div style={{ padding: 20, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="NSSF employee (%)"><Input type="number" value={p.nssfEmp} onChange={setPa("nssfEmp")} disabled={readOnly} /></Field>
            <Field label="NSSF employer (%)"><Input type="number" value={p.nssfEr} onChange={setPa("nssfEr")} disabled={readOnly} /></Field>
            <Field label="Supplier WHT (%)"><Input type="number" value={p.wht} onChange={setPa("wht")} disabled={readOnly} /></Field>
            <Field label="VAT (%)"><Input type="number" value={p.vat} onChange={setPa("vat")} disabled={readOnly} /></Field>
            <Field label="Pay day (of month)"><Input type="number" value={p.payDay} onChange={setPa("payDay")} disabled={readOnly} /></Field>
            <Field label="Currency"><Input value={p.currency || ""} onChange={setPa("currency")} disabled={readOnly} /></Field>
            <div style={{ gridColumn: "1 / -1", fontSize: 12, color: "var(--muted)" }}>PAYE follows URA bands automatically. NSSF and supplier WHT/VAT use the percentages above.</div>
          </div>
        </Card>
      </div>
      <Card style={{ marginTop: 16 }}>
        <CardHead title="Company bank accounts (salary credit)" sub="Payroll → Bank Template Report lists these banks; the one you pick is printed with its template. Add every bank the company pays salaries from."
          right={!readOnly && <Btn size="sm" onClick={addAcct}><Plus size={14} />Add account</Btn>} />
        <div style={{ padding: 20, display: "grid", gap: 14 }}>
          {accts.map((a, i) => (
            <div key={a.id} style={{ border: "1px solid var(--border)", borderRadius: 12, padding: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <b style={{ fontSize: 13.5, color: "var(--text)" }}>{a.bankName || `Bank account ${i + 1}`}</b>
                {a.isDefault ? <Pill tone="success">Default</Pill> : (!readOnly && <Btn size="sm" onClick={() => makeDefault(i)}>Make default</Btn>)}
                <div style={{ flex: 1 }} />
                {!readOnly && accts.length > 1 && <Btn size="sm" onClick={() => removeAcct(i)} title="Remove this account"><Trash2 size={13} />Remove</Btn>}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
                <Field label="Bank" required><Input value={a.bankName} onChange={setA(i, "bankName")} disabled={readOnly} placeholder="e.g. Stanbic Bank" /></Field>
                <Field label="Branch"><Input value={a.branch} onChange={setA(i, "branch")} disabled={readOnly} placeholder="e.g. Garden City Branch" /></Field>
                <Field label="Addressed to"><Input value={a.addressee} onChange={setA(i, "addressee")} disabled={readOnly} placeholder="The Manager" /></Field>
                <Field label="Debit account name"><Input value={a.accountName} onChange={setA(i, "accountName")} disabled={readOnly} /></Field>
                <Field label="Debit account number" required><Input value={a.accountNumber} onChange={setA(i, "accountNumber")} disabled={readOnly} inputMode="numeric" placeholder="Company account salaries are paid from" /></Field>
                <Field label="Charges borne by"><Input value={a.chargesBorneBy} onChange={setA(i, "chargesBorneBy")} disabled={readOnly} placeholder="e.g. Global Link Associates Ltd" /></Field>
                <Field label="Currency"><Input value={a.currency} onChange={setA(i, "currency")} disabled={readOnly} placeholder="UGX" /></Field>
                <Field label="Template" hint={(BANK_TEMPLATES.find((t) => t.id === templateFor(a)) || {}).hint}>
                  <Select value={a.template || ""} onChange={setA(i, "template")} disabled={readOnly}
                    options={[{ value: "", label: `Automatic (${templateLabel({ bankName: a.bankName })})` }, ...BANK_TEMPLATES.map((t) => ({ value: t.id, label: t.label }))]} />
                </Field>
              </div>
            </div>
          ))}
          {acctErr && <div style={{ color: "var(--danger)", fontSize: 12.5 }}>{acctErr}</div>}
        </div>
      </Card>
      <Card style={{ marginTop: 16 }}>
        <CardHead title="Approved signatories" sub="Printed as the approving authority on purchase orders, payment vouchers and reports" />
        <div style={{ padding: 20, display: "grid", gap: 12 }}>
          {sigs.map((sg, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
              <Field label={`Signatory ${i + 1} — name`}><Input value={sg.name} onChange={setSig(i, "name")} disabled={readOnly} placeholder={i === 0 ? "e.g. Abu-Baker Nsubuga" : "Optional"} /></Field>
              <Field label="Title"><Input value={sg.title} onChange={setSig(i, "title")} disabled={readOnly} placeholder="e.g. Director, Engineering" /></Field>
              <Field label="Mobile" hint="Used only if this person isn't in the Employee register — staff print the phones on their employee record"><Input value={sg.contact} onChange={setSig(i, "contact")} disabled={readOnly} placeholder="e.g. +256772413777" /></Field>
              <Field label="Email" hint="Used only if this person isn't in the Employee register — staff print the email on their employee record"><Input type="email" value={sg.email || ""} onChange={setSig(i, "email")} disabled={readOnly} placeholder="e.g. name@glassociates.co.ug" /></Field>
              <Field label="Signs on"><Select value={sg.scope} onChange={setSig(i, "scope")} disabled={readOnly} options={[{ value: "all", label: "All documents" }, { value: "payroll", label: "Payroll payments only" }]} /></Field>
              <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", padding: "10px 12px", border: "1px dashed var(--border)", borderRadius: 10 }}>
                <div style={{ width: 150, height: 70, display: "grid", placeItems: "center", background: "#fff", borderRadius: 8, border: "1px solid var(--border)" }}>
                  {sg.signature ? <img src={sg.signature} alt="Signature" style={{ maxWidth: 140, maxHeight: 62 }} /> : <span style={{ fontSize: 11.5, color: "var(--muted)" }}>No signature</span>}
                </div>
                <div style={{ flex: 1, minWidth: 180, fontSize: 12, color: "var(--muted)" }}>Signature &amp; stamp — printed above this signatory's line wherever they sign (statements, POs, vouchers, reports, Excel exports). PNG with a transparent background works best.</div>
                {!readOnly && <div style={{ display: "flex", gap: 8 }}>
                  <input id={`sig-file-${i}`} type="file" accept="image/png,image/jpeg" onChange={pickSigImage(i)} style={{ display: "none" }} />
                  <Btn size="sm" onClick={() => { const el = document.getElementById(`sig-file-${i}`); if (el) el.click(); }}>{sg.signature ? "Replace" : "Upload"}</Btn>
                  {sg.signature && <Btn size="sm" onClick={clearSigImage(i)}>Remove</Btn>}
                </div>}
              </div>
            </div>
          ))}
          {sigErr && <div style={{ fontSize: 12.5, color: "var(--danger)", fontWeight: 600 }}>{sigErr}</div>}
          <div style={{ fontSize: 12, color: "var(--muted)" }}><b>All documents</b> signatories appear on statements, purchase orders and reports (the first is the PO approving authority). <b>Payroll payments</b> — staff salary ledgers, bank reports, supplier payment schedules and payment advice — carry <b>every</b> signatory listed, in this order. Leave a row blank to omit it.</div>
        </div>
      </Card>
      {!readOnly && <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 12 }}>
        <Btn variant="primary" onClick={save}><Check size={15} />Save settings</Btn>
        {saved && <span style={{ fontSize: 13, color: "var(--success)", fontWeight: 600 }}>✓ Saved — applied across the system</span>}
      </div>}
    </>
  );
}

// Clock-in sites / geofences manager — admin adds, edits and removes the sites
// staff can clock in at. Persisted to settings.geofences; the clock-in matcher
// uses this list at runtime. Add new sites as locations are acquired.
function SettingsSites({ ctx, readOnly }) {
  const s = ctx.store.settings;
  const baseline = () => (s.geofences && s.geofences.length) ? s.geofences : GEOFENCES;
  const [geos, setGeos] = useState(() => JSON.parse(JSON.stringify(baseline())));
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [saved, setSaved] = useState(false);
  const PER_PAGE = 25;
  const dirty = JSON.stringify(geos) !== JSON.stringify(baseline());

  const save = async () => {
    await settingsApi.update({ geofences: geos });
    setGeofences(geos);
    await ctx.reload();
    setSaved(true); setTimeout(() => setSaved(false), 2500);
  };
  // Open the editor through the app's modal root so it centres on screen
  // (rendering it inline inside this long list mis-positions a fixed overlay).
  const openEditor = (index) => ctx.setModal(() => (cc) => (
    <SiteEditModal
      site={index == null ? null : geos[index]}
      onClose={() => cc.setModal(null)}
      onSave={(site) => {
        setGeos((prev) => index == null
          ? [{ ...site, id: site.id || `GF-${Date.now().toString(36)}` }, ...prev]
          : prev.map((g, idx) => (idx === index ? { ...g, ...site } : g)));
        cc.setModal(null);
      }}
    />
  ));
  const del = (i) => { if (window.confirm(`Remove the site “${geos[i].name}”? Staff will no longer match to it on clock-in.`)) setGeos((prev) => prev.filter((_, idx) => idx !== i)); };

  const shown = geos.map((g, i) => ({ g, i }))
    .filter(({ g }) => !q || `${g.name} ${g.area || ""} ${g.district || ""} ${g.address || ""} ${g.brand || ""}`.toLowerCase().includes(q.toLowerCase()));
  const pageCount = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const safePage = Math.min(Math.max(0, page), pageCount - 1);
  const pageRows = shown.slice(safePage * PER_PAGE, safePage * PER_PAGE + PER_PAGE);

  return (
    <>
      <Banner Icon={MapPin}>Sites staff can clock in at. On clock-in, the system matches the nearest site within its radius. <b>Add a site</b> as you acquire a location — stand on site and use <b>Capture current location</b>, or type coordinates. Changes take effect once you <b>Save sites</b>.</Banner>
      <Toolbar>
        <div style={{ position: "relative", flex: 1, maxWidth: 360 }}>
          <Search size={15} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
          <Input placeholder="Search sites by name, area or brand…" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} style={{ paddingLeft: 32 }} />
        </div>
        <div style={{ fontSize: 12.5, color: "var(--text-2)" }}>{geos.length} site{geos.length === 1 ? "" : "s"}</div>
        <div style={{ flex: 1 }} />
        {!readOnly && <Btn variant="primary" onClick={() => openEditor(null)}><Plus size={15} />Add site</Btn>}
        {!readOnly && <Btn variant="primary" disabled={!dirty} onClick={save} style={!dirty ? { opacity: 0.5 } : undefined}><Check size={15} />Save sites</Btn>}
        {saved && <span style={{ fontSize: 13, color: "var(--success)", fontWeight: 600 }}>✓ Saved — applied to clock-in</span>}
      </Toolbar>
      {dirty && !readOnly && <div style={{ fontSize: 12, color: "var(--warning)", margin: "0 0 10px" }}>You have unsaved changes — click <b>Save sites</b> to apply them.</div>}
      <Card>
        <DataTable
          columns={[
            { label: "Site", render: ({ g }) => <div><div style={{ fontWeight: 600, color: "var(--text)" }}>{g.name}{g.verify && <span title={g.verifyNote || "Pin not field-confirmed"} style={{ marginLeft: 8, fontSize: 10.5, fontWeight: 700, color: "var(--warning)", background: "var(--warning-dim)", borderRadius: 999, padding: "2px 7px", verticalAlign: "middle" }}>Check on site</span>}</div>{(g.area || g.brand) && <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{[g.brand, g.area].filter(Boolean).join(" · ")}</div>}</div> },
            { label: "Coordinates", render: ({ g }) => <span className="mono" style={{ fontSize: 12 }}>{Number(g.lat).toFixed(6)}, {Number(g.lng).toFixed(6)}</span> },
            { label: "Radius", num: true, render: ({ g }) => `${g.radius || 150} m` },
            { label: "", render: ({ i }) => readOnly ? null : (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                <Btn size="sm" onClick={() => openEditor(i)}><Pencil size={13} />Edit</Btn>
                <Btn size="sm" variant="danger" onClick={() => del(i)}><Trash2 size={13} /></Btn>
              </div>
            ) },
          ]}
          rows={pageRows}
          empty={q ? "No sites match your search." : "No sites yet. Add one to enable clock-in."}
        />
        {shown.length > PER_PAGE && (
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderTop: "1px solid var(--border)", flexWrap: "wrap" }}>
            <div style={{ fontSize: 12.5, color: "var(--text-2)" }}>Showing {safePage * PER_PAGE + 1}–{Math.min(shown.length, safePage * PER_PAGE + PER_PAGE)} of {shown.length}</div>
            <div style={{ flex: 1 }} />
            <Btn size="sm" disabled={safePage <= 0} onClick={() => setPage(safePage - 1)}><ChevronLeft size={14} />Prev</Btn>
            <span style={{ fontSize: 12.5, color: "var(--text-2)", minWidth: 92, textAlign: "center" }}>Page {safePage + 1} of {pageCount}</span>
            <Btn size="sm" disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)}>Next<ChevronRight size={14} /></Btn>
          </div>
        )}
      </Card>
    </>
  );
}

// Add / edit a single clock-in site, with a one-tap GPS capture for field acquisition.
function SiteEditModal({ site, onSave, onClose }) {
  const [f, setF] = useState(() => ({ name: site?.name || "", brand: site?.brand || "", area: site?.area || "", lat: site?.lat ?? "", lng: site?.lng ?? "", radius: site?.radius || 150, id: site?.id }));
  const [locating, setLocating] = useState(false);
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const capture = () => {
    setErr("");
    if (!navigator.geolocation) { setErr("This device has no location services."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setF((s) => ({ ...s, lat: Number(p.coords.latitude.toFixed(6)), lng: Number(p.coords.longitude.toFixed(6)) })); setLocating(false); },
      (e) => { setErr(e && e.message ? e.message : "Could not get your location."); setLocating(false); },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  };
  const submit = () => {
    const lat = parseFloat(f.lat), lng = parseFloat(f.lng), radius = parseInt(f.radius, 10);
    if (!f.name.trim()) return alert("A site name is required.");
    if (isNaN(lat) || lat < -90 || lat > 90) return alert("Enter a valid latitude (decimal degrees, e.g. 0.29977).");
    if (isNaN(lng) || lng < -180 || lng > 180) return alert("Enter a valid longitude (decimal degrees, e.g. 32.59656).");
    if (isNaN(radius) || radius < 20) return alert("Enter a radius of at least 20 metres.");
    // New coordinates (e.g. captured on site) clear the "check on site" flag.
    const moved = !site || Number(site.lat) !== lat || Number(site.lng) !== lng;
    onSave({ id: f.id, name: f.name.trim(), brand: f.brand.trim() || undefined, area: f.area.trim() || undefined, lat, lng, radius, ...(moved ? { verify: false, verifyNote: undefined } : {}) });
  };
  return (
    <Modal title={site ? "Edit site" : "Add site"} sub={site ? site.name : "New clock-in location"} onClose={onClose}
      footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={submit}><Check size={15} />{site ? "Save site" : "Add site"}</Btn></>}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px 16px" }}>
        <Field label="Site name" required full><Input value={f.name} onChange={set("name")} placeholder="e.g. Shell Kansanga" /></Field>
        <Field label="Brand / client (optional)"><Input value={f.brand} onChange={set("brand")} placeholder="Shell, TotalEnergies…" /></Field>
        <Field label="Area / town (optional)"><Input value={f.area} onChange={set("area")} placeholder="Kampala, Jinja…" /></Field>
        <Field label="Latitude" required hint="Decimal degrees"><Input value={f.lat} onChange={set("lat")} placeholder="0.29977" /></Field>
        <Field label="Longitude" required hint="Decimal degrees"><Input value={f.lng} onChange={set("lng")} placeholder="32.59656" /></Field>
        <Field label="Radius (metres)" hint="How close staff must be — 150 m suits most sites"><Input type="number" value={f.radius} onChange={set("radius")} /></Field>
        <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Btn onClick={capture} disabled={locating}><LocateFixed size={15} />{locating ? "Getting location…" : "Capture current location"}</Btn>
          <span style={{ fontSize: 11.5, color: "var(--muted)" }}>Stand at the site and tap to fill the coordinates from this device's GPS.</span>
        </div>
        {err && <div style={{ gridColumn: "1 / -1", fontSize: 12, color: "var(--danger)" }}>{err}</div>}
      </div>
    </Modal>
  );
}

function SettingsRoles({ ctx, readOnly }) {
  const [roles, setRoles] = useState(() => JSON.parse(JSON.stringify(ctx.store.settings.roles || [])));
  const [saved, setSaved] = useState(false);
  const dirty = () => setSaved(false);
  const toggleMod = (ri, key) => { const r = roles[ri]; if (r.system && r.id === "admin") return; const copy = [...roles]; copy[ri] = { ...r, modules: { ...r.modules, [key]: !r.modules[key] } }; setRoles(copy); dirty(); };
  const toggleAct = (ri, key) => { const r = roles[ri]; if (r.system && r.id === "admin") return; const copy = [...roles]; copy[ri] = { ...r, actions: { ...r.actions, [key]: !r.actions[key] } }; setRoles(copy); dirty(); };
  const addRole = () => { const id = "role-" + Date.now().toString(36).slice(-4); setRoles([...roles, { id, name: "New role", description: "", modules: Object.fromEntries(PERMISSION_MODULES.map(([k]) => [k, k === "dashboard"])), actions: Object.fromEntries(PERMISSION_ACTIONS.map(([k]) => [k, false])) }]); dirty(); };
  const rename = (ri, v) => { const copy = [...roles]; copy[ri] = { ...copy[ri], name: v }; setRoles(copy); dirty(); };
  const removeRole = (ri) => { if (roles[ri].system) return; if (window.confirm(`Delete the “${roles[ri].name}” role?`)) { setRoles(roles.filter((_, i) => i !== ri)); dirty(); } };
  const save = async () => { await settingsApi.update({ roles }); await ctx.reload(); setSaved(true); };

  return (
    <>
      <Banner Icon={ShieldCheckIcon}>Define roles and exactly what each can see and do. Module access controls the sidebar; actions gate key operations. The <b>Administrator</b> role always keeps full access. Assign a role to a staff member on their employee record.</Banner>
      {!readOnly && <Toolbar><div style={{ flex: 1 }} /><Btn onClick={addRole}><Plus size={15} />Add role</Btn></Toolbar>}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {roles.map((r, ri) => (
          <Card key={r.id}>
            <CardHead title={<div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {readOnly || r.system ? <span style={{ fontWeight: 700 }}>{r.name}</span> : <Input value={r.name} onChange={(e) => rename(ri, e.target.value)} style={{ width: 200, fontWeight: 700 }} />}
              {r.system && <Pill tone="muted">System</Pill>}
              {r.portalOnly && <Pill tone="info">Portal only</Pill>}
            </div>} right={!readOnly && !r.system ? <Btn size="sm" variant="danger" onClick={() => removeRole(ri)}><Trash2 size={13} />Delete</Btn> : null} />
            <div style={{ padding: "16px 20px" }}>
              {r.description && <div style={{ fontSize: 12.5, color: "var(--text-2)", marginBottom: 14 }}>{r.description}</div>}
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>Module access</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "6px 16px", marginBottom: 16 }}>
                {PERMISSION_MODULES.map(([key, label]) => (
                  <label key={key} style={{ display: "flex", alignItems: "center", gap: 9, fontSize: 13, color: "var(--text)" }}>
                    <Switch on={r.portalOnly ? false : r.modules?.[key] !== false} onClick={() => toggleMod(ri, key)} disabled={readOnly || r.portalOnly || (r.system && r.id === "admin")} />
                    {label}
                  </label>
                ))}
              </div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>Actions</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "6px 16px" }}>
                {PERMISSION_ACTIONS.map(([key, label]) => (
                  <label key={key} style={{ display: "flex", alignItems: "center", gap: 9, fontSize: 13, color: "var(--text)" }}>
                    <Switch on={r.portalOnly ? false : r.actions?.[key] !== false} onClick={() => toggleAct(ri, key)} disabled={readOnly || r.portalOnly || (r.system && r.id === "admin")} />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          </Card>
        ))}
      </div>
      {!readOnly && <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 12 }}>
        <Btn variant="primary" onClick={save}><Check size={15} />Save roles & permissions</Btn>
        {saved && <span style={{ fontSize: 13, color: "var(--success)", fontWeight: 600 }}>✓ Saved</span>}
      </div>}
    </>
  );
}

function SettingsAnnouncements({ ctx, readOnly }) {
  const list = [...(ctx.store.settings.announcements || [])].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const persist = async (arr) => { await settingsApi.update({ announcements: arr }); await ctx.reload(); };
  const toggle = (a) => persist((ctx.store.settings.announcements || []).map((x) => x.id === a.id ? { ...x, active: !x.active } : x));
  const remove = (a) => { if (window.confirm(`Delete announcement “${a.title}”?`)) persist((ctx.store.settings.announcements || []).filter((x) => x.id !== a.id)); };
  const audienceTone = { all: "brand", staff: "info", admin: "accent" };
  return (
    <>
      <Banner Icon={Megaphone}>Post announcements to the whole company or a specific audience. Active announcements appear on the dashboard and, for staff-facing ones, in the staff portal.</Banner>
      {!readOnly && <Toolbar><div style={{ flex: 1 }} /><Btn variant="primary" onClick={() => ctx.setModal(() => (cc) => <AnnouncementForm ctx={cc} />)}><Plus size={15} />New announcement</Btn></Toolbar>}
      <Card>
        <DataTable
          columns={[
            { label: "Title", render: (a) => <div><div style={{ fontWeight: 600, color: "var(--text)" }}>{a.title}</div><div style={{ fontSize: 12, color: "var(--text-2)", maxWidth: 460, whiteSpace: "normal" }}>{a.body}</div></div> },
            { label: "Audience", render: (a) => <Pill tone={audienceTone[a.audience] || "muted"}>{a.audience === "all" ? "Everyone" : a.audience === "staff" ? "Staff" : "Admins"}</Pill> },
            { label: "Date", render: (a) => fmtDate(a.date) },
            { label: "Active", render: (a) => <Switch on={a.active} onClick={() => toggle(a)} disabled={readOnly} /> },
            { label: "", render: (a) => readOnly ? null : (
              <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                <Btn size="sm" onClick={() => ctx.setModal(() => (cc) => <AnnouncementForm ctx={cc} id={a.id} />)}><Pencil size={13} /></Btn>
                <Btn size="sm" variant="danger" onClick={() => remove(a)}><Trash2 size={13} /></Btn>
              </div>
            ) },
          ]}
          rows={list}
          empty="No announcements yet."
        />
      </Card>
    </>
  );
}

function AnnouncementForm({ ctx, id }) {
  const existing = id ? (ctx.store.settings.announcements || []).find((a) => a.id === id) : null;
  const [f, setF] = useState(existing || { title: "", body: "", date: TODAY, audience: "all", active: true });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const submit = async () => {
    if (!f.title.trim()) return alert("Title is required.");
    const cur = ctx.store.settings.announcements || [];
    let next;
    if (existing) next = cur.map((a) => a.id === id ? { ...a, ...f } : a);
    else next = [...cur, { ...f, id: "ANN-" + Date.now().toString(36).toUpperCase().slice(-6), active: true }];
    await settingsApi.update({ announcements: next });
    await ctx.reload(); ctx.setModal(null);
  };
  return (
    <Modal title={existing ? "Edit announcement" : "New announcement"} sub="Shown on the dashboard / staff portal" onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" onClick={submit}><Check size={15} />{existing ? "Save" : "Post announcement"}</Btn></>}>
      <div style={formGrid}>
        <Field label="Title" required full><Input value={f.title} onChange={set("title")} placeholder="e.g. Payroll cut-off this month" /></Field>
        <Field label="Message" full><Textarea value={f.body} onChange={set("body")} placeholder="Announcement details…" /></Field>
        <Field label="Audience"><Select value={f.audience} onChange={set("audience")} options={[{ value: "all", label: "Everyone" }, { value: "staff", label: "Staff portal" }, { value: "admin", label: "Admins only" }]} /></Field>
        <Field label="Date"><Input type="date" value={f.date} onChange={set("date")} /></Field>
      </div>
    </Modal>
  );
}

// Active announcements banner for a given audience ("admin" or "staff").
function Announcements({ ctx, audience }) {
  const list = ((ctx.store.settings && ctx.store.settings.announcements) || []).filter((a) => a.active && (a.audience === "all" || a.audience === audience));
  if (!list.length) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
      {list.map((a) => (
        <div key={a.id} style={{ display: "flex", gap: 12, padding: "13px 16px", borderRadius: "var(--radius)", border: "1px solid var(--border)", background: "linear-gradient(90deg, var(--accent-dim), var(--bg-elevated))" }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, flex: "none", display: "grid", placeItems: "center", background: "var(--accent)", color: "var(--accent-ink)" }}><Megaphone size={17} /></div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--text)" }}>{a.title} <span style={{ fontWeight: 400, fontSize: 11.5, color: "var(--muted)" }}>· {fmtDate(a.date)}</span></div>
            <div style={{ fontSize: 12.5, color: "var(--text-2)", marginTop: 2 }}>{a.body}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ============================ Confirm delete ============================ */
function ConfirmDelete({ ctx, api, id, label, cleanup, warning }) {
  // Central enforcement point for every record deletion in the app: a role
  // without the "Delete records" permission can never complete a delete, even
  // if a delete control somehow reaches this dialog.
  const allowed = canDo(ctx, "deleteRecords");
  const remove = async () => {
    if (!allowed) return;
    try { await api.remove(id); }
    catch (e) { alert("Couldn't delete “" + label + "”.\n\n" + (e && e.message ? e.message : "Please try again.")); return; }
    if (cleanup) { try { await cleanup(); } catch { /* best effort */ } }
    await ctx.reload(); ctx.setModal(null);
  };
  if (!allowed) {
    return (
      <Modal title="Deletion not permitted" sub={label} onClose={() => ctx.setModal(null)}
        footer={<Btn variant="primary" onClick={() => ctx.setModal(null)}>Close</Btn>}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <ShieldCheck size={20} style={{ color: "var(--muted)", flex: "none", marginTop: 1 }} />
          <p style={{ margin: 0, color: "var(--text-2)" }}>Your role doesn't allow deleting records. Please ask an administrator to remove this item, or to grant your role delete access in Settings &rarr; Roles &amp; Permissions.</p>
        </div>
      </Modal>
    );
  }
  return (
    <Modal title="Delete record?" sub={label} onClose={() => ctx.setModal(null)}
      footer={<><Btn onClick={() => ctx.setModal(null)}>Cancel</Btn><Btn variant="primary" style={{ background: "var(--danger)", color: "#fff" }} onClick={remove}><Trash2 size={15} />Delete</Btn></>}>
      {warning && <div style={{ marginBottom: 10 }}><Banner Icon={AlertTriangle} tone="warning">{warning}</Banner></div>}
      <p style={{ margin: 0, color: "var(--text-2)" }}>This will permanently remove “{label}”. This action cannot be undone.</p>
    </Modal>
  );
}

/* =============================== utilities ============================== */
function downloadFile(filename, text) {
  // CSV report details in upper case, like the PDF and Excel reports (emails
  // and links stay as typed).
  if (/\.csv$/i.test(filename)) {
    text = String(text).replace(/[^,\r\n"]+/g, (t) => upperCell(t));
    // Spreadsheet formula injection: a cell that starts with = + - @ would run
    // as a formula when opened in Excel. Prefix it with an apostrophe so it is
    // shown as text. Plain numbers and phone numbers (-588250, +256 70…) are left.
    text = text.replace(/(^|,)(")?([=+@\t\r-])(?![\d .,()-]*(?:"|,|$))/gm, (m, sep, q, c) => `${sep}${q || ""}'${c}`);
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// Settings — a single JSON document (company profile, payroll rates, roles,
// departments, announcements). GET is available to any authenticated user;
// updates need Admin, or a management role whose live permissions include the
// Settings module and "Change system settings" (e.g. HR). Only Admin may change
// the Administrator role itself.
import { Router } from "express";
import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { DEFAULT_SIGNATORIES } from "../signatures.js";
import { liveRole, permits, resetRolesCache } from "./crud.js";
import { audit } from "../security/ids.js";

const router = Router();
router.use(requireAuth);

const KEY = "app";

// Signature images go only to the roles that produce signed documents (Admin,
// HR, Finance). Staff get the signatories' names and titles without them.
// A signatory with no image saved gets the built-in one for that person.
const isSigImage = (v) => typeof v === "string" && /^data:image\/(png|jpe?g);base64,/i.test(v);
const HONORIFICS = new Set(["dr", "mr", "mrs", "ms", "eng", "engr", "prof", "hon"]);
const nameKey = (n) => String(n || "").toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter((t) => t && !HONORIFICS.has(t)).sort().join("");
const SIGNING_ROLES = new Set(["admin", "hr", "finance"]);
router.get("/", async (req, res, next) => {
  try {
    const { rows } = await query(`SELECT value FROM settings WHERE key = $1`, [KEY]);
    const value = rows.length ? rows[0].value || {} : {};
    const saved = Array.isArray(value.signatories) && value.signatories.some((x) => x && String(x.name || "").trim());
    const list = (saved ? value.signatories : DEFAULT_SIGNATORIES).map((x) => {
      if (!x || typeof x !== "object") return x;
      if (!SIGNING_ROLES.has(req.user.role)) { const { signature, ...rest } = x; return rest; }
      if (isSigImage(x.signature)) return x;
      const d = DEFAULT_SIGNATORIES.find((y) => nameKey(y.name) === nameKey(x.name));
      return d ? { ...x, signature: d.signature } : x;
    });
    // The company's salary debit accounts are for the roles that pay salaries.
    const { bankAccounts, bankTemplate, ...rest } = value;
    const out = SIGNING_ROLES.has(req.user.role) ? { ...value } : rest;
    res.json({ ...out, signatories: list });
  } catch (e) { next(e); }
});

async function canEditSettings(req) {
  const role = req.user && req.user.role;
  if (role === "admin") return true;
  if (!["hr", "finance"].includes(role)) return false;
  const r = await liveRole(role);
  return !!r && permits(r, ["modules", "settings"]) && permits(r, ["actions", "manageSettings"]);
}

// Merge a patch into the settings document.
router.put("/", async (req, res, next) => {
  try {
    if (!(await canEditSettings(req))) return res.status(403).json({ error: "You do not have permission to change system settings." });
    const patch = req.body && typeof req.body === "object" ? { ...req.body } : {};
    // Non-admins can't edit, add or remove the Administrator role.
    if (req.user.role !== "admin" && Array.isArray(patch.roles)) {
      const cur = await query(`SELECT value FROM settings WHERE key = $1`, [KEY]);
      const curRoles = (cur.rows[0] && cur.rows[0].value && Array.isArray(cur.rows[0].value.roles)) ? cur.rows[0].value.roles : [];
      const adminRole = curRoles.find((r) => r && r.id === "admin");
      patch.roles = patch.roles.filter((r) => r && r.id !== "admin");
      if (adminRole) patch.roles.unshift(adminRole);
    }
    // Previous salary debit accounts, to alert when they change.
    let prevBank = null;
    if (patch.bankTemplate || patch.bankAccounts) {
      const cur = await query(`SELECT value->'bankTemplate' AS t, value->'bankAccounts' AS a FROM settings WHERE key = $1`, [KEY]);
      prevBank = cur.rows[0] || {};
    }
    const { rows } = await query(
      `INSERT INTO settings (key, value) VALUES ($1, $2::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = settings.value || $2::jsonb, updated_at = now()
       RETURNING value`,
      [KEY, JSON.stringify(patch)],
    );
    if (patch.roles) resetRolesCache(); // permission changes take effect immediately
    // Changes that grant access or put signatures on payment documents are
    // security-relevant: log them (and alert at high severity).
    const keys = Object.keys(patch);
    if (patch.roles) audit(req, "permissions_changed", "high", `${req.user.email} changed role permissions`, { keys }).catch(() => {});
    if (patch.signatories) audit(req, "signatories_changed", "high", `${req.user.email} changed the approved signatories / signatures`, { keys }).catch(() => {});
    // The salary debit account printed on the bank template: alert if it changes.
    const changedBank = (patch.bankTemplate && JSON.stringify(patch.bankTemplate) !== JSON.stringify(prevBank && prevBank.t))
      || (patch.bankAccounts && JSON.stringify(patch.bankAccounts) !== JSON.stringify(prevBank && prevBank.a));
    if (changedBank) audit(req, "bank_template_changed", "high", `${req.user.email} changed the company bank accounts used for salary payments`, { keys: keys.filter((k) => k === "bankTemplate" || k === "bankAccounts") }).catch(() => {});
    const other = keys.filter((k) => !["roles", "signatories", "bankTemplate", "bankAccounts"].includes(k));
    if (other.length) audit(req, "settings_changed", "info", `${req.user.email} changed settings: ${other.join(", ")}`, { keys: other }).catch(() => {});
    res.json(rows[0].value);
  } catch (e) { next(e); }
});

export default router;

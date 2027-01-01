/* -------------------------------------------------------------------------
   Real HTTP API client — talks to the Express + PostgreSQL backend.

   This is a drop-in replacement for the in-memory ./client.js. It exposes the
   SAME named exports and the same async, promise-returning surface, so the app
   can switch from the mock to the live API without changing App.jsx.

   To use it:
     1. Run the backend (see ../../server/README.md).
     2. Create .env.local at the project root with:
          VITE_API_BASE=http://localhost:4000
     3. Point the app at this module — either change App.jsx's import from
        "./api/client.js" to "./api/httpClient.js", or re-export it from
        client.js when VITE_API_BASE is set.

   Auth: call authApi.login(email, password) once; the JWT is kept in
   localStorage and attached to every request as a Bearer token.
   ------------------------------------------------------------------------- */

// VITE_API_BASE="/" means "same origin" (backend serves the app) → use relative URLs.
const _raw = import.meta.env && import.meta.env.VITE_API_BASE;
const API_BASE = _raw === "/" ? "" : (_raw || "http://localhost:4000");
const TOKEN_KEY = "ihrsm.token";

// A "remember me" token lives in localStorage (survives browser restarts); a
// normal session token lives in sessionStorage (cleared when the tab closes).
const getToken = () => { try { return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY); } catch { return null; } };
const setToken = (t, remember) => {
  try {
    if (!t) { sessionStorage.removeItem(TOKEN_KEY); localStorage.removeItem(TOKEN_KEY); return; }
    if (remember) { localStorage.setItem(TOKEN_KEY, t); sessionStorage.removeItem(TOKEN_KEY); }
    else { sessionStorage.setItem(TOKEN_KEY, t); localStorage.removeItem(TOKEN_KEY); }
  } catch { /* ignore */ }
};
// Decode the JWT expiry (ms epoch) without verifying — for the session indicator.
const tokenExpiry = () => {
  const t = getToken(); if (!t) return null;
  try { const p = JSON.parse(atob(t.split(".")[1])); return p && p.exp ? p.exp * 1000 : null; } catch { return null; }
};

// Mobile data (MTN, Airtel) drops and stalls connections more than office
// Wi-Fi, so requests are made resilient:
//   • every request has a time limit, so a stalled connection doesn't hang;
//   • reads (GET) are retried automatically — twice, after a short pause — on
//     a dropped/stalled connection, a cut-off response, or a gateway error
//     while the server restarts (502/503/504);
//   • writes are never retried automatically (that could save something
//     twice); the person sees a clear message and the form stays open.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NET_MSG = () => (typeof navigator !== "undefined" && navigator.onLine === false
  ? "You're offline. Check your internet connection and try again — nothing was lost on this screen."
  : "Couldn't reach the server (the connection dropped or the system is restarting after an update). Wait a moment and try again — nothing was lost on this screen.");
const netError = (msg) => { const e = new Error(msg || NET_MSG()); e.network = true; return e; };

async function requestOnce(method, path, body) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const limitMs = method === "GET" ? 45000 : 60000;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), limitMs) : null;
  let res, text;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      cache: "no-store", // always live data — never a browser-cached copy
      body: body != null ? JSON.stringify(body) : undefined,
      ...(ctrl ? { signal: ctrl.signal } : {}),
    });
    text = res.status === 204 ? "" : await res.text();
  } catch (err) {
    // No answer, or the answer was cut off (weak signal, offline, a stalled
    // connection, or the server restarting during an update).
    throw netError(err && err.name === "AbortError"
      ? "The connection is too slow or stalled — the server didn't answer in time. Try again in a moment — nothing was lost on this screen."
      : undefined);
  } finally { if (timer) clearTimeout(timer); }
  if (res.status === 204) return null;
  if ([502, 503, 504].includes(res.status)) {
    const e = netError("The system is restarting or busy. Wait a moment and try again — nothing was lost on this screen.");
    e.status = res.status; throw e;
  }
  let payload;
  try { payload = text ? JSON.parse(text) : {}; }
  catch { if (res.ok) throw netError(); payload = {}; } // a cut-off answer is never treated as data
  if (!res.ok) {
    // A 401 on a normal (non-auth) request means the session is gone (expired,
    // revoked, or the signing key rotated). Clear it and let the app sign out.
    // The account is on a default/temporary password: ask for a new one.
    if (res.status === 403 && payload && payload.code === "PASSWORD_CHANGE_REQUIRED") {
      try { window.dispatchEvent(new CustomEvent("ihrsm:password-change-required")); } catch { /* ignore */ }
    }
    if (res.status === 401 && !path.startsWith("/api/auth/")) {
      setToken(null);
      try { window.dispatchEvent(new CustomEvent("ihrsm:session-expired", { detail: { message: payload.error } })); } catch { /* ignore */ }
    }
    // No sign-in was sent: it ended (e.g. in another tab or window).
    const msg = res.status === 401 && payload.error === "Authentication required."
      ? "You're signed out — the sign-in ended (for example in another tab or window). Please sign in again."
      : payload.error;
    const e = new Error(msg || `Request failed (${res.status})`); e.status = res.status;
    throw e;
  }
  return payload;
}

async function request(method, path, body) {
  const retries = method === "GET" ? [1200, 3500] : [];
  for (let i = 0; ; i++) {
    try { return await requestOnce(method, path, body); }
    catch (e) {
      if (!e.network || i >= retries.length) throw e;
      await sleep(retries[i]);
    }
  }
}

// A CRUD surface matching makeCrud() in the mock client.
function makeCrud(resource) {
  return {
    list: () => request("GET", `/api/${resource}`),
    get: (id) => request("GET", `/api/${resource}/${encodeURIComponent(id)}`),
    create: (record) => request("POST", `/api/${resource}`, record),
    update: (id, patch) => request("PATCH", `/api/${resource}/${encodeURIComponent(id)}`, patch),
    remove: (id) => request("DELETE", `/api/${resource}/${encodeURIComponent(id)}`),
  };
}

// ---- Auth ----
export const authApi = {
  login: async (email, password, remember) => {
    const out = await request("POST", "/api/auth/login", { email, password, remember: !!remember });
    if (out && out.token) setToken(out.token, remember);
    return out; // { token, user }
  },
  me: () => request("GET", "/api/auth/me"),
  logout: () => setToken(null),
  // True when this device was kept signed in ("Keep me signed in on this device").
  remembered: () => { try { return !!localStorage.getItem(TOKEN_KEY) && !sessionStorage.getItem(TOKEN_KEY); } catch { return false; } },
  // Renew a kept-signed-in session so a phone in use never reaches the 30-day expiry.
  refresh: async () => {
    const out = await request("POST", "/api/auth/refresh");
    if (out && out.token && getToken()) setToken(out.token, true);
    return out;
  },
  token: getToken,
  expiresAt: tokenExpiry,
  forgotPassword: (email) => request("POST", "/api/auth/forgot-password", { email }),
  resetPassword: (token, password) => request("POST", "/api/auth/reset-password", { token, password }),
  // Change your own password; the server returns a fresh token (other sessions end).
  changePassword: async (currentPassword, newPassword) => {
    let remembered = false;
    try { remembered = !!localStorage.getItem(TOKEN_KEY); } catch { /* ignore */ }
    const out = await request("POST", "/api/auth/change-password", { currentPassword, newPassword });
    if (out && out.token) setToken(out.token, remembered);
    return out;
  },
};

// ---- Domain collections (paths match server/src/index.js) ----
export const employeesApi = makeCrud("employees");
export const leaveApi = makeCrud("leave");
export const attendanceApi = makeCrud("attendance");
export const appraisalsApi = makeCrud("appraisals");
export const ledgerColumnsApi = (() => {
  const c = makeCrud("ledger-columns");
  return { list: c.list, add: c.create, remove: c.remove };
})();
export const payrollRunsApi = makeCrud("payroll-runs");
export const suppliersApi = makeCrud("suppliers");
export const supplierScheduleApi = makeCrud("supplier-schedule");
export const supplierRunsApi = makeCrud("supplier-runs");
export const advancesApi = makeCrud("advances");
export const stockItemsApi = makeCrud("stock-items");
export const stockMovementsApi = makeCrud("stock-movements");
export const stockClosingsApi = makeCrud("stock-closings");
export const bankApprovalsApi = makeCrud("bank-approvals");
export const requisitionsApi = makeCrud("requisitions");
export const purchaseOrdersApi = makeCrud("purchase-orders");
export const quotationsApi = makeCrud("quotations");
export const clientsApi = makeCrud("clients");
export const creditNotesApi = makeCrud("credit-notes");
// Operating Costs: beneficiaries, the schedule draft and processed runs.
export const opcostBeneficiariesApi = makeCrud("opcost-beneficiaries");
export const opcostScheduleApi = makeCrud("opcost-schedule");
export const opcostRunsApi = makeCrud("opcost-runs");
// Tenancy (Administrator's personal apartments — admin-only on the server)
export const tenancyMetaApi = makeCrud("tenancy-meta");
export const tenancyPropertiesApi = makeCrud("tenancy-properties");
export const tenancyTenantsApi = makeCrud("tenancy-tenants");
export const tenancyLeasesApi = makeCrud("tenancy-leases");
export const tenancyPaymentsApi = makeCrud("tenancy-payments");
export const tenancyChargesApi = makeCrud("tenancy-charges");
export const tenancyMaintenanceApi = makeCrud("tenancy-maintenance");

// Payroll register is derived server-side from employees in a full build; here
// it simply reads the employees collection to mirror the mock's shape.
export const payrollApi = {
  register: async () => (await employeesApi.list()).filter((e) => e.status !== "Terminated"),
};

export const settingsApi = {
  get: () => request("GET", "/api/settings"),
  update: (patch) => request("PUT", "/api/settings", patch),
};

// System email notifications. Best-effort: a failure never rejects, so a failed
// email can't break the UI action that triggered it.
export const notifyApi = {
  send: (type, empId, data) => request("POST", "/api/notify", { type, empId, data }).catch(() => ({ sent: false })),
  status: () => request("GET", "/api/notify/status").catch(() => ({ configured: false })),
};

// Staff login-account management (admin / HR).
export const accountsApi = {
  list: () => request("GET", "/api/accounts").catch(() => []),
  status: (empId) => request("GET", `/api/accounts/${encodeURIComponent(empId)}`).catch(() => ({ hasLogin: false })),
  invite: (empId) => request("POST", "/api/accounts/invite", { empId }),
  setPassword: (empId, password) => request("POST", "/api/accounts/set-password", { empId, password }),
  syncEmail: (empId) => request("POST", "/api/accounts/sync-email", { empId }),
  revoke: (empId) => request("POST", `/api/accounts/${encodeURIComponent(empId)}/revoke`),
};

// Intrusion detection console (admin / HR).
export const securityApi = {
  overview: () => request("GET", "/api/security/overview"),
  events: (params = {}) => request("GET", "/api/security/events?" + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null)).toString()),
  ack: (body) => request("POST", "/api/security/events/ack", body),
  block: (ip, minutes, reason) => request("POST", "/api/security/blocks", { ip, minutes, reason }),
  unblock: (ip) => request("DELETE", `/api/security/blocks/${encodeURIComponent(ip)}`),
  unlock: (email) => request("POST", "/api/security/unlock", { email }),
  saveConfig: (cfg) => request("PUT", "/api/security/config", cfg),
  testAlert: () => request("POST", "/api/security/test-alert"),
};

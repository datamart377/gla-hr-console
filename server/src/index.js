// IHRSM API — Express 4 application bootstrap.
import express from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { config } from "./config.js";
import { pool } from "./db.js";
import { notFound, errorHandler } from "./middleware/error.js";
import authRoutes from "./routes/auth.js";
import settingsRoutes from "./routes/settings.js";
import notifyRoutes from "./routes/notify.js";
import accountsRoutes from "./routes/accounts.js";
import { crudRouter } from "./routes/crud.js";
import securityRoutes from "./routes/security.js";
import { idsMiddleware, clientIp, onRateLimited, startHousekeeping } from "./security/ids.js";

// Refuse to run in production with the built-in insecure JWT signing key —
// otherwise anyone who knows the default could forge admin tokens.
const INSECURE_JWT = "dev-insecure-secret-change-me";
if (config.jwt.secret === INSECURE_JWT) {
  const msg = "JWT_SECRET is not set — the built-in insecure default is in use. Set a strong, random JWT_SECRET in the environment (e.g. a 32+ byte hex string).";
  if (process.env.NODE_ENV === "production") {
    console.error(`FATAL: ${msg}`);
    process.exit(1);
  }
  console.warn(`WARNING: ${msg}`);
}

const app = express();

// ---- Security & platform middleware ----
app.set("trust proxy", 1);
// Content-Security-Policy: scripts only from this site (no inline or third-
// party scripts), so injected content can't run code or read a saved sign-in.
// Allowed extras: Google Fonts, the two map-tile providers, and data:/blob:
// for signatures, attachments and generated PDFs / spreadsheets.
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "blob:", "https://*.basemap.cartocdn.com", "https://server.arcgisonline.com"],
      connectSrc: ["'self'"],
      mediaSrc: ["'self'", "data:", "blob:"],
      frameSrc: ["'self'", "blob:", "data:"],
      workerSrc: ["'self'", "blob:"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'self'"],
    },
  },
}));
// Gzip responses (API JSON + the on-demand JS/CSS chunks) — a big win on slow
// mobile connections where every kilobyte counts.
app.use(compression());
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
// Intrusion detection & response runs before everything else that does work:
// it identifies the client, turns away scanners/injection payloads and
// enforces IP blocks (see security/ids.js).
app.use(idsMiddleware());
app.use(express.json({ limit: "25mb" })); // room for requisition attachments (images/PDFs stored inline as data URLs)

// Rate limits, logged as security events.
//
// Mobile networks such as MTN Uganda put many subscribers behind one shared
// public IPv4 address (carrier-grade NAT), so limits keyed only on the address
// throttle every staff member on that network together. Signed-in requests are
// therefore limited per USER; only anonymous traffic is limited per address.
const signedInUser = (req) => {
  const h = req.headers.authorization || "";
  if (!h.startsWith("Bearer ")) return null;
  try { const p = jwt.verify(h.slice(7), config.jwt.secret); return p && p.sub != null ? String(p.sub) : null; } catch { return null; }
};
const limiter = (name, max, message, keyGenerator, skip) => rateLimit({
  windowMs: 15 * 60 * 1000,
  max,
  ...(skip ? { skip } : {}),
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: keyGenerator || ((req) => req.clientIp || clientIp(req)),
  handler: (req, res, _next, options) => {
    onRateLimited(req, name).catch(() => {});
    res.status(options.statusCode).json(message);
  },
});
const ipKey = (req) => req.clientIp || clientIp(req);
const bodyEmail = (req) => String((req.body && req.body.email) || "").trim().toLowerCase().slice(0, 120);

// Signed-in users: 2,000 requests / 15 min each (one screen refresh loads ~25
// lists). Anonymous traffic: 600 / 15 min per address.
app.use("/api", (req, res, next) => { req._rlUser = signedInUser(req); next(); });
app.use("/api", limiter("api-user", 2000, { error: "Too many requests — please slow down and try again shortly." },
  (req) => `u:${req._rlUser}`, (req) => !req._rlUser));
app.use("/api", limiter("api", 600, { error: "Too many requests — please slow down and try again shortly." }, ipKey, (req) => !!req._rlUser));
// Sign-in: per address + account (one person's typos can't lock out everyone
// on a shared mobile address), with a looser ceiling per address. Individual
// accounts also lock after repeated failures (security/ids.js).
app.use("/api/auth/login", limiter("sign-in", 20, { error: "Too many sign-in attempts — please wait a few minutes." }, (req) => `${ipKey(req)}|${bodyEmail(req)}`));
app.use("/api/auth/login", limiter("sign-in-network", 120, { error: "Too many sign-in attempts from your network — please wait a few minutes." }, ipKey));
// Limit password-reset requests (per address + account) to blunt email flooding.
app.use("/api/auth/refresh", limiter("session-renew", 60, { error: "Too many requests — please wait a few minutes." }, ipKey));
app.use("/api/auth/forgot-password", limiter("password-reset", 5, { error: "Too many reset requests — please wait a few minutes." }, (req) => `${ipKey(req)}|${bodyEmail(req)}`));

// API answers are live data: never let a browser, phone or proxy cache them.
app.use("/api", (req, res, next) => { res.setHeader("Cache-Control", "no-store"); next(); });

// ---- Health check ----
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", db: "connected", time: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: "degraded", db: "unavailable" });
  }
});

// ---- Routes ----
app.use("/api/auth", authRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/notify", notifyRoutes);
app.use("/api/accounts", accountsRoutes);
app.use("/api/security", securityRoutes);

// Domain collections (table name -> REST resource path).
const COLLECTIONS = {
  employees: "employees",
  leave: "leave",
  attendance: "attendance",
  appraisals: "appraisals",
  "ledger-columns": "ledger_columns",
  "payroll-runs": "payroll_runs",
  suppliers: "suppliers",
  "supplier-schedule": "supplier_schedule",
  "supplier-runs": "supplier_runs",
  advances: "advances",
  "stock-items": "stock_items",
  "stock-movements": "stock_movements",
  "stock-closings": "stock_closings",
  "bank-approvals": "bank_approvals",
  requisitions: "requisitions",
  "purchase-orders": "purchase_orders",
  quotations: "quotations",
  clients: "clients",
  "credit-notes": "credit_notes",
  "opcost-beneficiaries": "opcost_beneficiaries",
  "opcost-schedule": "opcost_schedule",
  "opcost-runs": "opcost_runs",
  // Administrator's personal tenancy module (admin-only, see crud.js)
  "tenancy-meta": "tenancy_meta",
  "tenancy-properties": "tenancy_properties",
  "tenancy-tenants": "tenancy_tenants",
  "tenancy-leases": "tenancy_leases",
  "tenancy-payments": "tenancy_payments",
  "tenancy-charges": "tenancy_charges",
  "tenancy-maintenance": "tenancy_maintenance",
};
for (const [path, table] of Object.entries(COLLECTIONS)) {
  app.use(`/api/${path}`, crudRouter(table));
}

// ---- Serve the built front-end (single-service deploy, e.g. Render) ----
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, "..", "..", "dist");
if (fs.existsSync(path.join(distDir, "index.html"))) {
  // Hashed asset filenames (e.g. index-ab12cd.js) can be cached forever; the
  // HTML entry must revalidate so a new deploy is picked up immediately.
  app.use(express.static(distDir, {
    setHeaders(res, filePath) {
      if (filePath.endsWith("index.html")) {
        res.setHeader("Cache-Control", "no-cache");
      } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      }
    },
  }));
  // A missing hashed asset (e.g. from a deploy before this one) is a real 404 —
  // never answer it with the HTML page, so the browser fails fast and the app
  // can reload to the new version.
  app.get(/^\/assets\//, (req, res) => res.status(404).type("text/plain").send("Not found"));
  // SPA fallback for any non-API GET route.
  app.get(/^(?!\/api\/).*/, (req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(distDir, "index.html"));
  });
  console.log(`Serving web app from ${distDir}`);
}

// ---- 404 + errors ----
app.use(notFound);
app.use(errorHandler);

startHousekeeping();
const server = app.listen(config.port, () => {
  console.log(`IHRSM API listening on http://localhost:${config.port}`);
  console.log(`CORS allowed origins: ${config.corsOrigin.join(", ")}`);
});

// Graceful shutdown
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    console.log(`\n${sig} received — shutting down.`);
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}

export default app;

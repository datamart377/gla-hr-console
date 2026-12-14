// JWT authentication + role-based authorization middleware.
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { query } from "../db.js";
import { onBadToken } from "../security/ids.js";

// `te` (token epoch) pins the token to the user's current session generation.
// Bumping users.token_epoch (an admin "revoke") invalidates every token issued
// before the bump. `remember` issues a long-lived "keep me signed in on this
// device" token (marked rm:1) so it can be renewed and keeps its lifetime when
// the password is changed; `expiresIn` overrides the lifetime explicitly.
export const REMEMBER_EXPIRES = process.env.JWT_REMEMBER_EXPIRES || "30d";
// A kept-signed-in device is renewed while in use, but never beyond this many
// days after the password was last entered on it — then it signs in again.
export const MAX_SESSION_DAYS = Number(process.env.MAX_SESSION_DAYS) || 90;
// `at` = when the password was entered (seconds); renewals carry it forward.
export function signToken(user, { expiresIn, remember = false, at } = {}) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, empId: user.emp_id, name: user.name, te: user.token_epoch || 0, at: at || Math.floor(Date.now() / 1000), ...(remember ? { rm: 1 } : {}) },
    config.jwt.secret,
    { expiresIn: expiresIn || (remember ? REMEMBER_EXPIRES : config.jwt.expiresIn) },
  );
}

export const EXITED_MSG = "Your access to IHRSM has ended because your employment record is closed. Please contact HR & Admin if you think this is a mistake.";

// Requires a valid Bearer token whose epoch still matches the user's; attaches req.user.
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Authentication required." });
  let payload;
  try {
    payload = jwt.verify(token, config.jwt.secret);
  } catch (err) {
    onBadToken(req, err).catch(() => {}); // forged/tampered tokens are logged (expiry is normal)
    return res.status(401).json({ error: "Invalid or expired session. Please sign in again." });
  }
  try {
    const { rows } = await query(
      `SELECT u.token_epoch, u.must_change_password, e.doc->>'status' AS emp_status
         FROM users u LEFT JOIN employees e ON e.id = u.emp_id
        WHERE u.id = $1`,
      [payload.sub],
    );
    if (!rows.length) return res.status(401).json({ error: "This account no longer exists. Please sign in again." });
    if ((rows[0].token_epoch || 0) !== (payload.te || 0)) {
      return res.status(401).json({ error: "This session was ended. Please sign in again." });
    }
    // Former staff lose access the moment their employment is terminated.
    if (rows[0].emp_status === "Terminated") {
      return res.status(401).json({ error: EXITED_MSG, code: "ACCOUNT_DEACTIVATED" });
    }
    // An account on a default/temporary password can only identify itself and
    // change its password until it chooses its own.
    const path = String(req.originalUrl || "").split("?")[0];
    if (rows[0].must_change_password && !["/api/auth/me", "/api/auth/change-password"].includes(path)) {
      return res.status(403).json({ error: "You must set a new password before continuing.", code: "PASSWORD_CHANGE_REQUIRED" });
    }
  } catch (e) {
    return next(e); // DB trouble — fail closed via the error handler
  }
  req.user = payload;
  next();
}

// Restricts a route to the given roles (e.g. requireRole("admin", "hr")).
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "Authentication required." });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: "You do not have permission to perform this action." });
    next();
  };
}

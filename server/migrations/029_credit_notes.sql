-- 029_credit_notes.sql
-- Credit notes issued to clients to correct invoices raised in URA's IFRIS
-- system (referenced by FDN / date / GLA ref; the IFRIS invoice is unchanged).
-- Readable with the "Clients & quotations" module; created, issued and voided
-- by HR & Admin only (enforced in crud.js).
CREATE TABLE IF NOT EXISTS credit_notes (
  id         TEXT PRIMARY KEY,
  doc        JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

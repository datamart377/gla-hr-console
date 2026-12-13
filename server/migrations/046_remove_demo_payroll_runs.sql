-- 046_remove_demo_payroll_runs.sql
-- Remove the demo "Paid" payroll runs the system was first loaded with
-- (Apr–Nov 2026, processed by "Sarah Nakato (HR)"). Their lines are only the
-- original demo staff: Robert Okello (GLA-001) … Isaac Tumwine (GLA-008), plus
-- Juma Katongole (GLA-009).
--
-- Migration 033 removed these runs only while the demo employees were still on
-- record. Where those employees had already been deleted, the runs stayed.
-- This migration matches the runs on their own contents instead.
--
-- Safety rules:
--  * A run is removed only when EVERY line is one of the demo staff, matched on
--    staff ID AND the demo name together.
--  * The run must also contain at least one of the demo people GLA-001 to
--    GLA-008. A run that holds only Juma Katongole is treated as real.
--  * Any run that includes anyone else (a real staff member) is kept untouched,
--    as is the current draft.
DELETE FROM payroll_runs p
WHERE jsonb_typeof(p.doc->'rows') = 'array'
  AND jsonb_array_length(p.doc->'rows') > 0
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(p.doc->'rows') r
    WHERE (COALESCE(r->>'empId', ''), lower(btrim(COALESCE(r->>'name', '')))) NOT IN (
      ('GLA-001', 'robert okello'), ('GLA-002', 'sarah nakato'), ('GLA-003', 'grace auma'),
      ('GLA-004', 'david mugisha'), ('GLA-005', 'joseph ssekandi'), ('GLA-006', 'peter wanyama'),
      ('GLA-007', 'mary nabirye'), ('GLA-008', 'isaac tumwine'), ('GLA-009', 'juma katongole'))
  )
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(p.doc->'rows') r
    WHERE r->>'empId' IN ('GLA-001','GLA-002','GLA-003','GLA-004','GLA-005','GLA-006','GLA-007','GLA-008')
  );

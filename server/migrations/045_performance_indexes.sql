-- 045_performance_indexes.sql
-- Indexes for the lookups the API runs most often. Records are stored as
-- JSONB documents, so these are expression indexes on the fields used in
-- WHERE clauses. No data changes; safe to re-run.

-- Clock-in duplicate check and each staff member's own attendance.
CREATE INDEX IF NOT EXISTS attendance_emp_date_idx ON attendance ((doc->>'empId'), (doc->>'date'));
-- Lists are returned oldest-first; the largest collections read in that order.
CREATE INDEX IF NOT EXISTS attendance_created_idx   ON attendance (created_at);
CREATE INDEX IF NOT EXISTS requisitions_created_idx ON requisitions (created_at);

-- A staff member's own records (self-service reads).
CREATE INDEX IF NOT EXISTS leave_emp_idx               ON leave ((doc->>'empId'));
CREATE INDEX IF NOT EXISTS advances_emp_idx            ON advances ((doc->>'empId'));
CREATE INDEX IF NOT EXISTS appraisals_emp_idx          ON appraisals ((doc->>'empId'));
CREATE INDEX IF NOT EXISTS requisitions_requester_idx  ON requisitions ((doc->>'requesterId'));

-- Quotation revision families and client usage checks.
CREATE INDEX IF NOT EXISTS quotations_revision_of_idx ON quotations ((doc->>'revisionOf'));
CREATE INDEX IF NOT EXISTS quotations_client_idx      ON quotations ((doc->>'clientId'));
CREATE INDEX IF NOT EXISTS credit_notes_client_idx    ON credit_notes ((doc->>'clientId'));

-- Login accounts looked up by employee (accounts screen, sign-in checks).
CREATE INDEX IF NOT EXISTS users_emp_id_idx ON users (emp_id);

ANALYZE attendance;
ANALYZE requisitions;
ANALYZE leave;
ANALYZE advances;
ANALYZE appraisals;
ANALYZE quotations;
ANALYZE credit_notes;
ANALYZE users;

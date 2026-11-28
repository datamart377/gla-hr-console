-- 034_remove_test_staff.sql
-- Remove the two test staff accounts: Juma Katongole (juma.katongole@mak.ac.ug,
-- GLA-009) and Katongole Juma (jumah377@gmail.com) — their staff logins and
-- employee records, with their leave, attendance, appraisals, advances and
-- requisitions. An employee record linked to an Admin/HR login is kept so
-- nobody is locked out of management.
DO $$
DECLARE
  emails  TEXT[] := ARRAY['juma.katongole@mak.ac.ug', 'jumah377@gmail.com'];
  emp_set TEXT[];
BEGIN
  SELECT COALESCE(array_agg(e.id), '{}') INTO emp_set
  FROM employees e
  WHERE lower(COALESCE(e.doc->>'email', '')) = ANY(emails)
    AND NOT EXISTS (SELECT 1 FROM users u WHERE u.emp_id = e.id AND u.role IN ('admin', 'hr'));

  DELETE FROM users
  WHERE role NOT IN ('admin', 'hr')
    AND (lower(email) = ANY(emails) OR emp_id = ANY(emp_set));

  IF array_length(emp_set, 1) IS NOT NULL THEN
    DELETE FROM leave        WHERE doc->>'empId' = ANY(emp_set);
    DELETE FROM attendance   WHERE doc->>'empId' = ANY(emp_set);
    DELETE FROM appraisals   WHERE doc->>'empId' = ANY(emp_set);
    DELETE FROM advances     WHERE doc->>'empId' = ANY(emp_set);
    DELETE FROM requisitions WHERE doc->>'requesterId' = ANY(emp_set);
    UPDATE employees e
    SET doc = jsonb_set(e.doc, '{supervisorIds}',
              COALESCE((SELECT jsonb_agg(x) FROM jsonb_array_elements(e.doc->'supervisorIds') x
                        WHERE x #>> '{}' <> ALL(emp_set)), '[]'::jsonb)),
        updated_at = now()
    WHERE jsonb_typeof(e.doc->'supervisorIds') = 'array'
      AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(e.doc->'supervisorIds') x WHERE x = ANY(emp_set));
    DELETE FROM employees WHERE id = ANY(emp_set);
  END IF;
END $$;

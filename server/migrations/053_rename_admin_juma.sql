-- 053_rename_admin_juma.sql
-- The administrator login glassociates.ug@gmail.com still carries the name of
-- the original demo admin (Robert Okello). Rename it to Juma Katongole, and the
-- employee record linked to that login, if it is still the demo name. Nothing
-- else changes (role, email, password and sessions stay as they are).
UPDATE employees e
SET doc = e.doc || '{"firstName":"Juma","lastName":"Katongole"}'::jsonb,
    updated_at = now()
FROM users u
WHERE lower(u.email) = 'glassociates.ug@gmail.com'
  AND u.emp_id = e.id
  AND lower(COALESCE(e.doc->>'firstName', '')) = 'robert'
  AND lower(COALESCE(e.doc->>'lastName', '')) = 'okello';

UPDATE users
SET name = 'Juma Katongole', updated_at = now()
WHERE lower(email) = 'glassociates.ug@gmail.com'
  AND name ~* 'okello';

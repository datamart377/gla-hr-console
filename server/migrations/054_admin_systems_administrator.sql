-- 054_admin_systems_administrator.sql
-- The shared administrator login glassociates.ug@gmail.com is named
-- "Systems Administrator" (it is not one person's account). Renames the login
-- from the earlier Robert Okello / Juma Katongole, and the employee record
-- linked to it when that record also uses the shared company email, so no
-- individual's own staff record is renamed. Role, email, password and
-- sessions are unchanged.
UPDATE employees e
SET doc = e.doc || '{"firstName":"Systems","lastName":"Administrator"}'::jsonb,
    updated_at = now()
FROM users u
WHERE lower(u.email) = 'glassociates.ug@gmail.com'
  AND u.emp_id = e.id
  AND lower(COALESCE(e.doc->>'email', '')) = 'glassociates.ug@gmail.com'
  AND (lower(COALESCE(e.doc->>'firstName', '') || ' ' || COALESCE(e.doc->>'lastName', '')) IN ('robert okello', 'juma katongole'));

UPDATE users
SET name = 'Systems Administrator', updated_at = now()
WHERE lower(email) = 'glassociates.ug@gmail.com'
  AND name ~* '(okello|katongole)';

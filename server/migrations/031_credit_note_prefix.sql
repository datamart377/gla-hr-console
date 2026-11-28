-- 031_credit_note_prefix.sql
-- Credit note numbers use the CN- prefix (CN-001-26). Renumber any notes saved
-- with the earlier CH- prefix, keeping the same sequence number and year.
UPDATE credit_notes
SET doc = jsonb_set(doc, '{cnNo}', to_jsonb('CN-' || substring(doc->>'cnNo' FROM 4))),
    updated_at = now()
WHERE doc->>'cnNo' ~* '^CH-[0-9]+-[0-9]{2}$';

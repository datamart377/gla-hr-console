-- 032_credit_note_unique_numbers.sql
-- Voided credit notes now keep their number, so every CN-NNN-YY is used once.
-- Any credit note that shares its number with an older one (possible while
-- voided numbers were being reused) is given the next free number of its year.
DO $$
DECLARE
  r RECORD;
  yy TEXT;
  n INT;
BEGIN
  FOR r IN
    SELECT id, doc->>'cnNo' AS no
    FROM (
      SELECT id, doc, created_at,
             row_number() OVER (PARTITION BY upper(doc->>'cnNo') ORDER BY created_at, id) AS rn
      FROM credit_notes
      WHERE doc->>'cnNo' ~* '^C[NH]-[0-9]+-[0-9]{2}$'
    ) t
    WHERE rn > 1
    ORDER BY created_at, id
  LOOP
    yy := right(r.no, 2);
    SELECT COALESCE(max(substring(doc->>'cnNo' FROM '^C[NH]-([0-9]+)-')::int), 0) + 1 INTO n
    FROM credit_notes
    WHERE doc->>'cnNo' ~* ('^C[NH]-[0-9]+-' || yy || '$');
    UPDATE credit_notes
    SET doc = jsonb_set(doc, '{cnNo}', to_jsonb('CN-' || lpad(n::text, 3, '0') || '-' || yy)),
        updated_at = now()
    WHERE id = r.id;
  END LOOP;
END $$;

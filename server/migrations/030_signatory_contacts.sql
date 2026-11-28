-- 030_signatory_contacts.sql
-- Every approval signed by Abu-Baker Nsubuga shows his Mobile and Email (with
-- his signature & stamp). Store them on his signatory entry; other signatories
-- are unchanged. Editable in Settings -> General -> Approved signatories.
UPDATE settings
SET value = jsonb_set(
      value,
      '{signatories}',
      (
        SELECT COALESCE(jsonb_agg(
          CASE
            WHEN s->>'name' ILIKE '%nsubuga%'
              THEN s || jsonb_build_object('contact', '+256772413777', 'email', 'abubaker.nsubuga@glassociates.co.ug')
            ELSE s
          END
          ORDER BY i
        ), '[]'::jsonb)
        FROM jsonb_array_elements(value->'signatories') WITH ORDINALITY AS t(s, i)
      ),
      true
    ),
    updated_at = now()
WHERE key = 'app'
  AND jsonb_typeof(value->'signatories') = 'array';

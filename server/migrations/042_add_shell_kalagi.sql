-- 042_add_shell_kalagi.sql
-- Shell Kalagi (Mukono) added as ST-0486 - reported by staff, provisional
-- position at the Kalagi trading-centre junction, flagged "Check on site"
-- until GPS is captured at the pumps. Fuller addresses for the six
-- TotalEnergies stations added in 041. Only these sites change.
UPDATE settings
SET value = jsonb_set(
      value,
      '{geofences}',
      (SELECT jsonb_agg(CASE WHEN p.x IS NOT NULL THEN t.g || p.x ELSE t.g END ORDER BY t.i)
         FROM jsonb_array_elements(settings.value->'geofences') WITH ORDINALITY AS t(g, i)
         LEFT JOIN jsonb_array_elements($p$[{"id":"ST-0485","address":"Nalufenya Rd, Jinja"},{"id":"ST-0482","address":"Lukuli Rd, Makindye"},{"id":"ST-0483","address":"Kampala-Entebbe Rd, Namasuba"},{"id":"ST-0484","address":"Mpigi town"},{"id":"ST-0481","address":"Kampala-Jinja Hwy, Kawuga"},{"id":"ST-0480","address":"Kampala-Jinja Hwy, Seeta"}]$p$::jsonb) AS p(x) ON p.x->>'id' = t.g->>'id')
      || COALESCE((SELECT jsonb_agg(n) FROM jsonb_array_elements($n$[{"id":"ST-0486","name":"Shell Kalagi","brand":"Shell","area":"Kalagi","district":"Mukono","address":"Kalagi trading centre (Gayaza-Kalagi-Kayunga junction)","lat":0.501869,"lng":32.749462,"radius":150,"phone":"+256 31 2210010","verify":true,"verifyNote":"Reported by staff Dec 2026; not on find.shell.com or Google Maps yet. PROVISIONAL position = Kalagi trading-centre junction - replace with GPS taken at the pumps"}]$n$::jsonb) AS n
           WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(settings.value->'geofences') g WHERE g->>'id' = n->>'id')), '[]'::jsonb),
      true
    ),
    updated_at = now()
WHERE key = 'app'
  AND jsonb_typeof(value->'geofences') = 'array'
  AND jsonb_array_length(value->'geofences') > 0;

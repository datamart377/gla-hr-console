-- 047_add_rubis_kagoma.sql
-- Rubis Kagoma Service Station (Wakiso) added as ST-0487 - missing from the app,
-- reported by staff 14 Dec 2026. Verified position: staff GPS at the site was
-- 14 m from this pin. It is a separate forecourt ~650 m from Shell Kagoma
-- (ST-0063). 150 m geofence, open 24 hours. Added only if no station with the
-- same ID or name is already on record; nothing else changes.
UPDATE settings
SET value = jsonb_set(
      value,
      '{geofences}',
      (value->'geofences') || $n$[{"id":"ST-0487","name":"Rubis Kagoma Service Station","brand":"Rubis","area":"Kagoma","district":"Wakiso","address":"Bombo Rd (Kampala-Gulu Hwy), Kagoma","lat":0.4055386,"lng":32.5420645,"radius":150,"phone":"+256 758 222181"}]$n$::jsonb,
      true
    ),
    updated_at = now()
WHERE key = 'app'
  AND jsonb_typeof(value->'geofences') = 'array'
  AND jsonb_array_length(value->'geofences') > 0
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(value->'geofences') g
    WHERE g->>'id' = 'ST-0487' OR lower(btrim(g->>'name')) = 'rubis kagoma service station'
  );

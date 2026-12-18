-- 050_busia_pins.sql
-- Shell Busia (ST-0012): pin moved to the technician GPS taken at the forecourt
-- on 18 Dec 2026 (Allan Turyasingura, ±18 m). The old pin (copied from Shell's
-- finder / Google) was 700 m away. Radius 85 m because TotalEnergies Busia
-- (town) is 170 m away.
-- TotalEnergies Busia (town) (ST-0409): radius 85 m to match; stays flagged
-- "check on site" — it isn't on TotalEnergies' official list.
-- Only these two stations change.
UPDATE settings
SET value = jsonb_set(
      value, '{geofences}',
      (SELECT jsonb_agg(CASE
                WHEN g->>'id' = 'ST-0012' THEN g || '{"address":"Jinja Rd (Busia-Tororo Rd) / Hadongole Rd junction, Busia town","neighbourhood":"Busia town","lat":0.466681,"lng":34.087142,"radius":85}'::jsonb - 'verify' - 'verifyNote'
                WHEN g->>'id' = 'ST-0409' THEN g || '{"lat":0.4664098,"lng":34.0886426,"radius":85,"verify":true,"verifyNote":"Not on the TotalEnergies official list and 170 m from Shell Busia — confirm on site that a TotalEnergies forecourt exists; if not, remove it and set Shell Busia back to 150 m"}'::jsonb
                ELSE g END ORDER BY i)
         FROM jsonb_array_elements(settings.value->'geofences') WITH ORDINALITY AS t(g, i)),
      false),
    updated_at = now()
WHERE key = 'app'
  AND jsonb_typeof(value->'geofences') = 'array'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(value->'geofences') g WHERE g->>'id' IN ('ST-0012', 'ST-0409'));

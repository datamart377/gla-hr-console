-- 052_kakiri_pins.sql
-- Shell Kakiri (ST-0042): pin moved to the staff GPS taken at the station on
-- 30 Dec 2026 (+/-19 m). The old pin (Shell finder) sat 7 m from TotalEnergies
-- Kakiri, which forced both fences down to 25 m. Radius 60 m.
-- TotalEnergies Kakiri (ST-0222): pin unchanged (official file = Google pin),
-- radius raised from 25 m to 60 m. The two forecourts are ~54 m apart; the
-- fences overlap, and clock-ins still go to the nearest station.
-- Both "check on site" flags cleared, and Shell Busia's (ST-0012), which
-- migration 050 meant to clear. Only these three stations change.
UPDATE settings
SET value = jsonb_set(
      value, '{geofences}',
      (SELECT jsonb_agg(CASE
                WHEN g->>'id' = 'ST-0042' THEN (g || '{"address":"Kampala-Hoima Rd, Kakiri","lat":0.420498,"lng":32.396037,"radius":60,"phone":"+256 31 2210010","hours":"24 hours"}'::jsonb) - 'verify' - 'verifyNote'
                WHEN g->>'id' = 'ST-0222' THEN (g || '{"address":"Kampala-Hoima Rd, Kakiri","lat":0.42004994,"lng":32.39622248,"radius":60,"phone":"+256 800 200280","hours":"24 hours"}'::jsonb) - 'verify' - 'verifyNote'
                -- Shell Busia: migration 050 meant to clear this flag too, but its
                -- "||" bound after "-", so the flag stayed. Cleared here.
                WHEN g->>'id' = 'ST-0012' THEN g - 'verify' - 'verifyNote'
                ELSE g END ORDER BY i)
         FROM jsonb_array_elements(settings.value->'geofences') WITH ORDINALITY AS t(g, i)),
      false),
    updated_at = now()
WHERE key = 'app'
  AND jsonb_typeof(value->'geofences') = 'array'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(value->'geofences') g WHERE g->>'id' IN ('ST-0042', 'ST-0222', 'ST-0012'));

-- 040_add_shell_stations.sql
-- Four Shell stations from the second Shell check (Dec 2026): Shell Kigezi
-- (Kabale), Shell Naguru, Shell Kirinya (Bweyogerere) and Shell Bugwere Road
-- (Mbale), ST-0476 to ST-0479, all flagged "Check on site". Added to the sites
-- saved in Settings unless already there; nothing else in the list is changed.
UPDATE settings
SET value = jsonb_set(
      value,
      '{geofences}',
      (settings.value->'geofences') || COALESCE((
        SELECT jsonb_agg(n)
        FROM jsonb_array_elements($stations$[{"id":"ST-0476","name":"Shell Kigezi","brand":"Shell","area":"Kabale","district":"Kabale","address":"Kabale town","lat":-1.251386,"lng":29.986576,"radius":150,"phone":"+256 31 2210010","hours":"24 hours","verify":true,"verifyNote":"added Dec 2026 (2nd Shell check); on find.shell.com; official Shell coordinates only (340 m from Shell Kabale) - confirm on site"},{"id":"ST-0477","name":"Shell Naguru","brand":"Shell","area":"Kampala","district":"Kampala","address":"Naguru (8JR6+C3F)","lat":0.340976,"lng":32.610263,"radius":150,"phone":"+256 31 2210010","hours":"24 hours","verify":true,"verifyNote":"added Dec 2026 (2nd Shell check); on find.shell.com (official coordinates duplicate Shell Stretcher Road); position from map listing \"Shell naguru\" 1 review - confirm on site"},{"id":"ST-0478","name":"Shell Kirinya","brand":"Shell","area":"Kira","district":"Wakiso","address":"Kinawataka Rd, Kirinya (Bweyogerere)","lat":0.344828,"lng":32.657487,"radius":150,"phone":"+256 31 2210010","hours":"24 hours","verify":true,"verifyNote":"added Dec 2026 (2nd Shell check); on find.shell.com (official coordinates were copied from Bweyale, so not usable); position from map listing \"Kirinya shell\" on Kinawataka Rd - a second \"Kirinya shell\" pin sits 450 m SE (0.34227,32.66072); confirm on site"},{"id":"ST-0479","name":"Shell Bugwere Road","brand":"Shell","area":"Mbale","district":"Mbale","address":"Bugwere Rd (Mbale-Pallisa Rd), Mbale","lat":1.072323,"lng":34.17334,"radius":150,"phone":"+256 31 2210010","hours":"24 hours","verify":true,"verifyNote":"added Dec 2026 (2nd Shell check); on find.shell.com; official Shell coordinates only - confirm on site"}]$stations$::jsonb) n
        WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(settings.value->'geofences') g WHERE g->>'id' = n->>'id')
      ), '[]'::jsonb),
      true
    ),
    updated_at = now()
WHERE key = 'app'
  AND jsonb_typeof(value->'geofences') = 'array'
  AND jsonb_array_length(value->'geofences') > 0;

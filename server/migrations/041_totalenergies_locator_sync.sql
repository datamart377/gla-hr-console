-- 041_totalenergies_locator_sync.sql
-- TotalEnergies stations checked against the official locator (totalenergies.ug):
-- 6 stations added (Seeta Highway, Kawuga, Lukuli, Namasuba I, Mpigi Center,
-- Jinja Main; ST-0480 to ST-0485), two renamed to their official names (Seeta 1,
-- Nakivubo (Mbarara)) and geofence radius tightened at Namasuba II and Jinja Main
-- Street (new stations 110-120 m away). Only these sites change.
UPDATE settings
SET value = jsonb_set(
      value,
      '{geofences}',
      (SELECT jsonb_agg(CASE WHEN p.x IS NOT NULL THEN t.g || p.x ELSE t.g END ORDER BY t.i)
         FROM jsonb_array_elements(settings.value->'geofences') WITH ORDINALITY AS t(g, i)
         LEFT JOIN jsonb_array_elements($p$[{"id":"ST-0270","name":"TotalEnergies Seeta 1"},{"id":"ST-0326","name":"TotalEnergies Nakivubo (Mbarara)","address":"Kabale - Mbarara Road"},{"id":"ST-0262","radius":58},{"id":"ST-0216","radius":60}]$p$::jsonb) AS p(x) ON p.x->>'id' = t.g->>'id')
      || COALESCE((SELECT jsonb_agg(n) FROM jsonb_array_elements($n$[{"id":"ST-0480","name":"TotalEnergies Seeta Highway","brand":"TotalEnergies","area":"Seeta","district":"Mukono","address":"Kampala-Jinja Highway","lat":0.370199,"lng":32.716973,"radius":150,"neighbourhood":"Seeta"},{"id":"ST-0481","name":"TotalEnergies Kawuga","brand":"TotalEnergies","area":"Mukono","district":"Mukono","address":"Kampala-Jinja Hwy","lat":0.364894,"lng":32.741552,"radius":150},{"id":"ST-0482","name":"TotalEnergies Lukuli","brand":"TotalEnergies","area":"Kampala","district":"Kampala","address":"Lukuli Road","lat":0.279049,"lng":32.599394,"radius":150,"neighbourhood":"Kansanga"},{"id":"ST-0483","name":"TotalEnergies Namasuba I","brand":"TotalEnergies","area":"Makindye-Ssabagabo","district":"Wakiso","address":"Kampala - Entebbe Road","lat":0.267017,"lng":32.566571,"radius":58,"neighbourhood":"Namasuba","verify":true,"verifyNote":"Official TotalEnergies coordinates; nearest other station: TotalEnergies Namasuba II Service Station (117 m) - confirm on site"},{"id":"ST-0484","name":"TotalEnergies Mpigi Center","brand":"TotalEnergies","area":"Mpigi","district":"Mpigi","address":"Mpigi","lat":0.223804,"lng":32.323735,"radius":150},{"id":"ST-0485","name":"TotalEnergies Jinja Main","brand":"TotalEnergies","area":"Jinja","district":"Jinja","address":"Nalufenya Road","lat":0.431438,"lng":33.209943,"radius":54}]$n$::jsonb) AS n
           WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(settings.value->'geofences') g WHERE g->>'id' = n->>'id')), '[]'::jsonb),
      true
    ),
    updated_at = now()
WHERE key = 'app'
  AND jsonb_typeof(value->'geofences') = 'array'
  AND jsonb_array_length(value->'geofences') > 0;

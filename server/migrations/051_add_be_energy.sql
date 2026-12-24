-- 051_add_be_energy.sql
-- Nine Be Energy stations added as ST-0488..ST-0496 (Dec 2026 station list).
-- Positions come from map listings (beenergy.co.ug's station list was offline).
-- Six are flagged "check on site" (no reviews / not tagged as fuel station /
-- Lyantonde pin 3.9 km from town / Kagoma 78 m from Rubis Kagoma).
-- Be Energy Kagoma gets an 80 m geofence: clock-ins match the NEAREST pin, so
-- the two Kagoma forecourts can't be confused, and 80 m leaves room for phone
-- GPS error. Each station is added only if no station with the same ID or name
-- is already on record; nothing else changes.
UPDATE settings
SET value = jsonb_set(
      value,
      '{geofences}',
      (value->'geofences') || COALESCE((
        SELECT jsonb_agg(n ORDER BY ord)
        FROM jsonb_array_elements($n$[{"id":"ST-0488","name":"Be Energy Kagoma","brand":"Be Energy","area":"Kagoma","district":"Wakiso","address":"Bombo Rd (Kampala-Gulu Hwy), Kagoma","lat":0.4053716,"lng":32.5427448,"radius":80,"neighbourhood":"Kagoma","phone":"+256 772 988640","hours":"24 hours","verify":true,"verifyNote":"78 m from Rubis Kagoma (two neighbouring forecourts) - capture GPS at the Be Energy pumps to confirm the pin"},{"id":"ST-0489","name":"Be Energy Lyantonde","brand":"Be Energy","area":"Lyantonde","district":"Lyantonde","address":"Kaguta Rd, Masaka-Mbarara Hwy, Lyantonde","lat":-0.4166025,"lng":31.1228043,"radius":150,"neighbourhood":"Lyantonde","hours":"24 hours","verify":true,"verifyNote":"Map pin is 3.9 km W of Lyantonde town (Mbarara side) and the listing is not tagged as a fuel station - confirm the position with GPS on site"},{"id":"ST-0490","name":"Be Energy Katende","brand":"Be Energy","area":"Katende","district":"Mpigi","address":"Kampala-Masaka Hwy, Katende","lat":0.2494355,"lng":32.389278,"radius":150,"neighbourhood":"Katende"},{"id":"ST-0491","name":"Be Energy Mukono (Ngandu)","brand":"Be Energy","area":"Mukono","district":"Mukono","address":"near Ngandu Primary School, Mukono","lat":0.3593087,"lng":32.7656162,"radius":150,"neighbourhood":"Mukono"},{"id":"ST-0492","name":"Be Energy Kakiri","brand":"Be Energy","area":"Kakiri","district":"Wakiso","address":"Kikubampanga, Kakiri (Kampala-Hoima Rd)","lat":0.4186019,"lng":32.4100485,"radius":150,"neighbourhood":"Kakiri"},{"id":"ST-0493","name":"Be Energy Masaka Road (Kampala)","brand":"Be Energy","area":"Kampala","district":"Kampala","address":"272b Masaka Hwy, Kampala","lat":0.2974401,"lng":32.5401246,"radius":150,"neighbourhood":"Kampala","verify":true,"verifyNote":"Map listing has no reviews - confirm it is trading and capture GPS on site"},{"id":"ST-0494","name":"Be Energy Zana 2","brand":"Be Energy","area":"Zana","district":"Wakiso","address":"Kampala-Entebbe Rd, Zana","lat":0.2578999,"lng":32.5650091,"radius":150,"neighbourhood":"Zana","verify":true,"verifyNote":"No reviews and not tagged as a fuel station - confirm it is trading and capture GPS on site"},{"id":"ST-0495","name":"Be Energy Masaka","brand":"Be Energy","area":"Masaka","district":"Masaka","address":"Masaka town (MP9W+X68)","lat":-0.330491,"lng":31.745748,"radius":150,"neighbourhood":"Masaka","verify":true,"verifyNote":"Map listing has no reviews - confirm it is trading and capture GPS on site"},{"id":"ST-0496","name":"Be Energy Bweyale","brand":"Be Energy","area":"Bweyale","district":"Kiryandongo","address":"Bweyale town (W4RH+6Q)","lat":1.940559,"lng":32.129454,"radius":150,"neighbourhood":"Bweyale","verify":true,"verifyNote":"No reviews and not tagged as a fuel station - confirm it is trading and capture GPS on site"}]$n$::jsonb) WITH ORDINALITY AS t(n, ord)
        WHERE NOT EXISTS (
          SELECT 1 FROM jsonb_array_elements(settings.value->'geofences') g
          WHERE g->>'id' = n->>'id' OR lower(btrim(g->>'name')) = lower(btrim(n->>'name'))
        )
      ), '[]'::jsonb),
      true
    ),
    updated_at = now()
WHERE key = 'app'
  AND jsonb_typeof(value->'geofences') = 'array'
  AND jsonb_array_length(value->'geofences') > 0;

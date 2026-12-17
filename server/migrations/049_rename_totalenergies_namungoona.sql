-- 049_rename_totalenergies_namungoona.sql
-- ST-0234 is in Namungoona (Kampala), not Nansana: TotalEnergies lists it as
-- "Hoima Rd Nansana", but the real Nansana station (ST-0263, already in the
-- app) is 4.5 km north-west. The pin was right — staff GPS on 17 Dec 2026 was
-- 21 m from it — so only the name, area and address change.
-- Past clock-ins and requisitions recorded under the old name at this site are
-- relabelled so reports show one name for the one place. Nothing else changes.
UPDATE settings
SET value = jsonb_set(
      value, '{geofences}',
      (SELECT jsonb_agg(CASE WHEN g->>'id' = 'ST-0234' OR g->>'name' = 'TotalEnergies Hoima Rd Nansana Service Station'
                             THEN g || '{"name":"TotalEnergies Hoima Rd Namungoona Service Station","area":"Namungoona","district":"Kampala","address":"Hoima Rd, Namungoona","neighbourhood":"Namungoona","lat":0.3351625,"lng":32.5483431,"officialName":"TotalEnergies Hoima Rd Nansana (as TotalEnergies lists it)"}'::jsonb
                             ELSE g END ORDER BY i)
         FROM jsonb_array_elements(settings.value->'geofences') WITH ORDINALITY AS t(g, i)),
      false),
    updated_at = now()
WHERE key = 'app'
  AND jsonb_typeof(value->'geofences') = 'array'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(value->'geofences') g
              WHERE g->>'id' = 'ST-0234' OR g->>'name' = 'TotalEnergies Hoima Rd Nansana Service Station');

UPDATE attendance
SET doc = doc
      || CASE WHEN doc->>'site' = 'TotalEnergies Hoima Rd Nansana Service Station' THEN '{"site":"TotalEnergies Hoima Rd Namungoona Service Station"}'::jsonb ELSE '{}'::jsonb END
      || CASE WHEN doc->>'geoSite' = 'TotalEnergies Hoima Rd Nansana Service Station' THEN '{"geoSite":"TotalEnergies Hoima Rd Namungoona Service Station"}'::jsonb ELSE '{}'::jsonb END,
    updated_at = now()
WHERE doc->>'site' = 'TotalEnergies Hoima Rd Nansana Service Station'
   OR doc->>'geoSite' = 'TotalEnergies Hoima Rd Nansana Service Station';

UPDATE requisitions
SET doc = jsonb_set(doc, '{location,name}', '"TotalEnergies Hoima Rd Namungoona Service Station"'), updated_at = now()
WHERE doc->'location'->>'stationId' = 'ST-0234'
  AND doc->'location'->>'name' = 'TotalEnergies Hoima Rd Nansana Service Station';

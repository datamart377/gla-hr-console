-- 033_remove_demo_data.sql
-- Remove the demo people the system was first loaded with (GLA-001 to GLA-008:
-- Robert Okello, Sarah Nakato, Grace Auma, David Mugisha, Joseph Ssekandi,
-- Peter Wanyama, Mary Nabirye, Isaac Tumwine), their logins and their records,
-- plus the demo payroll runs, suppliers and stock, and the demo leave/attendance
-- loaded for GLA-009. Juma Katongole's employee record and login, and every real
-- record, are kept.
--
-- Safety rules:
--  * A demo person is matched on staff ID AND the original demo email, so a real
--    employee who was later given one of those IDs is never touched.
--  * Demo suppliers / stock items are matched on ID AND original name, and are
--    kept if anything real (a purchase order, a non-demo movement) uses them.
--  * Payroll / supplier payment runs are removed only when every line in them
--    belongs to demo people / demo suppliers; mixed runs are kept as they are.
--  * The demo Admin / HR logins are kept if no other Admin or HR login exists,
--    so nobody is locked out.
DO $$
DECLARE
  demo_ids    TEXT[] := ARRAY['GLA-001','GLA-002','GLA-003','GLA-004','GLA-005','GLA-006','GLA-007','GLA-008'];
  demo_emails TEXT[] := ARRAY['r.okello@glassociates.co.ug','s.nakato@glassociates.co.ug','g.auma@glassociates.co.ug',
                              'd.mugisha@glassociates.co.ug','j.ssekandi@glassociates.co.ug','p.wanyama@glassociates.co.ug',
                              'm.nabirye@glassociates.co.ug','i.tumwine@glassociates.co.ug'];
  emp_set     TEXT[];
  sup_set     TEXT[];
  item_set    TEXT[];
  keep_mgmt   BOOLEAN;
BEGIN
  -- Demo employees still on record (ID + original email).
  SELECT COALESCE(array_agg(id), '{}') INTO emp_set
  FROM employees
  WHERE id = ANY(demo_ids)
    AND lower(COALESCE(doc->>'email', '')) = ANY(demo_emails);

  -- Logins: keep demo Admin/HR logins only if they are the only management logins.
  SELECT NOT EXISTS (
    SELECT 1 FROM users
    WHERE role IN ('admin', 'hr')
      AND lower(email) <> ALL(demo_emails)
      AND (emp_id IS NULL OR emp_id <> ALL(emp_set))
  ) INTO keep_mgmt;
  IF keep_mgmt THEN
    RAISE NOTICE 'No non-demo Admin/HR login exists: keeping the demo Admin/HR logins.';
  END IF;
  DELETE FROM users
  WHERE (lower(email) = ANY(demo_emails) OR emp_id = ANY(emp_set))
    AND NOT (keep_mgmt AND role IN ('admin', 'hr'));

  -- Demo leave / attendance that was loaded for GLA-009 (Juma Katongole), who
  -- stays. Matched by the demo record IDs, which the system never generates.
  DELETE FROM leave WHERE id = 'LR-1047' AND doc->>'empId' = 'GLA-009';
  DELETE FROM attendance WHERE doc->>'empId' = 'GLA-009'
    AND id IN ('AT-8088','AT-8089','AT-8090','AT-8091','AT-8092','AT-8093','AT-8094','AT-8095','AT-8096','AT-8097','AT-8098','AT-8099');

  IF array_length(emp_set, 1) IS NOT NULL THEN
    -- Their own records.
    DELETE FROM leave        WHERE doc->>'empId' = ANY(emp_set);
    DELETE FROM attendance   WHERE doc->>'empId' = ANY(emp_set);
    DELETE FROM appraisals   WHERE doc->>'empId' = ANY(emp_set);
    DELETE FROM advances     WHERE doc->>'empId' = ANY(emp_set);
    DELETE FROM requisitions WHERE doc->>'requesterId' = ANY(emp_set);

    -- The demo payroll runs (Apr–Nov 2026), when they hold only the original
    -- demo staff (GLA-001..GLA-009). A run that includes anyone else is real.
    DELETE FROM payroll_runs p
    WHERE p.id IN ('PR-2026-04','PR-2026-05','PR-2026-06','PR-2026-07','PR-2026-08','PR-2026-09','PR-2026-10','PR-2026-11')
      AND jsonb_typeof(p.doc->'rows') = 'array'
      AND NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(p.doc->'rows') r
        WHERE COALESCE(r->>'empId', '') <> ALL(emp_set || ARRAY['GLA-009'])
      );

    -- Remaining staff no longer list a removed demo person as a supervisor.
    UPDATE employees e
    SET doc = jsonb_set(e.doc, '{supervisorIds}',
              COALESCE((SELECT jsonb_agg(x) FROM jsonb_array_elements(e.doc->'supervisorIds') x
                        WHERE x #>> '{}' <> ALL(emp_set)), '[]'::jsonb)),
        updated_at = now()
    WHERE jsonb_typeof(e.doc->'supervisorIds') = 'array'
      AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(e.doc->'supervisorIds') x WHERE x = ANY(emp_set));

    DELETE FROM employees WHERE id = ANY(emp_set);
  END IF;

  -- Demo suppliers (ID + original name) that no purchase order uses.
  SELECT COALESCE(array_agg(s.id), '{}') INTO sup_set
  FROM suppliers s
  WHERE (s.id, COALESCE(s.doc->>'name', '')) IN (
          ('SUP-001', 'Kalyango Bashiri'), ('SUP-002', 'Nsubuga Technical Supplies Ltd'),
          ('SUP-003', 'Kampala Hardware & Steel'), ('SUP-004', 'Victoria Fuels (U) Ltd'),
          ('SUP-005', 'CoolTech Supplies'), ('SUP-006', 'Al Zubair General Trading LLC'))
    AND NOT EXISTS (SELECT 1 FROM purchase_orders po WHERE po.doc->>'supplierId' = s.id);
  IF array_length(sup_set, 1) IS NOT NULL THEN
    DELETE FROM supplier_schedule WHERE doc->>'supplierId' = ANY(sup_set);
    DELETE FROM supplier_runs r
    WHERE jsonb_typeof(r.doc->'rows') = 'array'
      AND jsonb_array_length(r.doc->'rows') > 0
      AND NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(r.doc->'rows') x
        WHERE COALESCE(x->>'supplierId', '') <> ALL(sup_set)
      );
    DELETE FROM suppliers WHERE id = ANY(sup_set);
  END IF;

  -- Demo stock items (ID + original name) with no real (non-demo) movements.
  SELECT COALESCE(array_agg(i.id), '{}') INTO item_set
  FROM stock_items i
  WHERE (i.id, COALESCE(i.doc->>'name', '')) IN (
          ('STK-001', '4mm² Copper Cable'), ('STK-002', '33kV Transformer Bushing'),
          ('STK-003', 'R410A Refrigerant Gas'), ('STK-004', 'Fuel Dispenser Nozzle'),
          ('STK-005', 'Insulated Screwdriver Set'), ('STK-006', 'Cable Lugs 4mm² (box/100)'),
          ('STK-007', 'Safety Helmet'), ('STK-008', 'Hi-Vis Vest'),
          ('STK-009', 'Circuit Breaker 63A'), ('STK-010', 'Compressor Oil'))
    AND NOT EXISTS (
      SELECT 1 FROM stock_movements m
      WHERE m.doc->>'itemId' = i.id
        AND m.id NOT IN ('MOV-0801','MOV-0802','MOV-0803','MOV-0804','MOV-0805','MOV-0806','MOV-0807','MOV-0808',
                         'MOV-0901','MOV-0902','MOV-0903','MOV-0904','MOV-0905','MOV-0906','MOV-0907'));
  IF array_length(item_set, 1) IS NOT NULL THEN
    DELETE FROM stock_movements WHERE doc->>'itemId' = ANY(item_set);
    DELETE FROM stock_closings  WHERE doc->>'itemId' = ANY(item_set);
    DELETE FROM stock_items     WHERE id = ANY(item_set);
  END IF;
END $$;

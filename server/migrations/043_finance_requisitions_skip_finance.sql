-- Requisitions raised by Finance Officers skip the Finance approval level and
-- go straight to HR & Admin. Move any Finance-raised request still waiting at
-- the Finance stage on to HR & Admin, noting it in the request's history.
UPDATE requisitions r
   SET doc = r.doc
             || jsonb_build_object('status', 'pending_admin', 'route', 'finance_direct', 'supervisorIds', '[]'::jsonb)
             || jsonb_build_object('history', COALESCE(r.doc->'history', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
                  'at', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
                  'by', 'system', 'byName', 'System', 'role', 'System', 'action', 'rerouted',
                  'note', 'Finance request — skips the Finance approval level; sent to HR & Admin.'))),
       updated_at = now()
 WHERE r.doc->>'status' = 'pending_supervisor'
   AND r.doc->>'requesterId' IN (SELECT emp_id FROM users WHERE role = 'finance' AND emp_id IS NOT NULL);

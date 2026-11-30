-- 035_finance_attendance_reports.sql
-- New permission "Attendance reports only": Reports limited to Attendance,
-- Daily Register and the Clock-in Map. On for Finance Officers (and for any
-- role that already has the full Reports module); off for everyone else.
UPDATE settings
SET value = jsonb_set(
      value,
      '{roles}',
      (
        SELECT COALESCE(jsonb_agg(
          CASE
            WHEN r->'modules' ? 'attendanceReports' THEN r
            ELSE jsonb_set(r, '{modules,attendanceReports}',
                   to_jsonb(r->>'id' IN ('admin', 'hr', 'finance') OR COALESCE((r->'modules'->>'reports')::boolean, false)), true)
          END
          ORDER BY i
        ), '[]'::jsonb)
        FROM jsonb_array_elements(value->'roles') WITH ORDINALITY AS t(r, i)
      ),
      true
    ),
    updated_at = now()
WHERE key = 'app'
  AND jsonb_typeof(value->'roles') = 'array';

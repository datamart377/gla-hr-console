-- 044_operating_costs.sql
-- Operating Costs: beneficiaries who receive funds for day-to-day running costs
-- (no tax applied), the current payment-schedule draft and processed runs.
-- Same shape as suppliers / supplier_schedule / supplier_runs. Managed by
-- HR & Admin (module "opcosts", enforced in crud.js).
CREATE TABLE IF NOT EXISTS opcost_beneficiaries (
  id         TEXT PRIMARY KEY,
  doc        JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS opcost_schedule (
  id         TEXT PRIMARY KEY,
  doc        JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS opcost_runs (
  id         TEXT PRIMARY KEY,
  doc        JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- New permission "Operating Costs": on for Administrator and HR, off for every
-- other saved role (Finance, Staff, custom roles).
UPDATE settings
SET value = jsonb_set(
      value,
      '{roles}',
      (
        SELECT COALESCE(jsonb_agg(
          CASE
            WHEN r->'modules' ? 'opcosts' THEN r
            ELSE jsonb_set(r, '{modules,opcosts}', to_jsonb(r->>'id' IN ('admin', 'hr')), true)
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

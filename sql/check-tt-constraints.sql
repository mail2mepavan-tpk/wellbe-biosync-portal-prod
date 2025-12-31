-- See the CHECK constraint definition(s) on tt_structured_plans
SELECT
  c.conname AS constraint_name,
  pg_get_constraintdef(c.oid) AS definition
FROM pg_constraint c
JOIN pg_class t ON t.oid = c.conrelid
JOIN pg_namespace n ON n.oid = t.relnamespace
WHERE n.nspname = 'public'
  AND t.relname = 'tt_structured_plans'
  AND c.contype = 'c';

-- Also show the table columns (useful context)
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'tt_structured_plans'
ORDER BY ordinal_position;
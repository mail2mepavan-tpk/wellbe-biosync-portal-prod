UPDATE public.tt_structured_plans
SET daily_structure = jsonb_set(
  COALESCE(daily_structure, '{}'::jsonb),
  '{notes}',
  CASE
    WHEN jsonb_typeof(daily_structure->'notes') = 'array' THEN daily_structure->'notes'
    WHEN jsonb_typeof(daily_structure->'notes') = 'string' THEN jsonb_build_array(daily_structure->>'notes')
    ELSE '[]'::jsonb
  END,
  true
)
WHERE id = '99395c6c-f403-4f11-8536-4ec059e0f7da';
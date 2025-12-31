-- Daily TT Email Schedule Report
-- Shows who will receive emails today and in the next 2 days

WITH email_schedule AS (
  SELECT 
    p.id,
    p.first_name,
    p.last_name,
    p.email,
    p.tt_current_week,
    p.tt_next_due_date,
    CASE 
      WHEN p.tt_next_due_date = CURRENT_DATE THEN 'TODAY - Follow-up'
      WHEN p.tt_next_due_date = CURRENT_DATE + 2 THEN 'TODAY - Warmup'
      WHEN p.tt_next_due_date = CURRENT_DATE + 1 THEN 'Tomorrow - Warmup'
      WHEN p.tt_next_due_date = CURRENT_DATE - 1 THEN 'Yesterday (missed)'
      ELSE 'Future'
    END as email_status,
    p.tt_current_week + 1 as next_week
  FROM patients p
  WHERE p.tt_enrollment_status = 'active'
    AND p.tt_current_week < 12
    AND p.tt_next_due_date IS NOT NULL
)
SELECT 
  email_status,
  COUNT(*) as patient_count,
  STRING_AGG(
    first_name || ' ' || last_name || ' (Week ' || next_week || ')', 
    ', ' 
    ORDER BY last_name
  ) as patients
FROM email_schedule
WHERE email_status != 'Future'
GROUP BY email_status
ORDER BY 
  CASE email_status
    WHEN 'TODAY - Follow-up' THEN 1
    WHEN 'TODAY - Warmup' THEN 2
    WHEN 'Tomorrow - Warmup' THEN 3
    WHEN 'Yesterday (missed)' THEN 4
  END;

-- Detailed list for today's emails
SELECT 
  '--- Today\'s Email Details ---' as section;

SELECT 
  first_name || ' ' || last_name as patient_name,
  email,
  'Week ' || (tt_current_week + 1) as week,
  CASE 
    WHEN tt_next_due_date = CURRENT_DATE THEN 'Follow-up (with token)'
    WHEN tt_next_due_date = CURRENT_DATE + 2 THEN 'Warmup reminder'
  END as email_type
FROM patients
WHERE tt_enrollment_status = 'active'
  AND tt_current_week < 12
  AND (tt_next_due_date = CURRENT_DATE OR tt_next_due_date = CURRENT_DATE + 2)
ORDER BY email_type DESC, last_name;
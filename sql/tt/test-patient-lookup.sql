-- Helper query to find patient UUIDs for testing TT reports
-- Run this in Supabase SQL editor to get test patient IDs

-- Find active patients with names (limit 10 for testing)
select 
  id as patient_uuid,
  client_id,
  first_name,
  last_name,
  email,
  patient_status
from patients
where patient_status = 'active'
  and first_name is not null
  and last_name is not null
order by created_at desc
limit 10;

-- Example: Find Silvio's UUID specifically
-- select id from patients where email = 'sjc543@gmail.com';

-- Verify TT columns exist after migration
-- select column_name 
-- from information_schema.columns 
-- where table_name = 'patients' 
-- and column_name like 'tt_%';
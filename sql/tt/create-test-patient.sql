-- First, check if the patients table exists and has any data
select count(*) as total_rows from patients;

-- Check table structure
select column_name, data_type, column_default
from information_schema.columns
where table_name = 'patients'
order by ordinal_position
limit 10;

-- If needed, create a test patient for TT Reports testing
-- ONLY run this INSERT if you want to create test data:
/*
insert into patients (
  first_name,
  last_name,
  email,
  client_id,
  patient_status,
  account_status,
  phone
) values (
  'Test',
  'Patient',
  'test.patient@example.com',
  'TEST-001',
  'active',
  'active',
  '555-0100'
) returning id, first_name, last_name, email;
*/
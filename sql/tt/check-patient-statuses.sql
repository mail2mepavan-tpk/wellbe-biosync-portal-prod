-- Check what patient_status values exist in the database
select distinct patient_status, count(*) as count
from patients
group by patient_status
order by count desc;

-- Get ANY 5 patients regardless of status (for testing)
select 
  id as patient_uuid,
  client_id,
  first_name,
  last_name,
  email,
  patient_status,
  account_status
from patients
where first_name is not null
  and last_name is not null
order by created_at desc
limit 5;

-- Count total patients
select count(*) as total_patients from patients;

-- Check if there are any patients with non-null patient_status
select count(*) as patients_with_status 
from patients 
where patient_status is not null;
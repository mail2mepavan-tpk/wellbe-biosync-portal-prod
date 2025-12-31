-- Create a comprehensive view for patient balances
-- This view aggregates balance information from both appointments and patient_check_ins tables

-- First, ensure patient_check_ins has all necessary columns
ALTER TABLE patient_check_ins
ADD COLUMN IF NOT EXISTS patient_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS balance_due DECIMAL(10,2) DEFAULT 0;

-- Create a comprehensive patient balances view
CREATE OR REPLACE VIEW patient_balances_summary AS
WITH 
-- Get balances from appointments
appointment_balances AS (
    SELECT 
        COALESCE(a.patient_id, mp.id) as patient_id,
        COALESCE(mp.patient_name, mp.first_name || ' ' || mp.last_name, a.patient_name) as patient_name,
        COALESCE(mp.phone, a.patient_phone) as phone,
        COALESCE(mp.email, a.patient_email) as email,
        COALESCE(mp.preferred_location, a.location) as location,
        SUM(COALESCE(a.balance_due, 0)) as appointment_balance,
        MAX(a.updated_at) as last_appointment_update
    FROM appointments a
    LEFT JOIN master_patients mp ON a.patient_id = mp.id
    WHERE a.balance_due > 0
    GROUP BY 
        COALESCE(a.patient_id, mp.id),
        COALESCE(mp.patient_name, mp.first_name || ' ' || mp.last_name, a.patient_name),
        COALESCE(mp.phone, a.patient_phone),
        COALESCE(mp.email, a.patient_email),
        COALESCE(mp.preferred_location, a.location)
),
-- Get balances from patient check-ins
checkin_balances AS (
    SELECT 
        pc.patient_id,
        COALESCE(mp.patient_name, mp.first_name || ' ' || mp.last_name, pc.patient_name) as patient_name,
        COALESCE(mp.phone, pc.patient_phone) as phone,
        COALESCE(mp.email, pc.patient_email) as email,
        COALESCE(mp.preferred_location, pc.location) as location,
        SUM(COALESCE(pc.balance_due, 0)) as checkin_balance,
        MAX(pc.updated_at) as last_checkin_update
    FROM patient_check_ins pc
    LEFT JOIN master_patients mp ON pc.patient_id = mp.id
    WHERE pc.balance_due > 0
    GROUP BY 
        pc.patient_id,
        COALESCE(mp.patient_name, mp.first_name || ' ' || mp.last_name, pc.patient_name),
        COALESCE(mp.phone, pc.patient_phone),
        COALESCE(mp.email, pc.patient_email),
        COALESCE(mp.preferred_location, pc.location)
)
-- Combine all balances
SELECT 
    COALESCE(ab.patient_id, cb.patient_id) as patient_id,
    COALESCE(ab.patient_name, cb.patient_name) as patient_name,
    COALESCE(ab.phone, cb.phone) as phone,
    COALESCE(ab.email, cb.email) as email,
    COALESCE(ab.location, cb.location) as location,
    COALESCE(ab.appointment_balance, 0) + COALESCE(cb.checkin_balance, 0) as total_balance,
    GREATEST(
        COALESCE(ab.last_appointment_update, '1900-01-01'::timestamp), 
        COALESCE(cb.last_checkin_update, '1900-01-01'::timestamp)
    ) as last_updated
FROM appointment_balances ab
FULL OUTER JOIN checkin_balances cb 
    ON ab.patient_id = cb.patient_id 
    OR (ab.patient_id IS NULL AND cb.patient_id IS NULL AND ab.patient_name = cb.patient_name)
WHERE COALESCE(ab.appointment_balance, 0) + COALESCE(cb.checkin_balance, 0) > 0;

-- Grant permissions
GRANT SELECT ON patient_balances_summary TO anon, authenticated;

-- Create an index-backed materialized view for better performance (optional)
-- CREATE MATERIALIZED VIEW patient_balances_summary_cached AS
-- SELECT * FROM patient_balances_summary;
-- 
-- CREATE INDEX idx_patient_balances_cached_patient_id ON patient_balances_summary_cached(patient_id);
-- CREATE INDEX idx_patient_balances_cached_balance ON patient_balances_summary_cached(total_balance);
-- 
-- -- Refresh the materialized view periodically
-- REFRESH MATERIALIZED VIEW patient_balances_summary_cached;
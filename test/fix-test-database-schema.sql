-- Fix Test Database Schema Issues
-- Run this in the test Supabase SQL editor

-- 1. Fix master_patients table - rename client_id to patient_id if needed
ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS patient_id VARCHAR(20);

-- Update patient_id from client_id if it exists
UPDATE master_patients 
SET patient_id = client_id 
WHERE patient_id IS NULL AND client_id IS NOT NULL;

-- 2. Add missing address fields to master_patients
ALTER TABLE master_patients
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS city VARCHAR(100),
ADD COLUMN IF NOT EXISTS state VARCHAR(2),
ADD COLUMN IF NOT EXISTS zip_code VARCHAR(10);

-- 3. Add services array column to patient_check_ins
ALTER TABLE patient_check_ins
ADD COLUMN IF NOT EXISTS services TEXT[];

-- 4. Add missing accounting fields to patient_check_ins
ALTER TABLE patient_check_ins
ADD COLUMN IF NOT EXISTS is_new_patient BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS waitTime INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS acknowledgedBy TEXT,
ADD COLUMN IF NOT EXISTS appointment_id UUID DEFAULT gen_random_uuid();

-- 5. Ensure all required columns exist in patient_check_ins
ALTER TABLE patient_check_ins
ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20),
ADD COLUMN IF NOT EXISTS phone VARCHAR(20),
ADD COLUMN IF NOT EXISTS master_patient_id VARCHAR(20),
ADD COLUMN IF NOT EXISTS time_in VARCHAR(10),
ADD COLUMN IF NOT EXISTS first_visit VARCHAR(3),
ADD COLUMN IF NOT EXISTS service TEXT,
ADD COLUMN IF NOT EXISTS reason TEXT,
ADD COLUMN IF NOT EXISTS sub_reason TEXT,
ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50),
ADD COLUMN IF NOT EXISTS payer_name TEXT,
ADD COLUMN IF NOT EXISTS gift_card DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS provider TEXT,
ADD COLUMN IF NOT EXISTS practitioner TEXT,
ADD COLUMN IF NOT EXISTS ack_time TIMESTAMP,
ADD COLUMN IF NOT EXISTS ack_by TEXT,
ADD COLUMN IF NOT EXISTS out_time TIMESTAMP,
ADD COLUMN IF NOT EXISTS out_by TEXT,
ADD COLUMN IF NOT EXISTS comment TEXT,
ADD COLUMN IF NOT EXISTS comments TEXT,
ADD COLUMN IF NOT EXISTS notes TEXT,
ADD COLUMN IF NOT EXISTS service_notes JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE;
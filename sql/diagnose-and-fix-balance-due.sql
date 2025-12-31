-- Diagnose and fix balance_due column issue
-- Run this in Supabase SQL Editor to check and fix the database structure

-- 1. First, check what tables exist with check-in or checkin in the name
SELECT 
    table_name,
    table_schema
FROM information_schema.tables
WHERE table_schema = 'public' 
    AND (table_name LIKE '%check%in%' OR table_name LIKE '%checkin%')
ORDER BY table_name;

-- 2. Check the columns in patient_check_ins table (if it exists)
SELECT 
    'patient_check_ins columns:' as info,
    column_name,
    data_type,
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'patient_check_ins'
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- 3. Check the columns in patient_checkins table (note: no underscore)
SELECT 
    'patient_checkins columns:' as info,
    column_name,
    data_type,
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'patient_checkins'
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- 4. Check if balance_due exists in appointments table
SELECT 
    'appointments balance_due check:' as info,
    COUNT(*) as column_exists
FROM information_schema.columns
WHERE table_name = 'appointments'
    AND column_name = 'balance_due'
    AND table_schema = 'public';

-- 5. Add balance_due column to patient_check_ins if it doesn't exist
DO $$ 
BEGIN
    -- Check if patient_check_ins table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'patient_check_ins' AND table_schema = 'public') THEN
        -- Add balance_due if it doesn't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patient_check_ins' AND column_name = 'balance_due' AND table_schema = 'public') THEN
            ALTER TABLE patient_check_ins ADD COLUMN balance_due DECIMAL(10,2) DEFAULT 0;
            RAISE NOTICE 'Added balance_due column to patient_check_ins table';
        ELSE
            RAISE NOTICE 'balance_due column already exists in patient_check_ins table';
        END IF;
        
        -- Add other payment-related columns if they don't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patient_check_ins' AND column_name = 'payment_status' AND table_schema = 'public') THEN
            ALTER TABLE patient_check_ins ADD COLUMN payment_status VARCHAR(50) DEFAULT 'unpaid';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patient_check_ins' AND column_name = 'payment_amount' AND table_schema = 'public') THEN
            ALTER TABLE patient_check_ins ADD COLUMN payment_amount DECIMAL(10,2) DEFAULT 0;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patient_check_ins' AND column_name = 'total_service_cost' AND table_schema = 'public') THEN
            ALTER TABLE patient_check_ins ADD COLUMN total_service_cost DECIMAL(10,2) DEFAULT 0;
        END IF;
    ELSE
        RAISE NOTICE 'patient_check_ins table does not exist';
    END IF;
    
    -- Check if patient_checkins table exists (no underscore)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'patient_checkins' AND table_schema = 'public') THEN
        -- Add balance_due if it doesn't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patient_checkins' AND column_name = 'balance_due' AND table_schema = 'public') THEN
            ALTER TABLE patient_checkins ADD COLUMN balance_due DECIMAL(10,2) DEFAULT 0;
            RAISE NOTICE 'Added balance_due column to patient_checkins table';
        ELSE
            RAISE NOTICE 'balance_due column already exists in patient_checkins table';
        END IF;
        
        -- Add other payment-related columns if they don't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patient_checkins' AND column_name = 'payment_status' AND table_schema = 'public') THEN
            ALTER TABLE patient_checkins ADD COLUMN payment_status VARCHAR(50) DEFAULT 'unpaid';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patient_checkins' AND column_name = 'payment_amount' AND table_schema = 'public') THEN
            ALTER TABLE patient_checkins ADD COLUMN payment_amount DECIMAL(10,2) DEFAULT 0;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patient_checkins' AND column_name = 'total_service_cost' AND table_schema = 'public') THEN
            ALTER TABLE patient_checkins ADD COLUMN total_service_cost DECIMAL(10,2) DEFAULT 0;
        END IF;
    ELSE
        RAISE NOTICE 'patient_checkins table does not exist';
    END IF;
END $$;

-- 6. Re-check the columns to confirm they were added
SELECT 
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_schema = 'public'
    AND (table_name = 'patient_check_ins' OR table_name = 'patient_checkins')
    AND column_name IN ('balance_due', 'payment_status', 'payment_amount', 'total_service_cost')
ORDER BY table_name, column_name;

-- 7. Create indexes if they don't exist
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_balance_due ON patient_check_ins(balance_due) WHERE balance_due > 0;
CREATE INDEX IF NOT EXISTS idx_patient_checkins_balance_due ON patient_checkins(balance_due) WHERE balance_due > 0;

-- 8. Test query to verify everything works
SELECT 
    'Testing patient_check_ins with balance' as test,
    COUNT(*) as records_with_balance
FROM patient_check_ins
WHERE balance_due > 0
UNION ALL
SELECT 
    'Testing patient_checkins with balance' as test,
    COUNT(*) as records_with_balance
FROM patient_checkins  
WHERE balance_due > 0;
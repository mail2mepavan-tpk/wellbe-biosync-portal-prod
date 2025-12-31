-- Create patient_checkins table if it doesn't exist
-- This script ensures the table has all required columns for the check-in system

-- Drop existing table if you need a clean start (CAREFUL - this will delete all data!)
-- DROP TABLE IF EXISTS patient_checkins CASCADE;

-- Create the patient_checkins table
CREATE TABLE IF NOT EXISTS patient_checkins (
    id TEXT PRIMARY KEY,
    date_in DATE NOT NULL,
    time_in TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT DEFAULT '',
    first_visit TEXT DEFAULT 'NO',
    reason TEXT DEFAULT '',
    service1 TEXT DEFAULT '-',
    service2 TEXT DEFAULT '-',
    sub_reason TEXT DEFAULT '',
    comment TEXT DEFAULT '',
    status TEXT DEFAULT 'waiting',
    source TEXT DEFAULT 'Kiosk',
    location TEXT NOT NULL,
    acknowledged_by TEXT DEFAULT '',
    checked_in_by TEXT DEFAULT '',
    ack_time TEXT DEFAULT '',
    ack_by TEXT DEFAULT '',
    out_time TEXT DEFAULT '',
    out_by TEXT DEFAULT '',
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ DEFAULT NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_patient_checkins_date_location ON patient_checkins(date_in, location);
CREATE INDEX IF NOT EXISTS idx_patient_checkins_location ON patient_checkins(location);
CREATE INDEX IF NOT EXISTS idx_patient_checkins_date ON patient_checkins(date_in);
CREATE INDEX IF NOT EXISTS idx_patient_checkins_deleted ON patient_checkins(deleted_at);

-- Enable Row Level Security
ALTER TABLE patient_checkins ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Enable read access for all users" ON patient_checkins;
DROP POLICY IF EXISTS "Enable insert for all users" ON patient_checkins;
DROP POLICY IF EXISTS "Enable update for all users" ON patient_checkins;
DROP POLICY IF EXISTS "Enable delete for all users" ON patient_checkins;

-- Create permissive policies for anonymous users
-- These policies allow the Netlify functions to work without authentication

-- Allow anyone to read check-ins
CREATE POLICY "Enable read access for all users" ON patient_checkins
    FOR SELECT
    TO anon
    USING (true);

-- Allow anyone to insert check-ins
CREATE POLICY "Enable insert for all users" ON patient_checkins
    FOR INSERT
    TO anon
    WITH CHECK (true);

-- Allow anyone to update check-ins
CREATE POLICY "Enable update for all users" ON patient_checkins
    FOR UPDATE
    TO anon
    USING (true)
    WITH CHECK (true);

-- Allow anyone to delete check-ins
CREATE POLICY "Enable delete for all users" ON patient_checkins
    FOR DELETE
    TO anon
    USING (true);

-- Grant necessary permissions to anonymous role
GRANT ALL ON patient_checkins TO anon;

-- Verify the table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM 
    information_schema.columns
WHERE 
    table_name = 'patient_checkins'
ORDER BY 
    ordinal_position;

-- Check if RLS is enabled
SELECT 
    schemaname,
    tablename,
    tablename,
    rowsecurity
FROM 
    pg_tables
WHERE 
    tablename = 'patient_checkins';

-- List all policies on the table
SELECT 
    pol.polname AS policy_name,
    pol.polpermissive AS is_permissive,
    CASE 
        WHEN pol.polcmd = 'r' THEN 'SELECT'
        WHEN pol.polcmd = 'a' THEN 'INSERT'
        WHEN pol.polcmd = 'w' THEN 'UPDATE'
        WHEN pol.polcmd = 'd' THEN 'DELETE'
        ELSE 'ALL'
    END AS command,
    pg_get_expr(pol.polqual, pol.polrelid) AS using_expression,
    pg_get_expr(pol.polwithcheck, pol.polrelid) AS with_check_expression,
    rol.rolname AS applies_to_role
FROM 
    pg_policy pol
    JOIN pg_class cls ON pol.polrelid = cls.oid
    JOIN pg_namespace nsp ON cls.relnamespace = nsp.oid
    LEFT JOIN pg_roles rol ON pol.polroles @> ARRAY[rol.oid]
WHERE 
    cls.relname = 'patient_checkins'
ORDER BY 
    pol.polname;
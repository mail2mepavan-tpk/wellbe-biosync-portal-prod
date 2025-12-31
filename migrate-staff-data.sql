-- 🔄 STAFF DATA MIGRATION SCRIPT
-- Phase 1: Staff Management Unification - Data Migration
-- Created: 2025-11-05 10:50 AM EST
-- Purpose: Migrate data from staff_users, staff_unified, and staff tables into staff_master

-- Pre-migration validation queries
-- Run these first to understand the current data state

-- 1. Count records in each source table
SELECT 'Pre-migration record counts' AS step;
SELECT 'staff_users' as table_name, COUNT(*) as record_count FROM staff_users WHERE active = true;
SELECT 'staff_unified' as table_name, COUNT(*) as record_count FROM staff_unified WHERE is_active = true;
SELECT 'staff' as table_name, COUNT(*) as record_count FROM staff;

-- 2. Check for potential email conflicts
SELECT 'Email conflict analysis' AS step;
SELECT email, COUNT(*) as table_count 
FROM (
    SELECT email FROM staff_users WHERE active = true
    UNION ALL
    SELECT email FROM staff_unified WHERE is_active = true
    UNION ALL  
    SELECT email FROM staff
) combined
GROUP BY email
HAVING COUNT(*) > 1;

-- 3. Check for username conflicts
SELECT 'Username conflict analysis' AS step;
SELECT username, COUNT(*) as table_count
FROM (
    SELECT username FROM staff_users WHERE active = true
    UNION ALL
    SELECT username FROM staff_unified WHERE is_active = true
) combined
GROUP BY username 
HAVING COUNT(*) > 1;

-- BEGIN MIGRATION PROCESS
-- Transaction to ensure all-or-nothing migration
BEGIN;

-- STEP 1: Migrate from staff_users (PRIMARY authentication data)
INSERT INTO staff_master (
    first_name, 
    last_name, 
    email, 
    username, 
    password_hash,
    role,
    locations,
    is_active,
    last_login,
    migrated_from,
    migration_notes
)
SELECT 
    -- Handle name splitting from full_name
    CASE 
        WHEN POSITION(' ' IN full_name) > 0 
        THEN SPLIT_PART(full_name, ' ', 1)
        ELSE COALESCE(full_name, username)
    END as first_name,
    
    CASE 
        WHEN POSITION(' ' IN full_name) > 0 
        THEN SUBSTRING(full_name FROM POSITION(' ' IN full_name) + 1)
        ELSE ''
    END as last_name,
    
    email,
    username,
    password_hash,
    
    -- Map role to new system
    CASE 
        WHEN role = 'admin' THEN 'admin'
        WHEN role = 'management' THEN 'management'
        WHEN role = 'staff' THEN 'staff'
        ELSE 'staff'
    END as role,
    
    -- Map location to array
    CASE 
        WHEN location = 'all' THEN ARRAY['Birmingham', 'Berkley', 'UWM']
        WHEN location IS NOT NULL THEN ARRAY[location]
        ELSE ARRAY[]::TEXT[]
    END as locations,
    
    active as is_active,
    last_login,
    ARRAY['staff_users'] as migrated_from,
    'Primary authentication data from staff_users table' as migration_notes
    
FROM staff_users 
WHERE active = true;

-- STEP 2: Update with staff_unified data (where email matches)
UPDATE staff_master SET
    -- Update first/last name if more detailed in staff_unified
    first_name = CASE 
        WHEN su.first_name IS NOT NULL AND LENGTH(TRIM(su.first_name)) > 0
        THEN su.first_name 
        ELSE staff_master.first_name 
    END,
    
    last_name = CASE 
        WHEN su.last_name IS NOT NULL AND LENGTH(TRIM(su.last_name)) > 0
        THEN su.last_name 
        ELSE staff_master.last_name 
    END,
    
    -- Update role based on boolean flags (if different from staff_users)
    role = CASE 
        WHEN su.is_admin = true THEN 'admin'
        WHEN su.is_manager = true THEN 'management'  
        WHEN su.is_practitioner = true THEN 'practitioner'
        WHEN su.is_front_desk = true THEN 'front_desk'
        ELSE staff_master.role
    END,
    
    -- Set role flags from staff_unified
    role_flags = jsonb_build_object(
        'admin', COALESCE(su.is_admin, false),
        'management', COALESCE(su.is_manager, false),
        'practitioner', COALESCE(su.is_practitioner, false),
        'front_desk', COALESCE(su.is_front_desk, false),
        'staff', COALESCE(su.is_front_desk, false) OR COALESCE(su.is_practitioner, false)
    ),
    
    -- Add specialization
    specializations = CASE 
        WHEN su.specialization IS NOT NULL 
        THEN ARRAY[su.specialization]
        ELSE ARRAY[]::TEXT[]
    END,
    
    -- Update locations if available in staff_unified
    locations = CASE 
        WHEN su.locations IS NOT NULL AND array_length(su.locations, 1) > 0
        THEN su.locations
        ELSE staff_master.locations
    END,
    
    -- Track migration source
    migrated_from = array_append(migrated_from, 'staff_unified'),
    migration_notes = migration_notes || '; Enhanced with staff_unified role flags and specialization'
    
FROM staff_unified su
WHERE staff_master.email = su.email 
  AND su.is_active = true;

-- STEP 3: Update with staff table data (advanced scheduling)
UPDATE staff_master SET
    -- Add calendar color
    calendar_color = COALESCE(s.calendar_color, staff_master.calendar_color),
    
    -- Add phone number
    phone = COALESCE(s.phone, staff_master.phone),
    
    -- Add title if available
    title = COALESCE(s.title, staff_master.title),
    
    -- Add complex service assignments
    service_assignments = COALESCE(s.service_assignments, staff_master.service_assignments),
    
    -- Add availability schedule
    availability_schedule = COALESCE(s.availability_schedule, staff_master.availability_schedule),
    
    -- Add specializations from assigned services
    specializations = CASE 
        WHEN s.assigned_services IS NOT NULL AND array_length(s.assigned_services, 1) > 0
        THEN array_cat(staff_master.specializations, s.assigned_services)
        ELSE staff_master.specializations
    END,
    
    -- Track migration source  
    migrated_from = array_append(migrated_from, 'staff'),
    migration_notes = migration_notes || '; Enhanced with staff table scheduling and service assignments'
    
FROM staff s
WHERE (
    staff_master.email = s.email OR 
    staff_master.full_name = s.name OR
    staff_master.full_name = s.full_name
);

-- STEP 4: Handle users that exist only in staff_unified (not in staff_users)
INSERT INTO staff_master (
    first_name,
    last_name, 
    email,
    username,
    password_hash,
    role,
    role_flags,
    specializations,
    locations,
    is_active,
    migrated_from,
    migration_notes
)
SELECT 
    su.first_name,
    su.last_name,
    su.email,
    su.username,
    COALESCE(su.password_hash, 'NO_PASSWORD_SET') as password_hash,
    
    CASE 
        WHEN su.is_admin = true THEN 'admin'
        WHEN su.is_manager = true THEN 'management'
        WHEN su.is_practitioner = true THEN 'practitioner'  
        WHEN su.is_front_desk = true THEN 'front_desk'
        ELSE 'staff'
    END as role,
    
    jsonb_build_object(
        'admin', COALESCE(su.is_admin, false),
        'management', COALESCE(su.is_manager, false),
        'practitioner', COALESCE(su.is_practitioner, false),
        'front_desk', COALESCE(su.is_front_desk, false),
        'staff', true
    ) as role_flags,
    
    CASE 
        WHEN su.specialization IS NOT NULL 
        THEN ARRAY[su.specialization]
        ELSE ARRAY[]::TEXT[]
    END as specializations,
    
    COALESCE(su.locations, ARRAY[]::TEXT[]) as locations,
    su.is_active,
    ARRAY['staff_unified'] as migrated_from,
    'User found only in staff_unified table, not in staff_users authentication' as migration_notes
    
FROM staff_unified su
WHERE su.is_active = true
  AND su.email NOT IN (SELECT email FROM staff_master);

-- STEP 5: Handle users that exist only in staff table (not in other tables)
INSERT INTO staff_master (
    first_name,
    last_name,
    email,
    username, 
    password_hash,
    role,
    calendar_color,
    phone,
    title,
    service_assignments,
    availability_schedule,
    specializations,
    is_active,
    migrated_from,
    migration_notes
)
SELECT 
    CASE 
        WHEN POSITION(' ' IN COALESCE(s.name, s.full_name)) > 0
        THEN SPLIT_PART(COALESCE(s.name, s.full_name), ' ', 1)
        ELSE COALESCE(s.name, s.full_name, 'Unknown')
    END as first_name,
    
    CASE 
        WHEN POSITION(' ' IN COALESCE(s.name, s.full_name)) > 0
        THEN SUBSTRING(COALESCE(s.name, s.full_name) FROM POSITION(' ' IN COALESCE(s.name, s.full_name)) + 1)
        ELSE ''
    END as last_name,
    
    s.email,
    LOWER(REPLACE(COALESCE(s.name, s.full_name), ' ', '')) as username, -- Generate username from name
    'NO_PASSWORD_SET' as password_hash, -- No authentication in staff table
    'practitioner' as role, -- Assume practitioner since in scheduling system
    s.calendar_color,
    s.phone,
    s.title,
    s.service_assignments,
    s.availability_schedule,
    COALESCE(s.assigned_services, ARRAY[]::TEXT[]) as specializations,
    true as is_active,
    ARRAY['staff'] as migrated_from,
    'User found only in staff table - advanced scheduling data, no authentication' as migration_notes
    
FROM staff s
WHERE s.email IS NOT NULL 
  AND s.email NOT IN (SELECT email FROM staff_master);

-- COMMIT the transaction
COMMIT;

-- Post-migration validation
SELECT 'Post-migration validation' AS step;

-- Count migrated records
SELECT 'staff_master' as table_name, COUNT(*) as record_count FROM staff_master;

-- Check migration sources
SELECT 
    unnest(migrated_from) as source_table,
    COUNT(*) as records_from_source
FROM staff_master 
GROUP BY unnest(migrated_from)
ORDER BY records_from_source DESC;

-- Check role distribution
SELECT role, COUNT(*) as count FROM staff_master GROUP BY role ORDER BY count DESC;

-- Check for missing authentication
SELECT 
    COUNT(*) as users_without_passwords
FROM staff_master 
WHERE password_hash = 'NO_PASSWORD_SET';

-- Verify all original staff_users migrated
SELECT 
    'Missing from migration' as status,
    COUNT(*) as count
FROM staff_users su
WHERE su.active = true 
  AND su.email NOT IN (SELECT email FROM staff_master);

-- Show successful migration summary
SELECT 
    'Migration completed successfully' as status,
    (SELECT COUNT(*) FROM staff_master) as total_unified_records,
    (SELECT COUNT(*) FROM staff_master WHERE password_hash != 'NO_PASSWORD_SET') as authenticated_users,
    (SELECT COUNT(DISTINCT unnest(migrated_from)) FROM staff_master) as source_tables_used;

SELECT 'Migration script completed - review results above' AS final_message;
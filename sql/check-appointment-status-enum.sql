-- Check what values are allowed in the appointment_status enum
SELECT 
    n.nspname as schema,
    t.typname as enum_name,
    e.enumlabel as enum_value
FROM 
    pg_type t 
    JOIN pg_enum e ON t.oid = e.enumtypid  
    JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace
WHERE 
    t.typname = 'appointment_status'
ORDER BY 
    e.enumsortorder;
-- Check if billing_inquiries table exists
SELECT EXISTS (
   SELECT FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name = 'billing_inquiries'
);

-- Check columns in billing_inquiries table
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'billing_inquiries'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check foreign key relationships
SELECT
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
AND tc.table_name = 'billing_inquiries';

-- Check if we need to recreate the table
-- If the table doesn't exist, use this:
CREATE TABLE IF NOT EXISTS billing_inquiries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL,
    note TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'incomplete',
    created_by VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resolved_by VARCHAR(255),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolution_notes TEXT,
    FOREIGN KEY (patient_id) REFERENCES master_patients(id) ON DELETE CASCADE
);

-- Grant permissions
GRANT ALL ON billing_inquiries TO anon;
GRANT ALL ON billing_inquiries TO authenticated;

-- Disable RLS for simpler access
ALTER TABLE billing_inquiries DISABLE ROW LEVEL SECURITY;
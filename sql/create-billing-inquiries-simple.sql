-- Simple script to create billing_inquiries table
-- Run this in Supabase SQL Editor

-- Create the table
CREATE TABLE billing_inquiries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL,
    note TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'open',
    created_by VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resolved_by VARCHAR(255),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolution_notes TEXT
);

-- Disable RLS for now (to avoid permission issues)
ALTER TABLE billing_inquiries DISABLE ROW LEVEL SECURITY;

-- Grant all permissions to anonymous users (including DELETE)
GRANT ALL ON billing_inquiries TO anon;

-- Also ensure master_patients allows reads
GRANT SELECT ON master_patients TO anon;
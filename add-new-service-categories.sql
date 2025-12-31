-- Add new service categories to retention analytics
-- Run this in Supabase SQL Editor

-- Check if service_type enum exists, if not create it
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'service_type') THEN
        CREATE TYPE service_type AS ENUM (
            'chiro', 'massage', 'colon', 'iv', 'dry', 'cupping', 'lab', 'cafe',
            'injections', 'biosync', 'totaltransformation'
        );
    ELSE
        -- Add new values to existing enum
        ALTER TYPE service_type ADD VALUE IF NOT EXISTS 'cupping';
        ALTER TYPE service_type ADD VALUE IF NOT EXISTS 'injections';
        ALTER TYPE service_type ADD VALUE IF NOT EXISTS 'biosync';
        ALTER TYPE service_type ADD VALUE IF NOT EXISTS 'totaltransformation';
    END IF;
END $$;

-- If the table doesn't have the enum constraint yet, add it
DO $$
BEGIN
    -- Check if service column exists and update constraint
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'retention_analytics' AND column_name = 'service') THEN
        
        -- Drop existing constraint if it exists
        ALTER TABLE retention_analytics DROP CONSTRAINT IF EXISTS retention_analytics_service_check;
        
        -- Add updated constraint allowing all service values
        ALTER TABLE retention_analytics 
        ADD CONSTRAINT retention_analytics_service_check 
        CHECK (service IN ('chiro', 'massage', 'colon', 'iv', 'dry', 'cupping', 'lab', 'cafe', 'injections', 'biosync', 'totaltransformation'));
    END IF;
END $$;

-- Verify the enum values
SELECT enumlabel FROM pg_enum WHERE enumtypid = 'service_type'::regtype ORDER BY enumlabel;
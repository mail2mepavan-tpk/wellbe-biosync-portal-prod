-- Add stripe_payment_id column to cafe_orders table
-- Version: 1.0.1
-- Date: 2025-10-19
-- Purpose: Fix payment system failing due to missing stripe_payment_id column

-- Add the missing stripe_payment_id column to cafe_orders table
DO $$
BEGIN
    -- Check if the column doesn't already exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'cafe_orders' 
        AND column_name = 'stripe_payment_id'
    ) THEN
        -- Add the stripe_payment_id column
        ALTER TABLE cafe_orders 
        ADD COLUMN stripe_payment_id TEXT;
        
        RAISE NOTICE 'Added stripe_payment_id column to cafe_orders table';
    ELSE
        RAISE NOTICE 'stripe_payment_id column already exists in cafe_orders table';
    END IF;
    
    -- Optional: Migrate existing halo_payment_id values to stripe_payment_id if needed
    -- Uncomment the following lines if you want to copy existing halo_payment_id values
    -- UPDATE cafe_orders 
    -- SET stripe_payment_id = halo_payment_id 
    -- WHERE halo_payment_id IS NOT NULL AND stripe_payment_id IS NULL;
    
END $$;

-- Create index for the new column for performance
CREATE INDEX IF NOT EXISTS idx_cafe_orders_stripe_payment_id 
ON cafe_orders(stripe_payment_id) 
WHERE stripe_payment_id IS NOT NULL;

-- Verify the column was added
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'cafe_orders' 
AND column_name IN ('stripe_payment_id', 'halo_payment_id', 'payment_status')
ORDER BY column_name;

-- Show current schema of cafe_orders table related to payments
\d cafe_orders;
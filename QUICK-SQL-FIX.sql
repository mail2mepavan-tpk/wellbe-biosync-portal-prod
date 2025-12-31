-- QUICK FIX for Cafe Payment System
-- Run this in Supabase SQL Editor to fix the missing stripe_payment_id column

-- Step 1: Add the missing column
ALTER TABLE cafe_orders ADD COLUMN IF NOT EXISTS stripe_payment_id TEXT;

-- Step 2: Create index for performance
CREATE INDEX IF NOT EXISTS idx_cafe_orders_stripe_payment_id 
ON cafe_orders(stripe_payment_id) 
WHERE stripe_payment_id IS NOT NULL;

-- Step 3: Verify the column was added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'cafe_orders' 
AND column_name IN ('stripe_payment_id', 'payment_status', 'halo_payment_id')
ORDER BY column_name;
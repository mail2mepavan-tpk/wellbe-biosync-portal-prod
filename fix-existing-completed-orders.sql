-- Fix Existing Completed Orders - Missing completed_at Timestamps
-- Run this in Supabase SQL Editor to repair existing completed orders

-- Update completed orders that are missing completed_at timestamp
UPDATE cafe_orders 
SET completed_at = updated_at 
WHERE status = 'completed' 
  AND completed_at IS NULL;

-- Verify the fix worked
SELECT 
    COUNT(*) as total_completed_orders,
    COUNT(completed_at) as orders_with_completed_at,
    COUNT(*) - COUNT(completed_at) as orders_missing_completed_at
FROM cafe_orders 
WHERE status = 'completed';
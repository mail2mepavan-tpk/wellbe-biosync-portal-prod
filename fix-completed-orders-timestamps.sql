-- Fix Completed Orders Timestamps
-- This script fixes the root cause of completed orders not showing in the completed orders view

-- Problem: Orders marked as 'completed' are missing the completed_at timestamp
-- Solution: Set completed_at = updated_at for all completed orders that don't have it

-- First, let's see the current state
SELECT 
    id,
    order_number,
    status,
    created_at,
    updated_at,
    completed_at,
    CASE 
        WHEN status = 'completed' AND completed_at IS NULL THEN 'NEEDS FIX'
        WHEN status = 'completed' AND completed_at IS NOT NULL THEN 'OK'
        ELSE 'NOT COMPLETED'
    END as fix_status
FROM cafe_orders 
WHERE status = 'completed'
ORDER BY updated_at DESC;

-- Fix: Update completed orders to have proper completed_at timestamp
UPDATE cafe_orders 
SET completed_at = updated_at 
WHERE status = 'completed' 
  AND completed_at IS NULL;

-- Verify the fix
SELECT 
    COUNT(*) as total_completed_orders,
    COUNT(completed_at) as orders_with_completed_at,
    COUNT(*) - COUNT(completed_at) as orders_missing_completed_at
FROM cafe_orders 
WHERE status = 'completed';

-- Show recent completed orders to verify they now have completed_at
SELECT 
    id,
    order_number,
    status,
    created_at,
    updated_at,
    completed_at,
    customer_name,
    payment_status
FROM cafe_orders 
WHERE status = 'completed'
ORDER BY completed_at DESC
LIMIT 10;
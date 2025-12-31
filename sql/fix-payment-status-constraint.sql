-- Fix payment_status constraint to include 'pending' and 'processing'
-- This fixes the POS order creation error while keeping KDS functionality

-- First, drop the existing constraint
ALTER TABLE cafe_orders DROP CONSTRAINT IF EXISTS cafe_orders_payment_status_check;

-- Add the new constraint with expanded allowed values
ALTER TABLE cafe_orders ADD CONSTRAINT cafe_orders_payment_status_check 
    CHECK (payment_status IN ('unpaid', 'authorized', 'pending', 'processing', 'paid', 'refunded'));

-- Verify the constraint is working
-- This should succeed now
INSERT INTO cafe_orders (
    order_number, 
    location_id, 
    channel, 
    subtotal_cents, 
    tax_cents, 
    total_cents, 
    status, 
    payment_status
) VALUES (
    'TEST-2025-11-04-9999',
    (SELECT id FROM cafe_locations WHERE code = 'BIRMINGHAM' LIMIT 1),
    'pos',
    100,
    8,
    108,
    'placed',
    'pending'
);

-- Clean up the test record
DELETE FROM cafe_orders WHERE order_number = 'TEST-2025-11-04-9999';

-- Show current constraint info
SELECT 
    conname as constraint_name,
    consrc as constraint_definition 
FROM pg_constraint 
WHERE conrelid = 'cafe_orders'::regclass 
AND conname LIKE '%payment_status%';
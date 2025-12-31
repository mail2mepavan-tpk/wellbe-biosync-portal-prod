-- Fix Remaining Café Payment Issues
-- Run this AFTER deploying the code changes

-- 1. Fix column naming mismatch (if not already done)
DO $$
BEGIN
    -- Check if stripe_payment_id exists and payment_intent_id doesn't
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'cafe_orders' 
        AND column_name = 'stripe_payment_id'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'cafe_orders' 
        AND column_name = 'payment_intent_id'
    ) THEN
        -- Rename the column
        ALTER TABLE cafe_orders RENAME COLUMN stripe_payment_id TO payment_intent_id;
    END IF;
END $$;

-- 2. Ensure all required columns exist
ALTER TABLE cafe_orders 
ADD COLUMN IF NOT EXISTS payment_intent_id TEXT;

ALTER TABLE cafe_orders 
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'pending';

ALTER TABLE cafe_orders 
ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE cafe_orders 
ADD COLUMN IF NOT EXISTS order_number TEXT;

-- 3. Generate order numbers for any existing orders
UPDATE cafe_orders 
SET order_number = 'ORD-' || LPAD(id::text, 6, '0')
WHERE order_number IS NULL;

-- 4. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_cafe_orders_payment_status ON cafe_orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_cafe_orders_payment_intent_id ON cafe_orders(payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_cafe_orders_order_number ON cafe_orders(order_number);

-- 5. Fix any orders stuck in bad states
UPDATE cafe_orders 
SET status = 'completed',
    payment_status = 'paid'
WHERE payment_intent_id IS NOT NULL 
AND status NOT IN ('completed', 'void')
AND created_at < NOW() - INTERVAL '1 hour';

-- 6. View current order status distribution
SELECT 
    status, 
    payment_status, 
    COUNT(*) as count,
    MAX(created_at) as latest
FROM cafe_orders
GROUP BY status, payment_status
ORDER BY count DESC;
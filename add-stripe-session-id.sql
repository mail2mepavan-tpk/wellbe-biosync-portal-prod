-- Add stripe_session_id column to cafe_orders for Checkout Session tracking
ALTER TABLE cafe_orders 
ADD COLUMN IF NOT EXISTS stripe_session_id TEXT;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_cafe_orders_stripe_session_id 
ON cafe_orders(stripe_session_id) 
WHERE stripe_session_id IS NOT NULL;
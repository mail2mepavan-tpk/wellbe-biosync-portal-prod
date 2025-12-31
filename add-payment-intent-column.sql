-- Add payment_intent_id column to cafe_orders table
ALTER TABLE cafe_orders 
ADD COLUMN IF NOT EXISTS payment_intent_id TEXT;

-- Create index for faster lookups by payment intent
CREATE INDEX IF NOT EXISTS idx_cafe_orders_payment_intent_id ON cafe_orders(payment_intent_id);

-- Add any other missing columns that might be needed
ALTER TABLE cafe_orders 
ADD COLUMN IF NOT EXISTS order_number TEXT;

-- Generate order numbers for existing orders that don't have them
UPDATE cafe_orders 
SET order_number = 'ORD-' || LPAD(id::text, 6, '0')
WHERE order_number IS NULL;
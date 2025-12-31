-- Add paid_at column to cafe_orders table
ALTER TABLE cafe_orders 
ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP WITH TIME ZONE;

-- Add payment_status column if it doesn't exist
ALTER TABLE cafe_orders 
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'pending';

-- Update any existing orders to have appropriate payment status
UPDATE cafe_orders 
SET payment_status = 'paid' 
WHERE status = 'completed' AND payment_status IS NULL;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_cafe_orders_payment_status ON cafe_orders(payment_status);
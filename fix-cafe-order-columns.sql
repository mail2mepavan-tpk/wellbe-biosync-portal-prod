-- Add customer_info column if it doesn't exist
-- This allows both old and new code to work
ALTER TABLE cafe_orders 
ADD COLUMN IF NOT EXISTS customer_info JSONB DEFAULT '{}';

-- If you have existing customer_name and customer_phone data, migrate it:
UPDATE cafe_orders 
SET customer_info = jsonb_build_object(
    'name', customer_name,
    'phone', customer_phone
)
WHERE customer_info IS NULL 
  AND (customer_name IS NOT NULL OR customer_phone IS NOT NULL);
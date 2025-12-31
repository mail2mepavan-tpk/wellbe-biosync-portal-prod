-- Add patient_id and reserve_applied_cents to cafe_orders table
-- This allows direct linking of orders to patients and tracking Reserve payments
-- Date: December 7, 2025

-- Add patient_id column with foreign key to master_patients
ALTER TABLE cafe_orders 
ADD COLUMN IF NOT EXISTS patient_id UUID REFERENCES master_patients(id);

-- Add index for faster patient order lookups
CREATE INDEX IF NOT EXISTS idx_cafe_orders_patient_id 
ON cafe_orders(patient_id);

-- Add reserve_applied_cents to track Reserve card payments
ALTER TABLE cafe_orders 
ADD COLUMN IF NOT EXISTS reserve_applied_cents INTEGER DEFAULT 0;

-- Add comment explaining the columns
COMMENT ON COLUMN cafe_orders.patient_id IS 'Links order to master_patients table for order history';
COMMENT ON COLUMN cafe_orders.reserve_applied_cents IS 'Amount paid with Reserve card in cents';

-- Update existing orders to link by customer name (optional - run manually if needed)
-- This will match orders to patients based on customer name
/*
UPDATE cafe_orders o
SET patient_id = p.id
FROM master_patients p
WHERE o.patient_id IS NULL
  AND o.customer_name IS NOT NULL
  AND (
    LOWER(o.customer_name) = LOWER(p.first_name || ' ' || p.last_name)
    OR LOWER(o.customer_name) = LOWER(p.first_name)
  );
*/
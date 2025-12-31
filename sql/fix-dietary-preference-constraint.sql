-- Fix dietary preference constraint to match form options
-- Date: August 17, 2025

-- First, let's see what the current constraint is
SELECT 
    conname AS constraint_name,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'tt_intakes'::regclass
AND conname LIKE '%dietary%';

-- Drop the existing constraint if it exists
ALTER TABLE public.tt_intakes 
DROP CONSTRAINT IF EXISTS check_dietary_preference;

-- Add new constraint matching the form options
ALTER TABLE public.tt_intakes 
ADD CONSTRAINT check_dietary_preference CHECK (
  dietary_preference IS NULL OR 
  dietary_preference IN (
    'No Preference',
    'Keto',
    'Carnivore', 
    'Vegan',
    'Vegetarian',
    'Mediterranean',
    'Paleo',
    'Other',
    'balanced' -- Keep for backward compatibility
  )
);

-- Verify the constraint was updated
SELECT 
    conname AS constraint_name,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'tt_intakes'::regclass
AND conname LIKE '%dietary%';
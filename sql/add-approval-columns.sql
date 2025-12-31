-- Add approval tracking columns to appointments table

-- Add approval_notes column
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS approval_notes TEXT;

-- Add approved_at column
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE;

-- Add approved_by column
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS approved_by TEXT;

-- Add rejection_reason column
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- Add alternative_times column
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS alternative_times TEXT;

-- Verify columns were added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'appointments' 
AND column_name IN ('approval_notes', 'approved_at', 'approved_by', 'rejection_reason', 'alternative_times')
ORDER BY column_name;
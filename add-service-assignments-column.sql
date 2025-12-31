-- Add service_assignments column to staff table
-- This will store detailed scheduling data with location-specific times

ALTER TABLE staff 
ADD COLUMN IF NOT EXISTS service_assignments JSONB DEFAULT '[]'::jsonb;

-- Add comment for documentation
COMMENT ON COLUMN staff.service_assignments IS 'Detailed service assignments with location-specific schedules in JSON format';

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_staff_service_assignments 
ON staff USING GIN (service_assignments);

-- Verify the column was added
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'staff' 
AND column_name = 'service_assignments';

-- Show sample structure for reference
/*
Expected service_assignments format:
[
  {
    "service_id": "826707f5-c6ef-4b98-9bc9-f3c91b8b32fa",
    "locations": [
      {
        "location": "Birmingham",
        "schedule": {
          "monday": {"start": "09:00", "end": "17:00"},
          "tuesday": {"start": "10:00", "end": "16:00"},
          "wednesday": {"start": "09:00", "end": "17:00"},
          "thursday": {"start": "10:00", "end": "16:00"},
          "friday": {"start": "09:00", "end": "17:00"},
          "saturday": {"start": "10:00", "end": "14:00"}
        }
      }
    ]
  }
]
*/
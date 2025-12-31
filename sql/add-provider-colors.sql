-- Add provider color field to staff table
-- This is a minimal, non-breaking change that adds color support
-- Date: November 2, 2024

-- Step 1: Add calendar_color column to staff table (if it doesn't exist)
ALTER TABLE staff 
ADD COLUMN IF NOT EXISTS calendar_color VARCHAR(7);

-- Step 2: Set default colors for existing providers
-- Using a professional palette that ensures readability
UPDATE staff SET calendar_color = '#3f51b5' WHERE name ILIKE '%silvio%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#e91e63' WHERE name ILIKE '%sarah%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#ff9800' WHERE name ILIKE '%john%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#9c27b0' WHERE name ILIKE '%maria%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#00bcd4' WHERE name ILIKE '%lisa%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#4caf50' WHERE name ILIKE '%pontip%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#795548' WHERE name ILIKE '%rachel%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#607d8b' WHERE name ILIKE '%nancy%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#ff5722' WHERE name ILIKE '%mark%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#009688' WHERE name ILIKE '%jennifer%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#ffc107' WHERE name ILIKE '%david%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#673ab7' WHERE name ILIKE '%michelle%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#2196f3' WHERE name ILIKE '%robert%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#f44336' WHERE name ILIKE '%amanda%' AND calendar_color IS NULL;
UPDATE staff SET calendar_color = '#8bc34a' WHERE name ILIKE '%chris%' AND calendar_color IS NULL;

-- Step 3: Set a default color for any remaining staff
UPDATE staff SET calendar_color = '#9e9e9e' WHERE calendar_color IS NULL;

-- Verification query
SELECT id, name, calendar_color, is_practitioner 
FROM staff 
WHERE is_practitioner = true 
ORDER BY name;
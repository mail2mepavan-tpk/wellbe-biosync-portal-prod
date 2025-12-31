-- Add display_order column to tasks table for drag and drop reordering
-- Run this in Supabase SQL Editor

-- Add the column if it doesn't exist
ALTER TABLE tasks 
ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 999;

-- Update existing tasks with sequential display order based on creation date
WITH ordered_tasks AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at ASC) - 1 as new_order
  FROM tasks
)
UPDATE tasks
SET display_order = ordered_tasks.new_order
FROM ordered_tasks
WHERE tasks.id = ordered_tasks.id;

-- Create an index for better performance
CREATE INDEX IF NOT EXISTS idx_tasks_display_order ON tasks(display_order);

-- Verify the column was added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'tasks' 
AND column_name = 'display_order';
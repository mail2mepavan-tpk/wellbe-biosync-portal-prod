-- Fix RLS policy to allow anonymous users to soft delete notes
-- Run this in your Supabase SQL editor

-- First, drop the existing problematic delete policy
DROP POLICY IF EXISTS "Anyone can delete notes" ON public.notes;

-- Create a new policy that allows anyone to update the is_deleted field
CREATE POLICY "Anyone can soft delete notes" ON public.notes
    FOR UPDATE
    USING (true)
    WITH CHECK (true);

-- Alternative: If the above doesn't work, try this more specific version:
-- DROP POLICY IF EXISTS "Anyone can soft delete notes" ON public.notes;
-- CREATE POLICY "Anyone can soft delete notes" ON public.notes
--     FOR UPDATE
--     USING (true)
--     WITH CHECK (is_deleted IS NOT NULL);

-- Verify the policies
SELECT * FROM pg_policies WHERE tablename = 'notes';
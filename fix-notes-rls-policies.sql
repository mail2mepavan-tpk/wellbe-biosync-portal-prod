-- Fix RLS policies for notes table to work with username-based authentication
-- The current policies expect auth.uid() but we use usernames like "admin", "silvio", etc.

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can view all notes" ON public.notes;
DROP POLICY IF EXISTS "Users can insert their own notes" ON public.notes;
DROP POLICY IF EXISTS "Users can update their own notes" ON public.notes;
DROP POLICY IF EXISTS "Users can delete their own notes" ON public.notes;

-- Create new policies that work with anonymous key access
-- Since we're using anonymous key, we need to allow all operations
-- The security is handled at the application level through the auth system

-- Policy: Allow anonymous users to view all non-deleted notes
CREATE POLICY "Anonymous users can view all notes" ON public.notes
    FOR SELECT
    USING (is_deleted = FALSE);

-- Policy: Allow anonymous users to insert notes
CREATE POLICY "Anonymous users can insert notes" ON public.notes
    FOR INSERT
    WITH CHECK (true);

-- Policy: Allow anonymous users to update notes
CREATE POLICY "Anonymous users can update notes" ON public.notes
    FOR UPDATE
    USING (true)
    WITH CHECK (true);

-- Policy: Allow anonymous users to delete notes
CREATE POLICY "Anonymous users can delete notes" ON public.notes
    FOR DELETE
    USING (true);

-- Grant permissions to anonymous users (using anon key)
GRANT ALL ON public.notes TO anon;
GRANT USAGE ON SCHEMA public TO anon;
GRANT SELECT ON public.active_notes TO anon;

-- Also grant to authenticated users for future use
GRANT ALL ON public.notes TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON public.active_notes TO authenticated;
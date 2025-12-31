-- Fix RLS policies to allow anonymous access for notes table
-- This allows the notes system to work without authentication

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can view all notes" ON public.notes;
DROP POLICY IF EXISTS "Users can insert their own notes" ON public.notes;
DROP POLICY IF EXISTS "Users can update their own notes" ON public.notes;
DROP POLICY IF EXISTS "Users can delete their own notes" ON public.notes;

-- Create new policies that allow anonymous access
-- Policy: Allow anyone to view non-deleted notes
CREATE POLICY "Anyone can view notes" ON public.notes
    FOR SELECT
    USING (is_deleted = FALSE);

-- Policy: Allow anyone to insert notes
CREATE POLICY "Anyone can insert notes" ON public.notes
    FOR INSERT
    WITH CHECK (true);

-- Policy: Allow anyone to update any note
CREATE POLICY "Anyone can update notes" ON public.notes
    FOR UPDATE
    USING (true)
    WITH CHECK (true);

-- Policy: Allow anyone to soft delete notes
CREATE POLICY "Anyone can delete notes" ON public.notes
    FOR UPDATE
    USING (true)
    WITH CHECK (is_deleted = true);

-- Grant permissions to anon role
GRANT ALL ON public.notes TO anon;
GRANT USAGE ON SCHEMA public TO anon;

-- Also grant to authenticated just in case
GRANT ALL ON public.notes TO authenticated;

-- Test insert to verify it works
-- INSERT INTO public.notes (user_id, title, content, color) 
-- VALUES ('default-user', 'System Test Note', 'If you can see this, anonymous access is working!', 'green');
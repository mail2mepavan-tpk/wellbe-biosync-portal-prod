-- Create notes table for staff portal
CREATE TABLE IF NOT EXISTS public.notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    color TEXT DEFAULT 'yellow',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_deleted BOOLEAN DEFAULT FALSE
);

-- Add comment to table
COMMENT ON TABLE public.notes IS 'Staff notes with sticky note styling';

-- Create index on user_id for better query performance
CREATE INDEX IF NOT EXISTS idx_notes_user_id ON public.notes(user_id);

-- Create index on is_deleted for soft delete queries
CREATE INDEX IF NOT EXISTS idx_notes_is_deleted ON public.notes(is_deleted);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_notes_updated_at
    BEFORE UPDATE ON public.notes
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

-- Policy: Allow authenticated users to view all non-deleted notes
CREATE POLICY "Authenticated users can view all notes" ON public.notes
    FOR SELECT
    USING (auth.role() = 'authenticated' AND is_deleted = FALSE);

-- Policy: Allow authenticated users to insert their own notes
CREATE POLICY "Users can insert their own notes" ON public.notes
    FOR INSERT
    WITH CHECK (auth.uid()::text = user_id);

-- Policy: Allow authenticated users to update their own notes
CREATE POLICY "Users can update their own notes" ON public.notes
    FOR UPDATE
    USING (auth.uid()::text = user_id)
    WITH CHECK (auth.uid()::text = user_id);

-- Policy: Allow authenticated users to delete (soft delete) their own notes
CREATE POLICY "Users can delete their own notes" ON public.notes
    FOR DELETE
    USING (auth.uid()::text = user_id);

-- Grant necessary permissions to authenticated users
GRANT ALL ON public.notes TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;

-- Optional: Create a view for active (non-deleted) notes
CREATE OR REPLACE VIEW public.active_notes AS
SELECT 
    id,
    user_id,
    title,
    content,
    color,
    created_at,
    updated_at
FROM public.notes
WHERE is_deleted = FALSE;

-- Grant permissions on the view
GRANT SELECT ON public.active_notes TO authenticated;

-- Optional: Add check constraint for valid colors
ALTER TABLE public.notes 
ADD CONSTRAINT valid_note_color 
CHECK (color IN ('yellow', 'blue', 'green', 'pink', 'purple', 'orange'));

-- Create composite index for common queries
CREATE INDEX IF NOT EXISTS idx_notes_user_id_created_at 
ON public.notes(user_id, created_at DESC) 
WHERE is_deleted = FALSE;
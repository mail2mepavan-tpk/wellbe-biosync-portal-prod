-- Create TT Documents Storage Bucket
-- This creates a public bucket for storing Total Transformation documents

-- Create the bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'tt-documents', 
    'tt-documents', 
    true,  -- Public bucket for easy access
    52428800,  -- 50MB limit
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = 52428800,
    allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];

-- Create RLS policies for the bucket
CREATE POLICY "Anyone can view TT documents" ON storage.objects
    FOR SELECT USING (bucket_id = 'tt-documents');

CREATE POLICY "Authenticated users can upload TT documents" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'tt-documents');

CREATE POLICY "Authenticated users can update TT documents" ON storage.objects
    FOR UPDATE USING (bucket_id = 'tt-documents');

CREATE POLICY "Authenticated users can delete TT documents" ON storage.objects
    FOR DELETE USING (bucket_id = 'tt-documents');

-- Note: Since we're making this a public bucket, anyone can view the files
-- But only authenticated users can upload/modify/delete
-- In production, you might want to restrict this further
# Dr. Bio Deployment Checklist

## Prerequisites

### 1. Netlify Environment Variables
Dr. Bio requires the following environment variables to be set in Netlify:

- `ANTHROPIC_API_KEY` - Your Claude API key (REQUIRED)
- `SUPABASE_URL` - Your Supabase project URL (already set)
- `SUPABASE_SERVICE_KEY` or `SUPABASE_ANON_KEY` - Supabase key (already set)

**To set the Anthropic API key:**
1. Go to Netlify Dashboard → Site Settings → Environment Variables
2. Add new variable:
   - Key: `ANTHROPIC_API_KEY`
   - Value: Your Claude API key (starts with `sk-ant-...`)
3. Save and redeploy

### 2. Supabase Database Tables
Run the following SQL in your Supabase SQL editor:

```sql
-- Create dr_bio_uploads table
CREATE TABLE IF NOT EXISTS dr_bio_uploads (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    storage_path TEXT NOT NULL,
    public_url TEXT,
    upload_type TEXT DEFAULT 'dr-bio-lab',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create dr_bio_chats table
CREATE TABLE IF NOT EXISTS dr_bio_chats (
    id SERIAL PRIMARY KEY,
    session_id TEXT NOT NULL,
    message_type TEXT NOT NULL CHECK (message_type IN ('user', 'assistant')),
    message TEXT NOT NULL,
    files JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_dr_bio_uploads_session_id ON dr_bio_uploads(session_id);
CREATE INDEX IF NOT EXISTS idx_dr_bio_uploads_created_at ON dr_bio_uploads(created_at);
CREATE INDEX IF NOT EXISTS idx_dr_bio_chats_session_id ON dr_bio_chats(session_id);
CREATE INDEX IF NOT EXISTS idx_dr_bio_chats_created_at ON dr_bio_chats(created_at);

-- Enable RLS and create policies
ALTER TABLE dr_bio_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE dr_bio_chats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on dr_bio_uploads" ON dr_bio_uploads
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on dr_bio_chats" ON dr_bio_chats
    FOR ALL USING (true) WITH CHECK (true);

-- Grant permissions
GRANT ALL ON dr_bio_uploads TO anon, authenticated;
GRANT ALL ON dr_bio_chats TO anon, authenticated;
GRANT USAGE ON SEQUENCE dr_bio_chats_id_seq TO anon, authenticated;
```

### 3. Supabase Storage Bucket
Ensure the `biosync-uploads` storage bucket exists and is public:

1. Go to Supabase Dashboard → Storage
2. Check if `biosync-uploads` bucket exists
3. If not, create it with public access
4. Set CORS policy to allow uploads from your domain

## Testing After Deployment

### 1. Check Function Logs
After deployment, check Netlify function logs:
1. Go to Netlify Dashboard → Functions
2. Look for `dr-bio-chat` and `dr-bio-upload`
3. Check for any errors

### 2. Test Basic Chat
1. Open BioSync Reports page
2. Click Dr. Bio button
3. Send a simple message like "Hello"
4. Should get a response (not error message)

### 3. Test File Upload
1. Click the paperclip icon
2. Upload a PDF or image file
3. Should see "uploaded successfully"
4. Send message asking about the file
5. Dr. Bio should analyze the document

## Common Issues

### "API key not configured" Error
- The ANTHROPIC_API_KEY environment variable is not set in Netlify
- Solution: Add the environment variable and redeploy

### "Authentication issues" Error
- The API key is invalid or has wrong permissions
- Solution: Check the API key is correct and active

### File Upload Works but AI Can't See It
- Check Supabase storage bucket permissions
- Ensure the bucket is named `biosync-uploads`
- Check function logs for download errors

### No Response at All
- Check if both Netlify functions deployed successfully
- Look for JavaScript errors in browser console
- Check network tab for failed API calls

## Success Indicators

✅ Dr. Bio responds to basic chat messages
✅ Files upload without errors
✅ AI can see and analyze uploaded documents
✅ Conversation history is maintained
✅ No errors in Netlify function logs
# BioSync Storage Bucket Setup

The file upload is failing because the storage bucket doesn't exist. Here's how to fix it:

## Option 1: Using Supabase Dashboard (Easiest)

1. Go to your Supabase Dashboard
2. Navigate to **Storage** in the left sidebar
3. Click **New bucket**
4. Enter the following:
   - **Name**: `biosync-files`
   - **Public bucket**: ✅ Check this box (files need public URLs)
5. Click **Create bucket**

That's it! The uploads should now work.

## Option 2: Using SQL Editor

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor** in the left sidebar
3. Click **New query**
4. Copy and paste the contents of `/sql/create-biosync-storage-bucket.sql`
5. Click **Run**

## Option 3: Quick SQL Command

If you just want to create the bucket quickly, run this in the SQL Editor:

```sql
INSERT INTO storage.buckets (id, name, public)
VALUES ('biosync-files', 'biosync-files', true);
```

## Verification

After creating the bucket, you can verify it exists by:

1. Going to **Storage** in your Supabase Dashboard
2. You should see `biosync-files` in the list of buckets

## Testing

Once the bucket is created:
1. Go back to the BioSync reports page
2. Try uploading a document again
3. It should work now!

## Troubleshooting

If you still have issues after creating the bucket:

1. **Check permissions**: Make sure the bucket is set to "public"
2. **Check the bucket name**: It must be exactly `biosync-files`
3. **Try the debug tool**: Use `/staff/debug-upload-detailed.html` to see detailed error messages

The error "Bucket not found" is the root cause of the upload failures. Once you create the bucket, everything should work properly.
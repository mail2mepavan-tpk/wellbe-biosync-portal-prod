# BioSync PDF Fix - Deployment Checklist

## Pre-Deployment Status
- ✅ Code committed to Git
- ✅ V2 function created: `/netlify/functions/biosync-generate-comprehensive-analysis-v2.js`
- ✅ Editor updated to use V2 function
- ✅ Test tools created

## Deployment Steps

### 1. Push to GitHub
```bash
git push origin main
```

### 2. Verify Netlify Deploy
- Go to Netlify dashboard
- Check that deploy is successful
- Look for any build errors

### 3. Verify Functions Deployed
1. Open `/check-ai-version.html` in browser
2. Click "Check Version" 
3. Should see "✅ V2 function is deployed and responding"

### 4. Run Database Migration
In Supabase SQL Editor, run:
```sql
-- Fix existing file URLs
UPDATE biosync_uploaded_files 
SET file_url = metadata->>'public_url'
WHERE (file_url IS NULL OR file_url = '' OR NOT file_url LIKE 'http%')
  AND metadata->>'public_url' IS NOT NULL 
  AND metadata->>'public_url' LIKE 'http%';

-- Make sure buckets are public
UPDATE storage.buckets 
SET public = true 
WHERE id IN ('biosync-uploads', 'biosync-files');
```

### 5. Test with Amanda's Report
1. Go to BioSync Reports
2. Find Amanda Blaine's report (ID: biosync-1756832827473-bfonbbnxs)
3. Click "Edit Report"
4. Click "Generate AI Analysis"
5. Should now see detailed blood work analysis

## What to Look For

### Success Indicators:
- AI generates a detailed blood work table
- Shows specific lab values (not placeholders)
- Lists HIGH/LOW indicators
- No "I can't see documents" message

### If Still Not Working:
1. Check Netlify function logs for `[AI-V2]` entries
2. Use `/test-biosync-pdf-fetch.html` to test file access
3. Look for specific error messages in logs
4. Contact support with error details

## Rollback Plan
If issues occur:
1. Change editor back to use original function (remove `-v2` from URL)
2. Report issues found
3. Check logs for specific errors

## Post-Deployment Verification
- [ ] V2 function accessible
- [ ] Database URLs fixed
- [ ] Amanda's report generates properly
- [ ] No errors in console
- [ ] Other reports still working
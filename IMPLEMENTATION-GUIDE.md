# BioSync Implementation Guide - Step by Step

## Overview
This guide will help you implement:
1. Fix AI content display in reports
2. Fix file uploads 
3. Set up email confirmations with gift cards

---

## Step 1: Fix the Deployment Error First

The site is currently failing to deploy because of the email function. I've already fixed this, so:

1. **Commit and push the fix:**
   ```bash
   git add -A
   git commit -m "Fix deployment error - make email dependencies optional"
   git push origin main
   ```

2. **Wait for deployment** (about 2-3 minutes)

---

## Step 2: Set Up Database Tables

1. **Go to your Supabase Dashboard**
   - URL: https://app.supabase.com
   - Select your project

2. **Open SQL Editor** (left sidebar)

3. **Create Email Verification Tables:**
   - Copy all content from: `/sql/create-email-verification-tables.sql`
   - Paste into SQL editor
   - Click "Run"
   - You should see: "Success. No rows returned"

4. **Fix Upload Tables:**
   - Copy all content from: `/fix-biosync-uploads.sql`
   - Paste into SQL editor
   - Click "Run"
   - This creates the biosync_uploaded_files table with proper permissions

5. **Fix AI Display (if needed):**
   - Copy all content from: `/sql/fix-ai-display-in-reports.sql`
   - Paste into SQL editor
   - Click "Run"
   - This ensures AI content shows in existing reports

---

## Step 3: Create Storage Bucket for Uploads

1. **In Supabase Dashboard, click "Storage"** (left sidebar)

2. **Click "Create a new bucket"**

3. **Configure the bucket:**
   - Name: `biosync-uploads`
   - Public bucket: ✓ (check this box)
   - File size limit: 10MB
   - Allowed MIME types: Leave empty (allows all)

4. **Click "Create bucket"**

---

## Step 4: Set Up Email Service (Choose ONE Option)

### Option A: Using Gmail (Easiest)

1. **In Netlify Dashboard** (https://app.netlify.com)
2. **Go to Site settings → Environment variables**
3. **Add these variables:**
   ```
   SMTP_HOST = smtp.gmail.com
   SMTP_PORT = 587
   SMTP_USER = your-email@gmail.com
   SMTP_PASS = your-app-password
   SMTP_SECURE = false
   ```

4. **Get Gmail App Password:**
   - Go to https://myaccount.google.com/security
   - Enable 2-factor authentication
   - Search for "App passwords"
   - Create new app password for "Mail"
   - Use this password for SMTP_PASS

### Option B: Using SendGrid (Professional)

1. **Create SendGrid account** at https://sendgrid.com
2. **Get API key** from Settings → API Keys
3. **In Netlify, add:**
   ```
   SENDGRID_API_KEY = your-sendgrid-api-key
   ```

### Option C: Using Mailgun

1. **Create Mailgun account** at https://mailgun.com
2. **Get API key and domain**
3. **In Netlify, add:**
   ```
   MAILGUN_API_KEY = your-mailgun-key
   MAILGUN_DOMAIN = your-mailgun-domain
   ```

---

## Step 5: Test Everything

### Test 1: Check AI Content Display

1. **Open:** `https://bewelllifestylecenters.com/diagnose-ai-content.html`
2. **Look for:**
   - Reports with AI content
   - Reports displaying AI correctly
3. **If some reports show "No AI content":**
   - Click "Generate AI" button for those reports

### Test 2: Test File Uploads

1. **Open:** `https://bewelllifestylecenters.com/test-biosync-upload-debug.html`
2. **Click "Check System Status"**
   - All items should show ✓
3. **Test upload:**
   - Enter a report ID (from BioSync reports page)
   - Select a test file
   - Click "Test Upload"
   - Should see "Success"

### Test 3: Test Email System

1. **Submit a test BioSync form**
2. **Check email** for confirmation
3. **Click verification link**
4. **Should see** gift card code

---

## Step 6: Monitor and Troubleshoot

### If AI Content Not Showing:

1. **Check specific report:**
   ```
   https://bewelllifestylecenters.com/staff/biosync-reports-v2.html
   ```
2. **Click "Edit Report"**
3. **Look for** AI content section
4. **If missing**, click "Generate AI"

### If Uploads Not Working:

1. **Check console** (F12) for errors
2. **Common issues:**
   - Storage bucket doesn't exist
   - Database table missing
   - Wrong permissions

3. **Debug with:**
   ```
   https://bewelllifestylecenters.com/debug-biosync-uploads.html
   ```

### If Emails Not Sending:

1. **Check Netlify function logs:**
   - Netlify Dashboard → Functions → biosync-send-confirmation-email
   - Look for error messages

2. **Common issues:**
   - Email service not configured
   - Wrong credentials
   - Email service blocking

---

## Step 7: Clean Up Test Files

Once everything works:

1. **Delete test/debug files:**
   ```bash
   git rm test-biosync-upload-debug.html
   git rm debug-biosync-uploads.html
   git rm test-upload-simple.html
   git rm diagnose-ai-content.html
   git rm fix-biosync-uploads.sql
   git commit -m "Remove debug files after successful implementation"
   git push origin main
   ```

---

## Summary Checklist

- [ ] Fix deployment error (push the fix)
- [ ] Create database tables in Supabase
- [ ] Create storage bucket "biosync-uploads"
- [ ] Configure email service in Netlify
- [ ] Test AI content display
- [ ] Test file uploads
- [ ] Test email confirmations
- [ ] Clean up debug files

---

## Need Help?

If something doesn't work:

1. **Check browser console** (F12) for errors
2. **Check Netlify function logs**
3. **Verify all environment variables are set**
4. **Make sure database tables were created**
5. **Ensure storage bucket is public**

The most common issue is forgetting to create the database tables or storage bucket!
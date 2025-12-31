# Quick Fix: Enable Cloud Sync for Patient Check-ins

## The Problem
Your computers aren't syncing because the cloud database isn't set up yet. One computer shows patients, the other shows zero.

## 5-Minute Fix

### Step 1: Open Supabase
1. Go to: https://supabase.com/dashboard/project/atkfcwdmmwayzyixlpum
2. Log in with your Supabase account

### Step 2: Create the Database Tables
1. Click **SQL Editor** in the left sidebar
2. Click **New query** button
3. Copy ALL the text from this file: `/Users/silviomac/Projects/wellbe/supabase-checkins-setup.sql`
4. Paste it into the SQL editor
5. Click the **Run** button (green play button)

You should see "Success. No rows returned" - that's perfect!

### Step 3: Import Existing Data
1. On the computer that HAS the patient data, open:
   https://bewelllifestylecenters.com/migrate-checkins-to-cloud.html
2. Click these buttons in order:
   - **Check Local Data** (verify you see your patients)
   - **Connect to Cloud** (wait for green checkmark)
   - **Import to Cloud** (this uploads all patients)
   - **Verify Cloud Data** (confirm upload worked)

### Step 4: Test on Other Computer
1. On the computer showing ZERO patients:
   - Refresh the front desk dashboard
   - You should now see all the patients!

## How to Know It's Working
- Front desk dashboard shows "Cloud ☁️" instead of "Local"
- Both computers show the same patient list
- Adding a patient on one computer shows up on the other within 5 seconds

## If It's Not Working
1. Check status: https://bewelllifestylecenters.com/check-cloud-status.html
2. Make sure you ran the SQL setup (Step 2)
3. Make sure you imported the data (Step 3)

That's it! Your computers will now share the same patient list.
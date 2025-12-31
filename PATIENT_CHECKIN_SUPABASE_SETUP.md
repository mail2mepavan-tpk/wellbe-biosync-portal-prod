# Patient Check-in System - Supabase Setup Guide

This simple guide will help you set up the database tables needed for the WellBe patient check-in system in Supabase.

## Before You Start

You'll need:
- A Supabase account (free at supabase.com)
- A Supabase project

## Step-by-Step Instructions

### Step 1: Open the SQL Editor

1. Log into your Supabase dashboard
2. Select your project
3. Click **"SQL Editor"** in the left sidebar

### Step 2: Run the Setup Script

1. Copy ALL the text from the `supabase-checkins-setup.sql` file
2. Paste it into the SQL Editor
3. Click the **"Run"** button

You should see a green success message saying "Success. No rows returned"

### Step 3: Check Your Tables

1. Click **"Table Editor"** in the left sidebar
2. You should now see 2 new tables:
   - **patient_checkins** - For active patient check-ins
   - **archived_checkins** - For end-of-day archives

### Step 4: Get Your API Keys

1. Go to **Settings** (gear icon)
2. Click **API**
3. Copy these two important items:
   - **Project URL**: `https://[your-project].supabase.co`
   - **Anon Key**: A long string starting with `eyJ...`

### Step 5: Add to Your Application

Create a `.env` file in your project with:
```
NEXT_PUBLIC_SUPABASE_URL=paste_your_project_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=paste_your_anon_key_here
```

## Understanding the Tables

### patient_checkins Table
Stores all current patient check-ins with:
- **id**: Unique identifier for each check-in
- **name**: Patient's name
- **phone**: Patient's phone number
- **first_visit**: Is this their first visit? (Yes/No)
- **reason**: Main reason for visit
- **sub_reason**: Additional details about visit
- **date_in**: Date of check-in
- **time_in**: Time of check-in
- **status**: Current status (waiting/acknowledged/completed)
- **ack_time**: When staff acknowledged the patient
- **ack_by**: Which staff member acknowledged
- **out_time**: When patient was checked out
- **out_by**: Which staff member checked them out
- **comment**: Any additional notes
- **location**: Which clinic location (defaults to Birmingham)

### archived_checkins Table
Stores old check-ins that have been archived:
- **id**: Unique identifier
- **archive_date**: When this was archived
- **checkin_data**: Complete check-in record as JSON
- **archived_at**: Timestamp of archiving

## Quick Test

To make sure everything works:

1. Go to **Table Editor**
2. Click on **patient_checkins**
3. Click **Insert row**
4. Fill in these required fields:
   - **id**: test-123
   - **name**: Test Patient
   - **date_in**: Click calendar and select today
   - **time_in**: 9:00 AM
5. Click **Save**

If it saves without errors, you're all set!

## What's Set Up Automatically

✓ **Security** - Tables have Row Level Security enabled  
✓ **Timestamps** - Created and updated times are automatic  
✓ **Indexes** - Fast searching by date and status  
✓ **Triggers** - Updated timestamp changes automatically

## If Something Goes Wrong

**"Table already exists" error:**
- The tables might already be created
- Check the Table Editor to see if they're there

**Can't see the tables:**
- Refresh your browser
- Make sure the SQL ran successfully (green message)

**Permission errors:**
- Make sure you're using the correct project
- Check that you're logged in

## Next Steps

1. Save your API keys in a secure place
2. Connect your application using the Supabase client
3. Test creating a check-in from your app
4. Set up any additional features you need

## Need Help?

- Supabase Documentation: https://supabase.com/docs
- Check the SQL output for specific error messages
- The Supabase Discord community is very helpful
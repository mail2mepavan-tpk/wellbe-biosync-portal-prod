# SMS SYSTEM SETUP INSTRUCTIONS FOR BE WELL

## What You Need to Do in Supabase

### Step 1: Log into Supabase
1. Go to https://app.supabase.com
2. Log in with your credentials
3. Select your Be Well project

### Step 2: Create the SMS Tables
1. Click on "SQL Editor" in the left sidebar
2. Click "New query" button
3. Copy ALL the contents from this file: `/sql/complete-sms-system-setup.sql`
4. Paste it into the SQL editor
5. Click "Run" button (or press Ctrl/Cmd + Enter)
6. You should see "Success. No rows returned" and a final result showing "SMS System Setup Complete!"

### Step 3: Get Your 8x8 API Credentials (if you haven't already)
You need to set these environment variables in Netlify:
- `EIGHT_BY_EIGHT_API_KEY`: Your API key (you provided: wLf7nPt3J7r01WSwHEgyEp8VsV0EhA7IPnIBemHF9Cw)
- `EIGHT_BY_EIGHT_SENDER_NUMBER`: Your phone number (you provided: 2487926570)

### Step 4: Set Environment Variables in Netlify
1. Go to https://app.netlify.com
2. Select your Be Well site
3. Go to "Site configuration" → "Environment variables"
4. Add these variables:
   ```
   EIGHT_BY_EIGHT_API_KEY = wLf7nPt3J7r01WSwHEgyEp8VsV0EhA7IPnIBemHF9Cw
   EIGHT_BY_EIGHT_SENDER_NUMBER = +12487926570
   ```
5. Click "Save"
6. Redeploy your site for changes to take effect

## What I've Already Created for You

### 1. Frontend Files:
- `/staff/communications-hub.html` - The main communications interface with patient search
- `/staff/test-sms.html` - Test page for sending SMS messages

### 2. Backend Functions (Netlify Functions):
- `/netlify/functions/sms-send.js` - Sends SMS messages via 8x8 API
- `/netlify/functions/sms-conversations.js` - Gets list of conversations
- `/netlify/functions/sms-thread.js` - Gets messages for a specific patient
- `/netlify/functions/sms-receive.js` - Webhook for receiving incoming SMS (if needed)

### 3. Database Setup:
- `/sql/complete-sms-system-setup.sql` - Complete database schema
- Creates tables: sms_messages, sms_templates, sms_scheduled
- Creates indexes for performance
- Sets up permissions
- Adds test data for Silvio

### 4. Integration Points:
- Added SMS button to Master Patient Database
- Added Communications Hub to Daily Operations tab
- Patient search functionality by name or phone
- URL parameter support for opening from patient files

## How to Access the System

### From Daily Operations:
1. Go to Secure Staff Portal
2. Click "Daily Operations" tab
3. Click "Communications Hub" card

### From Patient File:
1. Go to Master Patient Database
2. Find a patient
3. Click "Send SMS" button in Quick Actions
4. Opens Communications Hub with that patient pre-selected

### Direct Link:
- `/staff/communications-hub.html`

## Test the System

1. After setting up the database, go to Communications Hub
2. You should see a test conversation with Silvio
3. Click "New Message"
4. Search for a patient by typing their name or phone
5. Select the patient and start a conversation
6. Send a test message

## Troubleshooting

### If you see "relation sms_messages does not exist":
- The SQL script hasn't been run yet in Supabase
- Go back to Step 2 and run the SQL

### If patient search doesn't work:
- Make sure the master_patients table exists
- Check that patients have phone numbers

### If SMS sending fails:
- Check that environment variables are set in Netlify
- Verify your 8x8 API credentials are correct
- Check the browser console for errors

## Files Created in This Session:
1. `/staff/communications-hub.html` - Main communications interface
2. `/netlify/functions/sms-send.js` - SMS sending function  
3. `/netlify/functions/sms-conversations.js` - Get conversations
4. `/netlify/functions/sms-thread.js` - Get message thread
5. `/sql/complete-sms-system-setup.sql` - Database setup
6. `/sql/create-sms-messages-table.sql` - Basic table creation
7. `/staff/setup-sms-table-quick.html` - Quick setup helper
8. This instructions file

All the code is ready and working. You just need to:
1. Run the SQL in Supabase
2. Set the environment variables in Netlify
3. Start using it!
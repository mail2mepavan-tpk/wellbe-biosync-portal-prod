# Test Check-in Flow Guide

## Overview
This guide explains how to test the patient check-in system and verify data flows correctly to the front desk dashboard.

## Important URLs

### Test Environment URLs
- **Patient Check-in**: `/test/patient-checkin-production-style.html`
- **Front Desk Dashboard**: `/test/front-desk-dashboard-test.html`
- **Verification Tool**: `/test/test-checkin-verification.html`
- **View Check-ins**: `/test/view-test-checkins.html`

### Test Database
- Using isolated test Supabase instance: `wxetegbitybszkdscdmi.supabase.co`
- Completely separate from production data
- Safe for testing without affecting real patient data

## Step-by-Step Testing Process

### 1. Open the Verification Tool
Navigate to: `/test/test-checkin-verification.html`

This tool will:
- Show database connection status
- List test patient phone numbers
- Display recent check-ins
- Provide quick links to all test pages

### 2. Perform a Test Check-in

1. **Open Patient Check-in** (in a new tab/window)
   - Go to `/test/patient-checkin-production-style.html`
   - Or click the blue "Open Patient Check-in (Test)" button in the verification tool

2. **Complete the Check-in Process**:
   - Click "Continue" on the welcome screen
   - Enter test phone: `555-0001` (or any test number from the list)
   - Select location (Birmingham, Berkley, or UWM)
   - Choose service(s)
   - Indicate if first visit (YES/NO)
   - Complete the process

3. **Confirmation**:
   - You should see a success message
   - The system saves to the test database

### 3. Verify in Front Desk Dashboard

1. **Open Front Desk Dashboard** (in another tab)
   - Go to `/test/front-desk-dashboard-test.html`
   - Or click the "Open Front Desk Dashboard (Test)" button

2. **Check for the Patient**:
   - Select the same location you used in check-in
   - Look for the patient name in the list
   - Verify all information displays correctly:
     - Name
     - Phone
     - Services
     - Check-in time
     - First visit status

### 4. Use the Verification Tool

Go back to the verification tool and:
1. Click "Refresh Check-ins"
2. You should see your test check-in in the table
3. Verify all fields were captured correctly

## Test Patient Phone Numbers

Use these pre-configured test patients:
- `555-0001` - John Testpatient
- `555-0002` - Jane Demouser
- `555-0003` - Mike Samplecase
- `555-0004` - Sarah Testcase
- `555-0005` - David Mockdata

## Data Fields Being Captured

The system captures and sends these fields:
- **Required**: patient_name, first_name, last_name, phone, location, check_in_date, check_in_time, services, primary_service, status, first_visit
- **Optional**: email, dob, secondary_service, payment_type, copay_amount, comment, patient_id (if existing patient)

## Troubleshooting

### Patient doesn't appear in dashboard:
1. Make sure both systems are using the same location
2. Refresh the dashboard page
3. Check the verification tool for the raw data

### Database connection errors:
1. Check internet connection
2. Verify you're using the test URLs (not production)
3. Check browser console for detailed errors

### Data missing or incorrect:
1. Use the verification tool to see raw database records
2. Check browser console during check-in for errors
3. Ensure all required fields are being filled

## Important Notes

- **Test Data Only**: This is a completely isolated test environment
- **No Production Impact**: Nothing you do here affects real patient data
- **Test Freely**: Feel free to create multiple test check-ins
- **Same Database**: Both check-in and dashboard use the same test database
- **Real-time Sync**: Data should appear immediately (within seconds)

## Next Steps

After confirming the test system works:
1. The same data structure is used in production
2. The only difference is the database connection
3. Production uses the main Supabase instance
4. All features tested here work identically in production
# Test Check-In System Instructions

## How to Test the Updated Check-In

### 1. Open the Test Check-In Page
Navigate to: `/test/patient-checkin-production-style.html`

### 2. Test Flow Steps

#### Step 1: Start Check-In
- Click "Start Check-in" on welcome screen
- Should show location selection

#### Step 2: Select Location
- Choose Birmingham, Berkley, or UWM
- Verify location displays at top as "TEST: [Location]"

#### Step 3: Enter Phone Number
- Enter test phone: 248-555-1234
- Verify format shows as (248) 555-1234 while typing
- Click "Look Up Patient"

#### Step 4: Patient Recognition
- NEW PATIENT: Should show "Welcome! Looks like you're new here"
- RETURNING: Should show patient name and "Welcome back!"
- Click appropriate button to continue

#### Step 5: First Visit Question
- Select YES or NO
- This is critical for accounting

#### Step 6: New Patient Registration (if new)
- Fill all fields with test data:
  - First Name: TEST
  - Last Name: PATIENT
  - Email: test@example.com
  - DOB: 01/01/1990
  - Address: 123 Test St
  - City: Birmingham
  - State: MI
  - Zip: 48009

#### Step 7: Primary Service Selection
- Select one service (e.g., "Massage")

#### Step 8: Secondary Service Selection
- Select additional service or "No Additional Service"

#### Step 9: Success Screen
- Should show "Check-in Complete!"
- Auto-returns to start after 5 seconds

### 3. Verify Data Saved Correctly

Check the console for these logs:
```
✅ Check-in saved to test database: [ID]
✅ Activity logged
```

### 4. Check Database Fields

Open `/test/view-test-checkins.html` to verify:

- ✅ patient_name is UPPERCASE
- ✅ phone is XXX-XXX-XXXX format
- ✅ time_in shows as "HH:MM AM/PM"
- ✅ first_visit is "YES" or "NO"
- ✅ sub_reason is "-" if no secondary service
- ✅ All new fields present:
  - is_new_patient (boolean)
  - waitTime (0)
  - acknowledgedBy (null)

### 5. Test Accounting Export Fields

The check-in record should include:
- master_patient_id (BW-XXXXX format)
- services array
- is_new_patient boolean
- All payment fields
- All provider fields

### 6. Common Test Scenarios

1. **New Patient Flow**
   - Phone not in system
   - Complete registration
   - Select services

2. **Returning Patient Flow**
   - Phone: 555-0001 (test patient)
   - Skip registration
   - Select services

3. **Multiple Services**
   - Select primary service
   - Add secondary service
   - Verify both saved

4. **Single Service Only**
   - Select primary service
   - Choose "No Additional Service"
   - Verify sub_reason is "-"

### 7. Success Criteria

✅ All fields save in correct format
✅ Phone numbers formatted properly
✅ Names in UPPERCASE
✅ Time in 12-hour format
✅ First visit as YES/NO string
✅ All accounting fields present
✅ No database errors

## Ready for Production?

If all tests pass:
1. Check-ins save successfully
2. Data formats are correct
3. All fields are present
4. No console errors

Then we're ready to deploy to production!
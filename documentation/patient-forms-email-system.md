# Patient Forms Email System Documentation

**Version**: 3.9.0  
**Created**: August 19, 2025  
**Status**: Production Ready

## Overview

The Patient Forms Email System allows staff to send intake forms to patients via email with pre-filled information. Patients receive a professional email with a link to complete their forms online.

## Features

### 1. Patient Search
- **Live Search**: Type patient name, email, or phone for instant results
- **Database Integration**: Searches both `master_patients` and `patient_forms` tables
- **Auto-complete**: Click on a patient to auto-fill their information
- **Smart Detection**:
  - Numbers → Phone search
  - @ symbol → Email search  
  - Text → Name search

### 2. Email System
- **Professional Template**: Be Well branded HTML emails
- **Form Prefilling**: Patient info automatically fills when they click the link
- **Fallback Mode**: If email fails, provides link to copy/paste
- **Uses Existing Credentials**: Same EMAIL_USER/EMAIL_PASS as Total Transformation

### 3. Supported Forms
1. Blood & Urine Lab Testing Consent
2. Chiropractic Client Initial Intake
3. Colon Therapy Consent
4. Massage Initial Intake
5. IV/Vitamin/Peptide Therapy Consent

## Technical Implementation

### Frontend Components

#### Staff Portal Page
**File**: `/staff/patient-intake-forms.html`
- Modal form for email sending
- Patient search functionality
- Form type selection

#### Prefill Script
**File**: `/forms/prefill-form-params.js`
- Automatically fills form fields from URL parameters
- Shows green notice when data is prefilled
- Works across all intake forms

### Backend Functions

#### Email Sender
**File**: `/netlify/functions/patient-intake-send-form-email.js`
- Sends HTML emails via Gmail SMTP
- Falls back gracefully if email not configured
- Includes form URL with prefilled parameters

#### Patient Search
**File**: `/netlify/functions/patient-search.js`
- Searches master_patients table
- Returns matching patients with all info
- Handles partial matches

### Database Schema

Uses existing tables:
- `master_patients` - Primary patient database
- `patient_forms` - Form submissions

No new tables required.

## Email Template Details

### Contact Information
- Phone: (248) 792-6570
- Email: info@bewelllifestylecenters.com

### Email Signature
```
We look forward to seeing you!

The Be Well Lifestyle Centers Staff
```

### URL Parameters
Forms accept these parameters:
- `first_name` - Patient's first name
- `last_name` - Patient's last name  
- `email` - Patient's email
- `phone` - Patient's phone number
- `dob` - Date of birth

## Usage Instructions

### For Staff

1. **Navigate to Patient Intake Forms**
   - Go to Secure Staff Portal
   - Click "Patient Intake Forms"

2. **Send Form via Email**
   - Click "Send via Email" on desired form
   - Start typing patient name/email/phone
   - Click patient when they appear
   - Verify information
   - Click "Send Email"

3. **If Email Fails**
   - System provides form link
   - Link is copied to clipboard
   - Manually send to patient

### For Patients

1. **Receive Email**
   - Professional HTML email from Be Well
   - Contains form name and instructions

2. **Click Form Link**
   - Opens form with pre-filled information
   - Green notice confirms data was loaded

3. **Complete Form**
   - Review pre-filled data
   - Complete remaining sections
   - Submit form

## Troubleshooting

### Email Not Sending

**Check Environment Variables**:
```bash
# In Netlify dashboard
EMAIL_USER = [gmail address]
EMAIL_PASS = [app password]
```

**Fallback Mode**:
- System provides form URL
- Staff can copy and send manually

### Patient Not Found

**Possible Causes**:
- Patient not in master database
- Typo in search query
- Using old phone/email

**Solution**:
- Try different search terms
- Check patient exists in system
- Manually enter information

### Form Not Prefilling

**Check URL Parameters**:
- Ensure parameters are in URL
- Check field IDs match
- Verify prefill script loaded

## Security Considerations

1. **No Token System**: Direct URL parameters (simpler, less secure)
2. **HTTPS Only**: All forms served over secure connection
3. **Input Validation**: All forms validate required fields
4. **No PHI in URLs**: Only basic contact info passed

## Future Enhancements

1. **Secure Tokens**: Add token-based prefilling
2. **SMS Option**: Send forms via text message
3. **Progress Tracking**: See which forms completed
4. **Bulk Sending**: Send to multiple patients
5. **Template Customization**: Per-location templates

## Files Modified in v3.9.0

1. `/staff/patient-intake-forms.html` - Added modal and search
2. `/netlify/functions/patient-intake-send-form-email.js` - Email sender
3. `/netlify/functions/patient-search.js` - Patient search API
4. `/forms/prefill-form-params.js` - Form prefilling script
5. All 5 intake forms - Added prefill script

## Recovery Information

If system crashes:
1. Email uses EMAIL_USER/EMAIL_PASS from Netlify
2. Search uses master_patients table
3. Forms in /forms/ directory
4. No database changes required
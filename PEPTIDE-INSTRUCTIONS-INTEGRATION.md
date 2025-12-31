# Peptide Instructions Integration Documentation

## Overview
This document describes the integration of peptide instructions with the master patient database and email system.

## Features Implemented

### 1. Save to Patient File
- **Button**: "Save to Patient File" with download icon
- **Functionality**: 
  - Generates a PDF of the peptide instructions
  - Saves to patient's file in `master_patient_uploads` table
  - Stores in `patient-files` storage bucket
  - Creates audit trail and patient note
  - Shows success/error confirmation

### 2. Email to Patient
- **Button**: "Email to Patient" with envelope icon
- **Functionality**:
  - Auto-populates email if patient ID is provided
  - Sends HTML email with PDF attachment
  - Saves copy to patient file
  - Logs in patient communications
  - Shows success/error confirmation

## File Structure

### Frontend Files
- `/protocols/peptide-client-instructions.html` - Main client instructions page with enhanced UI

### Backend Functions
- `/netlify/functions/save-peptide-instructions.js` - Saves PDF to patient file
- `/netlify/functions/save-peptide-instructions-html.js` - Saves HTML version
- `/netlify/functions/email-peptide-instructions.js` - Emails instructions with PDF attachment

## Usage Flow

1. **From Peptide Book**:
   - Staff clicks "Print Client Instructions" button
   - Opens peptide instructions page in new window

2. **On Instructions Page**:
   - Enter patient name (required)
   - Enter patient ID (optional for print only, required for save/email)
   - Fill in dosing information
   
3. **Actions Available**:
   - **Save to Patient File**: Requires patient ID, saves PDF to database
   - **Email to Patient**: Shows email input, sends with PDF attachment
   - **Print Only**: Direct print without saving
   - **Close**: Closes the window

## Database Integration

### Tables Used:
- `master_patient_uploads` - Stores file metadata
- `patient_communications` - Logs email communications
- `master_patient_notes` - Adds clinical notes
- `audit_log` - Tracks all actions

### Storage:
- Files stored in `patient-files` bucket
- Path format: `patients/{patientId}/documents/{filename}`
- Filename format: `{PatientName}_{peptide}_instructions_{date}.pdf`

## Email System

### Email Configuration:
- Uses existing Be Well email system (Gmail SMTP)
- From: info@bewelllifestylecenters.com
- Includes formatted HTML body with dosing summary
- Attaches PDF instructions

### Email Features:
- Patient lookup integration for auto-populating email
- Validation for email format
- Success/error notifications
- Copy saved to patient file

## Security & Permissions

- Files marked with `visibility: 'patient'` for patient portal access
- Audit trail for all actions
- Service role key used for backend operations
- CORS headers configured for cross-origin requests

## Error Handling

- Validation for required fields
- User-friendly error messages
- Fallback options (e.g., print anyway if save fails)
- Loading states during operations

## Future Enhancements

1. **Batch Operations**: Send to multiple patients
2. **Template Management**: Save custom dosing templates
3. **Portal Integration**: Direct link from patient portal
4. **Follow-up Scheduling**: Auto-schedule follow-up reminders
5. **Analytics**: Track instruction views/downloads

## Testing Checklist

- [ ] Test save to patient file with valid patient ID
- [ ] Test email sending with valid email address
- [ ] Test patient lookup integration
- [ ] Test error handling for invalid inputs
- [ ] Test print functionality
- [ ] Verify PDF generation quality
- [ ] Check audit trail creation
- [ ] Confirm patient notes added
- [ ] Test file storage and retrieval
- [ ] Verify email delivery

## Support

For issues or questions:
- Check browser console for errors
- Verify patient ID is valid
- Ensure email credentials are configured
- Contact technical support if needed
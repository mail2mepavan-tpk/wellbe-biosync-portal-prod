# TT Week 12 Gift Card Integration

**Date**: August 31, 2025
**Feature**: Automatic $50 gift card generation upon Total Transformation program completion

## Overview

When a patient completes Week 12 of the Total Transformation program and provides their signature (exit survey), the system automatically:
1. Generates a $50 gift card
2. Creates a QR code for the gift card
3. Emails the gift card to the patient
4. Notifies staff of the completion

## Integration Points

### 1. Week 12 Detection
- **File**: `netlify/functions/tt-weekly-followup-secure.js`
- **Trigger**: When `submittedWeek === 12` and `full_legal_name` is provided
- **Action**: Calls gift card generation function

### 2. Gift Card Generation
- **Function**: `netlify/functions/tt-generate-completion-reward.js`
- **Process**:
  - Creates $50 gift card using existing Supabase function
  - Generates QR code with Be Well purple branding
  - Links gift card to patient record
  - Updates patient status to 'completed'
  - Sends email to patient

### 3. Email Notification
- **Function**: `netlify/functions/tt-send-completion-reward-email.js`
- **Recipients**: 
  - Patient (primary)
  - Staff (CC)
- **Content**: Congratulations message, gift card details, QR code

### 4. Database Updates
- **Tables Modified**:
  - `patients`: Adds completion tracking fields
  - `patient_gift_cards`: Links gift cards to patients
  - `gift_cards`: Standard gift card record
  - `qr_codes`: Stores QR code data

## Staff Notifications

When Week 12 is completed:
- Email subject includes "PROGRAM COMPLETED!"
- Email body shows gift card details
- Green highlight box for easy visibility

## Testing

1. Complete a Week 12 follow-up with signature
2. Check for:
   - Gift card generation in database
   - Email sent to patient
   - Staff notification with gift card details
   - Patient status updated to 'completed'

## Manual Override

If automatic generation fails, staff can:
1. Use `/staff/qr-code-generator.html` to create gift card
2. Link to patient manually
3. Send gift card details to patient

## Security

- Gift cards are generated server-side only
- Service role key used for secure database operations
- One gift card per patient completion (duplicate check)
- All transactions logged in audit trail

## Configuration

No additional environment variables needed. Uses existing:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `EMAIL_USER` / `EMAIL_PASS` (for notifications)

## Future Enhancements

1. Customizable reward amounts
2. Different rewards for different programs
3. Referral bonuses
4. Milestone rewards (e.g., Week 6 completion)
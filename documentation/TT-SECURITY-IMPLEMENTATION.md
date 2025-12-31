# Total Transformation Security Implementation

## Overview
Implemented security enhancements for the Total Transformation system based on the architectural review, including HMAC validation, single-use tokens, and business rule enforcement.

## Files Created/Modified

### 1. Secure Intake Handler
**File**: `/netlify/functions/tt-intake-handler-secure.js`
- HMAC signature validation
- Rate limiting (10 requests/hour/IP)
- Business rule validators:
  - No melatonin allowed
  - mg-first dosing (not mL/cc)
  - In-office service notices required
  - Access Medical Labs suggestions only in Week 1
- Enhanced error handling and audit logging
- Validates signature from FormAssembly webhooks

### 2. Secure Weekly Follow-up Handler
**File**: `/netlify/functions/tt-weekly-followup-secure.js`
- HMAC signature validation
- Single-use token validation
- Token expiry checking (72 hours)
- Same business rule enforcement as intake
- Only generates new plan if patient requests changes
- Auto-advances week if no changes needed

### 3. Token Generation System
**File**: `/netlify/functions/tt-generate-followup-token.js`
- Generates secure 32-byte tokens
- 72-hour expiry by default
- Stores in database with patient/week association

**Database**: `/sql/tt-followup-tokens.sql`
- Token storage table with RLS
- Indexes for performance
- Cleanup function for expired tokens

### 4. Staff Dashboard Updates
**File**: `/staff/tt-reports.html`
- Added "Send Weekly Follow-up" button
- Shows modal with secure pre-filled FormAssembly link
- Includes email template for sending to patients
- Copy to clipboard functionality
- Token generation integration

### 5. Database View
**File**: `/sql/tt-reports-view.sql`
- Creates unified view for staff dashboard
- Combines data from multiple tables
- Includes patient info, plans, and notes

### 6. Removed Files
- Deleted `/tt-patient-portal.html` (patients don't access reports directly)

## Security Features Implemented

### 1. HMAC Validation
```javascript
function validateHMAC(payload, signature) {
  const secret = process.env.TT_WEBHOOK_SECRET || 'your-webhook-secret';
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(JSON.stringify(payload));
  const expectedSignature = hmac.digest('hex');
  return signature === expectedSignature;
}
```

### 2. Single-Use Tokens
- Generated when staff clicks "Send Weekly Follow-up"
- Validated on form submission
- Marked as used immediately
- Prevents replay attacks

### 3. Business Rule Enforcement
- No melatonin in any plan
- mg-first dosing format
- In-office service notices
- Lab suggestions only in Week 1

### 4. Rate Limiting
- IP-based rate limiting
- 10 requests per hour per IP
- Tracked in audit log

## Environment Variables Required

Add these to Netlify:
```
TT_WEBHOOK_SECRET=your-webhook-secret-here
ALLOWED_ORIGINS=https://bewelllifestylecenters.com
```

## FormAssembly Configuration

1. **Intake Form Webhook**:
   - URL: `https://bewelllifestylecenters.com/.netlify/functions/tt-intake-handler-secure`
   - Add HMAC signature header: `X-TT-Signature`
   - Use shared secret from `TT_WEBHOOK_SECRET`

2. **Weekly Follow-up Form**:
   - URL: `https://bewelllifestylecenters.com/.netlify/functions/tt-weekly-followup-secure`
   - Add HMAC signature header: `X-TT-Signature`
   - Pre-fill fields:
     - `tfa_tt_program_id`
     - `tfa_week_number`
     - `tfa_email`
     - `tfa_token`

## Database Setup

Run these SQL scripts in order:
1. `/sql/tt-database-schema.sql` (main schema)
2. `/sql/tt-followup-tokens.sql` (token table)
3. `/sql/tt-reports-view.sql` (staff dashboard view)

## Testing

1. **Test Token Generation**:
   ```bash
   curl -X POST https://bewelllifestylecenters.com/.netlify/functions/tt-generate-followup-token \
     -H "Content-Type: application/json" \
     -d '{"patient_id":"uuid","week_number":1,"program_id":"TT-2025-001"}'
   ```

2. **Test HMAC Validation**:
   - Use wrong signature → Should get 401
   - Use correct signature → Should process

3. **Test Business Rules**:
   - Submit form with "melatonin" → Should reject
   - Submit with "0.5mL (5mg)" → Should reject
   - Submit with "5mg (0.5mL)" → Should accept

## Next Steps

1. Configure HMAC secret in FormAssembly
2. Update webhook URLs to use secure endpoints
3. Test end-to-end flow with real forms
4. Monitor audit logs for issues
5. Consider adding email notifications for follow-ups
# BioSync Automatic Report Generation Setup Guide

## Overview
The BioSync form now automatically generates AI-powered reports when submitted. The reports are:
- Generated immediately upon form submission
- Only visible to staff (not patients)
- Stored in the database with versioning
- Include safety gates for medical contraindications

## Required Environment Variables

Add these to Netlify → Site Settings → Environment Variables → **Functions** section:

```
SUPABASE_URL=https://atkfcwdmmwayzyixlpum.supabase.co
SUPABASE_SERVICE_ROLE_KEY=[your service role key]
ANTHROPIC_API_KEY=[your Claude API key]
EMAIL_USER=info@bewelllifestylecenters.com
EMAIL_PASS=[Gmail app password]
OPS_EMAIL=operations@bewelllifestylecenters.com
```

## How It Works

1. **Patient submits form** → `biosync-intake-multistep-complete.html`
2. **Handler processes** → `netlify/functions/biosync-intake-handler.js`
   - Saves to Supabase
   - Calls Claude API
   - Generates report
   - Sends email
3. **Patient sees** → Thank you page only
4. **Staff sees** → Full report in `/staff/biosync-reports-v2.html`

## Testing Steps

1. **Verify Environment**
   - Open `/test-biosync-form-integration.html`
   - Click "Check Environment" button
   - Ensure all variables show ✅

2. **Submit Test Form**
   - Go to `/biosync-intake-multistep-complete.html`
   - Fill out and submit
   - Should redirect to thank you page

3. **Check Report Generation**
   - Go to `/staff/biosync-reports-v2.html`
   - Look for new submission
   - Report should be auto-generated

4. **Verify Email**
   - Check operations@bewelllifestylecenters.com
   - Should receive notification with report status

## Safety Features

The system automatically detects and flags:
- Cancer/oncology conditions → Requires clearance
- Pacemakers/defibrillators → Contraindicated for some services
- Pregnancy → Special considerations
- Cardiac conditions → May need medical clearance

## Troubleshooting

### Reports Not Generating
1. Check `ANTHROPIC_API_KEY` is set correctly
2. View Netlify function logs for errors
3. Ensure Claude API has credits

### Database Not Saving
1. Verify `SUPABASE_SERVICE_ROLE_KEY` is correct
2. Check Supabase dashboard for connection issues
3. Ensure `biosync_reports` table exists

### Emails Not Sending
1. Verify Gmail app password is correct
2. Check EMAIL_USER matches sending account
3. Look for email errors in function logs

## Files Modified

- `biosync-intake-handler.js` - Now includes Claude integration
- `biosync-intake-multistep-complete.html` - File upload feedback fixed
- `staff/biosync-reports-v2.html` - Collapsible practitioner notes
- `lib/safety-gates.js` - Medical contraindication detection
- `lib/aml-panels.json` - Access Medical Labs panel definitions

## Next Steps

1. Deploy to Netlify
2. Set environment variables
3. Test form submission
4. Monitor for first real submission
5. Create oncology clearance PDF template (if needed)

## Support

For issues, check:
- Netlify function logs
- Supabase logs
- Browser console on form page
- Email delivery status

Report generated: ${new Date().toISOString()}
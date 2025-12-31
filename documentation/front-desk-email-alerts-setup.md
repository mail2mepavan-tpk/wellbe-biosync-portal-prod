# Front Desk Email Alerts Configuration Guide

## Overview
This guide explains how to set up email notifications for front desk staff when patients submit forms online.

## Required Environment Variables

Add these to your Netlify Environment Variables:

### Email Service Configuration (Required)
```
EMAIL_USER=your-gmail-account@gmail.com
EMAIL_PASS=your-app-specific-password
```

### Front Desk Email Recipients
```
# All form submissions go to info@bewelllifestylecenters.com
# No need to set these unless you want location-specific emails in the future

# The system defaults to info@bewelllifestylecenters.com for all locations
# You don't need to set any of these environment variables
```

## How It Works

1. **Patient submits form** → System captures all their information
2. **Email sent to info@bewelllifestylecenters.com** → Instant notification
3. **Front desk receives alert** → With patient info and link to view full form
4. **Click link in email** → Opens form viewer in staff portal

## Email Alert Features

- **Instant notifications** when forms are submitted
- **Location-specific routing** based on patient preference
- **Rich HTML emails** with patient details
- **Direct link** to view complete form submission
- **Mobile-friendly** email design
- **Fallback recipients** if location not specified

## Implementation Steps

### 1. Update Netlify Function
Replace `patient-forms-handler.js` with `patient-forms-handler-with-alerts.js`:
```bash
mv netlify/functions/patient-forms-handler.js netlify/functions/patient-forms-handler-backup.js
mv netlify/functions/patient-forms-handler-with-alerts.js netlify/functions/patient-forms-handler.js
```

### 2. Set Environment Variables in Netlify
1. Go to Netlify Dashboard
2. Site Settings → Environment Variables
3. Add all required variables listed above

### 3. Test the System
1. Submit a test form
2. Check that email is received at appropriate location
3. Verify link opens form correctly

## Email Template Preview

The alert email includes:
- Patient name and contact info
- Form type submitted
- Preferred clinic location
- First visit status
- Submission timestamp
- Direct link to view full form

## Troubleshooting

### Emails not sending
- Check EMAIL_USER and EMAIL_PASS are set correctly
- Ensure Gmail "Less secure app access" or App Password is configured
- Check Netlify function logs for errors

### Wrong location receiving emails
- Verify patient selected correct preferred location
- Check environment variable names match exactly
- Ensure email addresses are comma-separated if multiple

### Form link not working
- Verify staff member is logged into portal
- Check form ID is being passed correctly
- Ensure patient_forms_view function is deployed

## Security Notes

- Email credentials are stored securely in Netlify environment
- Patient data is transmitted over HTTPS
- Form links require staff authentication to view
- No sensitive medical data in email body (only in secure portal)

## Future Enhancements

Potential improvements to consider:
- SMS text alerts for urgent forms
- Slack/Teams integration
- Custom alert rules by form type
- Digest emails for multiple submissions
- Auto-assignment to specific staff members
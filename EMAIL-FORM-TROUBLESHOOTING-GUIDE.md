# Email Form Troubleshooting Guide

## Quick Reference for Staff

### Common Issue: "Forms sent via email are not submitting"

## Root Cause
Email applications (Gmail, Outlook, Apple Mail, etc.) block the JavaScript code that our forms need to function properly. This is a security feature of email clients and cannot be bypassed.

## Solution for Patients

### If a patient reports they cannot submit a form:

1. **Ask them how they're accessing the form:**
   - "Are you trying to fill out the form inside your email app?"
   - "Did you click the button to open it in your web browser?"

2. **Guide them to open in a web browser:**
   - Tell them: "The form must be opened in a web browser like Chrome, Safari, Firefox, or Edge"
   - Have them click the "Open Form in Web Browser" button in the email
   - If the button doesn't work, have them copy and paste the link from the email

3. **Alternative options if they're still having trouble:**
   - Send them the direct link via text message (often easier to click)
   - Have them come to the office to complete it on our tablets
   - Fill it out with them over the phone

## What the Updated Email Looks Like

Patients now see:
```
⚠️ Important: Please click the button below to open the form in your web browser. 
Forms cannot be completed within email applications (Gmail, Outlook, etc.).

[Open Form in Web Browser] <- This button opens the form correctly

If the button doesn't work, copy and paste this link into your browser:
https://bewelllifestylecenters.com/forms/...
```

## Technical Details (for IT)

### What's Happening:
- Email clients disable JavaScript for security
- Our forms use JavaScript for:
  - Multi-step navigation
  - Field validation
  - Submitting data to our servers
- Without JavaScript, the forms cannot function

### What We've Done:
1. Updated email templates with clear warnings and instructions
2. Added "target='_blank'" to force links to open in browser
3. Added fallback link text for copy/paste
4. Created browser detection script (email-form-detection.js)

### Future Improvements Being Considered:
1. Simple HTML-only forms for email use
2. PDF forms as alternatives
3. SMS links instead of email for better mobile experience

## Sending Form Links to Patients

When using the Patient Intake Forms tool:
1. The system automatically includes the warning message
2. Always remind patients verbally: "You'll need to open this in your web browser, not in your email"
3. Consider sending a follow-up text with the link for mobile users

## Tracking Form Issues

If a patient continues to have issues:
1. Note their device type (iPhone, Android, Windows, Mac)
2. Note their email client (Gmail app, Outlook, Apple Mail, etc.)
3. Check if they have JavaScript disabled in their browser
4. Report persistent issues to IT with these details

## Quick Fixes to Try

1. **Clear browser cache**: Have them clear cookies/cache and try again
2. **Try different browser**: Chrome usually works best
3. **Disable ad blockers**: Sometimes these interfere with form submission
4. **Check date/time**: Incorrect device date/time can cause submission errors

## Contact IT If:
- Multiple patients report the same issue
- Forms aren't loading at all (blank page)
- Submission confirmations aren't showing
- You see error messages on the form pages

Remember: The key message to patients is **"Open the form in your web browser, not in your email app"**
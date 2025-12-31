# Email Configuration Guide for Be Well LifeStyle Centers

This guide will help you set up email sending from noreply@bewelllifestylecenters.com

## Overview

The email system is already built and ready - it just needs SMTP configuration to actually send emails. Currently, emails are being stored in the Supabase database but not sent.

## Option 1: Google Workspace (Recommended)

### Prerequisites
- Google Workspace account for bewelllifestylecenters.com domain
- Admin access to Google Workspace

### Steps:

1. **Enable 2-Step Verification** (if not already enabled)
   - Go to https://myaccount.google.com/security
   - Click on "2-Step Verification"
   - Follow the setup process

2. **Generate App Password**
   - Go to https://myaccount.google.com/apppasswords
   - Select "Mail" and "Other (Custom name)"
   - Enter "Be Well Website" as the name
   - Copy the generated 16-character password

3. **Add to Netlify Environment Variables**
   - Go to Netlify Dashboard → Site Settings → Environment Variables
   - Add these variables:
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=noreply@bewelllifestylecenters.com
   SMTP_PASS=[Your 16-character app password]
   SMTP_FROM="Be Well LifeStyle Centers" <noreply@bewelllifestylecenters.com>
   ```

## Option 2: Microsoft 365

### Prerequisites
- Microsoft 365 account for bewelllifestylecenters.com domain
- Admin access to Microsoft 365

### Steps:

1. **Enable SMTP Authentication**
   - Go to Microsoft 365 admin center
   - Navigate to Settings → Org settings → Security & privacy
   - Enable "Authenticated SMTP"

2. **Add to Netlify Environment Variables**
   ```
   SMTP_HOST=smtp.office365.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=noreply@bewelllifestylecenters.com
   SMTP_PASS=[Your password]
   SMTP_FROM="Be Well LifeStyle Centers" <noreply@bewelllifestylecenters.com>
   ```

## Option 3: SendGrid (Professional Email Service)

### Steps:

1. **Create SendGrid Account**
   - Go to https://sendgrid.com
   - Sign up for a free account (100 emails/day free)
   
2. **Verify Your Domain**
   - In SendGrid Dashboard → Settings → Sender Authentication
   - Add bewelllifestylecenters.com
   - Add the DNS records they provide to your domain

3. **Create API Key**
   - Settings → API Keys → Create API Key
   - Name it "Be Well Website"
   - Select "Full Access"
   - Copy the API key

4. **Add to Netlify Environment Variables**
   ```
   SENDGRID_API_KEY=[Your API key]
   SMTP_FROM="Be Well LifeStyle Centers" <noreply@bewelllifestylecenters.com>
   ```

## Option 4: Other SMTP Provider

If you use a different email provider (GoDaddy, Bluehost, etc.), you'll need:

1. **SMTP Settings from your provider:**
   - SMTP Host (e.g., mail.yourdomain.com)
   - SMTP Port (usually 587 or 465)
   - Username and Password
   - Security setting (TLS/SSL)

2. **Add to Netlify Environment Variables**
   ```
   SMTP_HOST=[Your SMTP host]
   SMTP_PORT=[Your SMTP port]
   SMTP_SECURE=[true for port 465, false for 587]
   SMTP_USER=[Your username]
   SMTP_PASS=[Your password]
   SMTP_FROM="Be Well LifeStyle Centers" <noreply@bewelllifestylecenters.com>
   ```

## Activating Email Sending

Once you've added the environment variables:

1. **Update the Email Function**
   
   The system needs to know which email service you're using. Open the test page:
   ```
   https://bewelllifestylecenters.com/test-email-system.html
   ```

2. **Test Email Sending**
   - Click "Send Test Email"
   - Check if the email arrives
   - If not, check Netlify function logs

3. **Monitor Email Queue**
   - The test page shows pending emails
   - Once SMTP is configured, these will be sent automatically

## Troubleshooting

### Emails not sending?
1. Check Netlify function logs for errors
2. Verify environment variables are set correctly
3. Check spam folder
4. Ensure domain DNS records are correct

### Common Issues:
- **Authentication failed**: Double-check username/password
- **Connection timeout**: Check firewall/port settings
- **Invalid sender**: Verify domain ownership

## Next Steps

After email is working:

1. Test the full flow:
   - Submit a BioSync form
   - Check that confirmation email is sent
   - Verify the gift card link works

2. Monitor the email queue:
   - Use `/test-email-system.html` to check queue
   - Ensure emails are being sent promptly

3. Consider email templates:
   - The confirmation email is already designed
   - You can customize the template in `/netlify/functions/biosync-send-confirmation-email.js`

## Support

If you need help with any specific email provider, let me know which one you're using and I can provide more detailed instructions.
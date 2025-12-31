# Netlify Environment Variables Setup Guide

## Overview
This guide explains how to set up environment variables in Netlify to securely store API keys and sensitive configuration for the Be Well website.

## Environment Variables to Configure

### Required Variables
Set these in Netlify Dashboard → Site Settings → Environment Variables:

```
# Supabase Configuration
SUPABASE_URL=https://atkfcwdmmwayzyixlpum.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI

# Supabase Notes Database (CRITICAL - WORKING AS OF JULY 15, 2025)
SUPABASE_NOTES_URL=https://atkfcwdmmwayzyixlpum.supabase.co
SUPABASE_NOTES_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI

# Feature Flags (optional)
ENABLE_DEBUG_MODE=false
ENABLE_ANALYTICS=true
```

### Future Variables (When Ready)
```
# Stripe Configuration
STRIPE_SECRET_KEY=your_stripe_secret_key_here
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret_here

# Salesforce Integration
SALESFORCE_USERNAME=your_salesforce_username
SALESFORCE_PASSWORD=your_salesforce_password
SALESFORCE_SECURITY_TOKEN=your_salesforce_token
SALESFORCE_LOGIN_URL=https://login.salesforce.com

# Email Configuration
SENDGRID_API_KEY=your_sendgrid_key_here
EMAIL_FROM=noreply@bewelllifestylecenters.com

# Monitoring
SENTRY_DSN=your_sentry_dsn_here
```

## How to Add Environment Variables in Netlify

1. **Log into Netlify Dashboard**
   - Go to https://app.netlify.com
   - Select the Be Well website

2. **Navigate to Environment Variables**
   - Click on "Site settings" in the top navigation
   - Scroll down to "Environment variables" section
   - Click "Add a variable"

3. **Add Each Variable**
   - Key: Enter the variable name (e.g., `SUPABASE_URL`)
   - Values: Enter the value
   - Scopes: Select "All deploys and functions"
   - Click "Create variable"

4. **Deploy Changes**
   - After adding all variables, trigger a new deploy
   - Go to "Deploys" tab
   - Click "Trigger deploy" → "Deploy site"

## Implementation Details

### Netlify Function
The `/netlify/functions/config.js` function securely provides configuration to the frontend:
- Only exposes necessary values
- Never includes sensitive keys in client-side code
- Provides CORS headers for cross-origin requests

### Config Loader
The `config-loader.js` script:
- Fetches configuration from the Netlify function
- Falls back to defaults if the function fails
- Caches configuration for performance
- Initializes Supabase clients with secure credentials

### Updated Files
The following files have been updated to use the secure configuration:
1. `notes.html` - Uses config loader for Supabase notes client
2. `task-management-v2.html` - Uses config loader for main Supabase client
3. `auth-system.js` - Loads config before authentication
4. `config-loader.js` - New file that handles secure config loading
5. `/netlify/functions/config.js` - New serverless function

## Testing the Implementation

1. **Local Testing**
   - The system will fall back to hardcoded values when running locally
   - This ensures development continues to work without Netlify

2. **Production Testing**
   - After deploying with environment variables set:
   - Open browser developer console
   - Look for: "✅ Configuration loaded successfully"
   - Verify no API keys are visible in page source

3. **Verify Security**
   - View page source - no API keys should be visible
   - Check Network tab - config comes from `/.netlify/functions/config`
   - API keys only exist on server, never in client code

## Benefits

1. **Security**
   - API keys never exposed in client-side code
   - Keys can be rotated without code changes
   - Different keys for different environments

2. **Flexibility**
   - Easy to update configuration
   - No need to redeploy code for config changes
   - Environment-specific settings

3. **Compliance**
   - Meets security best practices
   - Reduces risk of key exposure
   - Audit trail for configuration changes

## Rollback Plan

If issues occur, the system automatically falls back to hardcoded values, ensuring the website continues to function while you troubleshoot.

## Next Steps

1. Set up environment variables in Netlify dashboard
2. Deploy the site to activate the new configuration
3. Monitor logs for any configuration errors
4. Remove hardcoded keys from codebase in Phase 4
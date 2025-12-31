# Environment Variables Needed for BioSync

Add these to Netlify Dashboard → Site Settings → Environment Variables:

## Required Variables:

### 1. ANTHROPIC_API_KEY
- Get from: https://console.anthropic.com/api-keys
- Create new API key if needed
- Copy the full key starting with "sk-ant-api..."

### 2. SUPABASE_URL
- Get from: Supabase Dashboard → Settings → API
- Example: https://atkfcwdmmwayzyixlpum.supabase.co

### 3. SUPABASE_SERVICE_ROLE_KEY
- Get from: Supabase Dashboard → Settings → API → Service Role (secret)
- This is the longer key with more permissions
- Keep this secret!

## How to Add in Netlify:

1. Go to: https://app.netlify.com
2. Select your site
3. Navigate to: Site Settings → Environment Variables
4. Click "Add a variable"
5. Add each variable with its key and value
6. Save changes
7. Trigger a redeploy for changes to take effect

## Verify It's Working:

After deployment, test at:
- `/test-api-configuration.html`
- Click "Run Environment Test"
- All items should show ✅ green checkmarks

## Security Note:
Never commit these keys to your repository. Always use environment variables.
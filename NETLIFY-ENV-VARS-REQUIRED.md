# Netlify Environment Variables Required

## For Cafe System to Work

These environment variables must be set in Netlify Dashboard under Site Settings → Environment Variables:

### 🔑 Primary Supabase Keys (REQUIRED)

```
SUPABASE_URL=https://atkfcwdmmwayzyixlpum.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI
SUPABASE_SERVICE_KEY=[YOU NEED TO GET THIS FROM SUPABASE]
```

### 🔐 Where to Find the Service Key:
1. Go to your Supabase project: https://app.supabase.com/project/atkfcwdmmwayzyixlpum
2. Click on Settings (gear icon) → API
3. Under "Project API keys", find "service_role" (secret)
4. Copy the entire key (starts with eyJ...)
5. This key has elevated privileges - keep it secret!

### 📝 Alternative Key Names (some functions check both):
```
SUPABASE_SERVICE_ROLE_KEY=[same as SUPABASE_SERVICE_KEY]
```

## Additional Keys Already in Use (for reference)

### 🔵 Notes Database (separate Supabase instance)
```
SUPABASE_NOTES_URL=https://ecobmlezbqjbmsmhjwgi.supabase.co
SUPABASE_NOTES_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVjb2JtbGV6YnFqYm1zbWhqd2dpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjE2MDg5NjUsImV4cCI6MjAzNzE4NDk2NX0.fqFYqwRH2oB2N4_GfBVX1lCFEXTDLUBYy8tJfFMYiuM
```

### 💳 Stripe Keys (for payment processing)
```
STRIPE_PUBLIC_KEY=[your stripe public key]
STRIPE_SECRET_KEY=[your stripe secret key]
```

### 📧 Email Configuration (for notifications)
```
EMAIL_USER=[gmail address]
EMAIL_PASS=[app-specific password]
```

### 🤖 AI Services
```
OPENAI_API_KEY=[if using OpenAI]
ANTHROPIC_API_KEY=[if using Claude]
```

## 🚨 CRITICAL for Cafe System

The cafe system specifically needs these THREE variables to work:

1. **SUPABASE_URL** - Already provided above
2. **SUPABASE_ANON_KEY** - Already provided above  
3. **SUPABASE_SERVICE_KEY** - You MUST get this from Supabase dashboard

Without the SERVICE_KEY, the following will NOT work:
- Creating orders (cafe-pos-order-create)
- Updating order status (cafe-pos-order-status)
- Processing payments (cafe-pos-pay)
- Importing catalog (cafe-import-square)
- Toggling availability (cafe-toggle-availability)

## 📋 How to Set in Netlify:

1. Log into Netlify: https://app.netlify.com
2. Select your site: bewelllifestylecenters
3. Go to Site Settings → Environment Variables
4. Click "Add a variable"
5. Add each key/value pair
6. Deploy or clear cache and deploy

## 🔄 After Setting Variables:

1. Trigger a new deploy (can just push an empty commit)
2. Or go to Deploys → Trigger Deploy → Clear cache and deploy
3. Test the cafe system at `/staff/cafe-pos.html`

## 💡 Testing the Variables:

Create a test by going to:
- https://bewelllifestylecenters.com/.netlify/functions/cafe-catalog?location=UWM

If you get an error about authentication, the service key is likely missing or incorrect.
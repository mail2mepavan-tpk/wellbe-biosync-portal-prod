# Google Analytics 4 (GA4) Implementation Guide for Be Well Website

## 🚀 Quick Setup Instructions

### Step 1: Create GA4 Property
1. Go to [Google Analytics](https://analytics.google.com)
2. Click "Admin" (gear icon)
3. Click "Create Property"
4. Enter property name: "Be Well LifeStyle Centers"
5. Select your timezone and currency
6. Choose business details
7. Click "Create"

### Step 2: Get Your Measurement ID
1. In your new property, go to "Data Streams"
2. Click "Add stream" → "Web"
3. Enter your website URL: https://bewelllifestylecenters.com
4. Stream name: "Be Well Main Site"
5. Click "Create stream"
6. **Copy your Measurement ID** (looks like: G-XXXXXXXXXX)

### Step 3: Update the Code
Replace `G-XXXXXXXXXX` in these files with your actual Measurement ID:
- `/js/google-analytics.js` (line 16)
- Any HTML files where you add the gtag script

### Step 4: Add GA4 to Your Pages

Add this code to the `<head>` section of your HTML files:

```html
<!-- Google Analytics 4 -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXXXXX');
</script>
<script src="/js/google-analytics.js" defer></script>
```

### Step 5: Update Content Security Policy

Add these domains to your Netlify headers (`netlify.toml`):

```toml
Content-Security-Policy = "... script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com; connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://stats.g.doubleclick.net; img-src 'self' data: https://www.google-analytics.com https://www.googletagmanager.com ..."
```

## 📊 What Gets Tracked Automatically

Once implemented, GA4 will automatically track:

### Basic Metrics:
- Page views
- Sessions
- Users (new vs returning)
- Traffic sources
- Device types
- Geographic data

### Enhanced Tracking (already configured):
- **Form Submissions** - All patient intake forms
- **Phone Clicks** - When users click phone numbers
- **Email Clicks** - When users click email addresses
- **Scroll Depth** - How far users scroll (25%, 50%, 75%, 100%)
- **Time on Page** - How long users stay
- **Outbound Links** - When users click external links

### E-commerce Tracking:
- Gift card purchases
- Membership purchases
- Service views

### Custom Events:
- Appointment bookings
- BioSync interactions
- Total Transformation program engagement
- Dr. Bio chat usage
- Charlie assistant interactions

## 🎯 Conversion Tracking Setup

### Important Conversions to Configure:

1. **Form Submissions** (Main Goal)
   - Event name: `form_submit`
   - Parameters: form_name, form_type

2. **Appointment Bookings**
   - Event name: `appointment_booked`
   - Parameters: service_type, location, value

3. **Phone Calls**
   - Event name: `phone_click`
   - Parameters: phone_number, click_location

4. **Purchases**
   - Event name: `purchase`
   - Parameters: transaction_id, value, items

### How to Set Up Conversions:
1. In GA4, go to Admin → Events
2. Find your event (e.g., `form_submit`)
3. Toggle "Mark as conversion"

## 📈 Recommended Reports to Set Up

1. **Patient Journey Report**
   - Path: Explore → Path exploration
   - Track: Page views → Form submission → Thank you page

2. **Service Interest Report**
   - Custom dimension for service_type
   - Track which services get most views/bookings

3. **Location Performance**
   - Compare metrics by location (Birmingham, Berkley, UWM)

4. **Form Completion Rate**
   - Funnel: Form page view → Form start → Form submit

## 🔧 Testing Your Implementation

1. **Real-time Report**
   - Visit your site
   - Check GA4 Real-time report
   - Should see your visit immediately

2. **Debug Mode**
   - Install [Google Analytics Debugger](https://chrome.google.com/webstore/detail/google-analytics-debugger/jnkmfdileelhofjcijamephohjechhna)
   - Open browser console
   - Look for GA4 events firing

3. **Test Events**
   - Fill out a form (use test data)
   - Click phone numbers
   - Scroll to bottom of page
   - Check Events report in 24 hours

## 🚨 Important Notes

1. **Data Processing**: GA4 can take 24-48 hours to show full data
2. **User Privacy**: GA4 respects user privacy settings and cookie consent
3. **HIPAA**: Don't send any patient health information to GA4
4. **Testing**: Always test in a separate browser or incognito mode

## 📋 Implementation Checklist

- [ ] Create GA4 property
- [ ] Get Measurement ID
- [ ] Update google-analytics.js with your ID
- [ ] Add gtag script to all HTML pages
- [ ] Update Content Security Policy
- [ ] Test in real-time report
- [ ] Set up conversions
- [ ] Configure custom reports
- [ ] Train staff on GA4 dashboard

## 🆘 Troubleshooting

### Not Seeing Data?
1. Check if Measurement ID is correct
2. Verify script is loading (check Network tab)
3. Check for JavaScript errors in console
4. Ensure CSP allows Google Analytics

### Events Not Firing?
1. Check browser console for errors
2. Verify event names match exactly
3. Use GA4 DebugView for testing

### Need Help?
- [GA4 Help Center](https://support.google.com/analytics)
- [GA4 Community](https://support.google.com/analytics/community)
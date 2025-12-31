# Waitlist System Implementation Guide

## Overview
Complete waitlist system for Be Well LifeStyle Centers that allows patients to join a waitlist when no convenient appointment times are available. The system includes automated matching and notification features.

## System Components

### 1. Database Schema (`/database/waitlist-schema.sql`)
- **appointment_waitlist**: Main waitlist entries with patient info and preferences
- **waitlist_preferences**: Multiple date/time preferences per patient
- **waitlist_notifications**: Notification tracking and audit trail
- **check_waitlist_match()**: Function to match available slots with preferences

### 2. Customer-Facing Components

#### Waitlist Form (`/customer/waitlist-form.html`)
- Beautiful gradient design matching Be Well branding
- Captures multiple date/time preferences
- Supports various preference types:
  - Specific dates or date ranges
  - Time preferences (morning, afternoon, evening, specific times)
  - Day of week preferences
  - Staff preferences
- Pre-fills from booking flow parameters

#### Integration Script (`/js/booking-waitlist-integration.js`)
- Seamlessly integrates into booking flow
- Shows waitlist option when:
  - No appointments available
  - Limited appointments that don't match schedule
  - User wants different times than shown
- Handles booking system events
- Auto-redirects with pre-filled data

### 3. Staff Management

#### Waitlist Manager (`/staff/waitlist-manager.html`)
- Complete dashboard for managing waitlist entries
- Real-time statistics (active, today's additions, fulfilled, notifications)
- Filtering by location, service, status
- Search functionality
- Manual entry creation
- One-click notifications
- Mark as fulfilled tracking

### 4. Backend Functions

#### Availability Checker (`/netlify/functions/waitlist-check-availability.js`)
- Checks new openings against waitlist preferences
- Scoring algorithm prioritizes best matches
- Considers date, time, location, staff preferences
- Returns top 5 matches for notification

#### Notification Sender (`/netlify/functions/waitlist-send-notifications.js`)
- Processes pending notifications
- Sends branded HTML emails via SendGrid
- Includes booking links with pre-filled data
- Tracks notification status
- Updates waitlist entry stats

## Implementation Steps

### Step 1: Database Setup
```sql
-- Run the schema file in your Supabase SQL editor
-- This creates all tables, indexes, and RLS policies
```

### Step 2: Environment Variables
Add to your Netlify environment:
```
SENDGRID_API_KEY=your_sendgrid_key
SENDGRID_FROM_EMAIL=noreply@bewelllifestylecenters.com
SITE_URL=https://bewelllifestylecenters.com
```

### Step 3: Deploy Backend Functions
```bash
# These will auto-deploy with your Netlify site
netlify/functions/waitlist-check-availability.js
netlify/functions/waitlist-send-notifications.js
```

### Step 4: Add to Navigation
Add waitlist manager to staff portal:
```html
<a href="/staff/waitlist-manager.html">
    <i class="fas fa-clipboard-list"></i> Waitlist Manager
</a>
```

### Step 5: Update Booking Flow
Include the integration script in booking pages:
```html
<script src="/js/booking-waitlist-integration.js"></script>
```

## Usage Flow

### For Patients:
1. Search for appointment → No convenient times available
2. Offered waitlist option with benefits displayed
3. Fill out preferences (multiple allowed)
4. Receive confirmation with waitlist ID
5. Get email when matching slot opens
6. Click link to book with pre-filled data

### For Staff:
1. Access Waitlist Manager from staff portal
2. View active waitlist entries by location
3. When appointment opens, system auto-checks for matches
4. Review suggested matches and send notifications
5. Track fulfillment rates and optimize scheduling

## Key Features

### Smart Matching Algorithm
- 100 points: Perfect date and time match
- 80 points: Date range match with time preference
- 60 points: Any date with time preference
- Bonus points for priority patients
- Considers day of week preferences

### Multiple Preference Support
- Patients can add unlimited preferences
- Each preference can be different type
- Prioritized by order and scoring

### Automated Notifications
- Beautiful HTML emails with branding
- One-click booking with pre-filled data
- Tracks open rates and conversions
- Automatic retry on failures

### Privacy & Security
- RLS policies protect patient data
- Staff can only view/manage waitlist
- Automatic expiration after 90 days
- Unsubscribe links in emails

## Testing

### Test Customer Flow:
1. Go to `/booking-with-waitlist.html`
2. Select service and search for unavailable time
3. Join waitlist and verify in database

### Test Staff Flow:
1. Go to `/staff/waitlist-manager.html`
2. View entries, send test notification
3. Check email delivery

### Test Automation:
```bash
# Call the check availability function
curl -X POST https://yoursite.netlify.app/.netlify/functions/waitlist-check-availability \
  -H "Content-Type: application/json" \
  -d '{"date":"2025-11-15","time":"10:00","service_id":"massage","location":"Birmingham"}'
```

## Customization

### Styling
- Colors defined in CSS variables
- Gradient backgrounds use Be Well brand colors
- Mobile-responsive design throughout

### Business Rules
- Expiration: Default 90 days (configurable)
- Notification limit: 5 per opening (configurable)
- Priority scoring: Adjust in check_waitlist_match()

### Email Templates
- Edit HTML in waitlist-send-notifications.js
- Maintain branding consistency
- Include clear CTAs

## Monitoring

### Key Metrics:
- Active waitlist size by location/service
- Fulfillment rate (fulfilled/total)
- Notification effectiveness (opened/sent)
- Time to fulfillment distribution

### Database Views:
- active_waitlist_view: Current entries with preferences
- Use for reporting and analytics

## Troubleshooting

### Common Issues:

1. **Notifications not sending**
   - Check SendGrid API key
   - Verify email configuration
   - Check function logs in Netlify

2. **Preferences not saving**
   - Ensure RLS policies are enabled
   - Check Supabase connection
   - Verify form validation

3. **No matches found**
   - Check preference data format
   - Verify scoring algorithm
   - Test with broader criteria

## Future Enhancements

1. **SMS Notifications**: Add Twilio integration
2. **Preference Learning**: ML to suggest optimal times
3. **Capacity Planning**: Use waitlist data for scheduling
4. **Mobile App**: Native app notifications
5. **Analytics Dashboard**: Detailed waitlist insights

## Support

For issues or questions:
- Check browser console for errors
- Review Netlify function logs
- Verify database permissions
- Test with sample data first

---

The waitlist system is now fully implemented and ready for production use. It seamlessly integrates with your booking flow and provides a superior patient experience when preferred appointments aren't available.
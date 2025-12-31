# Weekly Specials Popup Implementation

## Overview
Implemented a floating "This Week's Specials" button with email capture modal that:
- Shows a non-intrusive floating button on all pages
- Opens a modal to capture email addresses
- Sends welcome email and internal notification
- Redirects to /specials page showing current IV and Shot of the Week

## Files Created/Modified

### 1. Database Schema
**File**: `/sql/create-specials-system.sql`
- Created view `vw_current_specials` to show active specials
- Created table `marketing_leads` for email captures
- Added RLS policies for security

### 2. Specials Display Page
**File**: `/specials.html`
- Displays current IV of the Week and Shot of the Week
- Fetches from `vw_current_specials` view
- Shows success banner when user arrives from signup
- Responsive card layout with booking CTAs

### 3. Main Site Integration
**File**: `/index.html` (modified)
- Added floating button (bottom-right corner)
- Added modal with email capture form
- Includes frequency capping (once per week per device)
- ESC key and overlay click to close
- Email validation before submission

### 4. Netlify Function
**File**: `/netlify/functions/specials_signup.js`
- Handles email submission
- Saves to `marketing_leads` table via Supabase
- Sends welcome email to subscriber
- Sends notification to info@bewelllifestylecenters.com
- Uses SendGrid for email delivery

## Environment Variables Required

Add these to Netlify Dashboard:
- `SUPABASE_URL` (already set)
- `SUPABASE_SERVICE_KEY` (service role key needed)
- `EMAIL_API_KEY` or `SENDGRID_API_KEY`
- `FROM_EMAIL` (optional, defaults to no-reply@bewelllifestylecenters.com)

## Deployment Steps

1. **Run SQL in Supabase**:
   ```sql
   -- Execute /sql/create-specials-system.sql
   ```

2. **Add Environment Variables** in Netlify Dashboard

3. **Deploy to Netlify**:
   ```bash
   git add -A
   git commit -m "Add weekly specials popup with email capture"
   git push origin main
   ```

## Features

### User Experience
- Floating button always visible (bottom-right)
- Modal opens on click with smooth animation
- Email validation with clear error messages
- Immediate redirect to specials page on success
- Weekly frequency cap using localStorage

### Business Features
- Captures leads in Supabase
- Automated welcome email with specials link
- Internal notification for each signup
- UTM tracking in email links
- Responsive design for all devices

### Technical Features
- Accessible (ARIA labels, keyboard navigation)
- No dependencies beyond existing infrastructure
- Uses existing Supabase and SendGrid setup
- Graceful fallbacks if email service unavailable

## Testing Checklist

- [ ] Floating button appears on all pages
- [ ] Modal opens/closes properly
- [ ] ESC key closes modal
- [ ] Clicking overlay closes modal
- [ ] Email validation works
- [ ] Form submission saves to database
- [ ] Welcome email received
- [ ] Internal notification received
- [ ] Redirect to /specials works
- [ ] Success banner shows on /specials
- [ ] Specials page displays current IV and Shot
- [ ] Frequency cap prevents repeated popups

## Rollback Instructions

If needed, the implementation can be completely removed by:

1. Restore from backup:
   ```bash
   git checkout pre-main-page-changes-v3.8.0-20250815
   ```

2. Or manually remove:
   - Remove the floating button and modal HTML from index.html
   - Delete /specials.html
   - Delete /netlify/functions/specials_signup.js
   - Remove the database objects via SQL

## Notes

- The view uses `event_type = 'special'` (not `category`) based on actual table structure
- Email service will gracefully fail if not configured
- Frequency capping is per-device using localStorage
- The implementation is fully self-contained and doesn't affect existing functionality
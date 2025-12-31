# Unified Dashboard Implementation Guide

## Overview
The unified dashboard consolidates multiple operational dashboards into a single view for Be Well LifeStyle Centers staff.

## Current Issues Found

1. **Missing `balance_due` column in appointments table**
   - The master patient database tries to query `appointments.balance_due` but the column doesn't exist
   - This causes errors when loading billing summaries

2. **Missing `activity_logs` table**
   - The Activity Dashboard (recent-client-activity.html) needs this table
   - No automatic logging of patient activities

3. **Missing Front Desk Dashboard in /staff directory**
   - The unified dashboard references `/staff/front-desk-dashboard.html` but it doesn't exist
   - Created a new implementation

4. **Database Tables Status**
   - ✅ master_patients - exists
   - ✅ patient_check_ins - exists 
   - ✅ billing_inquiries - exists
   - ✅ warm_leads - exists
   - ❌ activity_logs - needs creation
   - ⚠️ appointments - exists but missing balance_due column

## Implementation Steps

### Step 1: Run Database Fixes

1. Open Supabase SQL Editor
2. Run the SQL script in `fix-unified-dashboard-tables.sql`
3. This will:
   - Add `balance_due` column to appointments table
   - Create `activity_logs` table
   - Set up automatic activity logging
   - Create necessary indexes and permissions

### Step 2: Deploy Missing Dashboard Files

1. **Front Desk Dashboard** (`/staff/front-desk-dashboard.html`)
   - Already created in the implementation
   - Shows today's patient check-ins
   - Real-time stats (waiting, in service, completed)
   - Auto-refreshes every 30 seconds

### Step 3: Test the Implementation

1. Open `/debug-unified-dashboard.html` to run diagnostics
2. Check all tables are properly set up
3. Test each dashboard component
4. Verify no console errors

### Step 4: Access the Unified Dashboard

- Main URL: `/staff/unified-dashboard.html`
- Individual dashboards:
  - Front Desk: `/staff/front-desk-dashboard.html`
  - Activity: `/staff/recent-client-activity.html`
  - Calendar: `/staff/patient-calendar.html`
  - Billing: `/staff/billing-inquiries.html`
  - Potential Clients: `/staff/potential-new-clients.html`
  - Marketing: `/staff/marketing-rd/index.html`

## Dashboard Components

### 1. Front Desk Dashboard
- Shows real-time patient check-ins
- Status tracking (waiting, in service, completed)
- Patient information and service details
- Auto-refreshes for live updates

### 2. Activity Dashboard
- Logs all patient activities
- Form submissions, check-ins, updates
- Filterable by date and action type
- Search functionality

### 3. Patient Calendar
- Weekly/monthly appointment views
- Provider schedules
- Appointment management
- Payment status tracking

### 4. Billing Inquiries
- Track billing questions and issues
- Assignment system
- File attachments
- Export functionality

### 5. Potential Clients
- Warm leads management
- Contact tracking
- Follow-up scheduling
- Conversion metrics

### 6. Marketing Dashboard
- Campaign management
- Email marketing tools
- Analytics and reporting
- Content management

## Troubleshooting

### Console Errors

1. **"column appointments.balance_due does not exist"**
   - Run the SQL fix script
   - Refresh the page

2. **"relation activity_logs does not exist"**
   - Run the SQL fix script
   - Check Supabase connection

3. **404 errors for dashboard files**
   - Ensure all files are deployed
   - Check file paths are correct

### Performance Issues

1. Enable caching for frequently accessed data
2. Use indexes on commonly queried fields
3. Implement pagination for large datasets
4. Consider real-time subscriptions for live updates

## Security Considerations

1. All dashboards require staff authentication
2. Row Level Security (RLS) should be enabled
3. Sensitive data should be properly masked
4. Activity logging for audit trails

## Future Enhancements

1. **Custom Dashboard Layouts**
   - Allow users to arrange widgets
   - Save preferences per user
   - Responsive grid system

2. **Advanced Analytics**
   - Revenue tracking
   - Patient retention metrics
   - Service utilization reports

3. **Integration Features**
   - Square Appointments sync
   - Email/SMS notifications
   - Third-party calendar sync

4. **Mobile Optimization**
   - Touch-friendly interfaces
   - Offline capability
   - Push notifications

## Deployment Checklist

- [ ] Run SQL fixes in Supabase
- [ ] Deploy all dashboard HTML files
- [ ] Test authentication flow
- [ ] Verify all widgets load correctly
- [ ] Check for console errors
- [ ] Test auto-refresh functionality
- [ ] Verify data accuracy
- [ ] Train staff on usage
- [ ] Set up monitoring alerts
- [ ] Document any customizations

## Support

For issues or questions:
1. Check the debug tool at `/debug-unified-dashboard.html`
2. Review console logs for specific errors
3. Verify database tables and permissions
4. Contact technical support with error details
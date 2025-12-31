# 📧 TT Email Queue Viewer - Operations Card

## Quick Access
**URL**: `/staff/tt/email-queue-viewer.html`  
**Access**: All staff with authentication  
**Auto-refresh**: Every 5 minutes  

## What It Shows

### 1. **Scheduler Status**
- Next scheduled run time (daily at 8:00 AM ET)
- Last update timestamp
- Manual refresh button

### 2. **Email Counts**
- **Today's Emails**: Total scheduled for today
- **Tomorrow's Warmups**: Upcoming reminder emails
- **Missed**: Patients who missed their due date

### 3. **Email Categories**

#### Today's Follow-up Emails (Blue Badge)
- Patients receiving Week X questionnaire links TODAY
- Includes secure token for form access
- Sent on their due date

#### Today's Warmup Emails (Yellow Badge) 
- Patients getting "2 days until Week X" reminder
- No token, just a friendly heads-up
- Sent 2 days before due date

#### Tomorrow's Warmup Emails (Yellow Badge)
- Preview of tomorrow's reminder emails
- Helps staff prepare for upcoming check-ins

#### Missed Follow-ups (Red Badge)
- Patients who didn't receive emails on time
- Requires manual intervention
- Consider calling these patients

## Patient Cards Display
Each patient shows:
- Full name
- Email address
- Week number (e.g., "Week 3")

## How the Scheduler Works

### Daily Schedule (8:00 AM ET)
1. Checks all active TT patients
2. For each patient, calculates days until due date:
   - **2 days before**: Send warmup email
   - **Due date**: Send follow-up with token
3. Logs all actions in audit trail
4. Updates patient's next due date

### Email Types
- **Warmup**: "Your Week X check-in is coming up in 2 days!"
- **Follow-up**: "Time for your Week X check-in" + secure link

## Staff Actions

### If Queue is Empty
- Normal if no patients have upcoming due dates
- Check if patients are properly enrolled in TT

### If Emails Aren't Sending
1. Check scheduler last run time
2. Verify patient has `tt_next_due_date` set
3. Confirm `tt_enrollment_status` = 'active'
4. Check audit logs for errors

### Manual Patient Follow-up
For missed emails:
1. Note patient's week number
2. Generate follow-up token manually
3. Send email or call patient
4. Update due date if needed

## Database Fields Used
```sql
-- Key patient fields
tt_enrollment_status = 'active'
tt_current_week < 12
tt_next_due_date (determines email timing)
```

## Related Tools
- **TT Report Viewer**: `/staff/tt/report-viewer.html`
- **SQL Report**: `daily-email-schedule-report.sql`
- **Scheduler Function**: `tt-weekly-scheduler`

## Troubleshooting

### "No emails scheduled"
- Check if any patients are enrolled in TT
- Verify patients have due dates set
- Ensure enrollment status is 'active'

### Wrong email counts
- Refresh the page
- Check patient's actual due date
- Verify timezone (all times in ET)

### Scheduler not running
- Check Netlify function logs
- Verify cron schedule in netlify.toml
- Ensure environment variables are set

---
*Last updated: January 2025*
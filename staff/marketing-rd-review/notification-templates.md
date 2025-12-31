# Marketing R&D System - Email Notification Templates

## 1. New Idea Submitted

**Trigger:** When a staff member submits a new marketing idea  
**Recipients:** All management users  
**Subject:** New Marketing Idea: [Idea Title]

```
From: noreply@bewelllifestylecenters.com
To: [Manager Email]
Subject: New Marketing Idea: [Idea Title]

Hello [Manager Name],

A new marketing idea has been submitted for review.

IDEA DETAILS:
Title: [Idea Title]
Category: [Category]
Priority: [Priority]
Submitted by: [Staff Name]
Date: [Submission Date]

DESCRIPTION:
[First 200 characters of description]...

ACTION REQUIRED:
Please review this idea and update its status in the Marketing Portal.

[View Full Details] → [Link to idea in portal]

---
BeWell Marketing R&D System
This is an automated notification. Do not reply to this email.
```

## 2. Campaign Starting Tomorrow

**Trigger:** 24 hours before campaign start date  
**Recipients:** Created by user + All assigned users  
**Subject:** Campaign Reminder: [Campaign Name] Starts Tomorrow

```
From: noreply@bewelllifestylecenters.com
To: [Recipient Email]
Subject: Campaign Reminder: [Campaign Name] Starts Tomorrow

Hello [Recipient Name],

This is a reminder that the following campaign starts tomorrow:

CAMPAIGN DETAILS:
Name: [Campaign Name]
Type: [Campaign Type]
Start Date: [Start Date and Time]
End Date: [End Date and Time]
Location(s): [Location Names]

DESCRIPTION:
[Campaign Description]

ASSIGNED TEAM:
[List of assigned team members]

CHECKLIST:
□ Review campaign materials
□ Confirm all assets are ready
□ Brief team members
□ Set up tracking/analytics

[View Campaign Details] → [Link to calendar event]

---
BeWell Marketing R&D System
This is an automated notification. Do not reply to this email.
```

## 3. Campaign Ending Soon

**Trigger:** 48 hours before campaign end date  
**Recipients:** Created by user + All assigned users  
**Subject:** Campaign Ending: [Campaign Name] - Action Required

```
From: noreply@bewelllifestylecenters.com
To: [Recipient Email]
Subject: Campaign Ending: [Campaign Name] - Action Required

Hello [Recipient Name],

The following campaign is ending in 48 hours:

CAMPAIGN DETAILS:
Name: [Campaign Name]
End Date: [End Date and Time]
Duration: [X days]
Budget Used: $[Amount] of $[Total Budget]

ACTION ITEMS:
□ Collect final metrics
□ Document results
□ Update ROI data
□ Schedule debrief meeting

[Update Campaign Status] → [Link to calendar event]

---
BeWell Marketing R&D System
This is an automated notification. Do not reply to this email.
```

## 4. SOP Review Required

**Trigger:** When SOP review date is reached  
**Recipients:** SOP creator + Management users  
**Subject:** SOP Review Due: [SOP Title]

```
From: noreply@bewelllifestylecenters.com
To: [Recipient Email]
Subject: SOP Review Due: [SOP Title]

Hello [Recipient Name],

The following SOP requires periodic review:

SOP DETAILS:
Title: [SOP Title]
Type: [SOP Type]
Category: [Category]
Last Reviewed: [Date] ([X days ago])
Review Cycle: Every [X days]

REVIEW CHECKLIST:
□ Verify all information is current
□ Update any outdated procedures
□ Check linked resources/templates
□ Confirm compliance requirements
□ Update version number if changed

[Review SOP Now] → [Link to SOP in portal]

---
BeWell Marketing R&D System
This is an automated notification. Do not reply to this email.
```

## 5. Idea Status Changed

**Trigger:** When management changes an idea status  
**Recipients:** Original idea submitter  
**Subject:** Your Idea Status Update: [Idea Title]

```
From: noreply@bewelllifestylecenters.com
To: [Submitter Email]
Subject: Your Idea Status Update: [Idea Title]

Hello [Submitter Name],

The status of your marketing idea has been updated.

IDEA: [Idea Title]
NEW STATUS: [New Status]
UPDATED BY: [Manager Name]
DATE: [Update Date]

[If status = approved]
Great news! Your idea has been approved for implementation.
Next steps will be communicated soon.

[If status = testing]
Your idea is now in the testing phase. We'll keep you updated on progress.

[If status = needs more info]
Additional information is needed. Please check the notes in the portal.

[View Your Idea] → [Link to idea in portal]

---
BeWell Marketing R&D System
This is an automated notification. Do not reply to this email.
```

## 6. Weekly Ideas Summary (Management Only)

**Trigger:** Every Monday at 9:00 AM  
**Recipients:** All management users  
**Subject:** Weekly Marketing Ideas Summary - [Date Range]

```
From: noreply@bewelllifestylecenters.com
To: [Manager Email]
Subject: Weekly Marketing Ideas Summary - [Date Range]

Hello [Manager Name],

Here's your weekly summary of marketing ideas activity:

NEW IDEAS SUBMITTED: [Count]
- [Idea 1 Title] by [Submitter] ([Category])
- [Idea 2 Title] by [Submitter] ([Category])
- ...

IDEAS NEEDING REVIEW: [Count]
[List of ideas in 'new' or 'review' status]

IDEAS IN PROGRESS: [Count]
[List of ideas in 'approved' or 'testing' status]

TOP VOTED IDEAS:
1. [Title] - [Vote Count] votes
2. [Title] - [Vote Count] votes
3. [Title] - [Vote Count] votes

[View All Ideas] → [Link to ideas board]

---
BeWell Marketing R&D System
This is an automated notification. Do not reply to this email.
```

## 7. Monthly Campaign Performance Report

**Trigger:** First Monday of each month  
**Recipients:** Management and Admin users  
**Subject:** Monthly Marketing Performance Report - [Month Year]

```
From: noreply@bewelllifestylecenters.com
To: [Recipient Email]
Subject: Monthly Marketing Performance Report - [Month Year]

Hello [Recipient Name],

Your monthly marketing performance report is ready.

CAMPAIGNS COMPLETED: [Count]
Total Budget Used: $[Amount]
Average ROI: [X]%

TOP PERFORMING CAMPAIGNS:
1. [Campaign Name] - [ROI]% ROI
2. [Campaign Name] - [ROI]% ROI
3. [Campaign Name] - [ROI]% ROI

KEY METRICS:
- Total Reach: [Number]
- New Leads: [Number]
- Conversion Rate: [X]%
- Cost per Lead: $[Amount]

UPCOMING CAMPAIGNS: [Count]
[List next 3 campaigns with dates]

[View Full Report] → [Link to analytics dashboard]

---
BeWell Marketing R&D System
This is an automated notification. Do not reply to this email.
```

## Configuration Notes

### Email Settings
- **From Address:** noreply@bewelllifestylecenters.com
- **Reply-To:** marketing@bewelllifestylecenters.com (monitored inbox)
- **Email Provider:** [To be determined - Netlify Email, SendGrid, etc.]

### Notification Preferences (Future Enhancement)
- Users can opt-out of non-critical notifications
- Digest options (daily/weekly summaries instead of individual emails)
- SMS notifications for urgent items (future phase)

### Testing Mode
- In sandbox mode, all emails go to a test address
- Subject lines prefixed with "[TEST]"
- Links point to sandbox environment
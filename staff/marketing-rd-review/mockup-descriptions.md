# Marketing R&D System - UI Mockup Descriptions

## Overview
This document describes the visual differences between Staff, Manager, and Admin views for each module in the Marketing R&D system. All mockups use the BeWell dark theme with role-specific UI elements.

---

## 1. DASHBOARD MODULE

### Staff View
**Visible Elements:**
- Welcome message: "Welcome, [Name] - Staff Member"
- Navigation cards: All 4 modules (Calendar, Ideas, SOPs, Analytics)
- Performance stats: View-only metrics
- Recent activity: Shows all public activities
- Quick actions button: Hidden

**Hidden/Disabled:**
- No budget/ROI information in stats
- No "Export" or "Configure" buttons
- No user management options
- Cannot delete any items from activity feed

### Manager View
**Visible Elements:**
- Welcome message: "Welcome, [Name] - Marketing Manager"
- Navigation cards: All 4 modules with edit indicators
- Performance stats: Full metrics including budget/ROI
- Recent activity: Shows all activities including management notes
- Quick actions button: Visible with all options

**Additional Features:**
- "Export Dashboard" button in header
- Budget vs. Actual spending widget
- Team performance metrics
- Approve/Reject buttons on pending items

### Admin View
**Visible Elements:**
- Welcome message: "Welcome, [Name] - System Administrator"
- Navigation cards: All 4 modules plus "System Settings" card
- Performance stats: Full metrics with configuration gear icons
- Recent activity: Includes system logs and user actions
- Quick actions button: Includes admin-only options

**Additional Features:**
- "System Health" status bar
- "User Management" quick link
- "Database Backup" button
- "View Audit Logs" option

---

## 2. CALENDAR MODULE

### Staff View
**Can Do:**
- View all events (global and location-specific)
- Create new events (automatically assigned to them)
- View event details
- Add comments to events
- Filter by location and type

**Cannot Do:**
- Edit events created by others
- Delete any events
- Change event status
- View budget/ROI fields
- Access recurring event settings

**UI Elements:**
- "Create Event" button: Visible
- Event cards show: Title, Date, Type, Location
- Drag-and-drop: Disabled
- Right-click menu: Limited to "View Details"

### Manager View
**Can Do:**
- All staff capabilities
- Edit any event
- Delete events
- Change event status
- Set and view budgets
- Configure recurring events
- Bulk actions on multiple events

**UI Elements:**
- "Create Event" button: Enhanced with templates
- Event cards show: All fields including budget/ROI
- Drag-and-drop: Enabled for rescheduling
- Right-click menu: Full options (Edit, Delete, Duplicate, Export)
- "Import Events" button visible
- Status change dropdown on each event

### Admin View
**Additional Capabilities:**
- Same as Manager view
- Plus: System calendar settings
- Calendar integration options
- Backup/restore events
- View all deleted events

---

## 3. IDEAS BOARD

### Staff View
**Kanban Board Columns:** All visible (New → Review → Approved → Testing → Implemented → Rejected)

**Can Do:**
- Submit new ideas (appear in "New" column)
- Vote on any idea (once per idea)
- View all ideas and comments
- Add comments to any idea
- Filter by category/tags

**Cannot Do:**
- Move ideas between columns
- Change idea status
- Edit ideas (except their own in "New" status)
- Delete any ideas
- See who else voted

**UI Elements:**
- "Submit Idea" button: Visible
- Idea cards show: Title, Description, Category, Votes, Comments count
- Vote button: Active (shows "Voted" if already voted)
- Drag handles: Hidden
- Edit/Delete buttons: Only on own ideas in "New" status

### Manager View
**Can Do:**
- All staff capabilities
- Drag ideas between columns
- Edit any idea
- Delete ideas
- Assign ideas to team members
- Set priority and impact/effort scores
- Approve/reject with notes

**UI Elements:**
- "Submit Idea" button: Visible
- Idea cards show: All fields plus assignee, scores, voter list
- Vote button: Active with vote count details on hover
- Drag handles: Visible on all cards
- Edit/Delete buttons: On all cards
- Bulk actions toolbar: Select multiple ideas
- "Export Ideas" button: Visible

### Admin View
**Additional Capabilities:**
- Same as Manager view
- Plus: Configure board columns
- Set voting rules
- Archive old ideas
- View idea analytics

---

## 4. SOPs LIBRARY

### Staff View
**Can Do:**
- View all active SOPs marked as "all" access
- Search and filter SOPs
- Download templates
- View version history
- Print SOPs

**Cannot Do:**
- Create new SOPs
- Edit any SOPs
- See draft or archived SOPs
- Access management-only SOPs
- Approve changes

**UI Elements:**
- "Add SOP" button: Hidden
- SOP cards show: Title, Type, Category, Last Updated
- "View" button: Active
- "Edit" button: Hidden
- Management-only items: Not displayed
- Search bar: Active
- Filter buttons: Active

### Manager View
**Can Do:**
- All staff capabilities
- Create new SOPs
- Edit all SOPs
- Change SOP status
- Set access levels
- Approve/archive SOPs
- View all SOPs including drafts

**UI Elements:**
- "Add SOP" button: Visible
- "Upload Template" button: Visible
- SOP cards show: All fields plus status, access level, approval info
- "View" button: Active
- "Edit" button: Active on all items
- "Approve/Reject" buttons: On draft items
- Version control: Can create new versions
- Bulk actions: Update multiple SOPs

### Admin View
**Additional Capabilities:**
- Same as Manager view
- Plus: Configure categories
- Set review cycles
- Manage templates library
- Audit trail access

---

## 5. ANALYTICS MODULE

### Staff View
**Can Do:**
- View all charts and metrics
- Change date ranges
- Filter by location
- View campaign performance
- Basic comparisons

**Cannot Do:**
- Export data
- Configure metrics
- Add custom reports
- Edit any data
- Access raw data

**UI Elements:**
- Date range selector: Active
- Location filter: Active
- Export button: Hidden
- Configure buttons: Hidden
- Charts: Interactive (hover for details)
- Metric cards: View-only
- Campaign table: No action buttons

### Manager View
**Can Do:**
- All staff capabilities
- Export data (CSV, PDF)
- Configure dashboard widgets
- Create custom reports
- Set KPI targets
- Add manual metrics
- Schedule reports

**UI Elements:**
- Date range selector: Active
- Location filter: Active
- Export button: Visible with options
- Configure buttons: Visible on each widget
- "Add Metric" button: Visible
- "Schedule Report" button: Visible
- Charts: Interactive with drill-down
- Campaign table: Edit ROI, add notes

### Admin View
**Additional Capabilities:**
- Same as Manager view
- Plus: Connect data sources
- API configuration
- Set up automated imports
- Manage user dashboards
- System-wide analytics

---

## VISUAL DESIGN ELEMENTS

### Color Coding by Role
- **Staff:** Blue accent (#3b82f6) on role badge
- **Manager:** Gold accent (#A47C5B) on role badge  
- **Admin:** Red accent (#ef4444) on role badge

### Permission Indicators
- **Locked items:** Subtle lock icon with tooltip "Management Only"
- **Read-only fields:** Gray background with "View Only" label
- **Editable fields:** White background with hover effect

### Responsive Behavior
- **Mobile:** Single column layout, hamburger menu
- **Tablet:** Two column grid, collapsible sidebar
- **Desktop:** Full layout with all elements visible

### Loading States
- **Skeleton screens** while data loads
- **Progress indicators** for long operations
- **Success/error toast notifications**

### Empty States
- **No data:** Friendly message with suggested actions
- **No permissions:** "Contact your manager for access"
- **Search no results:** "Try different filters"

---

## SANDBOX MODE INDICATORS

When in sandbox mode, all views include:
- **Yellow banner:** "SANDBOX MODE - Test Environment"
- **Data badges:** "TEST DATA" labels on all entries
- **Watermark:** Subtle "SANDBOX" text on exports
- **URL indicator:** /sandbox/ in the URL path

---

This mockup guide provides the visual blueprint for implementing role-based UI across the Marketing R&D system. Each role sees only the features and data appropriate to their responsibilities.
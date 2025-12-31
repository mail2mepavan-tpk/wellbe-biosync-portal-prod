# Complete Be Well Scheduling and Patient Database Systems Analysis
**Date**: November 2, 2025  
**Purpose**: Complete documentation of existing system architecture before making minimal changes

## 1. Master Patient Database

### 1.1 Database Structure
The master patient database (`master_patients` table) has the following core fields:
```sql
- id: UUID (primary key)
- first_name: TEXT NOT NULL
- last_name: TEXT NOT NULL  
- email: TEXT
- phone: TEXT
- patient_type: TEXT ('regular', 'vip', 'member')
- preferred_location: TEXT
- is_archived: BOOLEAN DEFAULT false
- current_balance: DECIMAL DEFAULT 0.00
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
```

### 1.2 Patient Database Interface
**File**: `/staff/master-patient-database-v2.html`
- Shows patient records with appointments, payments, billing inquiries
- Real-time search functionality
- Payment recording with automatic balance updates
- Links to patient check-ins and billing inquiries tables
- Displays current balance prominently
- Archive/restore functionality

### 1.3 Database Connections
The master_patients table connects to:
- `patient_check_ins`: Tracks visits and services
- `billing_inquiries`: Stores billing questions/issues
- `appointments`: Links via patient_id field (optional)
- `payments`: Tracks payment history

## 2. Scheduling System Components

### 2.1 Staff Scheduling Assignments
**File**: `/admin/staff-scheduling-assignments.html`
- Manages staff service assignments by location
- Service assignments stored as JSONB field containing:
  - service_id
  - locations array
  - daily_schedule object (by day of week)
- Location-specific scheduling capabilities
- Visual schedule grid showing availability

### 2.2 Provider Management Complete
**File**: `/staff/provider-management-complete.html`
- Uses `staff_unified` table
- Key fields:
  - assigned_locations: JSONB array
  - schedule: JSONB object with weekly availability
- Locations: Birmingham, Berkley, UWM
- Provider types managed through employee_type field

### 2.3 Patient Calendar V2
**File**: `/staff/patient-calendar-v2.html`
- Multiple view modes: Day, Week, Month
- Monday-first week display
- Appointment data includes:
  - Patient name (from master_patients join or meta.patient_name)
  - Service information
  - Time and duration
- Multiple JavaScript fix files indicate complex implementation:
  - services-query-fix.js
  - week-view-fix-v2.js
  - calendar-view-fixes.js
  - monday-first-fix.js

### 2.4 Front Desk Booking
**File**: `/staff/front-desk-booking.html`
- Two-panel layout: booking form + calendar view
- Patient search with autocomplete
- Service selection by category
- Location-based availability
- Real-time availability checking
- Payment integration

### 2.5 Book Appointment New (Patient-facing)
**File**: `/book-appointment-new.html`
- Multi-step booking process with progress indicator
- Steps: Service → Date/Time → Information → Payment → Confirmation
- Stripe payment integration
- Service cards with pricing
- Location selection
- First visit indicator

### 2.6 Appointment Approval Queue
**File**: `/staff/appointment-approval-queue.html`
- Shows pending appointments requiring approval
- Provider information displayed directly (not linked by provider ID)
- Approval/rejection workflow
- Payment hold capture/release based on decision
- Queue statistics display

## 3. Database Structure

### 3.1 Staff Table Structure
Multiple staff management approaches exist:

#### staff_unified Table (Current Production)
```sql
- id: UUID
- first_name, last_name, email, username
- password_hash
- Role flags: is_practitioner, is_admin, is_manager, is_front_desk
- specialization: TEXT
- locations: TEXT[]
- is_active: BOOLEAN
```

#### Enhanced Staff Management Schema
Adds employee types system:
```sql
- employee_types table: therapist, management, admin, general
- staff_services association table
- staff_availability table
- staff_time_off table
- Extends appointments with staff_id column
```

### 3.2 Service Structure
Services are managed through multiple tables:

#### master_services Table
- service_code: TEXT (primary key)
- service_name: TEXT
- category: TEXT  
- price: DECIMAL
- duration_minutes: INTEGER
- locations: TEXT[]
- booking_settings: JSONB

#### Service Enhancements (enhance-services-booking.sql)
- booking_notice_hours
- cancellation_notice_hours
- buffer_before/after_minutes
- requires_deposit
- member_price
- service_locations table for location-specific settings
- check_service_availability() function

### 3.3 Appointments Table
Basic structure:
```sql
- id: UUID
- appointment_id: TEXT (BW-123456-SVC format)
- service_id, service_name, service_price, service_duration
- appointment_date, appointment_time
- first_name, last_name, email, phone
- location: TEXT (Birmingham, Berkley, UWM)
- status: TEXT (pending, confirmed, completed, cancelled, no-show)
- patient_id: UUID (optional link to master_patients)
```

**Note**: No provider/staff field in base appointments table - provider info stored differently

### 3.4 Provider-Service-Location Links
Service assignments use JSONB fields:
- Staff have `service_assignments` JSONB containing service_id, locations, daily_schedule
- Services linked to staff through staff_services association table
- Location-specific availability in staff_availability table

### 3.5 Color Fields Status
**Database**: NO color fields exist in any SQL schemas
**Implementation**: Colors only exist in mockup as CSS variables:
```css
--provider-silvio: #3f51b5
--provider-sarah: #e91e63  
--provider-john: #ff9800
--provider-maria: #9c27b0
--provider-lisa: #00bcd4
--provider-pontip: #4caf50
--provider-rachel: #795548
--provider-nancy: #607d8b
```

## 4. Booking Flow

### 4.1 Appointment Creation Process
1. **Service Selection**: Choose from categorized services
2. **Location Selection**: Birmingham, Berkley, or UWM
3. **Availability Check**: Uses check_service_availability() function
4. **Time Slot Selection**: Based on business hours and staff availability
5. **Patient Information**: New or existing patient lookup
6. **Payment Processing**: Stripe integration for deposits/full payment
7. **Confirmation**: Appointment ID generated (BW-XXXXXX-SVC format)

### 4.2 Status Fields
Appointments track status through lifecycle:
- `pending`: Initial booking, awaiting confirmation
- `confirmed`: Approved and scheduled
- `completed`: Service delivered
- `cancelled`: Cancelled by patient/staff
- `no-show`: Patient didn't appear

### 4.3 Payment Integration
- Stripe payment processing
- Payment holds for appointments requiring approval
- Deposit system for certain services
- Member pricing available
- Balance tracking in master_patients table

### 4.4 Approval Process
1. Appointments requiring approval show in queue
2. Staff reviews appointment details
3. Approve: Captures payment hold, confirms appointment
4. Reject: Releases payment hold, cancels appointment
5. Notification sent to patient

## 5. Calendar Implementation

### 5.1 Display Features
- **Views**: Day, Week, Month
- **Time slots**: Configurable intervals
- **Visual elements**: Appointment blocks with patient/service info
- **Navigation**: Previous/Next, Today button
- **Responsive**: Scrollable time grid

### 5.2 Color Coding
Currently NO database-driven color system. Mockup shows CSS-based provider colors.

### 5.3 Provider Filtering
- Filter appointments by provider (when provider data exists)
- Currently appointments don't have direct provider link
- Filtering would need to join through service assignments

### 5.4 Location Filtering
- Dropdown to select location
- Filters appointments by location field
- Updates availability based on location-specific settings

## 6. What Already Works

### 6.1 Patient Management
✓ Complete patient database with search, edit, archive
✓ Payment recording and balance tracking
✓ Patient history and appointment linkage
✓ Billing inquiry system

### 6.2 Staff Management
✓ Unified staff table with role-based access
✓ Location assignments
✓ Service assignments by location
✓ Authentication system

### 6.3 Service Management
✓ Comprehensive service catalog
✓ Location-specific availability
✓ Pricing and duration settings
✓ Booking rules and restrictions

### 6.4 Booking System
✓ Multi-channel booking (patient portal, front desk)
✓ Real-time availability checking
✓ Payment processing integration
✓ Appointment approval workflow

### 6.5 Calendar System
✓ Multiple view modes
✓ Appointment display with details
✓ Location-based filtering
✓ Week starts on Monday

### 6.6 Integration Points
✓ Supabase database backend
✓ Stripe payment processing
✓ Real-time updates
✓ Row Level Security (RLS)

## 7. Notable Architecture Decisions

### 7.1 Provider Assignment
- Providers are NOT directly linked to appointments in database
- Instead, providers linked to services through assignment tables
- This allows flexible scheduling but complicates provider filtering

### 7.2 JSONB Usage
- Heavy use of JSONB for flexible data storage
- Service assignments, schedules, availability all use JSONB
- Allows complex nested data without schema changes

### 7.3 Multiple Staff Systems
- Several overlapping staff management approaches exist
- staff_unified appears to be current production
- Enhanced schema adds more granular control but may not be fully implemented

### 7.4 No Color Database Fields
- Provider colors exist only in mockups
- Would need database schema update to add color fields
- Current implementation relies on CSS variables

## 8. Technical Debt and Considerations

### 8.1 Schema Inconsistencies
- Multiple staff table approaches (staff, staff_unified, enhanced schema)
- Appointments table lacks direct provider linkage
- Color system not implemented in database

### 8.2 JavaScript Fixes
- Multiple fix files indicate complex client-side issues
- Week view, calendar view, Monday-first all have dedicated fixes
- Suggests underlying architectural challenges

### 8.3 Data Relationships
- Complex JSONB structures make queries challenging
- Provider-appointment relationship is indirect
- Service assignments use nested JSON requiring careful parsing

## 9. Summary

The Be Well scheduling and patient database system is a comprehensive solution with:
- Robust patient management and billing integration
- Flexible service and location management
- Multiple booking channels
- Real-time availability checking
- Payment processing integration

Key limitations:
- No direct provider-appointment linkage in database
- Color coding system exists only in mockups
- Multiple overlapping staff management approaches
- Complex JSONB structures for flexibility but added complexity

The system is fully functional but has architectural decisions that make certain features (like provider filtering and color coding) more complex to implement than they might be with a more normalized database structure.
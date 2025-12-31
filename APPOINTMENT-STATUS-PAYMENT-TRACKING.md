# Appointment Status and Payment Tracking System

## Overview
This document outlines the appointment status and payment tracking system implemented in the Be Well LifeStyle Centers patient management system.

## Features Implemented

### 1. Appointment Status Tracking
- **Status Options**:
  - `scheduled` - Default status when appointment is created
  - `confirmed` - Patient has confirmed they will attend
  - `arrived` - Patient has checked in at the clinic
  - `seen` - Patient has been seen by provider
  - `completed` - Appointment finished successfully
  - `no_show` - Patient did not show up (may trigger fee)
  - `cancelled` / `canceled` - Appointment was cancelled
  - `late_cancel` - Cancelled within 24 hours (may trigger fee)
  - `rescheduled` - Appointment was rescheduled to another time

### 2. Payment Information Tracking
- **Payment Methods Supported**:
  - Credit Card
  - Debit Card
  - Cash
  - Check
  - Insurance
  - Gift Card
  - Care Credit
  - HSA (Health Savings Account)
  - FSA (Flexible Spending Account)
  - Venmo
  - Zelle
  - Other

- **Payment Status Options**:
  - `pending` - Payment not yet received
  - `paid` - Payment received in full
  - `partial` - Partial payment received
  - `refunded` - Payment was refunded
  - `waived` - Payment was waived

### 3. Visual Display in Patient Database
The appointment information now displays:
- **For Past Appointments**:
  - Attendance status (showed up, no-show, cancelled, etc.)
  - Visual indicators with appropriate colors and icons
  - Payment method used
  - Payment amount
  - Payment status

- **For Current/Future Appointments**:
  - "Update Status" button for recording attendance
  - Integration with appointment status manager

### 4. Database Schema Updates
New columns added to `appointments` table:
```sql
- payment_method VARCHAR(50)
- payment_status VARCHAR(20) DEFAULT 'pending'
- payment_amount DECIMAL(10,2)
- payment_date TIMESTAMP WITH TIME ZONE
- payment_notes TEXT
- payment_processed_by VARCHAR(255)
- status_updated_at TIMESTAMP WITH TIME ZONE
- status_updated_by VARCHAR(255)
```

### 5. Accounting Integration
- No-show and late cancellation fees automatically flow to accounting
- Creates check-in records for missed appointment fees
- Default fees:
  - No-show: $50
  - Late cancellation: $25
- Fees appear in daily accounting reports

## User Interface Updates

### Patient Appointment Cards
Each appointment card now shows:
1. **Basic Information**: Date, time, provider, service, location
2. **Status Badge**: Color-coded status indicator
3. **Attendance Status** (for past appointments):
   - ✓ Patient showed up (green)
   - ✗ No-show with fee notice (red)
   - ⚠ Cancelled or late cancelled (orange)
   - ? Status not recorded (gray)
4. **Payment Information** (when available):
   - Payment method icon and name
   - Amount paid
   - Payment status (Paid/Unpaid)

### Action Buttons
- **Edit** - Modify appointment details
- **Update Status** - Opens status modal (for scheduled appointments)
- **Record Status** - For past appointments without status
- **Cancel** - Cancel the appointment

## Implementation Files

### JavaScript Files Modified:
1. `/js/patient-appointments-modal.js`
   - Enhanced appointment display with status and payment info
   - Added `formatPaymentMethod()` function
   - Added `updateAppointmentStatus()` function
   - Integrated with appointment status manager

2. `/js/appointment-status-manager.js`
   - Complete status management system
   - Modal interface for status updates
   - Fee application for no-shows
   - Accounting integration

### SQL Migration:
- `/sql/add-appointment-payment-fields.sql`
  - Adds all necessary columns
  - Creates performance indexes
  - Documents column purposes

## How to Use

### Recording Appointment Status:
1. Click on any appointment in the patient's appointment list
2. Click "Update Status" or "Record Status"
3. Select the appropriate status from the modal
4. For no-shows/late cancellations:
   - Choose whether to apply fee
   - Add any notes
5. Click "Save Status"

### Recording Payment Information:
Currently, payment information needs to be added directly to the database or through the appointment edit interface. Future enhancement could include:
- Payment recording interface in the appointment modal
- Integration with payment processing system
- Automatic payment status updates from payment gateway

## Future Enhancements

1. **Payment Recording Interface**: Add UI for recording payments directly from appointment view
2. **Insurance Integration**: Track insurance claims and payments
3. **Payment Reports**: Generate reports on payment methods and outstanding balances
4. **Automated Reminders**: Send payment reminders for unpaid appointments
5. **Batch Status Updates**: Update multiple appointment statuses at once
6. **Mobile App Integration**: Allow status updates from mobile devices

## Testing

To test the system:
1. Navigate to Master Patient Database
2. Click on a patient with appointments
3. View their appointment history
4. For past appointments, check that status is displayed
5. For current appointments, test the "Update Status" button
6. Verify that no-show fees appear in accounting queue

## Notes
- All status updates are timestamped
- User who made the update is recorded
- Fees are only applied when explicitly confirmed
- Payment data is sensitive - ensure proper access controls
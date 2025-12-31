# Payment System Documentation - Be Well Appointments

## Overview
This document describes the payment editing functionality added to the patient appointments modal system.

## Implementation Date
September 27, 2025

## User Request
"Under the past appointments, it should show if they've paid and if they have any balances and how they paid credit, cash, gift, card, care, credit, HSA, etc. it should correspond with the accounting forms, so make sure that the payments correspond with what we already have in the payments in accounting. Further, I should be able to edit the payment so if somebody has a balance for two appointments ago, and they make a payment towards it, I should be able to record that and then it should reflect in the https://bewelllifestylecenters.com/staff/patient-balances"

## Features Implemented

### 1. Payment Display in Appointments
- All appointments now show payment information section
- Displays payment method (Cash, Credit Card, Care Credit, HSA, etc.)
- Shows amount paid and any balance due
- Visual status indicators (Paid in Full, Partial Payment, Unpaid, Pending Insurance)
- Color-coded for quick identification

### 2. Payment Editing Modal
- Click any appointment card to open payment editor
- Edit button also available for direct access
- Fields include:
  - Service Cost (editable)
  - Payment Method (dropdown with all options)
  - Amount Paid
  - Balance Due (auto-calculated)
  - Payment Status
  - Payment Notes

### 3. Database Structure

#### patient_check_ins table additions:
- `payment_status` - Tracks payment state (paid, partial, unpaid, pending_insurance)
- `payment_amount` - Amount paid by patient
- `payment_method` - How payment was made
- `balance_due` - Outstanding balance
- `total_service_cost` - Total cost of service

#### appointments table additions:
- `payment_method` - Quick reference payment method
- `payment_status` - Quick reference payment status  
- `payment_amount` - Quick reference amount paid
- `balance_due` - Quick reference balance due

#### payment_transactions table (new):
- Tracks all payment transactions
- Links to patient, appointment, and check-in records
- Maintains audit trail of who recorded payments and when

### 4. Payment Methods Supported
- Cash
- Credit Card
- Debit Card
- Check
- Care Credit
- HSA (Health Savings Account)
- FSA (Flexible Spending Account)
- Gift Card
- Insurance
- Venmo
- Zelle

### 5. Integration with Existing Systems
- Payments recorded through appointments modal sync with patient_check_ins
- Balance calculations update automatically
- Payment history tracked in payment_transactions table
- Compatible with existing accounting workflows

## Files Modified/Created

### JavaScript Files:
- `/js/patient-appointments-modal.js` - Complete payment functionality added

### SQL Migration Files:
- `/sql/add-appointment-payments.sql` - Main payment schema
- `/sql/add-appointment-payment-fields.sql` - Appointments table updates
- `/sql/add-appointment-balance-due.sql` - Balance due field

### Test/Setup Files:
- `/test-appointments-payment.html` - Test page for payment system
- `/staff/apply-payment-system-updates.html` - Database update helper

## How to Use

### For Staff:
1. Open patient appointments from Master Patient Database
2. Click on any appointment to edit payment information
3. Or click "Edit Payment" button on appointment card
4. Enter service cost, payment method, and amount paid
5. System automatically calculates balance due
6. Save to record payment

### Database Setup:
1. Navigate to `/staff/apply-payment-system-updates.html`
2. Click "Check Database" to see what's missing
3. Copy the generated SQL for each missing component
4. Run the SQL in Supabase SQL Editor
5. Verify all components are installed

## Technical Implementation Details

### Payment Status Logic:
- `paid` - Full payment received (balance = 0)
- `partial` - Partial payment made (balance > 0, payment > 0)  
- `unpaid` - No payment made
- `pending_insurance` - Waiting for insurance payment

### Balance Calculation:
- Balance Due = Service Cost - Amount Paid
- Automatically updates when either field changes
- Color changes based on balance (red if due, green if paid)

### Data Flow:
1. User edits payment in modal
2. Data saved to patient_check_ins record
3. Quick reference fields updated in appointments table
4. Transaction recorded in payment_transactions
5. Patient balance automatically recalculated

## Security Considerations
- All payment edits tracked with timestamp and user
- Row Level Security (RLS) policies protect data
- Audit trail maintained in payment_transactions table

## Future Enhancements
- Integration with Stripe for online payments
- Automatic receipt generation
- Payment reminders
- Batch payment processing
- Insurance claim tracking

## Troubleshooting

### Payment modal not opening:
- Check browser console for JavaScript errors
- Verify patient-appointments-modal.js is loaded
- Ensure Supabase connection is active

### Payments not saving:
- Verify database tables have payment columns
- Check Supabase RLS policies
- Ensure user has proper permissions

### Balance not updating:
- Verify triggers are created in database
- Check that total_service_cost is set
- Ensure payment_amount is numeric

## Contact
For issues or questions about the payment system, check the browser console for errors and verify all database migrations have been applied.
# Production Data Flow Analysis - Be Well Check-In System

## Complete Data Flow from Check-In to Accounting

### 1. Patient Check-In Data Structure
When a patient checks in, these fields MUST be captured:

#### Display Fields (Visible on Front Desk Dashboard):
- **Name**: UPPERCASE format (e.g., "SILVIO COZZETTO")
- **Phone**: XXX-XXX-XXXX format
- **Time In**: "HH:MM AM/PM" format (e.g., "09:55 AM")
- **1st Visit**: "YES" or "NO" (critical for new patient tracking)
- **Service 1**: Primary service (e.g., "Chiropractic")
- **Service 2**: Secondary service or "-" if none
- **Wait Time**: Calculated from time_in (e.g., "4h 25m")
- **Status**: "waiting" → "being seen" → "completed"
- **Comment**: Free text field for patient notes
- **Gift Card**: Amount or null (important for accounting)
- **Location**: "Birmingham", "Berkley", or "UWM"

#### Hidden Fields (Required for System Integration):
- **patient_id**: UUID foreign key to master_patients
- **appointment_id**: UUID for appointment tracking
- **master_patient_id**: BW-XXXXX format ID
- **date_in**: YYYY-MM-DD format
- **check_in_time**: Full ISO timestamp
- **payment_status**: "pending", "paid", etc.
- **balance_due**: Numeric amount owed
- **payment_method**: "cash", "card", etc.
- **payer_name**: For third-party payments
- **provider/practitioner**: Assigned staff member
- **ack_time/ack_by**: When/who acknowledged the patient
- **out_time/out_by**: When/who checked out the patient
- **service_notes**: Object mapping services to specific notes
- **source**: "Enhanced Kiosk" or other source

### 2. Front Desk Dashboard Display Logic

The dashboard:
1. **Loads check-ins** from localStorage key `allCheckins`
2. **Filters by**:
   - Current date (today only)
   - Selected location
   - Active status (not deleted)
3. **Calculates wait time** from time_in to current time
4. **Auto-refreshes** every 30 seconds
5. **Updates counts**:
   - Waiting patients
   - Being seen
   - Completed today
   - Average wait time

### 3. Accounting Export Process

When "Send to Accounting Analytics" is clicked:

#### Step 1: Data Collection
```javascript
{
    id: checkin.id,
    patient_name: checkin.name, // UPPERCASE
    phone: checkin.phone,
    master_patient_id: checkin.master_patient_id,
    dateIn: checkin.dateIn,
    timeIn: checkin.timeIn,
    firstVisit: checkin.firstVisit, // YES/NO
    services: [primaryService, secondaryService],
    check_in_time: checkin.timeIn,
    is_new_patient: checkin.firstVisit === 'YES',
    waitTime: calculated_minutes,
    status: checkin.status,
    acknowledgedBy: checkin.ackBy,
    comment: checkin.comment,
    service_notes: checkin.service_notes || {},
    location: checkin.location,
    payment_method: checkin.paymentMethod,
    payer_name: checkin.payerName,
    giftCard: checkin.giftCard,
    provider: checkin.provider
}
```

#### Step 2: LocalStorage Keys Created
- `accounting_export_[YYYY-MM-DD]` - Main export data
- `accounting_final_[YYYY-MM-DD]` - Backup copy
- `accounting_archive_[YYYY-MM-DD]` - Permanent archive with metadata

#### Step 3: Redirect to Review
Opens: `/accounting/export-review.html?autoImport=1&location=[location]&date=[date]`

### 4. Critical Integration Points

#### Activity Logger
Every action logs to `activity_logs` table:
- `activity_type`: "patient_checkin", "status_update", etc.
- `activity_description`: Human-readable description
- `metadata`: JSONB with all relevant data

#### Real-time Sync
- Uses localStorage for cross-tab communication
- No WebSocket (commented out in production)
- Auto-refresh every 30 seconds

#### Status Workflow
1. **waiting**: Initial check-in status
2. **being seen**: When practitioner acknowledges
3. **completed**: When patient checks out

### 5. Production Requirements Checklist

✅ **Data Format Requirements**:
- [ ] Patient names MUST be UPPERCASE
- [ ] Phone MUST be XXX-XXX-XXXX format
- [ ] Time MUST be "HH:MM AM/PM" format
- [ ] First Visit MUST be "YES" or "NO"
- [ ] Service 2 MUST be "-" if empty (not null)

✅ **Required Fields for Accounting**:
- [ ] master_patient_id (BW-XXXXX format)
- [ ] firstVisit flag
- [ ] All service selections
- [ ] Gift card amounts
- [ ] Payment information
- [ ] Provider assignments

✅ **Integration Points**:
- [ ] Front desk dashboard display
- [ ] Accounting export functionality
- [ ] Activity logging
- [ ] Print report generation
- [ ] Archive system

### 6. Testing Before Production

1. **Test complete patient flow**:
   - New patient registration
   - Returning patient check-in
   - Multiple service selection
   - All three locations

2. **Test accounting export**:
   - Verify all fields export correctly
   - Check localStorage keys created
   - Confirm review page loads with data

3. **Test dashboard integration**:
   - Real-time updates appear
   - Wait time calculates correctly
   - Status changes work
   - Location filtering works

4. **Test edge cases**:
   - No secondary service
   - Gift card entries
   - Comment fields
   - Provider assignments

### 7. Known Issues to Address

- **Time Zone**: Ensure consistent time zone handling (currently uses local time)
- **Phone Format**: Must validate and format consistently
- **Name Format**: Must enforce UPPERCASE
- **Service Validation**: Must match allowed service list
- **Location Validation**: Must be exact match to allowed locations

This comprehensive analysis ensures nothing is missed when deploying to production.
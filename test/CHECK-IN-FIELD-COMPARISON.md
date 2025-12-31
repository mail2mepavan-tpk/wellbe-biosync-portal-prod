# Test Check-In System Field Comparison Report

## Current Test Implementation vs Production Requirements

### ✅ FIELDS CORRECTLY IMPLEMENTED

1. **Core Patient Info**
   - ✅ patient_name (converted to UPPERCASE)
   - ✅ phone_number / phone 
   - ✅ master_patient_id (BW-XXXXX format)
   - ✅ patient_id (UUID foreign key)

2. **Visit Details**
   - ✅ date_in (YYYY-MM-DD format)
   - ✅ time_in (12-hour format with AM/PM)
   - ✅ check_in_time (ISO timestamp)
   - ✅ first_visit ("YES" or "NO")
   - ✅ location

3. **Services**
   - ✅ service (primary service)
   - ✅ reason (duplicates primary service)
   - ✅ sub_reason (secondary service or "-")
   - ✅ services (array format for accounting)

4. **Status & Staff**
   - ✅ status ("waiting", "being seen", "completed")
   - ✅ source ("Enhanced Kiosk")
   - ✅ provider / practitioner (null initially)
   - ✅ ack_time / ack_by (null initially)
   - ✅ out_time / out_by (null initially)

5. **Payment & Notes**
   - ✅ payment_status
   - ✅ balance_due
   - ✅ payment_amount
   - ✅ payment_method
   - ✅ payer_name
   - ✅ gift_card
   - ✅ comment / comments
   - ✅ notes
   - ✅ service_notes (JSONB)

### ❌ MISSING OR INCORRECT FIELDS

1. **Display Fields Missing**
   - ❌ **Name Format**: Currently saves as entered, but front desk expects UPPERCASE
   - ❌ **Phone Format**: Not enforcing XXX-XXX-XXXX format
   - ❌ **Service 2 Display**: Using null instead of "-" when empty

2. **Accounting Export Fields Missing**
   - ❌ **is_new_patient**: Boolean version of firstVisit for accounting
   - ❌ **waitTime**: Calculated wait time in minutes
   - ❌ **acknowledgedBy**: Who checked the patient in (vs ack_by)
   - ❌ **appointment_id**: Currently generates random UUID, should link to actual appointment

3. **Activity Logging Issues**
   - ❌ Using wrong schema (production uses activity_type, activity_description, metadata)

### 🔧 FIELD FORMAT ISSUES TO FIX

```javascript
// CURRENT TEST IMPLEMENTATION
const checkInRecord = {
    patient_name: checkinData.name.toUpperCase(), // ✅ Correct
    time_in: new Date().toLocaleTimeString('en-US', { 
        hour12: true,
        hour: '2-digit',
        minute: '2-digit'
    }), // ✅ Correct format
    sub_reason: secondaryService || '-', // ✅ Correct
}

// MISSING FIELDS NEEDED
const missingFields = {
    // For accounting export
    is_new_patient: firstVisit === 'YES', // Boolean for accounting
    waitTime: 0, // Will be calculated on dashboard
    acknowledgedBy: null, // Different from ack_by
    
    // Phone formatting
    phone: formatPhoneNumber(phoneNumber), // Must be XXX-XXX-XXXX
}

// PHONE FORMAT FUNCTION NEEDED
function formatPhoneNumber(phone) {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
        return `${cleaned.slice(0,3)}-${cleaned.slice(3,6)}-${cleaned.slice(6)}`;
    }
    return phone; // Return as-is if not 10 digits
}
```

### 📋 PRODUCTION DATA FLOW REQUIREMENTS

1. **Check-in saves to `patient_check_ins` table**
2. **Front desk dashboard reads from localStorage `allCheckins`**
3. **Accounting export expects these exact fields**:
   ```javascript
   {
       id: checkin.id,
       patient_name: checkin.name, // UPPERCASE
       phone: checkin.phone, // XXX-XXX-XXXX
       master_patient_id: checkin.master_patient_id,
       dateIn: checkin.dateIn,
       timeIn: checkin.timeIn,
       firstVisit: checkin.firstVisit, // YES/NO
       services: [primaryService, secondaryService],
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

### 🎯 ACTION ITEMS

1. **Add phone formatting function**
2. **Add is_new_patient boolean field**
3. **Initialize waitTime to 0**
4. **Add acknowledgedBy field (duplicate of ack_by)**
5. **Fix activity logger schema**
6. **Test complete flow with accounting export**

### 💡 RECOMMENDATIONS

1. **Create a unified check-in data model** that satisfies both database and display requirements
2. **Add validation for required formats** (phone, name case, service values)
3. **Test with actual accounting export flow** to ensure all fields are present
4. **Add comprehensive error handling** for missing or malformed data
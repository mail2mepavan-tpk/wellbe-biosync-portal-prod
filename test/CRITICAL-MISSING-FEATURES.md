# Critical Missing Features - Test vs Production

## 1. Wait Time Calculation ❌
**Production**: Shows "4h 25m" format
**Test**: Not calculating or displaying wait time
**Fix Needed**: Add wait time calculation from time_in

## 2. Phone Number Format ❌
**Production**: "248-555-1234" 
**Test**: Saves as "2485551234"
**Fix Needed**: Format phone with dashes before saving

## 3. Time Display Format ⚠️
**Production**: "09:55 AM"
**Test**: Currently correct but needs validation

## 4. Service Validation ❌
**Production**: Only allows specific services from list
**Test**: No validation
**Fix Needed**: Validate against allowed services array

## 5. Accounting Fields Missing ❌
```javascript
// CRITICAL fields production expects but test doesn't capture:
- practitioner_assignments: { "Chiropractic": "dr_silvio" }
- service_amounts: { "Chiropractic": 75 }
- service_tips: { "Massage": 20 }
- service_payments: { "Chiropractic": "cash" }
- payment_dates: { "Chiropractic": "2025-10-12" }
- treatment_times: { "Chiropractic": 30 }
- accounting_notes: { "Chiropractic": "note" }
```

## 6. Master Patient ID Format ❌
**Production**: "BW-12345" format
**Test**: Currently generating "BW-timestamp"
**Fix Needed**: Proper sequential BW-XXXXX format

## 7. Services Array Format ❌
**Production**: services: ["Chiropractic", "Massage"]
**Test**: Only saves primary/secondary as separate fields
**Fix Needed**: Create services array

## 8. Activity Logging ❌
**Production**: Logs every action to activity_logs
**Test**: Only logging check-in, not updates
**Fix Needed**: Complete activity logging

## 9. Export Metadata ❌
**Production**: Creates detailed export metadata
**Test**: No export functionality
**Fix Needed**: Add export system

## 10. Statistics Calculation ❌
**Production**: Shows waiting/being seen/completed/avg wait
**Test**: No statistics
**Fix Needed**: Add real-time statistics

## Action Items Before Production:

### High Priority (Breaks Integration):
1. ✅ Fix phone number formatting
2. ✅ Add practitioner assignment fields
3. ✅ Add accounting amount fields
4. ✅ Create services array
5. ✅ Fix master_patient_id format

### Medium Priority (Affects Display):
6. ✅ Add wait time calculation
7. ✅ Validate services
8. ✅ Add export functionality

### Low Priority (Enhancement):
9. ✅ Complete activity logging
10. ✅ Add statistics display
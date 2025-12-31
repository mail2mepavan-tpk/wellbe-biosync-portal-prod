# Future Implementation: Treatment Time Input Fields for Front Desk Dashboard

**Date Identified**: September 7, 2025  
**Priority**: HIGH - Affects daily accounting reports  
**Status**: Pending Implementation

## Problem Description

The Daily Accounting Report is correctly configured to display both service names and treatment times in the Patient Details section. However, treatment times are not being captured when patients are checked in/out at the front desk.

### Current Situation:
- Service names ARE being recorded ✓
- Practitioner assignments ARE being recorded ✓
- Payment information IS being recorded ✓
- **Treatment times are NOT being recorded** ✗

### Evidence:
From archived patient data (Sept 2-5, 2025), all patients show:
```json
{
  "services": ["Chiropractic"],
  "practitioner_assignments": {"Chiropractic": "dr_silvio"},
  "service_amounts": {"Chiropractic": 0},
  // Missing: "treatment_times": {"Chiropractic": "15"}
}
```

## Impact

1. **Daily Accounting Reports** - Treatment Time column shows blank
2. **Analytics** - Cannot track average treatment times per service
3. **Billing** - Some insurance requires treatment duration documentation
4. **Scheduling** - Cannot optimize appointment slots without duration data

## Solution Requirements

### 1. Front Desk Dashboard Updates

Add treatment time input fields when checking out patients:
- Must be service-specific (each service gets its own time)
- Should be required before marking patient complete
- Input in minutes (numeric only)
- Default values based on service type

### 2. Data Structure

The system expects:
```javascript
treatment_times: {
  "Chiropractic": "15",
  "Massage": "30",
  "IV Nutrition": "45"
}
```

### 3. UI/UX Considerations

- Add time input next to each service in checkout modal
- Pre-fill with common durations:
  - Chiropractic: 15 min
  - Massage: 30/60/90 min
  - IV Nutrition: 45 min
  - Cupping: 20 min
  - Dry Needling: 30 min

### 4. Files to Modify

1. **Front Desk Dashboard** (`/front-desk-dashboard.html`)
   - Add treatment time inputs to patient checkout modal
   - Update data structure when saving

2. **Export to Accounting** (`/accounting/export-review.html`)
   - Verify treatment times are included in export

3. **Archive System**
   - Ensure treatment times are preserved in archives

## Implementation Steps

1. **Phase 1**: Add UI elements
   - Create treatment time input fields
   - Add validation (numeric, reasonable ranges)
   - Show in patient detail modal

2. **Phase 2**: Data persistence
   - Save treatment times to patient record
   - Include in export data structure
   - Preserve in archives

3. **Phase 3**: Reporting
   - Verify Daily Accounting Report displays times
   - Add to analytics dashboard
   - Create average treatment time report

## Testing Checklist

- [ ] Treatment times can be entered for each service
- [ ] Times are saved with patient record
- [ ] Times appear in Export Review
- [ ] Times display in Daily Accounting Report
- [ ] Times are preserved in archives
- [ ] Analytics can calculate averages

## Notes

- User reported: "The daily accounting report under the patient details, it's not showing the service or treatment time"
- Investigation revealed the display code is correct, but data is missing at source
- This is a data capture issue, not a display issue

## Related Files

- `/check-front-desk-treatment-times.html` - Diagnostic tool
- `/check-accounting-patient-data.html` - Data verification tool
- `/accounting/daily-entry.html` - Report display (lines 1143-1145)
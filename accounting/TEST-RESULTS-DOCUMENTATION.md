# Accounting System Test Results Documentation

## Overview
This document describes the comprehensive test suite for the Be Well accounting system, covering all critical workflows from patient check-in through final accounting reports.

## Test Suite Components

### 1. Data State Check
**Purpose**: Verify all required localStorage keys exist for today's accounting data.

**What it tests**:
- Export data (`accounting_export_YYYY-MM-DD`)
- Final data (`accounting_final_YYYY-MM-DD`) - REQUIRED
- Archive data (`accounting_archive_YYYY-MM-DD`)
- All check-ins data
- Selected location

**Pass Criteria**: Final data must exist for Daily Entry to work.

### 2. Data Normalization Test
**Purpose**: Verify data transformation between Export Review and Daily Entry formats.

**Export Format Structure**:
```javascript
{
  checkins: [{
    name: "Patient Name",
    phone: "(248) 555-1111",
    timeIn: "09:00 AM",
    services: [{
      name: "Service Name",
      practitioner: "Dr. Name",
      price: 100,
      tip: 20
    }],
    paymentMethod: "Cash",
    newPatient: "YES"
  }]
}
```

**Daily Entry Format Structure**:
```javascript
{
  version: 1,
  date: "YYYY-MM-DD",
  location: "Birmingham",
  checkins: [{
    patientName: "Patient Name",
    practitioner: "Dr. Name",
    serviceName: "Service Name",
    category: "Chiropractic",
    duration_min: null,
    quantity: 1,
    price: 100,
    tip: 20,
    paymentMethod: "Cash",
    timeIn: "09:00 AM",
    isNew: true
  }],
  totals: {
    serviceRevenue: 100,
    tips: 20,
    grandTotal: 120
  }
}
```

### 3. Timezone Handling Test
**Purpose**: Ensure consistent Eastern Time usage across all pages.

**Critical Issue**: If browser local time differs from Eastern Time after 8 PM, dates can mismatch causing "No Data Available".

**What it tests**:
- Browser local date vs Eastern Time date
- Proper date key generation
- Timezone conversion handling

### 4. Location Filtering Test
**Purpose**: Verify location-based data separation works correctly.

**Locations tested**:
- Birmingham
- Berkley (note: sometimes spelled "Berkeley")  
- UWM

**Key format**: `accounting_final_YYYY-MM-DD_LocationName`

### 5. Export Function Test
**Purpose**: Test the export workflow saves data correctly.

**What it tests**:
- Export data creation
- Normalization process
- Saving to both base and location-specific keys
- Data structure integrity

### 6. Daily Entry Loader Test
**Purpose**: Verify Daily Entry can read data from multiple sources.

**Keys checked** (in order):
1. `accounting_final_YYYY-MM-DD`
2. `accounting_final_YYYY-MM-DD_Location`
3. `accounting_export_YYYY-MM-DD`
4. `accounting_normalized_YYYY-MM-DD`

**Fallback logic**: If specific format not found, scans all localStorage for matching data.

### 7. Data Integrity Check
**Purpose**: Ensure data consistency across the entire workflow.

**What it verifies**:
- All data keys exist
- Same number of patients across formats
- Dates match
- Locations match
- Calculated totals present

## Common Issues & Solutions

### Issue 1: "No Data Available" in Daily Entry
**Cause**: Missing `accounting_final_YYYY-MM-DD` key.

**Solution**: 
1. Click "Fix Missing Final Data" button
2. Or run in console: `localStorage.setItem('accounting_final_2025-09-05', localStorage.getItem('accounting_export_2025-09-05'))`

### Issue 2: Date Mismatch
**Cause**: Export Review uses Eastern Time, but Daily Entry gets browser local time.

**Solution**: Ensure all pages use Eastern Time calculation:
```javascript
function easternISO(d = new Date()) {
    const s = new Date(d.toLocaleString('en-US', {timeZone: 'America/New_York'}));
    const y = s.getFullYear();
    const m = String(s.getMonth() + 1).padStart(2, '0');
    const day = String(s.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}
```

### Issue 3: Location Not Showing Data
**Cause**: Location name mismatch or missing location-specific key.

**Solution**: Save data to both base and location keys:
```javascript
localStorage.setItem(`accounting_final_${date}`, data);
localStorage.setItem(`accounting_final_${date}_${location}`, data);
```

### Issue 4: Field Name Mismatches
**Original Issue**: Export Review had different field names than Daily Entry expected.

**Solution Applied**: Normalizer functions map between formats:
- `name` → `patientName`
- `services[].service` → `serviceName`
- `services[].paymentAmount` → `price`
- `newPatient: "YES"` → `isNew: true`

## Critical Data Flow

1. **Front Desk Dashboard** → Creates check-in records
2. **Send to Accounting** → Saves as `accounting_export_YYYY-MM-DD`
3. **Export Review** → Loads export data, allows editing
4. **Export to Accounting** → Normalizes and saves as `accounting_final_YYYY-MM-DD`
5. **Daily Entry** → Reads final data and displays report

## Validation Checklist

Before going to Daily Entry, ensure:
- [ ] Export Review shows correct patient count
- [ ] All patients have practitioners assigned
- [ ] Payment methods are set
- [ ] Export button was clicked (shows success message)
- [ ] Using same computer/browser for entire workflow
- [ ] Date matches today (Eastern Time)
- [ ] Correct location selected

## Emergency Recovery

If all else fails, use the comprehensive fix in Daily Entry console:
```javascript
// Copy the fix script from test-accounting-system.html fixDailyEntryDisplay() function
```

This script:
1. Finds any accounting data in localStorage
2. Normalizes it to Daily Entry format
3. Saves to all required keys
4. Forces Daily Entry to display the data

## Test Automation

Run all tests at once:
1. Open `/test-accounting-system.html`
2. Click "Run All Tests"
3. Review summary for any failures
4. Use fix tools as needed

## Best Practices

1. **Always test after changes**: Run the test suite after any accounting system modifications
2. **Use Eastern Time**: All date calculations should use Eastern Time
3. **Save to multiple keys**: Always save to both base and location-specific keys
4. **Validate before export**: Ensure all data is complete before exporting
5. **Keep data structures consistent**: Use normalizer functions for format conversion
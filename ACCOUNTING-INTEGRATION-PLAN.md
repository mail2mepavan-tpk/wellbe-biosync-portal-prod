# Accounting Integration Plan - Be Well LifeStyle Centers

## Phase 1: Easy Fixes (Completed Analysis - 1-2 days)

### 1. ✅ Service Column in Patient Details (DIAGNOSED)
**Issue**: Service column shows empty in Daily Accounting Report
**Root Cause**: Services data exists but may have empty strings
**Fix**: Need to ensure services array contains actual service names from front desk
**Status**: Ready to implement
**Impact**: None - display only change

### 2. Add CHT Count to Service Summary (EASY - 2 hours)
**Current**: CHT (Colon Hydrotherapy) not included in counts
**Fix**: Add CHT to service summary calculations
**Files**: `daily-entry.html` - add CHT to service counting logic
**Impact**: None - additive only

### 3. Fix Massage Count to Exclude Missed (EASY - 2 hours)
**Current**: Includes all massages regardless of status
**Fix**: Filter out appointments with status "missed" or "no-show"
**Files**: `daily-entry.html` - add status filter to massage count
**Impact**: None - more accurate counting

## Phase 2: Medium Complexity (3-5 days)

### 4. Payment Date for Square Pre-payments
**Current**: Shows service date, not payment date
**Need**: Add payment_date field tracking
**Files**: 
- `front-desk-dashboard.html` - capture payment date
- `daily-entry.html` - display payment date
**Impact**: Requires adding new data field

### 5. Sort by Practitioner
**Current**: Sorted by time
**Need**: Group patients under practitioner names
**Approach**: Add grouping/sorting toggle
**Impact**: Display change only

### 6. Duplicate Patient Prevention
**Current**: Some patients appear twice
**Diagnosis Needed**: Check with Gaby for specific examples
**Likely Cause**: Multiple services or payment methods

## Phase 3: Advanced Features (1-2 weeks)

### 7. Practitioner Hours Report
**New Feature**: Automated payroll summary
- Hours worked per practitioner
- Patient count
- Service breakdown
- Export to CSV/Excel

### 8. Life-to-Date Dashboard
**New Feature**: Cumulative statistics
- Running totals by location/service
- Historical trends
- Insurance allocation calculations

### 9. Square Payment Reconciliation
**New Feature**: Match Square transactions to appointments
- Import Square data
- Auto-match by amount/date
- Flag discrepancies

## Testing Tool Created
`/test-accounting-services.html` - Diagnostic tool to check archive data

## Next Immediate Steps:
1. Run diagnostic tool to confirm services data structure
2. Implement service column fix
3. Add CHT count
4. Fix massage count filtering

## Risk Assessment:
- All Phase 1 changes: **ZERO RISK** (display only)
- Phase 2 changes: **LOW RISK** (new fields, no data loss)
- Phase 3 changes: **MEDIUM RISK** (requires testing)

## Rollback Plan:
- All original files preserved
- Each feature has on/off capability
- Backup created at: `/backups/accounting-integration-[timestamp]/`
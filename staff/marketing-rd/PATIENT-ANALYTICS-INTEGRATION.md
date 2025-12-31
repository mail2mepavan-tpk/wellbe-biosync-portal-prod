# Patient Analytics Integration - Marketing R&D Dashboard

## Overview
This document describes the **READ-ONLY** patient analytics integration for the Marketing R&D Dashboard. All queries are non-destructive SELECT operations only.

## Data Source
- **Database**: Supabase (PostgreSQL)
- **Primary Table**: `patient_checkins`
- **Secondary Table**: `retention_analytics`
- **Access**: READ-ONLY via SELECT queries
- **No writes, updates, or deletes are performed**

## Architecture

### 1. Patient Analytics Module (`patient-analytics.js`)
A dedicated module that provides read-only access to patient data:

```javascript
// All functions return READ-ONLY data
PatientAnalytics.getNewPatients(startDate, endDate, location, service)
PatientAnalytics.getReturningPatients(startDate, endDate, location, service)
PatientAnalytics.getVisitsByService(startDate, endDate, location)
PatientAnalytics.getRetentionRate(startDate, endDate, location)
PatientAnalytics.getDailyVisitTrends(days, location)
PatientAnalytics.getLocationComparison(startDate, endDate)
```

### 2. Query Safety Features
- **Query Timeout**: 5-second maximum execution time
- **Query Caching**: 5-minute cache for expensive queries
- **Error Handling**: All errors logged but don't break the app
- **Query Logging**: All queries logged to console for debugging

### 3. Performance Optimizations
- Results cached for 5 minutes to reduce database load
- Queries use indexes on `date_in`, `location`, and `is_deleted`
- Aggregations done in JavaScript to avoid complex SQL

## Analytics Available

### Patient Metrics
1. **New Patients**: First-time visitors by date range
2. **Returning Patients**: Repeat visitors by date range
3. **Total Visits**: Combined new + returning
4. **Retention Rate**: Percentage of patients who return

### Service Analytics
- Visit counts by service type (Chiro, Massage, IV, etc.)
- Service popularity trends
- Cross-service utilization

### Location Analytics
- Patient distribution across Birmingham, Berkley, UWM
- Location-specific retention rates
- Comparative performance metrics

### Trend Analysis
- Daily visit patterns over last 30 days
- New vs returning patient trends
- Growth/decline indicators

## Implementation Details

### Files Created
1. **`js/patient-analytics.js`**: Core analytics module (READ-ONLY queries)
2. **`js/analytics-production.js`**: Production version with patient data
3. **`analytics-production.html`**: Updated UI with patient metrics

### Security Measures
- No write permissions to patient data
- All queries filtered by `is_deleted = false`
- No access to sensitive fields (phone numbers partially shown)
- Role-based UI elements (ROI hidden for non-managers)

### Query Examples

**Get New Patients (READ-ONLY)**:
```javascript
const { data, error } = await supabase
    .from('patient_checkins')
    .select('id, name, date_in, time_in, reason, location')
    .eq('first_visit', 'YES')
    .eq('is_deleted', false)
    .gte('date_in', startDate)
    .lte('date_in', endDate);
```

**Calculate Retention (READ-ONLY)**:
```javascript
// Groups visits by patient to calculate return rate
// No database modifications, only calculations
const retentionRate = (returningPatients / totalPatients) * 100;
```

## Testing Instructions

### 1. Access the Analytics Module
- Navigate to `/staff/marketing-rd/analytics.html`
- Must be logged in as Manager or Admin

### 2. Verify Read-Only Behavior
- Change date ranges and observe data updates
- Export data to CSV (no database changes)
- All actions should only display data, never modify

### 3. Check Performance
- Monitor browser console for query logs
- Verify cache is working (subsequent loads faster)
- Ensure no timeout errors

### 4. Validate Data Accuracy
- Cross-reference with Front Desk Dashboard
- Verify location filtering works correctly
- Check service categorization is accurate

## Deployment Steps

1. **Deploy Analytics Module**:
   ```bash
   # Files to deploy:
   - js/patient-analytics.js
   - js/analytics-production.js  
   - analytics-production.html
   ```

2. **Update Analytics Page**:
   - Replace `analytics.js` with `analytics-production.js`
   - Or update existing to include patient data calls

3. **Test in Staging**:
   - Verify all queries are SELECT only
   - Confirm no performance degradation
   - Test with different date ranges

## Rollback Plan

If any issues occur:
1. Revert to sandbox analytics.js
2. Remove patient-analytics.js script tag
3. Clear browser cache
4. No database changes to undo (READ-ONLY)

## Future Enhancements

### Phase 1 (Current)
- ✅ Basic patient metrics
- ✅ Service breakdown
- ✅ Location comparison
- ✅ CSV export with patient data

### Phase 2 (Planned)
- Practitioner performance metrics
- Appointment no-show analysis
- Revenue by service (if data available)
- Patient journey visualization

### Phase 3 (Future)
- Predictive analytics
- Cohort analysis
- Automated insights
- API for external reporting

## Important Notes

1. **This integration is READ-ONLY** - no patient data is ever modified
2. **Performance impact is minimal** due to caching and query optimization
3. **Data privacy maintained** - no full phone numbers or sensitive info exposed
4. **Existing operations unaffected** - completely isolated from check-in system

## Support

For questions or issues:
1. Check browser console for query logs
2. Verify Supabase connection is active
3. Ensure user has proper role (Manager/Admin)
4. Review this documentation

---

**Integration completed by**: Claude (AI Assistant)  
**Date**: January 20, 2025  
**Status**: Ready for Testing
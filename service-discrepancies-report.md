# BeWell System Service Discrepancies Report

## Overview
This report documents the discrepancies in service names and available services across different parts of the BeWell system.

## 1. Analytics Page Service Filter Options
**Location:** `/staff/marketing-rd/analytics-production.html` (lines 56-65)

Available services:
- Chiropractic
- Massage
- Colon Hydrotherapy
- Vitamin Injections
- Dry Needling
- Cupping
- Blood Labs
- Consultation

## 2. Patient Analytics JavaScript SERVICE_CATEGORIES Mapping
**Location:** `/staff/marketing-rd/js/patient-analytics.js` (lines 22-34)

Service mappings:
```javascript
SERVICE_CATEGORIES: {
    'chiro': 'Chiropractic',
    'massage': 'Massage Therapy',  // ⚠️ Different: "Massage Therapy" vs "Massage"
    'colon': 'Colon Hydrotherapy',
    'iv': 'IV Therapy',  // ⚠️ Not in analytics filter
    'dry': 'Dry Needling',
    'cupping': 'Cupping',
    'lab': 'Lab Analysis',  // ⚠️ Different: "Lab Analysis" vs "Blood Labs"
    'cafe': 'Café',  // ⚠️ Not in analytics filter or other systems
    'injections': 'Injections',  // ⚠️ Different: "Injections" vs "Vitamin Injections"
    'biosync': 'BioSync',  // ⚠️ Not in analytics filter
    'totaltransformation': 'Total Transformation'  // ⚠️ Not in analytics filter
}
```

## 3. Front Desk Dashboard Services
**Location:** `/front-desk-dashboard.html` (lines 746-759 and repeated at 766-779)

Available services:
- Chiropractic
- Massage
- Missed Massage - Filled  // ⚠️ Not in other systems
- Missed Massage - Not Filled  // ⚠️ Not in other systems
- Dry Needling
- Cupping
- IV Therapy
- Vitamin Injections
- Blood Labs
- Consultations  // ⚠️ Plural vs singular "Consultation" in analytics
- BioSync Consultation  // ⚠️ Different: "BioSync Consultation" vs "BioSync"
- Total Transformation
- Colon Hydrotherapy
- Other

## 4. Kiosk/Check-in Page Services
**Location:** `/patient-checkin.html` (lines 873-885 and repeated at 895-907)

Available services:
- Chiropractic
- Massage
- Dry Needling
- Cupping
- IV Therapy
- Vitamin Injections
- Blood Labs
- Consultations  // ⚠️ Plural
- BioSync Consultation
- Total Transformation
- Colon Hydrotherapy
- Other

## Key Discrepancies Summary

### 1. **Service Name Variations:**
- **Massage**: "Massage" vs "Massage Therapy"
- **Labs**: "Blood Labs" vs "Lab Analysis"
- **Injections**: "Vitamin Injections" vs "Injections"
- **Consultations**: "Consultation" (singular) vs "Consultations" (plural)
- **BioSync**: "BioSync" vs "BioSync Consultation"

### 2. **Services Missing from Analytics Filter:**
- IV Therapy
- BioSync/BioSync Consultation
- Total Transformation
- Café (only in patient-analytics.js)

### 3. **Services Only in Front Desk Dashboard:**
- Missed Massage - Filled
- Missed Massage - Not Filled

### 4. **Services Missing from Check-in Systems:**
- Café (only in patient-analytics.js SERVICE_CATEGORIES)

### 5. **"Other" Option:**
- Present in Front Desk Dashboard and Kiosk
- Not present in Analytics filter or SERVICE_CATEGORIES mapping

## Recommendations

1. **Standardize Service Names:** 
   - Choose either "Massage" or "Massage Therapy" and use consistently
   - Choose either "Consultation" or "Consultations" and use consistently
   - Choose either "Vitamin Injections" or "Injections" and use consistently
   - Choose either "Blood Labs" or "Lab Analysis" and use consistently

2. **Align Service Lists:**
   - Add missing services to analytics filter (IV Therapy, BioSync Consultation, Total Transformation)
   - Determine if "Missed Massage" variants should be in all systems or just Front Desk
   - Decide if Café service should be available in check-in systems

3. **Update SERVICE_CATEGORIES Mapping:**
   - Align the mapped values with the standardized service names
   - Add any missing service mappings

4. **Consider Creating a Central Service Configuration:**
   - Define all services in one place and reference from all systems
   - This would prevent future discrepancies
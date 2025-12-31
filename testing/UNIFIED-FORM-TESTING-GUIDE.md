# Unified Form System - Testing Guide

## 🚀 Quick Start

Open the demo page to test all entry points:
```
/testing/demo-entry-points.html
```

## 📋 What's Been Built

### 1. **Unified Form (`unified-form-prototype.html`)**
- Single form containing ALL service sections
- Dynamic show/hide based on service selection
- Uses EXACT content from your existing 7 forms
- No new fields added - only existing content

### 2. **Smart Service Selection**
- URL parameter support for pre-selection
- "Are you interested in other services?" question
- Checkbox selection for additional services
- Staff can send multi-service forms

### 3. **Form Manager (`unified-form-manager.js`)**
- Handles all dynamic behavior
- Validates only visible sections
- Maintains form state
- Progress tracking
- Auto-save functionality

## 🧪 Testing Scenarios

### Scenario 1: Single Service from Homepage
1. Open: `unified-form-prototype.html?service=chiropractic`
2. Expected behavior:
   - Chiropractic pre-selected
   - Shows "interested in other services?" question
   - If NO: Only shows Chiropractic sections
   - If YES: Shows checkboxes for other services

### Scenario 2: Multiple Services from Staff Portal
1. Open: `unified-form-prototype.html?services=chiropractic,massage`
2. Expected behavior:
   - Both services pre-selected
   - Shows all sections for both services
   - Progress bar includes all steps

### Scenario 3: Pre-filled Patient Data
1. Open: `unified-form-prototype.html?service=massage&first_name=John&last_name=Doe`
2. Expected behavior:
   - Personal info pre-filled
   - Can still select additional services

## 📊 Service Mapping

| Service | Code | Form Sections |
|---------|------|---------------|
| Chiropractic | `chiropractic` | Symptoms, Medical History, Insurance, Consents |
| Massage | `massage` | Health History, Preferences, Consent |
| Cupping | `cupping` | Health History, Skin Conditions, Consent |
| Dry Needling | `dry-needling` | Health History, Trigger Points, Consent |
| Colon Therapy | `colon-therapy` | Medical History, Contraindications, Consent |
| IV/NAD+/Vitamins/Peptides | `iv-therapy` | Medical History, Specifics, Risks |
| Blood & Urine | `blood-urine` | Testing Details, Medical History, Consent |

## ✅ What Works

1. **Dynamic Section Display**
   - Only shows sections for selected services
   - Hides irrelevant content

2. **Smart Validation**
   - Only validates visible fields
   - Skips hidden service sections

3. **Progress Tracking**
   - Adjusts steps based on selected services
   - Shows current position

4. **Form State**
   - Saves data to localStorage
   - Recovers from browser refresh

5. **Multiple Entry Points**
   - Single service from website
   - Multiple services from staff portal
   - Direct URL access

## 🔧 Technical Details

### URL Parameters
```
?service=chiropractic              // Single service
?services=massage,cupping          // Multiple services
?first_name=John                   // Pre-fill data
?email=john@example.com           // Pre-fill email
?mobile_phone=(555)123-4567       // Pre-fill phone
```

### Form Submission
- Each service submits as separate form
- Maintains original `form_type` values
- Compatible with existing database
- No backend changes needed

### JavaScript Events
```javascript
// Service selection changed
UnifiedFormManager.updateSelectedServices()

// Form navigation
UnifiedFormManager.nextStep()
UnifiedFormManager.previousStep()

// Form submission
UnifiedFormManager.submitForm()
```

## 🐛 Known Limitations (Testing Phase)

1. **No actual submission** - Currently logs to console
2. **Basic styling** - Focus on functionality
3. **Limited error handling** - Will be enhanced
4. **No email integration** - Placeholder for now

## 📝 Testing Checklist

- [ ] Single service selection works
- [ ] Multiple service selection works
- [ ] Additional services question appears
- [ ] Service sections show/hide correctly
- [ ] Progress bar updates accurately
- [ ] Validation only on visible fields
- [ ] Pre-fill from URL works
- [ ] Form state persists on refresh
- [ ] All service combinations tested
- [ ] Mobile responsive layout

## 🚦 Next Steps

Once testing is complete and approved:

1. **Integration**
   - Replace individual forms with unified form
   - Update homepage links
   - Modify staff portal

2. **Backend**
   - Ensure form handler compatibility
   - Test database submissions
   - Verify email notifications

3. **Enhancement**
   - Add sophisticated validation
   - Implement conditional logic
   - Add progress saving
   - Enhanced error handling

## 💡 Quick Tips

- Use Chrome DevTools to see console logs
- Check Network tab for form submissions
- Test on different screen sizes
- Try edge cases (no services, all services)
- Refresh page to test state recovery

---

**Testing URL**: Open `/testing/demo-entry-points.html` to start testing!
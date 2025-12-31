# Unified Form Implementation Guide

## 🚀 Overview

The unified intake form system allows patients to complete ONE form for multiple services while maintaining all existing individual forms as backup.

## 📁 File Structure

```
/forms/
├── unified-intake-form.html          (NEW - One form for all services)
├── chiropractic-intake-multistep.html (KEPT - Backup/fallback)
├── massage-intake-multistep.html      (KEPT - Backup/fallback)
├── cupping-consent-multistep.html     (KEPT - Backup/fallback)
├── dry-needling-consent-multistep.html (KEPT - Backup/fallback)
├── colon-therapy-consent-multistep.html (KEPT - Backup/fallback)
├── iv-therapy-consent-multistep.html   (KEPT - Backup/fallback)
└── blood-urine-consent-multistep.html  (KEPT - Backup/fallback)

/js/
└── unified-form-manager.js            (NEW - Handles dynamic behavior)

/staff/
└── send-intake-forms.html             (NEW - Staff can choose form type)
```

## 🔄 Implementation Strategy

### Phase 1: Soft Launch (Current)
- ✅ Unified form created and functional
- ✅ All individual forms remain unchanged
- ✅ Staff can choose which system to use
- ✅ No changes to patient-facing website yet

### Phase 2: Gradual Rollout
1. Update homepage service links one at a time
2. Monitor for issues
3. Maintain ability to revert instantly

### Phase 3: Full Implementation
- All service links use unified form
- Individual forms kept for emergency use only

## 🎯 How It Works

### For Patients:
1. Click any service on homepage
2. Unified form opens with that service pre-selected
3. Can add additional services if needed
4. Submit once for all services

### For Staff:
1. Go to `/staff/send-intake-forms.html`
2. Choose "Unified Form" or "Individual Forms"
3. Select services needed
4. Generate and send link

## 🔧 URL Parameters

### Single Service:
```
/forms/unified-intake-form.html?service=chiropractic
```

### Multiple Services:
```
/forms/unified-intake-form.html?services=chiropractic,massage,iv-therapy
```

### With Patient Data:
```
/forms/unified-intake-form.html?service=massage&first_name=John&last_name=Doe
```

## 🚨 Fallback Procedures

If the unified form has issues:

### Quick Fix:
1. Staff can immediately switch to individual forms
2. No website changes needed
3. Patients complete forms as before

### Homepage Revert:
If needed, update service links back to individual forms:

```html
<!-- Current (Unified) -->
<a href="/forms/unified-intake-form.html?service=chiropractic">Book Chiropractic</a>

<!-- Revert to (Individual) -->
<a href="/forms/chiropractic-intake-multistep.html">Book Chiropractic</a>
```

## 📊 Database Compatibility

The unified form maintains 100% compatibility:
- Each service submits with its original `form_type`
- No database changes required
- Form viewers work without modification

## 🧪 Testing Checklist

Before going live:
- [ ] Test each service individually
- [ ] Test multiple service combinations
- [ ] Verify form submission works
- [ ] Check data appears in form viewers
- [ ] Test on mobile devices
- [ ] Verify email notifications work

## 🔄 Update Homepage Links

When ready to switch a service to unified form:

```html
<!-- Old -->
<a href="/forms/chiropractic-intake-multistep.html" class="btn">Book Now</a>

<!-- New -->
<a href="/forms/unified-intake-form.html?service=chiropractic" class="btn">Book Now</a>
```

## 📋 Service Codes Reference

| Service | URL Code | Original Form |
|---------|----------|---------------|
| Chiropractic | `chiropractic` | chiropractic-intake-multistep.html |
| Massage | `massage` | massage-intake-multistep.html |
| Cupping | `cupping` | cupping-consent-multistep.html |
| Dry Needling | `dry-needling` | dry-needling-consent-multistep.html |
| Colon Therapy | `colon-therapy` | colon-therapy-consent-multistep.html |
| IV/NAD+/Peptides | `iv-therapy` | iv-therapy-consent-multistep.html |
| Blood & Urine | `blood-urine` | blood-urine-consent-multistep.html |

## ⚡ Quick Commands

### Test Unified Form:
```bash
# Open in browser
open /forms/unified-intake-form.html?service=chiropractic

# Test submission
# Fill form and check console for submission data
```

### Monitor Usage:
Check Netlify Functions log to see which forms are being submitted.

## 🆘 Emergency Contacts

If issues arise:
- Check browser console for JavaScript errors
- Review Netlify Functions logs
- Verify form handler is processing correctly
- Switch to individual forms if needed

---

**Remember**: The beauty of this system is that all original forms remain untouched. You can switch between unified and individual forms instantly without any risk.
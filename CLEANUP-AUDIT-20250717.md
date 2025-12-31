# BE WELL WEBSITE CLEANUP AUDIT REPORT
**Date:** July 17, 2025  
**Version:** v2.9.9-pre-cleanup-20250717-143505  
**Total Files Audited:** 146 HTML files  
**Files to Keep:** 59 (including checkout.html)  
**Files to Remove:** 87  

## RECOVERY INFORMATION
**Git Tag:** v2.9.9-pre-cleanup-20250717-143505  
**Recovery Command:** `git checkout v2.9.9-pre-cleanup-20250717-143505`

## FILES TO BE DELETED

### 1. OLD AUTHENTICATION SYSTEM (12 files)
These use the old staff-auth.html system and have secure- replacements:
- admin-dashboard.html → (replaced by secure-admin-dashboard.html)
- admin-settings.html → (replaced by secure-admin-settings.html)
- admin-simple.html
- admin.html
- member-portal.html → (replaced by secure-member-portal.html)
- patient-retention-analytics-legacy.html
- patient-retention-analytics-secure.html
- staff-admin-dashboard.html → (replaced by secure-staff-admin-dashboard.html)
- staff-auth.html → (replaced by secure-login.html)
- staff-portal-clean.html → (replaced by secure-staff-portal.html)
- front-desk-dashboard-uwm.html
- patient-checkin-uwm.html

### 2. SANDBOX TEST DIRECTORY (5 files)
Complete test environment no longer needed:
- sandbox-auth-portal/admin-dashboard.html
- sandbox-auth-portal/admin-settings.html
- sandbox-auth-portal/member-portal.html
- sandbox-auth-portal/secure-login.html
- sandbox-auth-portal/staff-portal-clean.html

### 3. BEWELL-WEBSITE-FINAL DIRECTORY (17 files)
Complete duplicates of root files:
- bewell-website-final/biosync.html
- bewell-website-final/chiropractic.html
- bewell-website-final/colon-hydrotherapy.html
- bewell-website-final/cupping.html
- bewell-website-final/dry-needling.html
- bewell-website-final/gift-cards.html
- bewell-website-final/index.html
- bewell-website-final/injections.html
- bewell-website-final/iv-therapy.html
- bewell-website-final/lab-analysis.html
- bewell-website-final/massage.html
- bewell-website-final/nad-iv.html
- bewell-website-final/peptides.html
- bewell-website-final/physiotherapy.html
- bewell-website-final/success.html
- bewell-website-final/thank-you.html
- bewell-website-final/transformation-hub.html

### 4. BIOSYNC VARIATIONS (5 files)
Old versions, keeping only biosync.html:
- biosync-agentforce.html
- biosync-complete.html
- biosync-enhanced.html
- biosync-form.html
- biosync-working.html

### 5. TEST AND DEBUG FILES (29 files)
- check-env-vars.html
- check-local-users.html
- check-notes-data.html
- debug-notes.html
- diagnose-notes-issue.html
- supabase-diagnostics.html
- test-api-direct.html
- test-create-note.html
- test-key-validation.html
- test-notes-connection.html
- test-sjc543-login.html
- test-supabase-connection.html
- test-supabase-direct.html
- verify-complete-backup-status.html
- verify-notes-working.html
- fix-notes-now.html
- fix-supabase-now.html
- force-cache-clear.html
- notes-temp-fix.html
- notes-direct.html
- notes-fresh.html
- notes-no-auth.html
- patient-checkin-supabase.html
- EMERGENCY-BACKUP-NOW.html
- SECURITY-AUDIT-REPORT.html
- jwt-decoder.html
- cloud-notes.html
- notes-broken-backup.html
- checkout-backup.html

### 6. ACTIVE FILES DISCOVERED (1 file)
DO NOT DELETE - Still in use:
- checkout.html (linked from shop.html for checkout process)

## FILES BEING KEPT (58 files)

### Core Website (35 files)
- index.html, biosync.html, all service pages
- book-an-appointment.html, booking-screening.html
- membership-purchase.html, membership-success.html
- shop.html, shop-success.html
- gift-cards.html, success.html, thank-you.html
- privacy-policy.html, terms-of-service.html

### Secure Portal System (7 files)
- secure-login.html
- secure-staff-portal.html
- secure-member-portal.html
- secure-admin-dashboard.html
- secure-admin-settings.html
- secure-staff-management.html
- secure-staff-admin-dashboard.html

### Operational Tools (16 files)
- task-management-v2.html
- patient-retention-analytics.html
- notes.html
- checklist-hub.html
- front-desk-dashboard.html
- patient-checkin.html
- simple-inventory.html
- orders-dashboard.html
- cafe-operations-portal.html
- backup-monitoring-dashboard.html
- howto-templates.html
- texting-templates.html
- inventory-management.html
- recipe-inventory-tracker.html
- unified-checkin.html
- front-desk-checklist.html

## VERIFICATION STEPS BEFORE DELETION
1. Confirm no active links to files marked for deletion
2. Verify all secure- replacements are working
3. Test all major workflows in secure portal
4. Confirm git tag is successfully created for recovery

## POST-CLEANUP TASKS
1. Update any remaining references to old files
2. Clean up related CSS/JS files if applicable
3. Update documentation
4. Test full site functionality
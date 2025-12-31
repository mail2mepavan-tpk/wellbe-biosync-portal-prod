# Total Transformation (TT) System - Comprehensive Documentation

## System Overview

The Total Transformation (TT) system is a 12-week personalized health optimization program integrated into the Be Well website. It uses AI (Claude) to generate customized weekly transformation plans based on patient intake data and ongoing progress tracking.

**Created:** August 10-17, 2025  
**Status:** Ready for production deployment  
**Platform:** Netlify Functions + Supabase + Anthropic Claude API

## 1. All TT-Related Files

### HTML Files (Patient-Facing)
- `/tt/intake.html` - Public intake form with Cloudflare Turnstile
- `/tt/follow-up.html` - Token-secured weekly follow-up form
- `/tt/week.html` - Weekly check-in form
- `/tt/start.html` - Redirect page to intake form

### HTML Files (Staff-Facing)
- `/staff/tt-reports.html` - Main dashboard for TT patient management
- `/staff/tt-report-editor.html` - Edit patient reports and add notes
- `/staff/tt-diagnostic.html` - System diagnostics and troubleshooting
- `/staff/tt-document-upload.html` - Upload patient documents
- `/staff/tt-cleanup.html` - Clean up test patients
- `/staff/tt-reports-with-delete.html` - Reports with delete functionality
- `/staff/tt-reports-v1-backup.html` - Backup of v1 reports

### JavaScript/Netlify Functions
**Core Handlers:**
- `tt-intake-handler-secure.js` - Main intake processor with HMAC/Turnstile validation
- `tt-intake-handler.js` - Original intake handler
- `tt-intake-handler-simple.js` - Simplified version for testing

**AI & Plan Generation:**
- `tt-generate-week.js` - Generate weekly transformation plans
- `tt-ai-analyze-instructions.js` - AI analysis of patient instructions
- `tt-generate-ai-report.js` - Generate AI-powered reports
- `tt-plan-linter.js` - Validate plans against business rules
- `tt-grocery-from-meals.js` - Generate grocery lists from meal plans
- `tt-next-week-from-checkin.js` - Generate next week based on check-in

**Follow-up & Check-ins:**
- `tt-weekly-followup.js` - Process weekly follow-ups
- `tt-weekly-followup-secure.js` - Secure version with validation
- `tt-generate-followup-token.js` - Create secure tokens for follow-ups
- `tt-send-followup-email.js` - Email follow-up links
- `tt-create-week-link.js` - Create weekly check-in links
- `tt-validate-week-token.js` - Validate check-in tokens
- `tt-submit-week.js` - Submit weekly check-ins

**Data Management:**
- `tt-get-intake.js` - Retrieve intake data
- `tt-update-intake.js` - Update intake records
- `tt-delete-intake.js` - Delete intake records
- `tt-delete-patient.js` - Delete patient and all related data
- `tt-cleanup-patient.js` - Clean up patient data
- `tt-cleanup-scheduled.js` - Scheduled cleanup tasks
- `tt-backfill-data.js` - Backfill missing data

**Document & Version Management:**
- `tt-document-handler.js` - Handle document uploads
- `tt-upload-file.js` - File upload processor
- `tt-create-version.js` - Create plan versions
- `tt-render-week.js` - Render weekly plans as HTML

**Testing & Debugging:**
- `tt-test-minimal.js` - Minimal test function
- `tt-test-simple.js` - Simple test scenarios
- `tt-debug-steps.js` - Debug step-by-step
- `tt-db-ping.js` - Database connectivity test

### SQL Files
**Core Schema:**
- `tt-database-schema.sql` - Main database tables and structure
- `tt-structured-plans-migration.sql` - Enhanced plan structure
- `tt-weekly-checkins.sql` - Weekly check-in system
- `tt-followup-tokens.sql` - Secure token management
- `tt-versioning-system.sql` - Plan versioning

**Security & Permissions:**
- `tt-rls-policies.sql` - Row Level Security policies
- `tt-production-hardening.sql` - Production security enhancements
- `tt-audit-log-anon-fix.sql` - Audit log permissions fix
- `tt-anon-delete-fix.sql` - Anonymous deletion fix
- `tt-audit-log-update-permission.sql` - Audit log update permissions

**Features & Views:**
- `tt-reports-view.sql` - Reporting views
- `tt-cleanup-cron.sql` - Cleanup job configuration
- `tt-deletion-constraints.sql` - Cascade delete configuration
- `tt-delete-rpc-and-cascade.sql` - RPC for patient deletion
- `tt-add-processed-at.sql` - Add processing timestamp

### Documentation Files
- `TT-COMPLETE-WORKFLOW-GUIDE.md` - Complete system workflow
- `TT-PRODUCTION-CHECKLIST.md` - Production deployment checklist
- `TT-DEPLOYMENT-FINAL-CHECKLIST.md` - Final deployment steps
- `TT-GO-LIVE-CHECKLIST.md` - Go-live verification
- `documentation/TT-FORMS-DOCUMENTATION.md` - Form field mappings
- `documentation/TT-SECURITY-IMPLEMENTATION.md` - Security details
- `documentation/TT-OPERATIONS-RUNBOOK.md` - Operations guide
- `documentation/TT-PREFLIGHT-CHECKLIST.md` - Pre-launch checks
- `documentation/TT-INTAKE-HANDLER-FIX-SUMMARY.md` - Handler fixes
- `documentation/tt-deletion-system-guide.md` - Deletion system guide
- `tt-system-verification.md` - System verification steps
- `tt-quick-test-instructions.md` - Quick testing guide
- `tt-monitoring-guide.md` - Monitoring setup

### Test Files
- `tt-test-patient-vegan-minimal.json` - Test patient data (vegan)
- `test/tt-hmac-test.js` - HMAC validation tests
- `test/tt-validation-suite.sh` - Validation test suite
- `tt-browser-test.js` - Browser-based tests

### Utility Files
- `tt-staff-integration.js` - Staff portal integration
- `tt-cleanup-test-patients.html` - Test patient cleanup UI
- `tt-cleanup-with-dependencies.html` - Cleanup with dependencies
- `tt-diagnostic.html` - System diagnostics page

## 2. Database Structure

### Core Tables

**master_patients (extended with TT columns):**
```sql
- tt_enrollment_status VARCHAR(50) -- 'active', 'completed', 'inactive'
- tt_current_week INTEGER -- Current week in program (0-12)
- tt_program_id VARCHAR(50) -- Unique program identifier
- tt_start_date DATE -- Program start date
- tt_completion_date DATE -- Program completion date
```

**tt_intakes:**
- Stores initial intake form submissions
- Contains form_data JSONB with all responses
- Extracted fields for quick access (height, weight, goals, etc.)
- Links to generated Week 1 plan

**tt_weekly_followups:**
- Weekly check-in responses from patients
- Tracks adherence, energy, sleep quality
- Links to next week's plan
- Unique constraint on patient_id + week_number

**tt_weekly_plans:**
- AI-generated weekly transformation plans
- Stores both HTML and JSON versions
- Version control with is_current flag
- Approval workflow tracking

**tt_structured_plans:**
- Enhanced plan structure (added 2025-08-16)
- Detailed JSON storage for all plan components
- Cached HTML rendering
- Version control support

**tt_checkins:**
- Patient weekly check-in submissions
- Stores answers as JSON
- Unique per patient/week

**tt_forms_sent:**
- Tracks all form sends (email/SMS/copy)
- Records open and submission timestamps

**tt_followup_tokens:**
- Secure single-use tokens
- 72-hour expiration
- No client-side access (RLS enabled, no policies)

**tt_audit_log:**
- Comprehensive action logging
- Tracks all system events
- Used for debugging and compliance

**tt_practitioner_notes:**
- Clinical notes by practitioners
- Timestamped with author tracking

**tt_program_metrics:**
- Biometric and performance tracking
- Weekly measurements
- Blood markers when available

### Database Migrations Applied

1. Initial schema (tt-database-schema.sql)
2. Structured plans enhancement (tt-structured-plans-migration.sql)
3. Weekly check-ins system (tt-weekly-checkins.sql)
4. Follow-up tokens (tt-followup-tokens.sql)
5. RLS policies (tt-rls-policies.sql)
6. Production hardening (tt-production-hardening.sql)
7. Various permission fixes and enhancements

## 3. Current Workflow

### Patient Journey

1. **Enrollment**
   - Patient visits `/total-transformation.html` marketing page
   - Clicks CTA → Goes to `/tt/intake.html`
   - Fills comprehensive intake form
   - Completes Cloudflare Turnstile challenge
   - Submits → Creates patient record + intake

2. **AI Processing**
   - System generates Week 1 plan using Claude
   - Validates against business rules (no melatonin, proper dosing, etc.)
   - Stores plan in database
   - Sends confirmation email to patient
   - Notifies staff of new enrollment

3. **Consultation**
   - Patient schedules consultation (telehealth or in-office)
   - Practitioner reviews intake and AI-generated plan
   - Makes adjustments as needed
   - Approves plan → Patient advances to Week 1

4. **Weekly Progression**
   - Each week, patient receives follow-up form link
   - Completes check-in about previous week
   - AI generates next week's plan based on:
     - Previous plans
     - Patient feedback
     - Practitioner notes
     - Progress metrics
   - Process repeats for 12 weeks

5. **Completion**
   - Week 12 includes exit survey
   - Patient marked as 'completed'
   - Final metrics and outcomes recorded

### Staff Workflow

1. **Access Dashboard**
   - Login to `/staff/secure-portal.html`
   - Navigate to "Total Transformation" section
   - View all enrolled patients

2. **Review & Manage**
   - Click patient cards to view details
   - Add practitioner notes
   - Generate/regenerate weekly plans
   - Send follow-up forms
   - Track progress

3. **Administrative Tasks**
   - Clean up test patients
   - Export reports
   - Monitor system health
   - Handle edge cases

## 4. Features Implemented

### Security Features
- ✅ Cloudflare Turnstile on public forms
- ✅ HMAC validation for FormAssembly webhooks
- ✅ Single-use tokens for follow-ups
- ✅ Rate limiting (10 requests/hour/IP)
- ✅ CORS restrictions
- ✅ JWT authentication for staff functions
- ✅ Row Level Security (RLS) on all tables
- ✅ Service key access only (no client access)

### AI Integration
- ✅ Claude API integration
- ✅ Structured prompt engineering
- ✅ Business rule enforcement
- ✅ Plan validation/linting
- ✅ Retry logic for failed generations
- ✅ Multiple AI models supported

### Patient Features
- ✅ Comprehensive intake form
- ✅ Weekly follow-up forms
- ✅ Secure magic links
- ✅ Progress tracking
- ✅ Mobile-responsive design

### Staff Features
- ✅ Patient dashboard
- ✅ Report generation
- ✅ Note-taking system
- ✅ Plan approval workflow
- ✅ Email/SMS notifications
- ✅ Document uploads
- ✅ Version control
- ✅ Audit logging

### Plan Generation Features
- ✅ Daily schedules respecting constraints
- ✅ Peptide rotation protocols
- ✅ Meal plans matching dietary preferences
- ✅ Supplement schedules
- ✅ Workout plans
- ✅ Evening routines
- ✅ Grocery lists
- ✅ Lab recommendations (Week 1 only)
- ✅ In-office service scheduling

## 5. Environment Variables

### Required in Netlify
```bash
# Core Services
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-key  # MUST be service key, not anon
ANTHROPIC_API_KEY=your-claude-api-key

# Mode Configuration
TT_INPUT_MODE=native  # or 'formassembly'
TT_SKIP_AI=false     # Set to true to disable AI for testing

# Security
TURNSTILE_SECRET=your-cloudflare-secret
TT_WEBHOOK_SECRET=your-webhook-secret  # For FormAssembly mode
ALLOWED_ORIGINS=https://bewelllifestylecenters.com,https://www.bewelllifestylecenters.com

# Email (Optional)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Other
URL=https://bewelllifestylecenters.com
TZ=America/Detroit
LOG_LEVEL=info
```

### Debug/Test Variables
```bash
TT_BYPASS_TURNSTILE=false  # Set true to skip Turnstile in dev
TT_DEBUG_MODE=false        # Set true for detailed errors
```

## 6. Test Data Created

### Test Patient 1 (Vegan/Minimal)
```json
{
  "id": "test-vegan-minimal-001",
  "name": "Test Patient Vegan",
  "email": "test.vegan@example.com",
  "dietary_preference": "vegan",
  "meal_prep_preference": "minimal",
  "workout_location": "Home"
}
```

### Test Patient 2 (From Guide)
```
Name: Test Patient TT
ID: BW-2025-TT001
Email: tt.test@example.com
Status: Has intake and Week 1 plan
```

### Database Test Queries
```sql
-- Find test patients
SELECT * FROM master_patients 
WHERE email LIKE '%test%' OR email LIKE '%example.com%';

-- Check test intakes
SELECT * FROM tt_intakes 
WHERE patient_id IN (
  SELECT id FROM master_patients 
  WHERE email LIKE '%test%'
);
```

## 7. Integration Points

### External Services

1. **Supabase**
   - Database storage
   - Row Level Security
   - Real-time subscriptions (future)

2. **Anthropic Claude API**
   - AI plan generation
   - Natural language processing
   - Haiku model for cost efficiency

3. **Cloudflare Turnstile**
   - Bot protection on forms
   - Human verification

4. **Netlify Functions**
   - Serverless backend
   - Environment management
   - Function logs

5. **Gmail SMTP (Optional)**
   - Email notifications
   - Follow-up reminders

### Internal Integrations

1. **Staff Portal**
   - JWT authentication
   - Shared Supabase instance
   - Consistent UI/UX

2. **Marketing Pages**
   - `/total-transformation.html` → intake form
   - Tracking parameters preserved

3. **Appointment Booking**
   - Square booking links in emails
   - Telehealth/in-office options

## 8. What's Working

✅ **Fully Functional:**
- Native intake form with Turnstile
- Secure follow-up forms with tokens
- AI plan generation (when enabled)
- Staff dashboard and reports
- Patient enrollment flow
- Week progression system
- Email notifications
- Audit logging
- Version control
- Document uploads

✅ **Security Measures:**
- All forms protected
- Tokens expire and single-use
- Rate limiting active
- CORS configured
- RLS enabled

✅ **Business Rules:**
- No melatonin in plans
- Proper mg-first dosing
- In-office service notices
- Access Medical Labs only for Week 1
- Dietary preferences respected

## 9. What's Pending

### Configuration Needed
1. **Update Turnstile Site Key**
   - Replace `YOUR_TURNSTILE_SITE_KEY` in:
   - `/tt/intake.html`
   - `/tt/follow-up.html`

2. **Set Environment Variables**
   - All variables listed in section 5
   - Verify service key (not anon key)

3. **Enable AI Generation**
   - Set `TT_SKIP_AI=false` in production
   - Test with real patient data

### Future Enhancements
1. **Patient Portal**
   - View own plans
   - Track progress
   - Direct messaging

2. **Mobile App**
   - Native experience
   - Push notifications
   - Offline access

3. **Advanced Analytics**
   - Success metrics
   - Cohort analysis
   - Predictive modeling

4. **Integration Expansions**
   - EHR systems
   - Wearable devices
   - Lab result imports

## 10. Deployment Steps

### Pre-Deployment
1. ✅ All code committed
2. ✅ Database migrations run
3. ⏳ Environment variables set
4. ⏳ Turnstile keys configured

### Deployment
1. Push to main branch
2. Netlify auto-deploys
3. Verify functions deployed
4. Test with production URL

### Post-Deployment Testing
1. Submit test intake
2. Verify patient created
3. Check AI plan generation
4. Test follow-up flow
5. Confirm email delivery

### Monitoring
- Check Netlify function logs
- Monitor error rates in audit_log
- Track completion rates
- Review AI generation success

## Support Information

**System Status Page:** `/staff/tt-diagnostic.html`  
**Logs:** Netlify Dashboard → Functions → Logs  
**Database:** Supabase Dashboard → SQL Editor  
**Documentation:** This file + linked guides  

---

**Last Updated:** 2025-08-17  
**Version:** 1.0.0  
**Status:** Ready for production deployment pending configuration
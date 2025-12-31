# Total Transformation Complete Workflow Guide

## Overview
The Total Transformation (TT) system is a 12-week personalized health optimization program that uses AI to create customized weekly plans based on patient intake data and ongoing progress.

## 1. Patient Enrollment (Intake Form)

### Patient Access Point
- **URL**: `https://bewelllifestylecenters.com/staff/tt-intake.html`
- Patients fill out comprehensive health questionnaire including:
  - Personal information
  - Health goals (weight loss, muscle gain, energy, etc.)
  - Medical history
  - Current medications/supplements
  - Lifestyle factors (sleep, work schedule, exercise)
  - Dietary preferences
  - Blood work results (if available)

### Form Submission
When submitted, the form:
1. Creates a patient record in `master_patients` table
2. Creates an intake record in `tt_intakes` table
3. Sets `tt_enrollment_status` to 'enrolled'
4. Redirects to confirmation page

## 2. Practitioner Review & Notes

### Access Reports
1. Go to: `https://bewelllifestylecenters.com/staff/`
2. Login with your credentials
3. Navigate to "Total Transformation Reports"

### Review Patient Intake
1. Find the patient in the reports list
2. Click "View Intake Form" to see their responses
3. Click "Edit Report" to add practitioner notes
4. Notes are saved with timestamps and practitioner name

### Add Practitioner Notes
The notes section allows you to:
- Add clinical observations
- Document consultation findings
- Note specific concerns or considerations
- Track patient progress between weeks

## 3. AI Assessment & Week 1 Generation

### Enable AI Processing
1. In Netlify Dashboard > Site Settings > Environment Variables
2. Set `TT_SKIP_AI=false` (currently set to true for testing)
3. Ensure `ANTHROPIC_API_KEY` is set with your Claude API key

### Generate Week 1 Plan
1. In the patient's report card, click "Send Week 1"
2. This triggers the AI to analyze:
   - Intake form data
   - Practitioner notes
   - Health goals
   - Lifestyle constraints
3. AI generates personalized plan including:
   - Daily structure & schedule
   - Peptide rotation protocol
   - Meal plans matching dietary preferences
   - Supplement schedule
   - Workout plan
   - Evening routine
   - Grocery list
   - Weekly self-assessment

### AI Guidelines Configuration
The AI follows guidelines defined in `/netlify/functions/tt-generate-week.js`:
- Respects wake/sleep times
- Matches dietary preferences
- Considers workout location/constraints
- Includes practitioner recommendations
- Follows Be Well protocols

## 4. Patient Consultation & Plan Review

### View Generated Plan
1. Click "View Plan" on the Week 1 card
2. Opens formatted HTML plan with all sections
3. Review with patient during consultation

### Print/Share Options
- Click "Print" for physical copy
- Plans have unique URLs for sharing
- Mobile-friendly format

## 5. Weekly Progression (Weeks 2-12)

### Weekly Check-ins
1. Patient completes weekly self-assessment
2. Updates stored in `tt_checkins` table
3. Practitioner reviews progress

### Generate Next Week
1. Click "Week 2" (or current week) button
2. AI considers:
   - Previous week's plan
   - Patient feedback/check-in
   - Practitioner notes
   - Progress toward goals
3. Generates evolved plan building on progress

### Continuous Optimization
Each week's plan:
- Builds on previous successes
- Adjusts based on feedback
- Progresses exercise intensity
- Modifies nutrition as needed
- Updates supplement protocols

## 6. Complete System Flow

```
Patient Intake → Practitioner Review → AI Assessment → Week 1 Plan
     ↓                                                       ↓
Check-in ← Patient Consultation ← Review Together ← Generated Plan
     ↓
Week 2 Plan → Review → Check-in → Week 3 Plan → ... → Week 12
```

## 7. Technical Implementation Status

### ✅ Completed Components
- Patient intake form (`tt-intake.html`)
- Database schema (tt_intakes, tt_structured_plans)
- AI integration with Claude API
- Plan generation function (`tt-generate-week.js`)
- HTML plan renderer (`tt-render-week.js`)
- Reports dashboard (`tt-reports.html`)
- Practitioner notes system

### 🔧 Needs Configuration
1. **Fix Intake Handler** (Currently 500 error)
   - Check `/netlify/functions/tt-intake-handler.js`
   - Verify environment variables
   - Test form submission

2. **Enable AI Generation**
   - Set `TT_SKIP_AI=false` in Netlify
   - Test with real patient data

3. **Weekly Check-in Form**
   - Create patient-facing check-in form
   - Store responses in tt_checkins table

## 8. Testing the Complete Flow

### Test Patient Available
- Name: Test Patient TT
- ID: BW-2025-TT001
- Email: tt.test@example.com
- Has intake and Week 1 plan

### To Test Full Workflow
1. Fix intake handler error
2. Submit new test patient intake
3. Add practitioner notes
4. Enable AI and generate Week 1
5. Review generated plan
6. Test week progression

## 9. Environment Variables Required

In Netlify Dashboard, ensure these are set:
```
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_KEY=your_service_key
ANTHROPIC_API_KEY=your_claude_api_key
TT_SKIP_AI=false  # Set to false for production
```

## 10. Support & Troubleshooting

### Common Issues
1. **Intake form 500 error**: Check tt-intake-handler.js logs
2. **AI timeout**: Plans may take 30-60 seconds to generate
3. **Missing data**: Ensure tt_enrollment_status is set
4. **RLS issues**: Service key bypasses Row Level Security

### Database Queries
Check patient enrollment:
```sql
SELECT * FROM master_patients WHERE tt_enrollment_status = 'enrolled';
```

Check intakes:
```sql
SELECT * FROM tt_intakes ORDER BY created_at DESC;
```

Check plans:
```sql
SELECT * FROM tt_structured_plans ORDER BY created_at DESC;
```

---

This system provides a complete 12-week transformation journey with AI-powered personalization, practitioner oversight, and continuous optimization based on patient progress.
# BioSync Report Template Specification v2.0

## Report Sections (Fixed Order)

### 1. Header
- Title: "Be Well BioSync™ — Initial Insight Summary"
- Subline: "Client-facing overview with provider notes • Not medical advice"
- Version/date stamp

### 2. Client Snapshot
- Name, DOB, Phone, Email, Preferred Location
- Address (line1, line2, city, state, zip)
- Pain (0-10), Motivation (1-10), Plan Style (structured/flexible/mix)
- Note: "SSN collected on intake; omitted for privacy."

### 3. Services of Interest
- List selected services (exactly as chosen)

### 4. Current Health Status
- Primary Goals (verbatim)
- Timeline/urgency
- Pain description (if any)
- Helpful history (what helped / didn't)
- Prior care tried

### 5. Lifestyle & Habits
- **Sleep**: hours/night, quality (1-10), latency (min), wake frequency, snoring/apnea (Y/N)
- **Stress**: level (1-10), main sources, recovery practices
- **Training**: days/week, type, average session length
- **Nutrition**: dietary pattern, restrictions, caffeine/day, hydration, alcohol, tobacco
- **Digestion**: bowel frequency, symptoms, intolerances
- **Work/Posture**: job type, daily sitting hours, ergonomics notes

### 6. Women's Health (conditional: if sex=female)
- Cycle status: regular/irregular/post-menopause
- LMP or menopause status
- Contraception/HRT (type)
- Pregnancy/breastfeeding (Y/N)
- Gynecologic history notes

### 7. Musculoskeletal & Injury History
- Prior injuries/surgeries (area/date)
- Current aggravators/red flags
- Posture/mobility notes (if provided)

### 8. Medications & Supplements
- Medications (name/dose/frequency if present)
- Supplements (name/dose/frequency if present)

### 9. Allergies & Sensitivities
- Drug/food/environmental; reaction type if available

### 10. Diagnostics & Attachments
- "Blood work within 6 months" (Yes/No)
- Imaging last 6 months (X-ray/MRI/Other) (Yes/No)
- Attachments: clickable list of uploaded files. If none: "Not yet uploaded."

### 11. Insurance & Referral
- Insurance type (self/other)
- Referral source

### 12. Safety & Clearance (Auto-Gate)
- If no flags: green badge "✓ No contraindications reported."
- If flags present (from server only): red callout with:
  - **On HOLD**: e-stim, therapeutic ultrasound, high-power laser, dry needling near affected regions, high-dose antioxidants during active chemo/radiation, IVs beyond basic hydration
  - **OK to start**: nutrition assistance, light-moderate massage, red light away from lesions, sleep/stress strategies, basic supplements

### 13. Suggested Path — First 30 Days
- Intake/assessment visit to finalize plan
- Low-risk services to start now
- Items on hold pending clearance (if gated)
- Upload/bring diagnostics request

### 14. Recommended Blood Labs (Access Medical Labs)
- Primary Panel (Wellness Female/Male)
- Add-ons by goal
- Rule: If recent labs cover items, only order gaps

### 15. Be Well Services Plan
- Services mapped to goals (bullet list with rationale)
- In-office items explicitly marked

### 16. Intake Completion Checklist
- [ ] Bloodwork received & reviewed
- [ ] Imaging received & reviewed
- [ ] PCP/Oncology clearance on file (if applicable)
- [ ] Service green-light list finalized
- [ ] Transformation Intake scheduled
- [ ] Week 1 plan triggered after intake + review

### 17. Provider Notes (editable)
- Large editable area for practitioner
- Persist across regenerations

### 18. AI Clinical Analysis (optional)
- Only summarize what's in intake/attachments
- No new diagnoses or conditions
- Timestamp + author

### 19. Next Steps (Client)
- Scheduling instructions
- Upload reminders
- Clearance request (if applicable)

### 20. Disclaimer
- Standard non-medical advice disclaimer

## JSON Keys Expected

### Identity
- first_name, last_name, dob, email, phone
- address1, address2, city, state, zip, preferred_location

### Plan & Goals
- plan_preference ("structured" | "flexible" | "mix")
- primary_goals, timeline, reason_for_inquiry
- pain_scale_0_10, pain_description, motivation_1_10
- services[] (array)

### History
- helped_prior, didnt_help_prior

### Lifestyle
**Sleep**: 
- sleep_hours, sleep_quality_1_10, sleep_latency_min
- night_wakings, snoring_apnea_yes_no

**Stress**: 
- stress_level_1_10, stress_sources, recovery_practices[]

**Training**: 
- training_days_per_week, training_types[], session_minutes

**Nutrition**: 
- dietary_pattern, restrictions[], caffeine_cups_per_day
- hydration_cups_per_day, alcohol_frequency, tobacco_use

**Digestion**: 
- bowel_frequency_per_day, digestive_symptoms[], food_intolerances[]

**Work**: 
- job_type, sitting_hours_per_day, ergonomics_notes

### Women's Health (conditional)
- cycle_status, lmp_date, menopause_status
- contraception_type, hrt_type, pregnant_or_breastfeeding_yes_no

### Medical
- injury_history[] (area, date, notes), surgeries[]
- medications[], supplements[]
- allergies[] (type, reaction)

### Diagnostics
- had_recent_bloodwork_yes_no, had_recent_xray_yes_no, had_recent_mri_yes_no
- blood_work_files[], imaging_files[], medical_records_files[]

### Insurance & Meta
- insurance_type, referral_source
- submission_id, form_version, final_submit

### Safety (server-provided only)
- safety.flags[], safety.on_hold[], safety.ok_to_start[]

## Hard Rules for Claude

1. **Sections**: Render exactly the 20 sections above, in order
2. **Data source**: Use only keys present in intake.* and safety.*
3. **No invention**: If missing, render "Not provided" or "Not applicable"
4. **Safety**: Show green badge if safety.flags empty; else show server lists
5. **Attachments**: Show URLs as clickable links or "Not yet uploaded"
6. **Privacy**: Never display SSN
7. **Tone**: Professional, warm, concise
8. **HTML**: Full printable document with editable Provider Notes

## Acceptance Checklist

- [ ] All 20 sections rendered every time
- [ ] No "Unknown"; only "Not provided/Not applicable"
- [ ] Safety matches server flags only
- [ ] Selected services mirror intake exactly
- [ ] Attachments appear as links when present
- [ ] Provider Notes box present and editable

---
Last Updated: 2025-08-08
Version: 2.0
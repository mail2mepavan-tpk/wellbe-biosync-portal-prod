# Chiropractic Intake Form Field Analysis

## Actual Form Fields in HTML (chiropractic-intake-multistep.html)

### Step 1: Personal Information (23 fields)
1. form_date (date)
2. referral_source (how heard)
3. referred_by
4. first_name*
5. last_name*
6. date_of_birth*
7. sex
8. mobile_phone*
9. email*
10. address1
11. address2
12. city
13. state (select)
14. zip_code
15. emergency_contact_name
16. emergency_contact_phone
17. preferred_location* (select)
18. first_visit* (select)
19. social_security_number
20. marital_status (select)
21. number_of_children
22. children_ages
23. viewport (hidden field)

### Step 2: Current Symptoms (70+ fields)
1. primary_complaint* (textarea)
2. problem_start_date
3. problem_how_started
4. symptoms_progression (select)
5. symptom_timing
6. activities_that_aggravate (textarea)
7. pain_level* (select)
8. symptom_duration*
9. pain_areas (12 checkboxes): neck, upper_back, mid_back, lower_back, shoulders, arms, hands, hips, legs, feet, headaches
10. previous_treatment (textarea)
11. symptoms (52 checkboxes): fatigue, insomnia, weight_gain, weight_loss, fever, night_sweats, dizziness, headaches, migraines, memory_loss, confusion, numbness, tremors, vision_changes, hearing_loss, ringing_ears, sore_throat, sinus_problems, shortness_breath, cough, wheezing, chest_pain, heart_palpitations, high_blood_pressure, swelling_legs, cold_hands_feet, nausea, vomiting, diarrhea, constipation, bloating, heartburn, abdominal_pain, joint_pain, muscle_pain, muscle_weakness, stiffness, limited_mobility, rash, dry_skin, itching, hair_loss, anxiety, depression, mood_swings, irritability, stress, frequent_urination, painful_urination, sexual_dysfunction, allergies

### Step 3: Medical History (24 fields)
1. primary_physician
2. pregnant (select)
3. menstrual_regular (select)
4. birth_control (select)
5. menopause_status (select)
6. pregnancy_history
7. medications* (textarea)
8. blood_thinners (select)
9. allergies* (textarea)
10. conditions (10 checkboxes): high_blood_pressure, diabetes, heart_disease, arthritis, cancer, osteoporosis, thyroid, depression, anxiety
11. surgeries (textarea)
12. family_history (textarea)
13. sleep_quality (select)
14. hours_of_sleep
15. caffeine_intake
16. water_intake
17. exercise_frequency (select)
18. diet_quality (select)
19. computer_use_hours
20. cell_phone_hours
21. stress_level (select)
22. hobbies

### Step 4: Insurance Information (10 fields)
1. license_file (file upload)
2. insurance_file (file upload)
3. insurance_carrier
4. policy_number
5. group_number
6. insurance_type* (select)
7. insured_first_name
8. insured_last_name
9. insured_relationship
10. (BCN HMO warning - no field)

### Step 5: Treatment Consent (4 fields)
1. minor_name (inline text input)
2. treatment_consent_agree* (checkbox)
3. marketing_consent (checkbox)
4. treatment_consent_signature*

### Step 6: Legal & Financial (10 fields)
1. legal_case (select)
2. case_type (select)
3. attorney_name
4. attorney_phone
5. previous_chiropractor
6. legal_financial_agree* (checkbox)
7. marketing_consent (checkbox - duplicate)
8. legal_financial_signature*
9. consent_date*
10. (Various agreement texts - no fields)

### Step 7: Review & Submit (1 field)
1. final_confirm* (checkbox)

## Total Actual Form Fields Count

- Text inputs: 31
- Select dropdowns: 19
- Textareas: 10
- Checkboxes (individual): 76 (12 pain areas + 52 symptoms + 10 conditions + 2 consents)
- File uploads: 2
- Date inputs: 3
- Email input: 1
- Tel input: 3
- Number input: 1

**Total unique fields: 146 fields** (not counting marketing_consent duplicate)

## Form AI Assistant Fields (form-ai-assistant.js)

The AI assistant has 106 question configurations, but these don't map 1:1 to form fields because:

1. **AI asks questions that don't exist in the actual form:**
   - occupation
   - company_name
   - work_schedule
   - overall_goals
   - primary_reason
   - motivation factors
   - progress_measurement
   - expected_timeline
   - preferred_communication
   - checkin_frequency
   - And many more lifestyle/wellness questions

2. **Form has fields the AI doesn't ask about:**
   - Many specific symptom checkboxes
   - Insurance details
   - Legal case information
   - Consent signatures
   - File uploads

3. **Naming mismatches:**
   - AI uses 'dateOfBirth' but form uses 'date_of_birth'
   - AI uses 'phone' but form uses 'mobile_phone'
   - AI uses different field IDs than the actual form

## Key Discrepancies

1. **Purpose Mismatch**: The AI assistant seems designed for a comprehensive wellness intake form, while the HTML form is specifically for chiropractic intake.

2. **Missing Mappings**: Only about 20-30 of the AI's 106 questions actually map to real form fields.

3. **Extra AI Questions**: The AI asks about 70+ questions that have no corresponding form fields (work details, lifestyle habits, fitness preferences, etc.)

4. **Missing Form Coverage**: The AI doesn't cover critical form sections like:
   - Detailed symptom checkboxes
   - Insurance information
   - Legal agreements
   - Treatment consents

## Recommendation

The form-ai-assistant.js needs to be completely redesigned to match the actual chiropractic intake form structure. The current implementation appears to be for a different type of intake form (possibly a general wellness assessment) and doesn't align with the chiropractic-specific fields.
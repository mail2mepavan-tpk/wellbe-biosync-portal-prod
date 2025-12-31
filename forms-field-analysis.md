# Patient Forms Field Analysis

## Chiropractic Intake Form (chiropractic-intake-multistep.html)

### Step 1: Personal Information
- form_date (date)
- referral_source (text) - "How did you hear about us?"
- referred_by (text)
- first_name (text) *
- last_name (text) *
- date_of_birth (date) *
- sex (select)
- mobile_phone (tel) *
- email (email) *
- address1 (text)
- address2 (text)
- city (text)
- state (select)
- zip_code (text)
- emergency_contact_name (text)
- emergency_contact_phone (tel)
- preferred_location (select) * - Birmingham/Berkley/UWM
- first_visit (select) * - Yes/No
- social_security_number (text)
- marital_status (select)
- number_of_children (number)
- children_ages (text)

### Step 2: Current Symptoms
- primary_complaint (textarea) *
- problem_start_date (text)
- problem_how_started (text)
- symptoms_progression (select)
- symptom_timing (text)
- activities_that_aggravate (textarea)
- pain_level (select) *
- symptom_duration (text) *
- pain_areas (checkboxes) - neck, upper_back, mid_back, lower_back, shoulders, arms, hands, hips, legs, feet, headaches
- previous_treatment (textarea)
- symptoms (checkboxes) - extensive list including fatigue, insomnia, weight_gain, weight_loss, fever, night_sweats, dizziness, headaches, migraines, memory_loss, etc.

### Step 3: Medical History
- primary_physician (text)
- pregnant (select)
- menstrual_regular (select) - conditional
- birth_control (select) - conditional
- menopause_status (select) - conditional
- pregnancy_history (text) - conditional
- medications (textarea) *
- blood_thinners (select)
- allergies (textarea) *
- conditions (checkboxes) - high_blood_pressure, diabetes, heart_disease, arthritis, cancer, osteoporosis, thyroid, depression, anxiety
- surgeries (textarea)
- family_history (textarea)
- sleep_quality (select)
- hours_of_sleep (text)
- caffeine_intake (text)
- water_intake (text)
- exercise_frequency (select)
- diet_quality (select)
- computer_use_hours (text)
- cell_phone_hours (text)
- stress_level (select)
- hobbies (text)

### Step 4: Insurance Information
- license_file (file)
- insurance_file (file)
- insurance_carrier (text)
- policy_number (text)
- group_number (text)
- insurance_type (select) *
- insured_first_name (text) - conditional
- insured_last_name (text) - conditional
- insured_relationship (text) - conditional

### Step 5: Treatment Consent
- minor_name (text) - optional
- treatment_consent_agree (checkbox) *
- marketing_consent (checkbox)
- treatment_consent_signature (text) *

### Step 6: Legal & Financial
- legal_case (select)
- case_type (select) - conditional
- attorney_name (text) - conditional
- attorney_phone (tel) - conditional
- previous_chiropractor (text)
- legal_financial_agree (checkbox) *
- marketing_consent (checkbox) - duplicate
- legal_financial_signature (text) *
- consent_date (date) *

### Step 7: Review
- final_confirm (checkbox) *

---

## Massage Therapy Intake Form (massage-intake-multistep.html)

### Step 1: Personal Information
- form_date (date)
- referral_source (text)
- referred_by (text)
- first_name (text) *
- last_name (text) *
- date_of_birth (date) *
- sex (select)
- mobile_phone (tel) *
- email (email) *
- address_1 (text)
- address_2 (text)
- city (text)
- state (select)
- zip_code (text)
- emergency_contact_name (text)
- emergency_contact_phone (tel)
- occupation (text)
- preferred_location (select) *
- first_visit (select) *

### Step 2: Health History
- primary_complaint (textarea) *
- pain_areas (checkboxes) - neck, shoulders, upper_back, mid_back, lower_back, arms, hands, hips, legs, feet, head, other
- pain_level (select)
- health_conditions (checkboxes) - high_blood_pressure, heart_conditions, varicose_veins, blood_clots, stroke, diabetes, cancer, arthritis, osteoporosis, epilepsy, headaches, fibromyalgia
- pregnant (select) *
- pregnancy_weeks (number) - conditional
- frequent_stress (select)
- contact_lenses (select)
- dentures (select)
- joint_swelling (select)
- contagious_diseases (select)
- bruise_easily (select)
- sensitive_to_touch (select)
- back_pain (select)
- numbness_stabbing_pain (select)

### Step 3: Medical Information
- medications (textarea) *
- blood_thinners (select)
- high_bp_medication (select)
- allergies (textarea) *
- surgeries (textarea)
- injuries (textarea)
- broken_bones_2_years (select)
- injuries_2_years (select)
- cardiac_circulatory_problems (select)
- tension_soreness (select)
- tension_area (text) - conditional
- other_medical_conditions (textarea)
- primary_physician (text)

### Step 4: Massage Preferences
- previous_massage (select) *
- recent_massage (text) - conditional
- massage_goals (textarea)
- massage_types (checkboxes) - swedish, deep_tissue, sports, prenatal, trigger_point, myofascial, cupping, hot_stone
- pressure_preference (select) *
- focus_areas (checkboxes) - full_body, back_neck_shoulders, legs_feet, arms_hands, head_scalp
- avoid_areas (checkboxes) - feet, face, scalp, abdomen, glutes
- additional_info (textarea)

### Step 5: Consent
- consent_agree (checkbox) *
- marketing_consent (checkbox)
- consent_signature (text) *
- consent_date (date) *

### Step 6: Review
- final_confirm (checkbox) *

---

## Blood & Urine Testing Consent (blood-urine-consent-multistep.html)

### Step 1: Patient Info
- form_date (date)
- referral_source (text)
- referred_by (text)
- first_name (text) *
- last_name (text) *
- date_of_birth (date) *
- sex (select)
- mobile_phone (tel) *
- email (email) *
- address1 (text)
- address2 (text)
- city (text)
- state (select)
- zip_code (text)
- emergency_contact_name (text)
- emergency_contact_phone (tel)
- preferred_location (select) *
- first_visit (select) *

### Step 2: Testing Details
- testing_reason (textarea) *
- fasting_status (select) *
- last_meal_time (time)
- requested_tests (textarea)
- physician_name (text)
- physician_phone (tel)
- test_types[] (checkboxes) - blood, urine, both

### Step 3: Medical History
- medications (textarea) *
- allergies (textarea) *
- pregnant (select) *
- bleeding_disorder (select)
- conditions[] (checkboxes) - fainting, difficult_veins, bruise_easily, blood_thinner, needle_phobia
- additional_info (textarea)

### Step 4: Understanding & Consent
- consent[] (checkboxes) * - voluntary, purpose, risks, results, privacy, questions, accurate_info

### Step 5: Sign & Submit
- consent_signature (text) *
- consent_date (date) *
- final_consent (checkbox) *

---

## IV / Vitamin / Peptide Therapy Consent (iv-therapy-consent-multistep.html)

### Step 1: Patient Info
- form_date (date)
- referral_source (text)
- referred_by (text)
- first_name (text) *
- last_name (text) *
- date_of_birth (date) *
- sex (select)
- mobile_phone (tel) *
- email (email) *
- address1 (text)
- address2 (text)
- city (text)
- state (select)
- zip_code (text)
- emergency_contact_name (text)
- emergency_contact_phone (tel)
- preferred_location (select) *
- first_visit (select) *

### Step 2: Medical History
- medical_conditions (textarea) *
- medications (textarea) *
- allergies (textarea) *
- pregnant (select) *
- prior_iv (select)
- adverse_reactions (textarea)
- conditions[] (checkboxes) - kidney_disease, heart_disease, high_blood_pressure, diabetes, g6pd, cancer, blood_clots

### Step 3: IV/Injection Specifics
- therapy_interest (select) * - myers_cocktail, immunity_boost, energy_boost, hydration, nad_plus, glutathione, vitamin_c, b12_injection, peptide, other
- therapy_goals (textarea)
- recent_labs (select)
- lab_date (date)
- symptoms (textarea)
- water_intake (select)
- alcohol_use (select)

### Step 4: Risks & Acknowledgments
- acknowledge[] (checkboxes) * - not_substitute, disclose_conditions, notify_reactions, no_guarantee, qualified_staff, stop_anytime, financial_responsibility

### Step 5: Sign & Submit
- consent_signature (text) *
- consent_date (date) *
- final_consent (checkbox) *

---

## Dry Needling Consent (dry-needling-consent-multistep.html)

### Step 1: Patient Info
- form_date (date)
- referral_source (text)
- referred_by (text)
- first_name (text) *
- last_name (text) *
- date_of_birth (date) *
- sex (select)
- mobile_phone (tel) *
- email (email) *
- address1 (text)
- address2 (text)
- city (text)
- state (select)
- zip_code (text)
- emergency_contact_name (text)
- emergency_contact_phone (tel)
- preferred_location (select) *
- first_visit (select) *

### Step 2: Health History
- primary_reason (textarea) *
- pain_areas (textarea) *
- pain_duration (text) *
- pain_level (select) *
- previous_treatments (textarea)
- medications (textarea) *
- blood_thinners (select) *
- pregnant (select) *
- conditions[] (checkboxes) - bleeding_disorder, immune_compromised, diabetes, metal_allergies, lymphedema, cancer

### Step 3: Trigger Points & Pain
- pain_pattern (select) *
- pain_triggers (textarea) *
- pain_relief (textarea)
- movement_restrictions (select) *
- previous_needling (select)
- needle_concerns (textarea) *

### Step 4: Understanding & Risks
- understand_all (checkbox) *

### Step 5: Sign & Submit
- consent_signature (text) *
- consent_date (date) *
- final_consent (checkbox) *

---

## Cupping Therapy Consent (cupping-consent-multistep.html)

### Step 1: Patient Info
- form_date (date)
- referral_source (text)
- referred_by (text)
- first_name (text) *
- last_name (text) *
- date_of_birth (date) *
- sex (select)
- mobile_phone (tel) *
- email (email) *
- address1 (text)
- address2 (text)
- city (text)
- state (select)
- zip_code (text)
- emergency_contact_name (text)
- emergency_contact_phone (tel)
- preferred_location (select) *
- first_visit (select) *

### Step 2: Health History
- primary_reason (textarea) *
- pain_areas (textarea)
- pain_duration (text)
- pain_level (select)
- medications (textarea) *
- blood_thinners (select) *
- pregnant (select) *
- conditions[] (checkboxes) - hemophilia, heart_disease, high_blood_pressure, diabetes, cancer, organ_failure

### Step 3: Skin Conditions
- skin_sensitive (select) *
- bruise_easily (select) *
- skin_conditions[] (checkboxes) - none, eczema, psoriasis, dermatitis, open_wounds, sunburn, rash, infection, varicose_veins
- skin_areas_avoid (textarea)
- allergies (textarea) *

### Step 4: Understanding & Consent
- understand_all (checkbox) *

### Step 5: Sign & Submit
- consent_signature (text) *
- consent_date (date) *
- final_consent (checkbox) *

---

## Common Fields Across All Forms

### Always Present:
- form_date
- first_name *
- last_name *
- date_of_birth *
- mobile_phone *
- email *
- preferred_location *
- first_visit *
- consent_signature *
- consent_date *

### Usually Present:
- referral_source
- referred_by
- sex
- address1
- address2
- city
- state
- zip_code
- emergency_contact_name
- emergency_contact_phone

### Form-Specific Common Fields:
- medications (all medical forms)
- allergies (all medical forms)
- pregnant (all medical forms)
- blood_thinners (forms involving physical intervention)
- pain_level (therapy forms)
- pain_areas (therapy forms)

Note: Fields marked with * are required fields in their respective forms.
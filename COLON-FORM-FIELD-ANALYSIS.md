# COLON THERAPY FORM - COMPLETE FIELD ANALYSIS

## ACTUAL FIELDS IN THE FORM (By Page)

### Page 1: Patient Info (19 fields)
1. `form_date` - Date (auto-filled)
2. `referral_source` - How did you hear about us?
3. `referred_by` - Referred By
4. `first_name` - First Name *
5. `last_name` - Last Name *
6. `date_of_birth` - Date of Birth *
7. `sex` - Sex (dropdown: male/female/other)
8. `mobile_phone` - Mobile Phone *
9. `email` - Email *
10. `address1` - Address 1
11. `address2` - Address 2
12. `city` - City
13. `state` - State (dropdown)
14. `zip_code` - Zip Code
15. `emergency_contact_name` - Emergency Contact Name
16. `emergency_contact_phone` - Emergency Contact Phone
17. `preferred_location` - Preferred Clinic Location * (Birmingham/Berkley/UWM)
18. `first_visit` - Is this your first visit to a Be Well Center? * (Yes/No)

### Page 2: Medical History (8 fields)
19. `primary_reason` - Primary reason for seeking colon hydrotherapy *
20. `current_symptoms` - Current digestive symptoms
21. `bowel_frequency` - Bowel movement frequency * (dropdown)
22. `laxative_use` - Laxative use? (dropdown: never/occasionally/regularly)
23. `medications` - Current medications *
24. `surgeries` - Previous abdominal/pelvic surgeries
25. `pregnant` - Are you pregnant? * (no/yes/not_applicable)
26. `last_colonoscopy` - Last colonoscopy date

### Page 3: Contraindications (2 fields)
27. `contraindications[]` - Checkbox array with 13 options:
    - none (I do NOT have any conditions)
    - heart_disease
    - aneurysm
    - gi_hemorrhage
    - bowel_perforation
    - colorectal_cancer
    - fissures_fistulas
    - hernia
    - recent_surgery
    - renal_insufficiency
    - cirrhosis
    - crohns_colitis
    - diverticulitis
28. `other_conditions` - Other medical conditions (textarea)

### Page 4: Understanding & Consent (1 field)
29. `understand[]` - Checkbox array with 7 required items:
    - not_medical
    - voluntary
    - discomfort
    - no_diagnosis
    - follow_instructions
    - notify_discomfort
    - truthful_info

### Page 5: Sign & Submit (4 fields)
30. `consent_signature` - Electronic Signature *
31. `consent_date` - Date * (auto-filled)
32. `final_consent` - Checkbox: "I agree to all terms" *
33. `emergency_contact` - Emergency Contact Name (duplicate field?)
34. `emergency_phone` - Emergency Contact Phone (duplicate field?)

### Hidden/System Fields Added During Submission
35. `form_type` - Set to 'colon_therapy_consent'
36. `submitted_at` - Timestamp

## TOTAL ACTUAL FIELDS: 36 (including arrays and system fields)

## FIELDS SHOWN IN VIEWER BUT NOT IN FORM:
- Phone (vs mobile_phone)
- Women's Health section
- Email Address (vs email)
- Any insurance fields
- Treatment consent fields
- Legal/financial agreement fields
- Patient ID/Client ID (system generated)
- Status fields
- Review fields

## FIELD NAME MISMATCHES:
- Form uses `mobile_phone`, viewer shows "Phone"
- Form uses `email`, viewer shows "Email Address"
- Form uses `emergency_contact` AND `emergency_contact_name` (duplicates)
- Form uses `emergency_phone` AND `emergency_contact_phone` (duplicates)

## MISSING FROM VIEWER:
- The actual consent text that was agreed to
- The page structure (1-5)
- Which contraindications were specifically checked
- The full understanding acknowledgments
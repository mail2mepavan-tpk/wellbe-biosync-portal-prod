# Total Transformation Forms Documentation
**Created:** August 10, 2025  
**Purpose:** Complete field mapping for FormAssembly integration

## Form 1: BE Well Total Transformation 12 Week Initial Intake

### Section 1: Basic Information
| Field Label | Field Name (suggested) | Type | Required | Database Column |
|------------|------------------------|------|----------|-----------------|
| Date | `intake_date` | date | Yes | `created_at` |
| How did you hear about us? | `referral_source` | text | Yes | `form_data->referral_source` |
| First Name | `first_name` | text | Yes | `first_name` |
| Last Name | `last_name` | text | Yes | `last_name` |
| Date of Birth | `dob` | date | Yes | `date_of_birth` |
| Gender at Birth | `gender` | select | Yes | `form_data->gender` |
| Mobile Phone | `phone` | phone | Yes | `phone` |
| Email | `email` | email | Yes | `email` |
| Address 1 | `address1` | text | Yes | `form_data->address1` |
| Address 2 | `address2` | text | No | `form_data->address2` |
| City | `city` | text | Yes | `form_data->city` |
| State | `state` | text | Yes | `form_data->state` |
| Zip Code | `zip` | text | Yes | `form_data->zip` |
| Preferred Clinic Location | `preferred_location` | select | Yes | `preferred_location` |

### Section 2: Emergency Contact
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Emergency Contact Name | `emergency_name` | text | Yes | `form_data->emergency_name` |
| Emergency Contact Phone | `emergency_phone` | phone | Yes | `form_data->emergency_phone` |

### Section 3: Work & Goals
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Occupation | `occupation` | text | Yes | `form_data->occupation` |
| Company Name | `company` | text | No | `form_data->company` |
| Typical Work Schedule | `work_schedule` | textarea | Yes | `form_data->work_schedule` |
| Overall Goals | `overall_goals` | textarea | Yes | `form_data->overall_goals` |
| Primary Reason (Health Goals) | `primary_goals` | textarea | Yes | `primary_goals` |

### Section 4: Motivation & Mindset
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Past Structured Plans? | `past_plans` | textarea | Yes | `form_data->past_plans` |
| What makes plan helpful? | `plan_helpful` | textarea | Yes | `form_data->plan_helpful` |
| What motivates you? | `motivation` | textarea | Yes | `form_data->motivation` |
| What causes abandonment? | `abandonment_causes` | textarea | Yes | `form_data->abandonment_causes` |
| Expectations | `expectations` | textarea | Yes | `form_data->expectations` |
| Motivation for Change | `change_motivation` | textarea | Yes | `form_data->change_motivation` |
| Biggest Obstacles | `obstacles` | textarea | Yes | `form_data->obstacles` |
| Progress Measurement | `progress_measurement` | textarea | Yes | `form_data->progress_measurement` |
| Expected Timeline | `expected_timeline` | text | Yes | `form_data->expected_timeline` |

### Section 5: Communication Preferences
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Preferred Methods | `comm_methods` | select | Yes | `form_data->comm_methods` |
| Check-in Frequency | `checkin_frequency` | text | Yes | `form_data->checkin_frequency` |

### Section 6: Health History
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Specific Areas of Focus | `focus_areas` | textarea | Yes | `form_data->focus_areas` |
| Expected Support Level | `support_level` | text | Yes | `form_data->support_level` |
| Chronic Conditions | `chronic_conditions` | textarea | Yes | `medical_conditions` |
| Allergies | `allergies` | textarea | Yes | `form_data->allergies` |
| Surgeries/Hospitalizations | `surgeries` | textarea | Yes | `form_data->surgeries` |
| Overall Health Rating | `health_rating` | select | Yes | `form_data->health_rating` |
| Pain/Discomfort | `pain_discomfort` | textarea | Yes | `form_data->pain_discomfort` |
| Current Stress Level | `stress_level` | select | Yes | `form_data->stress_level` |
| Pregnancy Status | `pregnancy_status` | select | Yes | `form_data->pregnancy_status` |
| Medical Conditions | `medical_conditions_detail` | textarea | Yes | `medical_conditions` |
| Recent Bloodwork? | `recent_bloodwork` | select | Yes | `form_data->recent_bloodwork` |
| Upload Bloodwork | `bloodwork_files` | file | No | `form_data->bloodwork_files` |

### Section 7: Medications, Supplements & Peptides
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Medical Diagnoses | `diagnoses` | textarea | Yes | `form_data->diagnoses` |
| Medications | `medications` | textarea | Yes | `current_medications` |
| Vitamins/Supplements | `supplements` | textarea | Yes | `form_data->supplements` |
| Peptide Use | `peptides` | textarea | Yes | `form_data->peptides` |

### Section 8: Sleep & Recovery
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Wake Time | `wake_time` | time | Yes | `form_data->wake_time` |
| Bed Time | `bed_time` | time | Yes | `form_data->bed_time` |
| Average Hours | `sleep_hours` | select | Yes | `form_data->sleep_hours` |
| Times Waking | `wake_frequency` | select | Yes | `form_data->wake_frequency` |
| Sleep Quality | `sleep_quality` | select | Yes | `form_data->sleep_quality` |

### Section 9: Lifestyle Habits
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Smoking/Tobacco | `tobacco_use` | select | Yes | `form_data->tobacco_use` |
| Alcohol | `alcohol_use` | select | Yes | `form_data->alcohol_use` |
| Morning Routine | `morning_routine` | textarea | Yes | `form_data->morning_routine` |
| Evening Routine | `evening_routine` | textarea | Yes | `form_data->evening_routine` |
| Shower Preference | `shower_preference` | select | Yes | `form_data->shower_preference` |

### Section 10: Nutrition
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Commute Morning | `commute_morning` | text | Yes | `form_data->commute_morning` |
| Commute Evening | `commute_evening` | text | Yes | `form_data->commute_evening` |
| Typical Daily Diet | `daily_diet` | textarea | Yes | `form_data->daily_diet` |
| Preferred Diet | `diet_preference` | select | Yes | `form_data->diet_preference` |
| Other Diet | `diet_other` | text | No | `form_data->diet_other` |
| Favorite Foods | `favorite_foods` | textarea | Yes | `form_data->favorite_foods` |
| Foods Disliked | `disliked_foods` | textarea | Yes | `form_data->disliked_foods` |
| Foods that don't sit well | `problematic_foods` | textarea | No | `form_data->problematic_foods` |
| Digestive supplements | `digestive_supplements` | textarea | No | `form_data->digestive_supplements` |
| Food symptoms | `food_symptoms` | textarea | No | `form_data->food_symptoms` |
| Food allergies/intolerances | `food_allergies` | textarea | No | `form_data->food_allergies` |
| Diet Rating | `diet_rating` | select | Yes | `form_data->diet_rating` |
| Food Challenges | `food_challenges` | textarea | Yes | `form_data->food_challenges` |
| Water Intake | `water_intake` | text | Yes | `form_data->water_intake` |
| Meals per day | `meals_per_day` | select | Yes | `form_data->meals_per_day` |
| Meal Prep Style | `meal_prep_style` | select | Yes | `form_data->meal_prep_style` |
| Eating Out Habits | `eating_out` | text | Yes | `form_data->eating_out` |

### Section 11: Fitness
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Current Exercise | `current_exercise` | textarea | Yes | `form_data->current_exercise` |
| Enjoyable Exercises | `enjoyable_exercises` | textarea | Yes | `form_data->enjoyable_exercises` |
| Disliked (will do) | `disliked_will_do` | textarea | Yes | `form_data->disliked_will_do` |
| Disliked (won't do) | `disliked_wont_do` | textarea | Yes | `form_data->disliked_wont_do` |
| Limitations/Injuries | `physical_limitations` | textarea | Yes | `form_data->physical_limitations` |
| Fitness Level | `fitness_level` | select | Yes | `form_data->fitness_level` |
| Gym Location | `gym_location` | text | Yes | `form_data->gym_location` |
| Unavailable Days | `unavailable_days` | text | Yes | `form_data->unavailable_days` |
| Rest Days | `rest_days` | text | Yes | `form_data->rest_days` |
| Workout Time | `workout_time` | text | Yes | `form_data->workout_time` |
| Secondary Time | `workout_time_2` | text | No | `form_data->workout_time_2` |
| Exercise History | `exercise_history` | textarea | Yes | `form_data->exercise_history` |
| Exercise Barriers | `exercise_barriers` | textarea | Yes | `form_data->exercise_barriers` |
| Recovery Routine | `recovery_routine` | textarea | Yes | `form_data->recovery_routine` |

### Section 12: Hormone and Metabolic Function
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Symptoms checklist | `hormone_symptoms` | textarea | Yes | `form_data->hormone_symptoms` |
| Hormone therapy/BC | `hormone_therapy` | textarea | No | `form_data->hormone_therapy` |
| Thyroid/adrenal suspected | `thyroid_adrenal` | textarea | No | `form_data->thyroid_adrenal` |

### Section 13: Mental & Emotional Well-being
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Mental Health | `mental_health` | textarea | Yes | `form_data->mental_health` |
| Significant Stressors | `stressors` | textarea | Yes | `form_data->stressors` |
| MH History | `mh_history` | textarea | Yes | `form_data->mh_history` |
| Stress Management | `stress_management` | textarea | Yes | `form_data->stress_management` |
| Stress Triggers | `stress_triggers` | textarea | Yes | `form_data->stress_triggers` |
| Support System | `support_system` | textarea | Yes | `form_data->support_system` |
| Open to New Techniques | `open_to_techniques` | select | Yes | `form_data->open_to_techniques` |

### Section 14: Logistics
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Financial Constraints | `financial_constraints` | textarea | No | `form_data->financial_constraints` |
| Accessibility Needs | `accessibility_needs` | textarea | No | `form_data->accessibility_needs` |

### Section 15: Anything Else
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Other Information | `other_info` | textarea | No | `form_data->other_info` |

### Section 16: Signature
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Full Legal Name | `signature` | text | Yes | `form_data->signature` |
| Signature Confirmation | `signature_consent` | checkbox | Yes | `form_data->signature_consent` |

---

## Form 2: Total Transformation - Weekly Follow-up Form

### Section 1: Basic Information
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Date | `followup_date` | date | Yes | `created_at` |
| First Name | `first_name` | text | Yes | (verify against patient) |
| Last Name | `last_name` | text | Yes | (verify against patient) |
| Date of Birth | `dob` | date | Yes | (verify against patient) |
| Mobile Phone | `phone` | phone | Yes | (verify against patient) |
| Email | `email` | email | Yes | (verify against patient) |
| Address 1 | `address1` | text | Yes | (verify) |
| Address 2 | `address2` | text | No | (verify) |
| City | `city` | text | Yes | (verify) |
| State | `state` | text | Yes | (verify) |
| Zip Code | `zip` | text | Yes | (verify) |
| Week Number Finished | `week_number` | select (1-12) | Yes | `week_number` |

### Section 2: Initial Input
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| How was your Week? | `week_summary` | textarea | Yes | `form_data->week_summary` |
| Want Changes? | `want_changes` | select (Yes/No) | Yes | `form_data->want_changes` |
| Challenges | `challenges` | textarea | Conditional | `challenges` |
| Liked Least | `liked_least` | textarea | Conditional | `form_data->liked_least` |
| Liked Most | `liked_most` | textarea | Conditional | `form_data->liked_most` |
| Changes/Additions | `requested_changes` | textarea | Conditional | `requested_changes` |
| Routine Easy? | `routine_easy` | textarea | Conditional | `form_data->routine_easy` |
| Symptom Changes | `symptom_changes` | textarea | Conditional | `form_data->symptom_changes` |
| Food Plan Easy? | `food_plan_easy` | textarea | Conditional | `form_data->food_plan_easy` |
| Workouts Completed? | `workouts_completed` | textarea | Conditional | `form_data->workouts_completed` |
| Structure Preference | `structure_preference` | textarea | Conditional | `form_data->structure_preference` |
| Other Information | `other_info` | textarea | No | `form_data->other_info` |

### Section 3: Signature
| Field Label | Field Name | Type | Required | Database Column |
|------------|------------|------|----------|-----------------|
| Full Legal Name | `signature` | text | Yes | `form_data->signature` |
| Signature Confirmation | `signature_consent` | checkbox | Yes | `form_data->signature_consent` |
| Marketing Consent | `marketing_consent` | checkbox | Yes | `form_data->marketing_consent` |

---

## FormAssembly Configuration Notes

### Initial Intake Form
1. **Hidden Fields to Add:**
   - `source` (default: "website")
   - `utm_source`, `utm_medium`, `utm_campaign` (for tracking)
   - `form_version` (default: "1.0")

2. **Validation Rules:**
   - Email must be valid format
   - Phone must be US format
   - DOB must be in past
   - Signature must match First + Last name

3. **Conditional Logic:**
   - If "Preferred Diet" = "Other", show "Other Diet" field
   - If "Recent Bloodwork" = "Yes", show upload field

### Weekly Follow-up Form
1. **Hidden Fields to Add:**
   - `patient_id` (passed from portal)
   - `program_id` (passed from portal)
   - `form_version` (default: "1.0")

2. **Conditional Logic:**
   - If "Want Changes?" = "No", hide all other Section 2 fields
   - Auto-submit after signature if no changes

3. **Pre-population:**
   - All Section 1 fields should pre-populate from patient record
   - Week number should auto-increment from last submission

---

## Database Storage Strategy

### Initial Intake
```sql
INSERT INTO tt_intakes (
    patient_id,
    form_data, -- Complete JSON
    height_inches, -- Extract from form
    weight_lbs, -- Extract from form
    body_fat_percentage, -- Extract if provided
    primary_goals, -- Array from primary_goals field
    medical_conditions, -- Array from conditions
    current_medications -- Array from medications
)
```

### Weekly Follow-up
```sql
INSERT INTO tt_weekly_followups (
    patient_id,
    week_number,
    form_data, -- Complete JSON
    adherence_percentage, -- Calculate from responses
    energy_level, -- Extract from symptoms
    sleep_quality, -- Extract from responses
    challenges,
    requested_changes
)
```

---

## AI Processing Notes

The AI will need to extract and process:
1. **Time constraints**: Wake time, bed time, work schedule, commute times
2. **Dietary preferences**: Diet type, favorite foods, foods to avoid, meal prep style
3. **Exercise constraints**: Gym location, available days, preferred times, injuries
4. **Health priorities**: Primary goals, chronic conditions, current medications
5. **Lifestyle factors**: Stress level, sleep quality, support system

This comprehensive data will enable the AI to generate truly personalized week-by-week transformation plans.
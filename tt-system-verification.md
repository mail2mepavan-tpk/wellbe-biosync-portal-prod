# Total Transformation System Verification Checklist
## Generated: 2025-08-16

### ⚠️ CRITICAL REMINDER FOR CLAUDE
**Any supplements/peptides/recipes shown in the schemas (e.g., Creatine Monohydrate, Berberine, eggs & avocado) are illustrative only to demonstrate structure. Final output must be generated from the patient's intake, labs, and check-ins—no hard-coded defaults.**

---

## 1. Database Migration Verification

```sql
-- Check if new columns were added to tt_intakes
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name='tt_intakes' 
AND column_name IN ('wake_time','bed_time','work_schedule','workout_location','meal_prep_preference','dietary_preference');

-- Verify tt_structured_plans table exists
SELECT table_name, table_schema 
FROM information_schema.tables 
WHERE table_name='tt_structured_plans';

-- Check table structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name='tt_structured_plans' 
ORDER BY ordinal_position;

-- Test row shape
SELECT * FROM tt_structured_plans LIMIT 1;

-- Check constraints
SELECT constraint_name, constraint_type 
FROM information_schema.table_constraints 
WHERE table_name IN ('tt_intakes', 'tt_structured_plans');
```

## 2. Environment Variables Check

### Required in Netlify:
- [ ] `SUPABASE_URL` - Your Supabase project URL
- [ ] `SUPABASE_SERVICE_KEY` - Service role key (not anon key)
- [ ] `ANTHROPIC_API_KEY` - For Claude AI generation
- [ ] `URL` - Your Netlify site URL (for preview URLs)
- [ ] `TT_SKIP_AI` - Set to 'false' in production
- [ ] `ALLOWED_ORIGINS` - CORS origins

### Supabase RLS Policies:
```sql
-- Check RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename IN ('tt_structured_plans', 'tt_intakes');

-- Verify policies exist
SELECT schemaname, tablename, policyname, permissive, roles, cmd 
FROM pg_policies 
WHERE tablename = 'tt_structured_plans';
```

## 3. End-to-End Testing Script

```bash
#!/bin/bash
# Save as test-tt-system.sh

# Configuration
BASE_URL="http://localhost:8888/.netlify/functions"
PATIENT_ID="YOUR_TEST_PATIENT_UUID"

echo "🧪 Testing Total Transformation System..."

# Test 1: Generate Week 1 Plan
echo -e "\n📝 Test 1: Generating Week 1 Plan..."
RESPONSE=$(curl -s -X POST "$BASE_URL/tt-generate-week" \
  -H "Content-Type: application/json" \
  -d "{\"patient_id\":\"$PATIENT_ID\",\"week_number\":1}")

echo "Response: $RESPONSE"
PLAN_ID=$(echo $RESPONSE | jq -r '.plan_id')

if [ "$PLAN_ID" != "null" ]; then
  echo "✅ Plan generated successfully: $PLAN_ID"
else
  echo "❌ Failed to generate plan"
  exit 1
fi

# Test 2: Render Plan HTML
echo -e "\n🖼️ Test 2: Rendering Plan HTML..."
HTML=$(curl -s "$BASE_URL/tt-render-week?plan_id=$PLAN_ID")

# Check for required sections
CHECKS=(
  "Jump To:"
  "Daily Structure Overview"
  "Peptide &amp; Injectable Rotation"
  "Daily Meal Structure"
  "Supplement &amp; Medication Schedule"
  "Workout Plan"
  "Evening Routine"
  "Grocery List"
  "Weekly Self-Assessment"
  "Important Disclaimer"
)

for check in "${CHECKS[@]}"; do
  if [[ $HTML == *"$check"* ]]; then
    echo "✅ Found: $check"
  else
    echo "❌ Missing: $check"
  fi
done

# Test 3: Verify Personalization
echo -e "\n🎯 Test 3: Checking Personalization..."
if [[ $HTML == *"Creatine Monohydrate"* ]]; then
  echo "⚠️  Warning: Found hard-coded supplement (Creatine)"
fi

echo -e "\n✨ Testing complete!"
```

## 4. Personalization Test Cases

### A. Diet Variation Test
```javascript
// Test intake variations
const testIntakes = [
  { dietary_preference: 'vegan', meal_prep_preference: 'extensive' },
  { dietary_preference: 'carnivore', meal_prep_preference: 'minimal' },
  { dietary_preference: 'keto', meal_prep_preference: 'moderate' }
];

// Each should generate completely different meal plans
```

### B. Schedule Constraint Test
```json
{
  "work_schedule": {
    "days": ["Mon", "Tue", "Wed", "Thu", "Fri"],
    "start": "09:00",
    "end": "18:30"
  },
  "wake_time": "06:00",
  "bed_time": "22:00",
  "workout_location": "Home Gym"
}
```
✓ Workouts should NEVER appear 09:00-18:30
✓ Should prefer early morning (06:00-08:00) or evening (19:00-21:00)

### C. Peptide Dosing Verification
```
Tesamorelin/Ipamorelin (5mg/5mg per vial, reconstituted with 3mL):
- 1.0 mg dose = 0.60 mL draw
- 1.5 mg dose = 0.90 mL draw  
- 2.0 mg dose = 1.20 mL draw

GLP-1s WITHOUT vial concentration provided:
- Should show mg dose only
- draw_ml should be empty or show "Concentration needed"
```

### D. In-Office Services Check
Any service marked `in_office: true` must display:
```html
<div class="in-office-notice">
    <strong>To be administered in-office. Please see the Front Desk to schedule your appointment.</strong>
</div>
```

## 5. Negative Testing

### Missing Required Fields
```bash
# Test with missing wake_time
curl -X POST "$BASE_URL/tt-generate-week" \
  -H "Content-Type: application/json" \
  -d '{"patient_id":"123","week_number":1}'
  
# Should fail gracefully with clear error
```

### Invalid JSON Schema
The system should:
1. Attempt to fix schema once
2. If still invalid, return error
3. Never invent missing patient data

## 6. Performance & Safety Checks

### Idempotency Test
```sql
-- Run same generation twice
-- Should create 2 different plan IDs
SELECT id, patient_id, week_number, version, created_at 
FROM tt_structured_plans 
WHERE patient_id = 'YOUR_PATIENT_ID' 
ORDER BY created_at DESC;
```

### Rate Limiting
```javascript
// Rapid fire requests should be throttled
for (let i = 0; i < 10; i++) {
  fetch('/.netlify/functions/tt-generate-week', {
    method: 'POST',
    body: JSON.stringify({ patient_id, week_number: 1 })
  });
}
// Should see rate limit errors after ~3-5 requests
```

## 7. UI/UX Verification

### Intake Form Fields
- [ ] Wake time (time input) - Required
- [ ] Bed time (time input) - Required
- [ ] Work days (checkboxes) - Optional
- [ ] Work hours (time inputs) - Show only if work days selected
- [ ] Workout location (text) - Optional
- [ ] Meal prep preference (radio) - Required
- [ ] Dietary preference (radio) - Required

### Form Validation
- [ ] Time inputs accept 24-hour format
- [ ] Work schedule properly serializes to JSON
- [ ] Radio buttons have sensible defaults
- [ ] Form shows clear error messages

## 8. Quick Verification Commands

```bash
# Check if functions are deployed
netlify functions:list

# Test function locally
netlify dev

# Check environment variables
netlify env:list

# View function logs
netlify functions:log tt-generate-week
```

## 9. Common Issues & Fixes

| Issue | Likely Cause | Fix |
|-------|-------------|-----|
| 500 Error on generate | Missing env vars | Add ANTHROPIC_API_KEY |
| Empty plan sections | AI skip mode on | Set TT_SKIP_AI=false |
| "Not authenticated" | Wrong Supabase key | Use service key, not anon |
| No draw_ml for GLP-1 | Working as designed | Provide vial concentration |
| Hard-coded supplements | Schema examples leaking | Update prompts |

## 10. Postman Collection

Save as `TT-System-Tests.postman_collection.json`:

```json
{
  "info": {
    "name": "Total Transformation System Tests",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Generate Week 1 Plan",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"patient_id\": \"{{patient_id}}\",\n  \"week_number\": 1\n}"
        },
        "url": {
          "raw": "{{base_url}}/tt-generate-week",
          "host": ["{{base_url}}"],
          "path": ["tt-generate-week"]
        }
      }
    },
    {
      "name": "Render Week Plan",
      "request": {
        "method": "GET",
        "url": {
          "raw": "{{base_url}}/tt-render-week?plan_id={{plan_id}}",
          "host": ["{{base_url}}"],
          "path": ["tt-render-week"],
          "query": [
            {
              "key": "plan_id",
              "value": "{{plan_id}}"
            }
          ]
        }
      }
    }
  ],
  "variable": [
    {
      "key": "base_url",
      "value": "http://localhost:8888/.netlify/functions"
    },
    {
      "key": "patient_id",
      "value": "YOUR_TEST_PATIENT_ID"
    },
    {
      "key": "plan_id",
      "value": "GENERATED_PLAN_ID"
    }
  ]
}
```

---

## ✅ Sign-off Checklist

- [ ] Database migration applied successfully
- [ ] All environment variables configured
- [ ] Test patient created with full intake data
- [ ] Week 1 generation works
- [ ] HTML renders all sections
- [ ] No hard-coded examples in output
- [ ] Peptide dosing calculations correct
- [ ] Diet matches patient preference
- [ ] Schedule respects constraints
- [ ] In-office services show blurb
- [ ] Rate limiting active
- [ ] Logs are clean (no PHI)

**Once all boxes are checked, the Total Transformation system is production-ready!**
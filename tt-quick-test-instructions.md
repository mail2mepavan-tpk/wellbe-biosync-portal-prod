# Total Transformation Quick Test Instructions

## Prerequisites
1. ✅ SQL migration completed (tt_structured_plans table exists)
2. ⏳ Environment variables set in Netlify:
   - `SUPABASE_URL` - Your project URL
   - `SUPABASE_SERVICE_KEY` - Service role key (not anon)
   - `ANTHROPIC_API_KEY` - For AI generation
   - `URL` - Your Netlify site URL
   - `TT_SKIP_AI` - Set to `false` for production
3. ⏳ Netlify redeployed with new environment variables

## Quick Command Line Test

After setting environment variables and redeploying:

```bash
# 1. Test function availability (should return "Method not allowed")
curl -s https://bewelllifestylecenters.com/.netlify/functions/tt-generate-week

# 2. Generate a week 1 plan (replace PATIENT_UUID with actual UUID)
curl -s -X POST "https://bewelllifestylecenters.com/.netlify/functions/tt-generate-week" \
  -H "Content-Type: application/json" \
  -d '{"patient_id":"PATIENT_UUID","week_number":1}'

# 3. The response will include:
# {
#   "plan_id": "uuid-here",
#   "status": "ok",
#   "preview_url": "https://bewelllifestylecenters.com/.netlify/functions/tt-render-week?plan_id=uuid-here"
# }

# 4. Open the preview_url in a browser to see the full HTML plan
```

## Using Postman Collection

1. **Import the Collection**:
   - Open Postman
   - Click "Import" → Choose file
   - Select `Total-Transformation-API-Tests.postman_collection.json`

2. **Update Variables**:
   - Click on the collection name → Variables tab
   - Replace `YOUR_PATIENT_UUID_HERE` with an actual patient UUID
   - Optionally update `base_url` if using a different site

3. **Run Tests**:
   - Click "1. Generate Week 1 Plan" → Send
   - The plan_id will be automatically saved
   - Click "2. Render Week Plan HTML" → Send
   - Check the HTML response for all required sections

## What to Verify

The rendered HTML should include:
- ✅ Patient name and Week 1 header
- ✅ Jump navigation links
- ✅ Daily Structure Overview (wake/bed times, meal windows)
- ✅ Peptide & Injectable Rotation (personalized based on intake)
- ✅ Daily Meal Structure (matching dietary preference)
- ✅ Supplement Schedule (timed throughout day)
- ✅ Workout Plan (respecting work schedule constraints)
- ✅ Evening Routine (red glasses, screen cutoff)
- ✅ Grocery List (categorized by store section)
- ✅ Supplement Glossary
- ✅ Weekly Self-Assessment questions
- ✅ Important Disclaimer

## Troubleshooting

| Issue | Solution |
|-------|----------|
| 500 Error | Check ANTHROPIC_API_KEY is set correctly |
| "Not authenticated" | Verify SUPABASE_SERVICE_KEY (not anon key) |
| Empty sections | Check TT_SKIP_AI is set to `false` |
| No patient found | Verify patient_id exists in master_patients table |
| Missing intake data | Ensure patient has tt_intakes record with new fields |

## Test Patient Setup

If you need a test patient with complete intake data:

```sql
-- First create a test patient if needed
INSERT INTO public.master_patients (full_name, email, phone)
VALUES ('Test Patient TT', 'test.tt@example.com', '555-0123')
RETURNING id;

-- Then create intake with new fields (use the returned patient_id)
INSERT INTO public.tt_intakes (
  patient_id,
  wake_time,
  bed_time,
  work_schedule,
  workout_location,
  meal_prep_preference,
  dietary_preference,
  height,
  weight,
  primary_goals
) VALUES (
  'PATIENT_ID_FROM_ABOVE',
  '06:30',
  '22:00',
  '{"days": ["Mon","Tue","Wed","Thu","Fri"], "start": "09:00", "end": "17:30"}',
  'Home',
  'minimal',
  'keto',
  68,
  180,
  '["weight_loss", "energy_improvement"]'
);
```

## Success Criteria

When everything is working correctly:
1. Generate-week returns a plan_id and preview_url
2. Preview URL shows a fully personalized HTML plan
3. No hardcoded examples (like "Creatine Monohydrate")
4. All sections populated with AI-generated content
5. Content respects patient's schedule and preferences
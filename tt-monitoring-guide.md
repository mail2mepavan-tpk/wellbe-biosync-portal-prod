# Total Transformation Monitoring & Quick Checks

## 🚀 Browser Console Test (Copy & Paste)

```javascript
// Quick test from any page on your site
fetch('/.netlify/functions/tt-generate-week', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({
    patient_id: 'YOUR_PATIENT_UUID', 
    week_number: 1
  })
}).then(r => r.json()).then(console.log)
```

## 📊 Monitoring Locations

### Netlify Function Logs
1. Go to: **Netlify → Site → Functions**
2. Click on `tt-generate-week` or `tt-render-week`
3. View real-time logs
4. Set `LOG_LEVEL=debug` in env vars for detailed output

### Supabase Logs
1. Go to: **Supabase → Project → Logs**
2. Select **Database** or **PostgREST**
3. Filter by: `tt_structured_plans`
4. Look for INSERT operations

### Quick Database Checks
```sql
-- See latest generated plans
SELECT id, patient_id, week_number, created_at, created_by
FROM tt_structured_plans
ORDER BY created_at DESC
LIMIT 10;

-- Check specific patient
SELECT * FROM tt_structured_plans
WHERE patient_id = 'YOUR_PATIENT_UUID';

-- Verify patient has intake data
SELECT patient_id, wake_time, bed_time, dietary_preference, meal_prep_preference
FROM tt_intakes
WHERE patient_id = 'YOUR_PATIENT_UUID';
```

## ✅ 60-Second Verification Checklist

When reviewing a generated plan, quickly check:

### 1. Header Section
- [ ] Patient name displayed correctly
- [ ] Week number shown (Week 1, 2, etc.)
- [ ] Lab date if provided in intake

### 2. Daily Structure (First Section)
- [ ] Wake time matches intake (e.g., 6:30 AM)
- [ ] Bed time matches intake (e.g., 10:00 PM)
- [ ] Work hours blocked out (no meals/workouts during)
- [ ] Meal windows make sense

### 3. Dietary Compliance
- [ ] **Vegan**: No animal products in any meal
- [ ] **Keto**: High fat, very low carb meals
- [ ] **Carnivore**: Only animal products
- [ ] **Mediterranean**: Olive oil, fish, vegetables
- [ ] Meal prep matches preference (minimal/moderate/extensive)

### 4. Peptide Section
- [ ] Shows mg doses
- [ ] Shows mL draws when concentration provided
- [ ] AM/PM timing reasonable
- [ ] In-office services have disclaimer

### 5. Workout Plan
- [ ] Respects work schedule (no 9-5 workouts if working)
- [ ] Location matches intake (Home/Gym)
- [ ] Reasonable duration (30-60 min)

### 6. Evening Routine
- [ ] Red glasses ~2 hours before bed
- [ ] Screen cutoff ~1 hour before bed
- [ ] No melatonin included

### 7. Bottom Sections
- [ ] Grocery list categorized by store section
- [ ] Supplement glossary present
- [ ] Weekly assessment questions
- [ ] Disclaimer at very bottom

## 🔥 Quick Rollback Commands

If something goes wrong:

```bash
# 1. Disable AI temporarily (in Netlify env vars)
TT_SKIP_AI=true

# 2. Revert files via git
git checkout HEAD -- _headers _redirects
git push

# 3. Check existing plans still work
curl https://bewelllifestylecenters.com/plan/EXISTING_PLAN_ID
```

## 📱 Mobile Testing

Test the pretty URL on mobile:
1. Generate a plan
2. Copy the `/plan/UUID` URL
3. Open on phone browser
4. Should be responsive and readable

## 🎯 Common Issues & Solutions

| Symptom | Check | Fix |
|---------|-------|-----|
| 500 error | Netlify logs | Usually missing env var |
| Empty sections | Patient intake | Add dietary_preference, etc |
| No mL draws | Peptide data | Normal - need concentration |
| CORS error | Browser console | Clear cache, check _headers |
| Slow generation | Timing | Normal - AI takes 15-30s |

## 💡 Pro Tips

1. **Test different diets**: Create test patients with each dietary preference
2. **Check edge cases**: Overnight workers, unusual wake times
3. **Print preview**: Plans should print nicely for patients
4. **Share links**: Pretty URLs work great in emails/texts

---

**Remember**: First generation for a patient may take 20-30 seconds. Subsequent renders are instant (cached HTML).
# Total Transformation Production Checklist & Rollout Guide

## 🚀 One-Minute Smoke Test (Production)

```bash
BASE="https://bewelllifestylecenters.com/.netlify/functions"
PAT="YOUR_PATIENT_UUID"

# Generate Week 1
curl -s -X POST "$BASE/tt-generate-week" \
  -H "Content-Type: application/json" \
  -d "{\"patient_id\":\"$PAT\",\"week_number\":1}"

# → Expect: {"plan_id":"<uuid>","status":"ok","preview_url":"..."}
# Then open the preview_url in a browser
```

## ✅ Pre-Launch Checklist

### 1. Environment Variables (Netlify)
- [ ] `SUPABASE_URL` = Your project URL
- [ ] `SUPABASE_SERVICE_KEY` = Service role key (NOT anon)
- [ ] `ANTHROPIC_API_KEY` = Valid Claude API key
- [ ] `URL` = https://bewelllifestylecenters.com
- [ ] `TT_SKIP_AI` = false
- [ ] `TZ` = America/Detroit (optional)
- [ ] `LOG_LEVEL` = info (or debug for troubleshooting)

### 2. Database Migration
- [ ] Run SQL migration (tt_structured_plans table created)
- [ ] Verify RLS policies exist
- [ ] Test patient has intake with new fields

### 3. Deploy & Test
- [ ] Redeploy Netlify after setting ENV vars
- [ ] Run smoke test curl command
- [ ] Open preview URL and verify all sections

## 🔍 Common Gotchas & Fast Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| 401/404 from functions | Missing SUPABASE_SERVICE_KEY | Add env var, redeploy |
| "Not authenticated" | Wrong Supabase key type | Use service key, not anon |
| RLS write blocked | Missing INSERT policy | Check migration ran fully |
| GLP-1 draw volume blank | No vial concentration | That's by design - need concentration |
| Hard-coded supplements | Intake missing diet/prep | Check patient intake data |
| Timezone issues | UTC/local mismatch | Set TZ=America/Detroit |
| CORS errors | Missing headers | _headers file should fix |

## 📋 Minimal Acceptance Criteria

Open rendered HTML and verify:

- [ ] **Header**: Shows Week #, patient name, lab date (if any)
- [ ] **Summary**: Diet type & meal prep level match intake
- [ ] **Daily Structure**: Honors wake/bed times and work schedule
- [ ] **Peptides**: Shows mg dose first, (mL draw) second when available
- [ ] **Meals**: Match dietary preference (vegan = no animal products)
- [ ] **Supplements**: Patient-specific, no generic examples
- [ ] **Workout**: Respects work schedule constraints
- [ ] **Evening**: Red glasses timing based on bed time
- [ ] **Grocery List**: Categorized by store section
- [ ] **In-Office**: Blurb only on services marked in_office
- [ ] **Disclaimer**: Present at bottom

## 🎯 Rollout Plan

### Phase 1: Silent Testing (Day 1)
1. Set ENV vars in Netlify → Redeploy
2. Create test patient with full intake
3. Generate plan via Postman/curl
4. Review output with clinical team
5. Print PDF for format check

### Phase 2: Staff Preview (Day 2-3)
1. Add "Generate Week Plan" button to TT reports page (hidden)
2. Enable for admin users only
3. Generate plans for 3-5 real patients
4. Collect staff feedback
5. Adjust prompts if needed

### Phase 3: Production Launch (Day 4+)
1. Enable button for all staff
2. Update patient portal with plan viewer
3. Train staff on workflow
4. Monitor logs for errors
5. Iterate based on usage

## 🔗 Integration Snippets

### Notion Embed
```html
<iframe 
  src="https://bewelllifestylecenters.com/plan/PLAN_ID_HERE"
  width="100%"
  height="800px"
  frameborder="0">
</iframe>
```

### Salesforce Experience Cloud
```html
<!-- In your LWC or Visualforce page -->
<lightning-card title="Weekly Transformation Plan">
  <iframe 
    src={planUrl}
    width="100%"
    height="1000px"
    title="Total Transformation Plan">
  </iframe>
</lightning-card>

<!-- Controller -->
@api planId;
get planUrl() {
  return `https://bewelllifestylecenters.com/plan/${this.planId}`;
}
```

### Staff Dashboard Button
```javascript
// Add to tt-reports.html or similar
async function generateWeekPlan(patientId, weekNumber) {
  try {
    const response = await fetch('/.netlify/functions/tt-generate-week', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patient_id: patientId, week_number: weekNumber })
    });
    
    const result = await response.json();
    if (result.status === 'ok') {
      window.open(result.preview_url, '_blank');
    }
  } catch (error) {
    console.error('Failed to generate plan:', error);
  }
}
```

## 🚨 Critical Reminders

1. **Never hard-code examples** - All content must come from patient data
2. **Service key required** - Anon key won't work for writes
3. **Pretty URLs work** - /plan/UUID redirects to function
4. **Cache wisely** - Plans cache for 1 hour, generation never caches
5. **Monitor logs** - Check Netlify function logs for errors

## 📞 Support Contacts

- **Netlify Issues**: Check function logs first
- **Supabase Issues**: Verify RLS policies and keys
- **AI Issues**: Check ANTHROPIC_API_KEY and rate limits
- **Content Issues**: Review prompts in tt-generate-week.js

---

**Remember**: All supplement/peptide/meal examples in docs are illustrative only. Production must generate from patient data!
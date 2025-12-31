# BioSync Field Addition Playbook 📋

## 0) Ground Rules (Prevents "Claude Chaos")
- **JSON only** from the form (already enforced with 415 error)
- **Server is source of truth**: We normalize and pass Claude a whitelist of fields
- **Reports always generate** with auto-gate safety in place

## 1) When You Add a New Form Field

Pick a canonical key (snake_case) and friendly label. Example fields:
- `sleep_hours` (number), `stress_level` (1-10), `training_days_per_week` (number)
- `diet_preferences` (array/CSV), `injury_history` (string)
- Female-specific: `menopause_status` (enum), `cycle_regular` (bool)

### A) Form UI → JSON Payload

In `biosync-intake-multistep-complete.html` submitForm():

```javascript
// Example additions
const submitData = {
  // ...existing fields
  sleep_hours: formData.health?.sleep_hours ?? '',
  stress_level: formData.health?.stress_level ?? '',
  training_days_per_week: formData.services?.training_days_per_week ?? '',
  diet_preferences: formData.services?.diet_preferences ?? [],
  injury_history: formData.health?.injury_history ?? '',
  menopause_status: formData.health?.menopause_status ?? '',
};

// Add display-friendly keys for normalization fallbacks
submitData['Sleep Hours'] = submitData.sleep_hours;
submitData['Stress Level'] = submitData.stress_level;
submitData['Diet Preferences'] = Array.isArray(submitData.diet_preferences)
  ? submitData.diet_preferences.join(', ')
  : submitData.diet_preferences;
```

Keep `Content-Type: application/json` and `final_submit: true`.

### B) Server Normalization

In `netlify/functions/biosync-intake-handler.js` extend `normalizeIntake()`:

```javascript
const normalized = {
  // ...existing mappings
  sleep_hours: get('sleep_hours', 'Sleep Hours'),
  stress_level: get('stress_level', 'Stress Level'),
  training_days_per_week: get('training_days_per_week', 'Training Days Per Week'),
  diet_preferences: (() => {
    const raw = get('diet_preferences', 'Diet Preferences');
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'string') return raw.split(',').map(s => s.trim()).filter(Boolean);
    return [];
  })(),
  injury_history: get('injury_history', 'Injury History'),
  menopause_status: get('menopause_status', 'Menopause Status'),
};
```

### C) Pass to Claude (Explicit Contract)

In `buildClaudePrompt()`, add to `user.intake`:

```javascript
user: {
  intake: {
    // ...existing fields
    sleep_hours: intake.sleep_hours || 'Not provided',
    stress_level: intake.stress_level || 'Not provided',
    training_days_per_week: intake.training_days_per_week || 'Not provided',
    diet_preferences: intake.diet_preferences || [],
    injury_history: intake.injury_history || 'None reported',
    menopause_status: intake.menopause_status || 'Not applicable',
  },
  // ...
}
```

Update CLAUDE_GUIDELINES with whitelist:

```javascript
ALLOWED_FIELDS = [
  "name","dob","phone","email","address","location","pain_scale","motivation_scale",
  "primary_goals","timeline","services","health_conditions","medications","supplements",
  "allergies","previous_treatments","recent_diagnostics","blood_work_uploaded",
  "insurance_type","referral_source",
  // NEW:
  "sleep_hours","stress_level","training_days_per_week","diet_preferences",
  "injury_history","menopause_status"
];

RULES:
- USE ONLY values in ALLOWED_FIELDS
- If missing, print "Not provided". NEVER infer or invent.
- Render these sections in order:
  1) Client Snapshot
  2) Services of Interest
  3) Safety & Clearance
  4) Wellness Assessment (pain, motivation, sleep, stress)
  5) Health Profile (conditions, meds, supplements, allergies, injuries)
  6) Goals & Timeline
  7) AI Suggestions (max 6 bullets, ≤140 chars each, cite driving field)
  8) Blood Work Summary
  9) Intake Checklist
  10) Practitioner Notes
  11) Next Steps
  12) Disclaimer
```

### D) Safety Controls

For safety-related fields (e.g., "pacemaker"), add to `SAFETY_FLAGS` and `RED_FLAG_REGEX` in `lib/safety-gates-strict.js`.

## 2) Make Report Show New Data

### Option A: AI-Rendered (Current)
Claude will include new fields automatically based on updated prompt.

### Option B: Server-Injected (Belt & Suspenders)
After getting `reportHtml`, inject missing sections:

```javascript
if (!/Wellness Assessment/i.test(reportHtml)) {
  const wellnessHTML = `
    <section class="card">
      <h2>Wellness Assessment</h2>
      <ul>
        <li>Sleep Hours: ${intake.sleep_hours ?? 'Not provided'}</li>
        <li>Stress Level: ${intake.stress_level ?? 'Not provided'}</li>
        <li>Training Days/Week: ${intake.training_days_per_week ?? 'Not provided'}</li>
        <li>Diet Preferences: ${(intake.diet_preferences||[]).join(', ') || 'Not provided'}</li>
      </ul>
    </section>`;
  reportHtml = reportHtml.replace('</body>', `${wellnessHTML}</body>`);
}
```

## 3) Editable Notes & Suggestions

- **Practitioner Notes**: Already editable in viewer
- **AI Suggestions Refresh**: Add button calling `biosync-regenerate-report` with `update_mode: "suggestions_only"`

## 4) Field Addition Checklist ✓

1. [ ] Add UI control in form
2. [ ] Add to JSON payload in `submitForm()` (plus friendly label)
3. [ ] Map in `normalizeIntake()` using `get('canonical','Label')`
4. [ ] Expose in `buildClaudePrompt()` and whitelist in CLAUDE_GUIDELINES
5. [ ] (Optional) Server-inject section if Claude drops it
6. [ ] Test with diagnostic mode temporarily enabled
7. [ ] Submit real form → verify in viewer

## 5) Example: Sleep & Stress Fields

Following above patterns, AI suggestions would generate:
- "Target 7-8h sleep; keep consistent wake time (sleep_hours=5)"
- "Add 5 min breathwork post-lunch (stress_level=8)"

## 6) Existing Guardrails ✅

- JSON-only enforcement (415 error)
- Diagnostic bypass for `final_submit: true`
- Auto-gate safety + green badge
- No SSN in reports/emails
- Field normalization handles multiple naming conventions
- Claude limited to whitelisted fields only

## Current Field Mapping Reference

The normalizer currently handles these variations:
- **Name**: `first_name`+`last_name`, `name`, `Name`
- **Phone**: `mobile_phone`, `phone`, `Phone`
- **DOB**: `dob`, `date_of_birth`, `Date of Birth`
- **Services**: `services[]`, `services`, `Selected Services` (CSV→array)
- **Motivation**: `motivation_scale`, `Motivation Level` (extracts number from "5/10")
- **Location**: `preferred_location`, `location` (auto-capitalizes)

## Testing New Fields

1. Enable diagnostic: `BIOSYNC_DIAGNOSTIC=true`
2. Use `/test-biosync-diagnostic.html` Test 3
3. Verify new fields in `rawKeys` and `rawSample`
4. Disable diagnostic and test real form

---
Last Updated: 2025-08-08
Version: 1.0
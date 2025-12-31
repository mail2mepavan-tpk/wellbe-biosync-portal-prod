# Be Well Total Transformation — Report Automation Guide (Claude Operational Rules)

YOU MUST FOLLOW THESE RULES EXACTLY.

## 0) SAFETY / SCOPE GUARDRAILS

- DO NOT MODIFY: any individual service forms (chiropractic, massage, cupping, dry needling, colon hydrotherapy, IV, peptide, blood/urine). Those files are off-limits.
- DO NOT CHANGE: routing, CSP headers, existing Netlify functions, auth, or Supabase schema outside the explicit instructions below.
- ONLY ADD: new TT files, helpers, and minimal glue that integrates with existing patient records.
- IF A COMMAND OR PATH FAILS: stop, print what failed, do not guess. Propose a patch in a new file prefixed `_proposal-*.md`.

### Allowed places to add/modify
- ✅ Add files under:  
  - `netlify/functions/tt/*` (new serverless functions for TT)  
  - `sql/tt/*` (new SQL migrations dedicated to TT)  
  - `staff/tt/*` (staff-only pages/components)  
  - `js/tt/*` (client-side helpers used by staff pages only)  
  - `assets/tt/*` (email templates, print CSS for reports)
- ✅ You may add **small, non-breaking hooks** in:
  - `netlify/functions/patient/*` (e.g., to link TT report IDs to patient records)
- ❌ Do not alter existing consent/intake forms or their validation logic.
- ❌ Do not change CSP, auth, or global headers.

---

## 1) TT REPORT: CANONICAL SECTION ORDER & STYLE

Every TT report must follow this exact order and headings:

1. **Client Summary**  
2. **Daily Schedule (Week 1)**  
3. **Meals & Smoothies**  
4. **Peptides & Injections** (dose in **mg** first, **mL** second if applicable)  
5. **Supplements** (with AM/PM timing)  
6. **Workouts & Movement**  
7. **Grocery / Shopping List**  
8. **Bloodwork: Targets & Rationale**  
9. **Coaching Feedback Loop** (what to report weekly)  
10. **Disclaimers & Safety**

### Formatting rules
- Produce **HTML** reports with clean, print-friendly CSS (no emojis).  
- Use concise clinical tone; bullets & tables preferred.  
- Never invent sections. If a section is not applicable, include the header with a one-line note.

---

## 2) INPUTS & DATA MAPPING

Input sources (already exist in project):
- **Patient master record** (Supabase `patients` table): name, client_id, emails, phones, address, status, visit history, memberships, flags (cancellation list, opts), and new TT flags (see schema below).
- **Service form submissions** (existing forms) – DO NOT MODIFY THEM. Read-only for TT context.
- **TT intake fields** (new, added by us): preferences, goals, constraints for plans.

Normalize inputs into this internal object before rendering:

```json
{
  "patient": {
    "client_id": "BWBY9LE140",
    "legacy_id": "P18817129",
    "name": { "first": "Silvio", "last": "Cozzetto", "nickname": "", "title": "" },
    "email": "sjc543@gmail.com",
    "phones": { "mobile": "(248) 722-2005", "work": "", "primary": "mobile" },
    "dob": "YYYY-MM-DD",
    "address": { "street": "", "city": "", "state": "", "zip": "" },
    "status": "active|prospect|fell_off_call|fell_off_no_call",
    "marketing": { "email_opt_in": true, "sms_opt_in": true },
    "flags": { "cancellation_list": false },
    "memberships": [
      { "type": "TT|BioSync|Other", "status": "active|inactive", "start_date": "YYYY-MM-DD" }
    ],
    "system": { "date_added": "ISO", "account_status": "active|inactive" }
  },
  "tt": {
    "first_clinical_service_completed": false,
    "first_clinical_service_date": null,
    "goals": ["weight loss", "energy"],
    "dietary": { "allergies": [], "preferences": [], "avoid": [] },
    "activity": { "level": "sedentary|light|moderate|intense", "constraints": [] },
    "supplements_current": [],
    "medications": [],
    "labs": { "available": false, "notes": "" },
    "coach_notes": ""
  }
}
```

---

## 3) RENDERING RULES & INSERTION LOGIC

- **Meals & Smoothies:**
  - Drive smoothie add-ins from symptom → ingredient mapping. Use the established lookups (see `assets/tt/lookups/symptom-to-ingredients.json`). If not present, propose a new mapping file under `assets/tt/lookups/` rather than inlining.
- **Peptides:**
  - Always show dose in mg, then (if applicable) the converted mL (calculate using standard reconstitution stated in the lookup). Place both in a two-column table.
- **Bloodwork:**
  - If patient supplied labs: reference normal ranges & suggested targets. If not, show "Pending – draw recommended" and list the typical panel.
- **Coaching feedback:**
  - Always include weekly check-in prompts (weight trend, energy, sleep, hunger/satiety, adherence notes).
- **Disclaimer:**
  - Append standardized clinical disclaimer from `assets/tt/disclaimer.html` (do not edit inline).

---

## 4) PERSISTENCE & LINKING

- Save each rendered report to Supabase table: `tt_reports`
- Link report IDs into patient record table: `patients.tt_latest_report_id` and an array `patients.tt_report_ids[]` (if schema supports).
- Store JSON inputs used for generation with the report for reproducibility.

Minimal schema additions (SQL migrations must be additive and safe):

```sql
-- file: sql/tt/001_create_tt_tables.sql

create table if not exists tt_reports (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  created_at timestamp with time zone default now(),
  created_by text default 'system',
  html text not null,
  json jsonb not null,
  week integer default 1,
  notes text
);

alter table if exists patients
  add column if not exists tt_latest_report_id uuid,
  add column if not exists tt_report_ids uuid[] default '{}',
  add column if not exists tt_first_clinical_service_completed boolean default false,
  add column if not exists tt_first_clinical_service_date date;

-- optional indexes
create index if not exists idx_tt_reports_patient_id on tt_reports(patient_id);
```

---

## 5) API SURFACE (SERVERLESS)

Create new Netlify functions (no breaking changes):
- **`netlify/functions/tt/generate-report.js`**
  POST `{ patientId, week? }` → creates a new report using this guide + template, saves to `tt_reports`, updates `patients.tt_latest_report_id` and appends to `tt_report_ids`.
- **`netlify/functions/tt/get-report.js`**
  GET `?id=...` → returns stored HTML & JSON.
- **`netlify/functions/tt/list-reports.js`**
  GET `?patientId=...` → returns minimal list (id, week, created_at).

These functions must:
- Validate auth (staff only).
- Fail closed (never expose PII without auth).
- Log but never crash the app.

---

## 6) HTML TEMPLATE (STRICT)

Store the canonical template at `assets/tt/templates/report.html`.
Claude must fill placeholders; do not change structure.

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Total Transformation – Report (Week {{WEEK}})</title>
  <link rel="stylesheet" href="/assets/tt/css/print.css">
</head>
<body>
  <section id="client-summary">
    <h1>Client Summary</h1>
    <table class="kv">
      <tr><th>Client ID</th><td>{{CLIENT_ID}}</td></tr>
      <tr><th>Name</th><td>{{PATIENT_NAME}}</td></tr>
      <tr><th>Email</th><td>{{EMAIL}}</td></tr>
      <tr><th>Phone</th><td>{{PHONE}}</td></tr>
      <tr><th>Status</th><td>{{STATUS}}</td></tr>
    </table>
  </section>

  <section id="schedule">
    <h2>Daily Schedule (Week {{WEEK}})</h2>
    {{DAILY_SCHEDULE_HTML}}
  </section>

  <section id="meals">
    <h2>Meals & Smoothies</h2>
    {{MEALS_HTML}}
  </section>

  <section id="peptides">
    <h2>Peptides & Injections</h2>
    {{PEPTIDES_TABLE_HTML}}
  </section>

  <section id="supplements">
    <h2>Supplements</h2>
    {{SUPPLEMENTS_TABLE_HTML}}
  </section>

  <section id="workouts">
    <h2>Workouts & Movement</h2>
    {{WORKOUTS_HTML}}
  </section>

  <section id="grocery">
    <h2>Grocery / Shopping List</h2>
    {{GROCERY_HTML}}
  </section>

  <section id="bloodwork">
    <h2>Bloodwork: Targets & Rationale</h2>
    {{BLOODWORK_HTML}}
  </section>

  <section id="feedback">
    <h2>Coaching Feedback Loop</h2>
    {{FEEDBACK_HTML}}
  </section>

  <section id="disclaimer">
    {{DISCLAIMER_HTML}}
  </section>
</body>
</html>
```

---

## 7) EMAIL AUTOMATION HOOKS (FUTURE-PROOF)

When `patients.tt_first_clinical_service_completed = true`:
- Trigger an onboarding email (day 0) → include link to latest report.
- Weekly follow-up (day 7, 14, 21, 28) if still enrolled.
- Missed appointment: send "we missed you" email (staff triggers this explicitly for now).
- Holidays / specials: staff-initiated campaign; TT reports unaffected.

Store email templates under `assets/tt/emails/*.`
Create a queue-friendly function later; for now just store the templates and a TODO note.

---

## 8) STAFF UI

Add a read-only viewer at `staff/tt/report-viewer.html` to:
- Search by patient → list TT reports → view single report in a modal.
- Provide "Generate Week N" button (staff only) that calls `tt/generate-report.js`.

Do not add public links.

---

## 9) TEST PLAN

- Unit check: Generate for a known patient (with/without labs).
- Verify HTML validates, prints cleanly, and is linked to the patient file.
- Confirm `tt_reports` row is created and `patients.tt_latest_report_id` is set.

---

## 10) IF ANYTHING IS AMBIGUOUS

- Stop and write a `_proposal-*.md` explaining the ambiguity and suggested fix.
- Never guess schema or paths outside the allowed directories above.
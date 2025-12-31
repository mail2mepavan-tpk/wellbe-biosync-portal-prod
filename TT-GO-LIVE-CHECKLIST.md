# Total Transformation Go-Live Checklist
Date: August 31, 2025

## ✅ Step 1: Apply Supabase SQL Migration

Copy and run this in Supabase SQL Editor:

```sql
-- TT reports & patient linkage (additive)
create table if not exists tt_reports (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  created_at timestamptz default now(),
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

create index if not exists idx_tt_reports_patient_id on tt_reports(patient_id);
```

## ✅ Step 2: Configure Netlify Environment Variables

In Netlify → Site settings → Environment variables, ensure these are set:
- `SUPABASE_URL` = https://atkfcwdmmwayzyixlpum.supabase.co
- `SUPABASE_SERVICE_ROLE_KEY` = [Your service role key from Supabase dashboard]

**Important**: The service role key is found in Supabase → Settings → API → Service role key

After adding, trigger a redeploy.

## ✅ Step 3: Add RLS Policies (Optional)

If Row Level Security is enabled, add this policy:

```sql
-- Only service role or staff JWTs with role=admin can read/write
create policy "tt_reports_admin_rw"
on tt_reports
for all
using (auth.jwt()->>'role' = 'admin')
with check (auth.jwt()->>'role' = 'admin');
```

**Note**: Service role key bypasses RLS, so this is future-proofing for JWT-based access.

## ✅ Step 4: Smoke Tests

### 4.1 Generate a Report
1. Navigate to `/staff/tt/report-viewer.html`
2. Enter a known patient UUID (from patients table)
3. Click "Generate Week 1"
4. Should see: `{ok:true, id:"..."}`

### 4.2 View Report
1. Click "List Reports"
2. Should see report list with the new report
3. HTML preview should appear in iframe

### 4.3 Database Verification
Check in Supabase:
- `tt_reports` table has new row
- `patients` table shows:
  - `tt_latest_report_id` = new report UUID
  - `tt_report_ids` array contains the new UUID

## ✅ Step 5: Integration Points

### Add to Patient Detail Page
Add this link where you show patient details:

```html
<a class="btn" href="/staff/tt/report-viewer.html?patientId={{PATIENT_UUID}}">
  View TT Reports
</a>
```

### Auto-populate Patient ID (Optional Enhancement)
Add to report-viewer.html:

```javascript
// Auto-fill patient ID from URL
window.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const patientId = params.get('patientId');
  if (patientId) {
    document.getElementById('pid').value = patientId;
    // Optionally auto-load reports
    listReports();
  }
});
```

## 📊 Monitoring

### Function Logs
- Netlify → Functions → Logs
- Filter for: `/tt/generate-report`, `/tt/get-report`, `/tt/list-reports`

### Quick Disable
If needed, rename file to disable:
```bash
mv staff/tt/report-viewer.html staff/tt/report-viewer.disabled.html
git commit -m "Temporarily disable TT viewer"
git push
```

## 🔧 Testing with cURL

```bash
# Generate report
curl -s -X POST \
  -H "Content-Type: application/json" \
  -d '{"patientId":"YOUR-PATIENT-UUID", "week":1}' \
  https://bewelllifestylecenters.com/.netlify/functions/tt/generate-report

# Get report
curl -s \
  https://bewelllifestylecenters.com/.netlify/functions/tt/get-report?id=REPORT-UUID

# List reports
curl -s \
  https://bewelllifestylecenters.com/.netlify/functions/tt/list-reports?patientId=PATIENT-UUID
```

## 🛡️ Hardening Recommendations

### 1. Add Staff Authentication
Add to report-viewer.html:
```javascript
// Check staff auth before allowing access
const user = JSON.parse(localStorage.getItem('bewellUser') || '{}');
if (!user.role || !['admin', 'staff', 'manager'].includes(user.role)) {
  window.location.href = '/access-denied.html';
}
```

### 2. Enhanced Print Styling
Update `assets/tt/css/print.css`:
```css
@page {
  margin: 0.5in;
  @top-center {
    content: "Be Well Total Transformation - Confidential";
    font-size: 10pt;
    color: #666;
  }
  @bottom-right {
    content: "Page " counter(page) " of " counter(pages);
    font-size: 10pt;
    color: #666;
  }
}
```

### 3. Template Versioning
Future migration:
```sql
alter table tt_reports 
  add column if not exists template_version integer default 1;
```

## 🚨 Troubleshooting

### Function Not Found (404)
- Check function path: `/.netlify/functions/tt/generate-report`
- Ensure deployment completed
- Check Netlify build logs

### Database Connection Error
- Verify environment variables in Netlify
- Check service role key is correct
- Test Supabase connection independently

### Report Not Generating
- Check patient UUID exists in patients table
- Review function logs in Netlify
- Verify SQL migration was applied

## 📝 Rollback Plan

If issues arise:
1. Disable viewer (rename HTML file)
2. Functions remain but won't be called
3. Database tables remain (no data loss)
4. No impact on existing systems

---

**Remember**: All TT components are isolated. No existing forms or systems are modified.
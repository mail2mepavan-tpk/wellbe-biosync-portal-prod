#!/usr/bin/env bash
set -euo pipefail
DOMAIN="${1:?Usage: $0 https://your-domain}"
EMAIL="qa+biosync$(date +%s)@example.com"

echo "=== BioSync Intake End-to-End Test ==="
echo "Testing domain: $DOMAIN"
echo "Test email: $EMAIL"
echo ""

echo "1. Submitting intake form..."
PAYLOAD=$(cat <<JSON
{
  "first_name": "QA",
  "last_name": "Robot",
  "email": "$EMAIL",
  "mobile_phone": "313-555-0000",
  "dob": "1990-01-01",
  "address1": "123 Test St",
  "city": "Birmingham",
  "state": "MI",
  "zip": "48009",
  "preferred_location": "birmingham",
  "insurance_type": "self",
  "services[]": ["BioSync Consultation"],
  "primary_goals": "Testing the system",
  "timeline": "immediately",
  "health_conditions": "None - test submission",
  "motivation_scale": "10",
  "consent": "true",
  "signature": "QA Robot",
  "intent": "biosync-only",
  "form_version": "multistep-complete"
}
JSON
)

RESP=$(curl -sS -X POST "$DOMAIN/.netlify/functions/biosync-intake-handler" \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD" 2>&1 || echo "CURL_ERROR: $?")

echo "Intake response:"
echo "$RESP" | jq . 2>/dev/null || echo "$RESP"
echo ""

# Extract submission_id if available
SUBMISSION_ID=$(echo "$RESP" | jq -r '.submission_id' 2>/dev/null || echo "")
if [ -n "$SUBMISSION_ID" ] && [ "$SUBMISSION_ID" != "null" ]; then
    echo "Submission ID: $SUBMISSION_ID"
else
    echo "WARNING: No submission_id in response"
fi

echo ""
echo "2. Database verification query:"
echo "Run this in Supabase SQL editor:"
echo "----------------------------------------"
cat <<SQL
-- Check if submission was saved
SELECT 
    id,
    submission_id,
    patient_email,
    patient_name,
    patient_phone,
    created_at,
    form_data IS NOT NULL as has_form_data,
    report_html IS NOT NULL as has_report
FROM biosync_reports
WHERE patient_email = '$EMAIL'
ORDER BY created_at DESC
LIMIT 5;

-- Check RLS policies
SELECT 
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies
WHERE tablename = 'biosync_reports';
SQL
echo "----------------------------------------"
echo ""

echo "3. Portal read path test:"
echo "Visit: $DOMAIN/biosync-patient-portal.html"
echo "Search for email: $EMAIL"
echo ""
echo "If submission is in database but not in portal, check:"
echo "- Column name mismatch (email vs patient_email)"
echo "- RLS policy blocking reads"
echo "- Portal filtering by different field"
echo "- Timezone/date filtering issues"
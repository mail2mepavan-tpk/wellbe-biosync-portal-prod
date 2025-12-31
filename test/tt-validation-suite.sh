#!/bin/bash
# Total Transformation Validation Suite
# Run all smoke tests for TT system

echo "🧪 Total Transformation Validation Suite"
echo "======================================="
echo ""

# Check if running locally or production
if [ "$1" == "--prod" ]; then
    BASE_URL="https://bewelllifestylecenters.com"
    echo "⚠️  WARNING: Testing against PRODUCTION"
else
    BASE_URL="http://localhost:8888"
    echo "Testing against local Netlify Dev"
fi

# Test data
WEBHOOK_SECRET=${TT_WEBHOOK_SECRET:-"your-webhook-secret"}
STAFF_SECRET=${TT_STAFF_SECRET:-"staff-secret-key"}

# Generate HMAC signature
generate_hmac() {
    local data="$1"
    echo -n "$data" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -binary | base64
}

echo ""
echo "1️⃣ TEST: Intake with valid HMAC"
echo "---------------------------------"
INTAKE_DATA='{"first_name":"Test","last_name":"User","email":"test@example.com","phone":"248-555-0100","dob":"1985-01-15","height_inches":70,"weight_lbs":180,"primary_goals":["Weight Loss"],"medications":[],"preferred_location":"Birmingham"}'
SIGNATURE=$(generate_hmac "$INTAKE_DATA")

curl -s -X POST "$BASE_URL/.netlify/functions/tt-intake-handler-secure" \
    -H "Content-Type: application/json" \
    -H "X-FA-Signature: $SIGNATURE" \
    -d "$INTAKE_DATA" | jq '.'

echo ""
echo "2️⃣ TEST: Token generation (staff auth)"
echo "--------------------------------------"
curl -s -X POST "$BASE_URL/.netlify/functions/tt-generate-followup-token" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $STAFF_SECRET" \
    -d '{"patient_id":"test-uuid","week_number":1,"program_id":"TT-2025-TEST"}' | jq '.'

echo ""
echo "3️⃣ TEST: Linter - Melatonin rejection"
echo "-------------------------------------"
BAD_DATA='{"first_name":"Test","last_name":"User","email":"test2@example.com","phone":"248-555-0100","dob":"1985-01-15","medications":["Melatonin 5mg"]}'
BAD_SIGNATURE=$(generate_hmac "$BAD_DATA")

curl -s -X POST "$BASE_URL/.netlify/functions/tt-intake-handler-secure" \
    -H "Content-Type: application/json" \
    -H "X-FA-Signature: $BAD_SIGNATURE" \
    -d "$BAD_DATA" | jq '.'

echo ""
echo "4️⃣ TEST: Invalid HMAC rejection"
echo "--------------------------------"
curl -s -X POST "$BASE_URL/.netlify/functions/tt-intake-handler-secure" \
    -H "Content-Type: application/json" \
    -H "X-FA-Signature: invalid-signature" \
    -d "$INTAKE_DATA" | jq '.'

echo ""
echo "5️⃣ TEST: Rate limiting (optional - makes 11 requests)"
echo "-----------------------------------------------------"
if [ "$2" == "--rate-limit" ]; then
    echo "Making 11 requests to test rate limiting..."
    for i in {1..11}; do
        STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/.netlify/functions/tt-intake-handler-secure" \
            -H "Content-Type: application/json" \
            -H "X-FA-Signature: $SIGNATURE" \
            -H "X-Forwarded-For: 10.0.0.1" \
            -d "$INTAKE_DATA")
        echo "Request $i: HTTP $STATUS"
        if [ $i -eq 11 ] && [ $STATUS -eq 429 ]; then
            echo "✅ Rate limiting working correctly"
        fi
    done
else
    echo "Skipping rate limit test (use --rate-limit flag to enable)"
fi

echo ""
echo "✅ Validation Suite Complete"
echo ""

# Make executable: chmod +x tt-validation-suite.sh
# Run: ./tt-validation-suite.sh
# Run against prod: ./tt-validation-suite.sh --prod
# Run with rate limit test: ./tt-validation-suite.sh local --rate-limit
#!/bin/bash
# Quick Total Transformation System Test
# Run this to verify the system is working correctly

echo "🧪 Total Transformation Quick Test"
echo "=================================="

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration - UPDATE THESE
BASE_URL="${1:-http://localhost:8888/.netlify/functions}"
PATIENT_ID="${2:-test-patient-id}"

echo "Using BASE_URL: $BASE_URL"
echo "Using PATIENT_ID: $PATIENT_ID"
echo ""

# Test 1: Health Check
echo "1️⃣ Testing function availability..."
HEALTH=$(curl -s -X GET "$BASE_URL/tt-generate-week" 2>/dev/null)
if [[ $HEALTH == *"Method not allowed"* ]]; then
    echo -e "${GREEN}✅ Function is responding${NC}"
else
    echo -e "${RED}❌ Function not accessible${NC}"
    echo "Response: $HEALTH"
    exit 1
fi

# Test 2: Generate Week 1
echo -e "\n2️⃣ Generating Week 1 plan..."
GENERATE_RESPONSE=$(curl -s -X POST "$BASE_URL/tt-generate-week" \
  -H "Content-Type: application/json" \
  -d "{\"patient_id\":\"$PATIENT_ID\",\"week_number\":1}" 2>/dev/null)

echo "Raw response: $GENERATE_RESPONSE"

# Extract plan_id using grep and sed (more portable than jq)
PLAN_ID=$(echo "$GENERATE_RESPONSE" | grep -o '"plan_id":"[^"]*"' | sed 's/"plan_id":"\([^"]*\)"/\1/')

if [ -n "$PLAN_ID" ] && [ "$PLAN_ID" != "null" ]; then
    echo -e "${GREEN}✅ Plan generated: $PLAN_ID${NC}"
else
    echo -e "${RED}❌ Failed to generate plan${NC}"
    echo "Full response: $GENERATE_RESPONSE"
    exit 1
fi

# Test 3: Render HTML
echo -e "\n3️⃣ Fetching rendered HTML..."
HTML=$(curl -s "$BASE_URL/tt-render-week?plan_id=$PLAN_ID" 2>/dev/null)

# Check for required sections
echo -e "\n4️⃣ Verifying required sections..."
REQUIRED_SECTIONS=(
    "Total Transformation - Week"
    "Daily Structure Overview"
    "Peptide"
    "Meal Structure"
    "Supplement"
    "Workout Plan"
    "Evening Routine"
    "Grocery List"
    "Weekly Self-Assessment"
    "Disclaimer"
)

MISSING=0
for section in "${REQUIRED_SECTIONS[@]}"; do
    if [[ $HTML == *"$section"* ]]; then
        echo -e "${GREEN}✅ Found: $section${NC}"
    else
        echo -e "${RED}❌ Missing: $section${NC}"
        MISSING=$((MISSING + 1))
    fi
done

# Check for hard-coded examples that shouldn't be there
echo -e "\n5️⃣ Checking for hard-coded examples..."
HARDCODED_ITEMS=(
    "Creatine Monohydrate 5 g"
    "Berberine 500 mg"
    "Eggs & Avocado"
    "Powerhouse Gym"
)

FOUND_HARDCODED=0
for item in "${HARDCODED_ITEMS[@]}"; do
    if [[ $HTML == *"$item"* ]]; then
        echo -e "${YELLOW}⚠️  Found possible hard-coded item: $item${NC}"
        FOUND_HARDCODED=$((FOUND_HARDCODED + 1))
    fi
done

if [ $FOUND_HARDCODED -eq 0 ]; then
    echo -e "${GREEN}✅ No obvious hard-coded examples found${NC}"
fi

# Summary
echo -e "\n📊 Test Summary"
echo "==============="
if [ $MISSING -eq 0 ]; then
    echo -e "${GREEN}✅ All required sections present${NC}"
else
    echo -e "${RED}❌ Missing $MISSING required sections${NC}"
fi

if [ $FOUND_HARDCODED -gt 0 ]; then
    echo -e "${YELLOW}⚠️  Found $FOUND_HARDCODED possible hard-coded items${NC}"
    echo "   (Verify these match the patient's actual data)"
fi

# Save output for inspection
if [ -n "$PLAN_ID" ]; then
    OUTPUT_FILE="tt-test-output-$(date +%Y%m%d-%H%M%S).html"
    echo "$HTML" > "$OUTPUT_FILE"
    echo -e "\n📄 Full HTML saved to: $OUTPUT_FILE"
    echo "   Open this file to visually inspect the plan"
fi

echo -e "\n✨ Test complete!"

# Exit with error if critical issues
if [ $MISSING -gt 0 ]; then
    exit 1
fi
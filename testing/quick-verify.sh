#!/bin/bash

# Quick verification script for Master Patient DB deployment
# Usage: ./quick-verify.sh <domain>

DOMAIN=${1:-"https://staging.bewelllifestylecenters.com"}
HEALTH_TOKEN=${HEALTH_TOKEN:-"your-health-token-here"}

echo "🔍 Running quick verification on: $DOMAIN"
echo "================================================"

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. Public health check
echo -e "\n1️⃣  Testing public health endpoint..."
RESPONSE=$(curl -s "$DOMAIN/.netlify/functions/health?public=1")
STATUS=$(echo "$RESPONSE" | jq -r '.status' 2>/dev/null)

if [[ "$STATUS" == "healthy" ]]; then
    echo -e "${GREEN}✅ Public health check: PASSED${NC}"
    echo "$RESPONSE" | jq '.checks'
else
    echo -e "${RED}❌ Public health check: FAILED${NC}"
    echo "$RESPONSE" | jq '.'
fi

# 2. Authenticated health check
echo -e "\n2️⃣  Testing authenticated health endpoint..."
RESPONSE=$(curl -s -H "Authorization: Bearer $HEALTH_TOKEN" "$DOMAIN/.netlify/functions/health")
STATUS=$(echo "$RESPONSE" | jq -r '.status' 2>/dev/null)

if [[ "$STATUS" == "healthy" ]]; then
    echo -e "${GREEN}✅ Authenticated health check: PASSED${NC}"
    echo "Component details:"
    echo "$RESPONSE" | jq '.details'
else
    echo -e "${YELLOW}⚠️  Authenticated health check: Issues detected${NC}"
    echo "$RESPONSE" | jq '.'
fi

# 3. CORS preflight test
echo -e "\n3️⃣  Testing CORS on patient file access..."
CORS_RESPONSE=$(curl -s -X OPTIONS \
    -H "Origin: $DOMAIN" \
    -H "Access-Control-Request-Method: POST" \
    -I "$DOMAIN/.netlify/functions/patient-file-access" | grep -i "access-control")

if [[ -n "$CORS_RESPONSE" ]]; then
    echo -e "${GREEN}✅ CORS headers present:${NC}"
    echo "$CORS_RESPONSE"
else
    echo -e "${RED}❌ CORS headers missing${NC}"
fi

# 4. Stripe webhook reachability
echo -e "\n4️⃣  Testing Stripe webhook endpoint..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$DOMAIN/.netlify/functions/stripe-webhook-v2")

if [[ "$HTTP_CODE" == "400" ]]; then
    echo -e "${GREEN}✅ Stripe webhook endpoint: Reachable (400 = missing signature)${NC}"
else
    echo -e "${RED}❌ Stripe webhook endpoint: Unexpected response code $HTTP_CODE${NC}"
fi

# 5. Check for exposed env vars (security test)
echo -e "\n5️⃣  Security check for exposed secrets..."
HOMEPAGE=$(curl -s "$DOMAIN")

EXPOSED=0
if echo "$HOMEPAGE" | grep -q "SUPABASE_SERVICE_ROLE_KEY"; then
    echo -e "${RED}❌ CRITICAL: Service role key exposed!${NC}"
    EXPOSED=1
fi

if echo "$HOMEPAGE" | grep -q "STRIPE_SECRET_KEY"; then
    echo -e "${RED}❌ CRITICAL: Stripe secret key exposed!${NC}"
    EXPOSED=1
fi

if [[ $EXPOSED -eq 0 ]]; then
    echo -e "${GREEN}✅ No secrets exposed in frontend${NC}"
fi

# Summary
echo -e "\n================================================"
echo -e "🏁 ${GREEN}Quick verification complete!${NC}"
echo -e "\nNext steps:"
echo "1. Set up monitoring on: $DOMAIN/.netlify/functions/health?public=1"
echo "2. Configure Stripe webhook in dashboard"
echo "3. Run full smoke test: /testing/10-minute-smoke-test.md"
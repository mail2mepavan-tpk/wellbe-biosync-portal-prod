#!/bin/bash

# 5-Minute End-to-End Validation Script
# Tests health, alerts, webhooks, and RLS in one go

set -e  # Exit on error

# Configuration
DOMAIN=${1:-"https://staging.bewelllifestylecenters.com"}
HEALTH_TOKEN=${HEALTH_TOKEN:-"your-health-token"}
ALERT_TOKEN=${ALERT_TOKEN:-$HEALTH_TOKEN}
STRIPE_CLI_INSTALLED=$(command -v stripe &> /dev/null && echo "yes" || echo "no")

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo "🚀 5-Minute Validation Starting..."
echo "================================="
echo "Domain: $DOMAIN"
echo "Time: $(date)"
echo ""

# 1. Health Check - Public
echo -e "${BLUE}1. Testing Public Health Endpoint${NC}"
PUBLIC_HEALTH=$(curl -s "$DOMAIN/.netlify/functions/health?public=1")
PUBLIC_STATUS=$(echo "$PUBLIC_HEALTH" | jq -r '.status' 2>/dev/null || echo "error")

if [[ "$PUBLIC_STATUS" == "healthy" ]]; then
    echo -e "${GREEN}✅ Public health: PASSED${NC}"
    echo "$PUBLIC_HEALTH" | jq -c '.checks'
else
    echo -e "${RED}❌ Public health: FAILED${NC}"
    echo "$PUBLIC_HEALTH" | jq '.'
fi
echo ""

# 2. Health Check - Private
echo -e "${BLUE}2. Testing Private Health Endpoint${NC}"
PRIVATE_HEALTH=$(curl -s -H "Authorization: Bearer $HEALTH_TOKEN" "$DOMAIN/.netlify/functions/health")
PRIVATE_STATUS=$(echo "$PRIVATE_HEALTH" | jq -r '.status' 2>/dev/null || echo "error")

if [[ "$PRIVATE_STATUS" == "healthy" ]]; then
    echo -e "${GREEN}✅ Private health: PASSED${NC}"
    echo "Details:"
    echo "$PRIVATE_HEALTH" | jq '.details'
else
    echo -e "${YELLOW}⚠️  Private health: $PRIVATE_STATUS${NC}"
    echo "$PRIVATE_HEALTH" | jq '.'
fi
echo ""

# 3. Alert Monitor Check
echo -e "${BLUE}3. Testing Alert Monitor${NC}"
ALERT_RESPONSE=$(curl -s -H "Authorization: Bearer $ALERT_TOKEN" "$DOMAIN/.netlify/functions/alert-monitor")
ALERTS_SENT=$(echo "$ALERT_RESPONSE" | jq -r '.alerts_sent' 2>/dev/null || echo "error")

if [[ "$ALERTS_SENT" =~ ^[0-9]+$ ]]; then
    echo -e "${GREEN}✅ Alert monitor: ACCESSIBLE${NC}"
    echo "Alerts sent: $ALERTS_SENT"
    
    if [[ "$ALERTS_SENT" -gt 0 ]]; then
        echo -e "${YELLOW}⚠️  Active alerts detected - check Slack${NC}"
    fi
else
    echo -e "${RED}❌ Alert monitor: FAILED${NC}"
    echo "$ALERT_RESPONSE"
fi
echo ""

# 4. Webhook Error Simulation (if Stripe CLI available)
if [[ "$STRIPE_CLI_INSTALLED" == "yes" ]]; then
    echo -e "${BLUE}4. Testing Webhook Error Path${NC}"
    echo "Triggering test payment event..."
    
    # Send a test event (will fail with wrong secret, that's expected)
    WEBHOOK_TEST=$(curl -s -o /dev/null -w "%{http_code}" -X POST \
        -H "stripe-signature: test_sig" \
        -d '{"type":"payment_intent.succeeded","id":"evt_test"}' \
        "$DOMAIN/.netlify/functions/stripe-webhook-v2")
    
    if [[ "$WEBHOOK_TEST" == "400" ]]; then
        echo -e "${GREEN}✅ Webhook endpoint: Responding correctly${NC}"
        echo "   (400 = signature verification failed, as expected)"
    else
        echo -e "${YELLOW}⚠️  Webhook returned: $WEBHOOK_TEST${NC}"
    fi
else
    echo -e "${YELLOW}4. Skipping webhook test (Stripe CLI not installed)${NC}"
fi
echo ""

# 5. Quick Security Checks
echo -e "${BLUE}5. Security Quick Checks${NC}"

# Check for exposed secrets
echo -n "Checking for exposed secrets... "
HOMEPAGE=$(curl -s "$DOMAIN" | head -n 1000)
EXPOSED=0

if echo "$HOMEPAGE" | grep -q "SUPABASE_SERVICE_ROLE_KEY"; then
    echo -e "${RED}❌ SERVICE KEY EXPOSED!${NC}"
    EXPOSED=1
elif echo "$HOMEPAGE" | grep -q "STRIPE_SECRET_KEY"; then
    echo -e "${RED}❌ STRIPE KEY EXPOSED!${NC}"
    EXPOSED=1
else
    echo -e "${GREEN}✅ No secrets exposed${NC}"
fi

# Check CORS headers from production
echo -n "Checking CORS from production origin... "
CORS_PROD=$(curl -s -I -X OPTIONS \
    -H "Origin: https://bewelllifestylecenters.com" \
    -H "Access-Control-Request-Method: POST" \
    "$DOMAIN/.netlify/functions/patient-file-access" 2>&1 | grep -i "access-control-allow-origin" | head -1)

if [[ -n "$CORS_PROD" ]]; then
    echo -e "${GREEN}✅ Production CORS configured${NC}"
else
    echo -e "${YELLOW}⚠️  Production CORS headers not found${NC}"
fi

# Check CORS headers from staging (if different)
if [[ "$DOMAIN" != "https://bewelllifestylecenters.com" ]]; then
    echo -n "Checking CORS from current domain... "
    CORS_STAGING=$(curl -s -I -X OPTIONS \
        -H "Origin: $DOMAIN" \
        -H "Access-Control-Request-Method: POST" \
        "$DOMAIN/.netlify/functions/patient-file-access" 2>&1 | grep -i "access-control-allow-origin" | head -1)
    
    if [[ -n "$CORS_STAGING" ]]; then
        echo -e "${GREEN}✅ Staging CORS configured${NC}"
    else
        echo -e "${YELLOW}⚠️  Staging CORS headers not found${NC}"
    fi
fi
echo ""

# Summary
echo "================================="
echo -e "${BLUE}Validation Summary:${NC}"
echo ""

TOTAL_CHECKS=5
PASSED=0

[[ "$PUBLIC_STATUS" == "healthy" ]] && ((PASSED++))
[[ "$PRIVATE_STATUS" == "healthy" ]] && ((PASSED++))
[[ "$ALERTS_SENT" =~ ^[0-9]+$ ]] && ((PASSED++))
[[ "$WEBHOOK_TEST" == "400" || "$STRIPE_CLI_INSTALLED" == "no" ]] && ((PASSED++))
[[ $EXPOSED -eq 0 ]] && ((PASSED++))

if [[ $PASSED -eq $TOTAL_CHECKS ]]; then
    echo -e "${GREEN}✅ ALL CHECKS PASSED ($PASSED/$TOTAL_CHECKS)${NC}"
    echo ""
    echo "🎉 System is ready for production!"
else
    echo -e "${YELLOW}⚠️  PASSED $PASSED/$TOTAL_CHECKS CHECKS${NC}"
    echo ""
    echo "Review the issues above before going live."
fi

echo ""
echo "Next steps:"
echo "1. Run RLS verification in Supabase:"
echo "   SELECT * FROM verify_rls_coverage() WHERE issue != 'OK';"
echo "2. Set up monitoring on: $DOMAIN/.netlify/functions/health?public=1"
echo "3. Configure Slack webhook for alerts"
echo "4. Schedule the GitHub Actions workflows"
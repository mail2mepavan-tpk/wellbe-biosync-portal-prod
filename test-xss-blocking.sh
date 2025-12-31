#!/bin/bash
# Test XSS blocking after Cloudflare setup

echo "Testing XSS blocking on bewelllifestylecenters.com..."
echo "========================================"

# Test 1: XSS attempt (should be blocked)
echo -e "\nTest 1: XSS attempt"
curl -I "https://bewelllifestylecenters.com/test?<script>alert(1)</script>"
echo "Expected: 403 Forbidden or redirect to home"

# Test 2: Encoded XSS attempt
echo -e "\n\nTest 2: Encoded XSS attempt"
curl -I "https://bewelllifestylecenters.com/test?%3Cscript%3Ealert(1)%3C/script%3E"
echo "Expected: 403 Forbidden or redirect to home"

# Test 3: Normal access (should work)
echo -e "\n\nTest 3: Normal access"
curl -I "https://bewelllifestylecenters.com/"
echo "Expected: 200 OK"

echo -e "\n\nTests complete! If XSS attempts return 403 or redirect, Cloudflare is working correctly."
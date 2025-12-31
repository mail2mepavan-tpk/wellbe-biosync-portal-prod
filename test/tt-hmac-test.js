/**
 * Total Transformation HMAC Test Script
 * Use this to test HMAC signature validation locally
 */

const crypto = require('crypto');
const fetch = require('node-fetch');

// Test configuration
const CONFIG = {
  webhookSecret: 'your-webhook-secret', // Must match TT_WEBHOOK_SECRET env var
  localUrl: 'http://localhost:8888/.netlify/functions/tt-intake-handler-secure',
  prodUrl: 'https://bewelllifestylecenters.com/.netlify/functions/tt-intake-handler-secure'
};

// Sample intake data
const sampleIntakeData = {
  first_name: "Test",
  last_name: "Patient",
  email: "test@example.com",
  phone: "248-555-0100",
  dob: "1985-01-15",
  height_inches: 70,
  weight_lbs: 180,
  body_fat_percentage: 22,
  primary_goals: ["Weight Loss", "More Energy", "Better Sleep"],
  medical_conditions: ["None"],
  medications: ["None"],
  preferred_location: "Birmingham",
  form_id: "12345",
  submission_id: "67890",
  timestamp: Date.now()
};

// Sample follow-up data
const sampleFollowupData = {
  tt_program_id: "TT-2025-123456",
  week_number: 1,
  email: "test@example.com",
  token: "test-token-123",
  adherence_percentage: 85,
  energy_level: 7,
  sleep_quality: 8,
  challenges: "Finding time for meal prep",
  requested_changes: "More simple recipes",
  want_changes: "Yes",
  form_id: "54321",
  submission_id: "09876",
  timestamp: Date.now()
};

// Generate HMAC signature (FormAssembly style)
function generateHMAC(data, secret) {
  const rawBody = JSON.stringify(data);
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(rawBody);
  return hmac.digest('base64');
}

// Test function
async function testEndpoint(url, data, secret) {
  const rawBody = JSON.stringify(data);
  const signature = generateHMAC(data, secret);
  
  console.log('Testing endpoint:', url);
  console.log('Payload size:', rawBody.length, 'bytes');
  console.log('HMAC Signature:', signature);
  console.log('---');
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-FA-Signature': signature,
        'X-Forwarded-For': '192.168.1.100' // Simulate IP for rate limiting
      },
      body: rawBody
    });
    
    const responseData = await response.text();
    console.log('Response Status:', response.status, response.statusText);
    console.log('Response Headers:', Object.fromEntries(response.headers.entries()));
    console.log('Response Body:', responseData);
    
    // Parse JSON if possible
    try {
      const json = JSON.parse(responseData);
      console.log('Parsed Response:', JSON.stringify(json, null, 2));
    } catch (e) {
      // Not JSON
    }
    
    return response;
    
  } catch (error) {
    console.error('Request failed:', error.message);
    return null;
  }
}

// Test different scenarios
async function runTests() {
  console.log('=== Total Transformation HMAC Test Suite ===\n');
  
  // Test 1: Valid HMAC signature
  console.log('TEST 1: Valid HMAC Signature');
  await testEndpoint(CONFIG.localUrl, sampleIntakeData, CONFIG.webhookSecret);
  console.log('\n---\n');
  
  // Test 2: Invalid HMAC signature
  console.log('TEST 2: Invalid HMAC Signature');
  await testEndpoint(CONFIG.localUrl, sampleIntakeData, 'wrong-secret');
  console.log('\n---\n');
  
  // Test 3: Missing HMAC signature
  console.log('TEST 3: Missing HMAC Signature');
  const response = await fetch(CONFIG.localUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sampleIntakeData)
  });
  console.log('Response Status:', response.status);
  console.log('Response:', await response.text());
  console.log('\n---\n');
  
  // Test 4: Melatonin in plan (should fail validation)
  console.log('TEST 4: Plan with Melatonin (should fail)');
  const badData = { ...sampleIntakeData, medications: ["Melatonin 5mg"] };
  await testEndpoint(CONFIG.localUrl, badData, CONFIG.webhookSecret);
  console.log('\n---\n');
  
  // Test 5: Rate limiting
  console.log('TEST 5: Rate Limiting (11 requests)');
  for (let i = 0; i < 11; i++) {
    const response = await fetch(CONFIG.localUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-FA-Signature': generateHMAC(sampleIntakeData, CONFIG.webhookSecret),
        'X-Forwarded-For': '10.0.0.1' // Same IP
      },
      body: JSON.stringify(sampleIntakeData)
    });
    console.log(`Request ${i + 1}: Status ${response.status}`);
    if (i === 10) {
      console.log('Final response:', await response.text());
    }
  }
  console.log('\n---\n');
  
  console.log('=== Test Suite Complete ===');
}

// CLI usage
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args[0] === '--prod') {
    CONFIG.localUrl = CONFIG.prodUrl;
    console.log('⚠️  WARNING: Testing against PRODUCTION');
  }
  
  if (args[0] === '--help') {
    console.log(`
Total Transformation HMAC Test Script

Usage:
  node tt-hmac-test.js              # Test local Netlify Dev
  node tt-hmac-test.js --prod       # Test production (BE CAREFUL!)
  node tt-hmac-test.js --help       # Show this help

Environment:
  Set TT_WEBHOOK_SECRET in your .env file to match FormAssembly
    `);
    process.exit(0);
  }
  
  runTests().catch(console.error);
}

module.exports = { generateHMAC, testEndpoint };
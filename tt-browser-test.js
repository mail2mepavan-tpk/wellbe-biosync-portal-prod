/**
 * Total Transformation Browser Test Script
 * Run this in your browser console to test the complete flow
 */

// Test configuration
const TEST_PATIENT_ID = '55c3850c-8f71-4ecb-b860-697d2bdd8054'; // Your test patient

// Test 1: Generate Week Plan
async function testGeneratePlan(patientId = TEST_PATIENT_ID) {
  console.log('🧪 Test 1: Generating Week 1 Plan...');
  
  try {
    const response = await fetch('/.netlify/functions/tt-generate-week', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        patient_id: patientId, 
        week_number: 1 
      })
    });
    
    const result = await response.json();
    console.log('✅ Generation result:', result);
    
    if (result.status === 'ok' && result.plan_id) {
      console.log('🔗 Preview URL:', result.preview_url);
      console.log('🔗 Pretty URL:', `${location.origin}/plan/${result.plan_id}`);
      
      // Open in new tab
      window.open(result.preview_url, '_blank');
      
      return result.plan_id;
    } else {
      console.error('❌ Generation failed:', result);
      return null;
    }
  } catch (error) {
    console.error('❌ Network error:', error);
    return null;
  }
}

// Test 2: Delete Patient (run twice to test idempotency)
async function testDeletePatient(patientId = TEST_PATIENT_ID) {
  console.log('🧪 Test 2: Deleting patient (testing idempotency)...');
  
  for (let i = 1; i <= 2; i++) {
    console.log(`  Attempt ${i}...`);
    
    try {
      const response = await fetch('/.netlify/functions/tt-delete-patient', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient_id: patientId })
      });
      
      const result = await response.json();
      console.log(`  ✅ Delete attempt ${i} result:`, result);
      
      if (result.status !== 'ok') {
        console.error(`  ❌ Delete failed on attempt ${i}:`, result);
        break;
      }
    } catch (error) {
      console.error(`  ❌ Network error on attempt ${i}:`, error);
      break;
    }
    
    // Wait a bit between attempts
    if (i === 1) await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

// Test 3: CORS Preflight
async function testCORSPreflight() {
  console.log('🧪 Test 3: Testing CORS preflight...');
  
  try {
    const response = await fetch('/.netlify/functions/tt-generate-week', {
      method: 'OPTIONS',
      headers: {
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type'
      }
    });
    
    if (response.status === 204) {
      console.log('✅ CORS preflight successful');
      console.log('  Headers:', Object.fromEntries(response.headers.entries()));
    } else {
      console.error('❌ CORS preflight failed:', response.status);
    }
  } catch (error) {
    console.error('❌ CORS test error:', error);
  }
}

// Test 4: Pretty URL
async function testPrettyURL(planId) {
  console.log('🧪 Test 4: Testing pretty URL redirect...');
  
  if (!planId) {
    console.log('  ⚠️ No plan ID available, skipping pretty URL test');
    return;
  }
  
  const prettyUrl = `${location.origin}/plan/${planId}`;
  console.log(`  Testing: ${prettyUrl}`);
  
  try {
    const response = await fetch(prettyUrl);
    if (response.ok) {
      console.log('✅ Pretty URL works!');
      console.log(`  Open in browser: ${prettyUrl}`);
    } else {
      console.error('❌ Pretty URL failed:', response.status);
    }
  } catch (error) {
    console.error('❌ Pretty URL test error:', error);
  }
}

// Run all tests
async function runAllTests() {
  console.log('🚀 Running Total Transformation Tests...\n');
  
  // Test CORS first
  await testCORSPreflight();
  console.log('');
  
  // Generate a plan
  const planId = await testGeneratePlan();
  console.log('');
  
  // Test pretty URL if we got a plan
  if (planId) {
    await testPrettyURL(planId);
    console.log('');
  }
  
  // Test delete (idempotent)
  // Uncomment to test deletion:
  // await testDeletePatient();
  
  console.log('✨ Tests complete!');
}

// Quick test functions
window.ttTest = {
  generate: testGeneratePlan,
  delete: testDeletePatient,
  cors: testCORSPreflight,
  pretty: testPrettyURL,
  all: runAllTests
};

console.log(`
📋 Total Transformation Test Suite Loaded!

Quick tests:
  ttTest.generate()  - Generate a week 1 plan
  ttTest.delete()    - Delete patient (runs twice)
  ttTest.cors()      - Test CORS preflight
  ttTest.pretty(id)  - Test pretty URL redirect
  ttTest.all()       - Run all tests

Current test patient: ${TEST_PATIENT_ID}
`);
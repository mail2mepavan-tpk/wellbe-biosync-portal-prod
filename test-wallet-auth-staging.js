// STAGING TEST SCRIPT - Wallet Authentication Tests
// This will test the wallet-auth.js endpoint locally

const test_wallets = [
  {
    name: "Test 1: Valid PIN",
    wallet_number: "6034100000000001", 
    pin: "1234",
    expected: "SUCCESS - Should authenticate"
  },
  {
    name: "Test 2: Invalid PIN", 
    wallet_number: "6034100000000002",
    pin: "0000", // Wrong PIN
    expected: "FAIL - Invalid PIN error"
  },
  {
    name: "Test 3: Near-lock (4 attempts already)",
    wallet_number: "6034100000000003",
    pin: "0000", // Wrong PIN - should lock on 5th
    expected: "FAIL - Should lock after this attempt"
  },
  {
    name: "Test 4: Already locked wallet",
    wallet_number: "6034100000000004", 
    pin: "6666", // Correct PIN but locked
    expected: "FAIL - Temporarily locked message"
  },
  {
    name: "Test 5: Blocked wallet",
    wallet_number: "6034100000000006",
    pin: "8888", // Correct PIN but blocked
    expected: "FAIL - Not active message"
  },
  {
    name: "Test 6: No PIN set",
    wallet_number: "6034100000000007",
    pin: "1234", // Any PIN
    expected: "FAIL - Generic error"
  }
];

// Function to test wallet authentication
async function testWalletAuth(wallet_number, pin) {
  try {
    const response = await fetch('/.netlify/functions/wallet-auth', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        wallet_number,
        pin
      })
    });

    const data = await response.json();
    return {
      status: response.status,
      success: data.success,
      error: data.error,
      data: data
    };
  } catch (err) {
    return {
      status: 'ERROR',
      error: err.message
    };
  }
}

// Run all tests
async function runTests() {
  console.log("=== WALLET AUTHENTICATION STAGING TESTS ===\n");
  
  for (const test of test_wallets) {
    console.log(`Running ${test.name}`);
    console.log(`  Wallet: ${test.wallet_number}`);
    console.log(`  PIN: ${test.pin}`);
    console.log(`  Expected: ${test.expected}`);
    
    const result = await testWalletAuth(test.wallet_number, test.pin);
    
    console.log(`  Result:`);
    console.log(`    Status: ${result.status}`);
    console.log(`    Success: ${result.success}`);
    if (result.error) {
      console.log(`    Error: ${result.error}`);
    }
    if (result.data && result.data.wallet_id) {
      console.log(`    Wallet ID: ${result.data.wallet_id}`);
    }
    console.log("\n");
  }
}

// Check if running in Node.js
if (typeof window === 'undefined') {
  // Node.js environment - need to import fetch
  console.log("To run these tests, execute in browser console or use:");
  console.log("node --experimental-fetch test-wallet-auth-staging.js");
} else {
  // Browser environment
  console.log("Copy and paste this into browser console to run tests:");
  console.log("runTests()");
}
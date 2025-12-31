// Test script for email history functionality
// Run this locally to test the patient-email-history function

const fetch = require('node-fetch');

// Configuration - update with your test data
const FUNCTION_URL = 'https://bewelllifestylecenters.com/.netlify/functions/patient-email-history';
const TEST_EMAIL = 'test@example.com'; // Replace with a real patient email
const TEST_PHONE = '1234567890'; // Replace with a real patient phone

async function testEmailHistory() {
    console.log('Testing Email History Function...\n');
    
    // Test 1: Search by email
    console.log('Test 1: Searching by email:', TEST_EMAIL);
    try {
        const response = await fetch(FUNCTION_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'search',
                email: TEST_EMAIL
            })
        });
        
        const data = await response.json();
        console.log('Response status:', response.status);
        console.log('Patient found:', data.patient ? 'Yes' : 'No');
        console.log('Email history count:', data.history?.length || 0);
        console.log('Stats:', data.stats);
        
        if (data.history && data.history.length > 0) {
            console.log('\nFirst email in history:');
            console.log('- Subject:', data.history[0].email_subject);
            console.log('- Sent at:', data.history[0].sent_at);
            console.log('- Template:', data.history[0].template_used);
        }
    } catch (error) {
        console.error('Error:', error.message);
    }
    
    console.log('\n---\n');
    
    // Test 2: Search by phone
    console.log('Test 2: Searching by phone:', TEST_PHONE);
    try {
        const response = await fetch(FUNCTION_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'search',
                phone: TEST_PHONE
            })
        });
        
        const data = await response.json();
        console.log('Response status:', response.status);
        console.log('Patient found:', data.patient ? 'Yes' : 'No');
        console.log('Email history count:', data.history?.length || 0);
    } catch (error) {
        console.error('Error:', error.message);
    }
    
    console.log('\n---\n');
    
    // Test 3: Get specific email (if we found any)
    console.log('Test 3: Get specific email details');
    // This would require an email ID from the previous tests
    console.log('(Skipped - requires email ID from previous test)');
}

// Run the tests
testEmailHistory().then(() => {
    console.log('\nTests completed!');
}).catch(error => {
    console.error('Test failed:', error);
});
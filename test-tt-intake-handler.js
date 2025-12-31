#!/usr/bin/env node

/**
 * Test script for TT Intake Handler
 * Tests the handler locally to ensure tt_intakes and tt_weekly_plans are created
 */

require('dotenv').config();

// Mock event object
const mockEvent = {
  httpMethod: 'POST',
  headers: {
    'content-type': 'application/json',
    'x-forwarded-for': '127.0.0.1'
  },
  body: JSON.stringify({
    first_name: 'Test',
    last_name: 'Patient',
    email: `test${Date.now()}@example.com`,
    phone: '248-555-0123',
    dob: '1980-01-01',
    height_inches: '70',
    weight_lbs: '180',
    body_fat_percentage: '25',
    primary_goals: ['Weight Loss', 'Energy'],
    medical_conditions: 'None',
    medications: 'None',
    lifestyle_notes: 'Test patient for handler verification',
    preferred_location: 'Birmingham',
    turnstile_token: 'test-token'
  })
};

// Mock context
const mockContext = {};

async function testHandler() {
  console.log('Testing TT Intake Handler...\n');
  
  try {
    // Load the handler
    const { handler } = require('./netlify/functions/tt-intake-handler-secure-fixed.js');
    
    // Set test environment variables
    process.env.TT_INPUT_MODE = 'native';
    process.env.TT_BYPASS_TURNSTILE = 'true';
    process.env.TT_SKIP_AI = 'true'; // Use stub plan for testing
    
    console.log('Environment:', {
      TT_INPUT_MODE: process.env.TT_INPUT_MODE,
      TT_BYPASS_TURNSTILE: process.env.TT_BYPASS_TURNSTILE,
      TT_SKIP_AI: process.env.TT_SKIP_AI,
      SUPABASE_URL: process.env.SUPABASE_URL ? 'Set' : 'Not set',
      SUPABASE_SERVICE_KEY: process.env.SUPABASE_SERVICE_KEY ? 'Set' : 'Not set'
    });
    
    console.log('\nSending test intake...');
    
    // Call the handler
    const response = await handler(mockEvent, mockContext);
    
    console.log('\nResponse status:', response.statusCode);
    console.log('Response headers:', response.headers);
    
    const responseBody = JSON.parse(response.body);
    console.log('\nResponse body:', JSON.stringify(responseBody, null, 2));
    
    // Check for success
    if (response.statusCode === 200 && responseBody.success) {
      console.log('\n✅ SUCCESS: Intake processed successfully');
      console.log('Patient ID:', responseBody.patient_id);
      console.log('Intake ID:', responseBody.intake_id);
      console.log('Plan ID:', responseBody.plan_id);
      console.log('Plan Created:', responseBody.plan_created);
      console.log('Plan Source:', responseBody.plan_source);
      
      // Verify records were created
      if (responseBody.intake_id && responseBody.plan_id) {
        console.log('\n✅ VERIFIED: Both tt_intakes and tt_weekly_plans records created');
      } else if (responseBody.intake_id && !responseBody.plan_id) {
        console.log('\n⚠️  WARNING: tt_intakes created but tt_weekly_plans missing');
      } else {
        console.log('\n❌ ERROR: Missing expected records');
      }
    } else {
      console.log('\n❌ ERROR: Intake processing failed');
      console.log('Error:', responseBody.error);
      console.log('Context:', responseBody.context);
    }
    
  } catch (error) {
    console.error('\n❌ Test failed with error:', error);
    console.error('Stack:', error.stack);
  }
}

// Run the test
testHandler();
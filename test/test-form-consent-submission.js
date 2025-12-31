/**
 * Test script to verify consent field submission
 * This script tests if consent checkboxes and signatures are properly captured
 */

const fetch = require('node-fetch');

async function testConsentSubmission() {
    console.log('=== Testing Consent Field Submission ===\n');

    // Test data with consent fields
    const testData = {
        // Basic patient info
        first_name: 'Test',
        last_name: 'Patient',
        email: 'test@example.com',
        phone: '555-123-4567',
        date_of_birth: '1980-01-15',
        
        // Address
        address_1: '123 Test St',
        city: 'Birmingham',
        state: 'MI',
        zip_code: '48009',
        
        // Form metadata
        form_type: 'chiropractic-intake',
        submitted_at: new Date().toISOString(),
        
        // Consent checkboxes - testing different formats
        treatment_consent_agree: 'true',  // String 'true'
        legal_financial_agree: true,      // Boolean true
        
        // Signatures
        consent_signature: 'Test Patient',
        authorization_signature: 'Test Patient',
        
        // Other form fields
        preferred_clinic_location: 'Birmingham',
        is_first_visit: 'yes',
        symptoms: 'Testing consent field capture',
        areas_of_focus: 'Consent form testing',
        
        // Additional consent fields that might exist
        hipaa_consent: 'on',
        privacy_agreement: 'agreed',
        electronic_signature_consent: true
    };

    try {
        console.log('Sending test form submission...\n');
        console.log('Consent fields being sent:');
        console.log('- treatment_consent_agree:', testData.treatment_consent_agree);
        console.log('- legal_financial_agree:', testData.legal_financial_agree);
        console.log('- consent_signature:', testData.consent_signature);
        console.log('- authorization_signature:', testData.authorization_signature);
        console.log('\n');

        // Test with regular handler
        console.log('Testing with regular patient-forms-handler...');
        const response1 = await fetch('http://localhost:8888/.netlify/functions/patient-forms-handler', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(testData)
        });

        const result1 = await response1.json();
        console.log('Regular handler response:', result1);
        console.log('Success:', response1.ok ? 'Yes' : 'No');
        console.log('Status:', response1.status);
        
        if (result1.form_id) {
            console.log('\nForm saved with ID:', result1.form_id);
            console.log('Patient ID:', result1.patient_id);
        }

        // Wait a moment
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Test with enhanced handler
        console.log('\n\nTesting with enhanced patient-forms-handler...');
        const response2 = await fetch('http://localhost:8888/.netlify/functions/patient-forms-handler-enhanced', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(testData)
        });

        const result2 = await response2.json();
        console.log('Enhanced handler response:', result2);
        console.log('Success:', response2.ok ? 'Yes' : 'No');
        console.log('Status:', response2.status);
        
        if (result2.form_id) {
            console.log('\nForm saved with ID:', result2.form_id);
            console.log('Patient ID:', result2.patient_id);
            
            // Provide URLs to view the forms
            console.log('\n=== View Forms ===');
            console.log('Regular viewer:');
            console.log(`http://localhost:8888/staff/view-patient-form-dynamic.html?id=${result2.form_id}`);
            console.log('\nEnhanced viewer:');
            console.log(`http://localhost:8888/staff/view-patient-form-enhanced.html?id=${result2.form_id}`);
        }

    } catch (error) {
        console.error('Error during test:', error);
    }
}

// Run the test
testConsentSubmission();
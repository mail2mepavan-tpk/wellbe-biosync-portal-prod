/**
 * Script to analyze consent fields in existing form submissions
 * This helps identify what consent data is being captured and stored
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
);

async function analyzeConsentFields() {
    console.log('=== Analyzing Consent Fields in Form Submissions ===\n');

    try {
        // Get recent form submissions
        const { data: forms, error } = await supabase
            .from('patient_forms')
            .select('id, form_type, form_data, created_at')
            .order('created_at', { ascending: false })
            .limit(20);

        if (error) {
            console.error('Error fetching forms:', error);
            return;
        }

        console.log(`Found ${forms.length} recent form submissions\n`);

        // Consent-related field patterns to look for
        const consentPatterns = [
            'consent',
            'agree',
            'signature',
            'authorization',
            'hipaa',
            'privacy',
            'accept',
            'acknowledge',
            'treatment_consent',
            'legal_financial'
        ];

        // Analyze each form
        forms.forEach((form, index) => {
            console.log(`\n--- Form ${index + 1} ---`);
            console.log(`ID: ${form.id}`);
            console.log(`Type: ${form.form_type}`);
            console.log(`Created: ${new Date(form.created_at).toLocaleString()}`);

            const formData = form.form_data || {};
            const consentFields = {};
            
            // Find all consent-related fields
            Object.entries(formData).forEach(([key, value]) => {
                const lowerKey = key.toLowerCase();
                if (consentPatterns.some(pattern => lowerKey.includes(pattern))) {
                    consentFields[key] = value;
                }
            });

            if (Object.keys(consentFields).length > 0) {
                console.log('\nConsent Fields Found:');
                Object.entries(consentFields).forEach(([key, value]) => {
                    let displayValue = value;
                    
                    // Format display value
                    if (typeof value === 'boolean') {
                        displayValue = value ? '✓ True' : '✗ False';
                    } else if (typeof value === 'string' && value.startsWith('data:image')) {
                        displayValue = '[Digital Signature Image]';
                    } else if (value === 'on' || value === 'true') {
                        displayValue = '✓ Checked';
                    } else if (value === 'off' || value === 'false') {
                        displayValue = '✗ Unchecked';
                    }
                    
                    console.log(`  - ${key}: ${displayValue}`);
                });
            } else {
                console.log('\n⚠️  No consent fields found in this form!');
            }

            // Check for specific expected consent fields
            const expectedFields = [
                'treatment_consent_agree',
                'legal_financial_agree',
                'consent_signature',
                'authorization_signature'
            ];

            const missingFields = expectedFields.filter(field => !formData.hasOwnProperty(field));
            if (missingFields.length > 0 && form.form_type === 'chiropractic-intake') {
                console.log('\n⚠️  Missing expected consent fields:');
                missingFields.forEach(field => {
                    console.log(`  - ${field}`);
                });
            }
        });

        // Summary statistics
        console.log('\n\n=== Summary Statistics ===');
        
        const consentFieldCounts = {};
        forms.forEach(form => {
            const formData = form.form_data || {};
            Object.keys(formData).forEach(key => {
                const lowerKey = key.toLowerCase();
                if (consentPatterns.some(pattern => lowerKey.includes(pattern))) {
                    consentFieldCounts[key] = (consentFieldCounts[key] || 0) + 1;
                }
            });
        });

        console.log('\nConsent Field Frequency:');
        Object.entries(consentFieldCounts)
            .sort(([, a], [, b]) => b - a)
            .forEach(([field, count]) => {
                console.log(`  ${field}: ${count} forms (${Math.round(count / forms.length * 100)}%)`);
            });

    } catch (error) {
        console.error('Error analyzing forms:', error);
    }
}

// Run the analysis
analyzeConsentFields();
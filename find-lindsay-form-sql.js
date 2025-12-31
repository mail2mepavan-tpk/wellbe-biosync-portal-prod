// This script helps find Lindsay Kurz's form structure
// Run this with your Supabase credentials to see the exact JSON structure

const { createClient } = require('@supabase/supabase-js');

// You'll need to provide these credentials
const SUPABASE_URL = 'YOUR_SUPABASE_URL';
const SUPABASE_SERVICE_KEY = 'YOUR_SUPABASE_SERVICE_KEY';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function findLindsayForm() {
    console.log('Searching for Lindsay Kurz massage intake form...\n');
    
    try {
        // Method 1: Direct SQL query using RPC
        const { data: sqlResult, error: sqlError } = await supabase.rpc('execute_sql', {
            query: `
                SELECT 
                    id,
                    form_type,
                    patient_name,
                    created_at,
                    form_data
                FROM patient_forms 
                WHERE form_type = 'massage-intake'
                AND (
                    patient_name ILIKE '%Lindsay%' 
                    OR patient_name ILIKE '%Kurz%'
                    OR form_data->>'patient_name' ILIKE '%Lindsay%'
                    OR form_data->>'patient_name' ILIKE '%Kurz%'
                    OR form_data->>'full_name' ILIKE '%Lindsay%'
                    OR form_data->>'full_name' ILIKE '%Kurz%'
                )
                ORDER BY created_at DESC
                LIMIT 5
            `
        });

        if (sqlError) {
            console.log('RPC method not available, trying standard query...');
            
            // Method 2: Standard Supabase query
            const { data: forms, error } = await supabase
                .from('patient_forms')
                .select('*')
                .eq('form_type', 'massage-intake')
                .or(`patient_name.ilike.%Lindsay%,patient_name.ilike.%Kurz%`)
                .order('created_at', { ascending: false })
                .limit(5);

            if (error) {
                console.error('Query error:', error);
                return;
            }

            displayForms(forms);
        } else {
            displayForms(sqlResult);
        }

    } catch (error) {
        console.error('Error:', error);
    }
}

function displayForms(forms) {
    if (!forms || forms.length === 0) {
        console.log('No forms found for Lindsay Kurz');
        return;
    }

    forms.forEach((form, index) => {
        console.log(`\n${'='.repeat(100)}`);
        console.log(`FORM ${index + 1}:`);
        console.log(`${'='.repeat(100)}`);
        console.log(`ID: ${form.id}`);
        console.log(`Form Type: ${form.form_type}`);
        console.log(`Patient Name: ${form.patient_name}`);
        console.log(`Created: ${form.created_at}`);
        
        if (form.form_data) {
            console.log(`\nFORM_DATA FIELD ANALYSIS:`);
            console.log(`${'~'.repeat(100)}`);
            
            // List all fields with their types
            const fields = Object.entries(form.form_data).sort(([a], [b]) => a.localeCompare(b));
            console.log(`Total fields: ${fields.length}\n`);
            
            console.log('Field mapping:');
            fields.forEach(([key, value]) => {
                const valueType = Array.isArray(value) ? 'array' : typeof value;
                const preview = valueType === 'string' ? value.substring(0, 50) : JSON.stringify(value).substring(0, 50);
                console.log(`  ${key}: (${valueType}) ${preview}${preview.length >= 50 ? '...' : ''}`);
            });
            
            // Show specific fields that might contain the name
            console.log(`\nName-related fields:`);
            const nameFields = fields.filter(([key]) => 
                key.toLowerCase().includes('name') || 
                key.toLowerCase().includes('patient') ||
                key.toLowerCase().includes('client')
            );
            nameFields.forEach(([key, value]) => {
                console.log(`  ${key}: ${value}`);
            });
            
            // Show the complete JSON for reference
            console.log(`\nComplete form_data JSON:`);
            console.log(JSON.stringify(form.form_data, null, 2));
        }
    });
}

// Instructions for use
console.log('INSTRUCTIONS:');
console.log('1. Replace SUPABASE_URL and SUPABASE_SERVICE_KEY with your actual credentials');
console.log('2. Run: node find-lindsay-form-sql.js');
console.log('3. The output will show the exact field structure of Lindsay\'s form\n');

// Uncomment this line after adding credentials
// findLindsayForm();
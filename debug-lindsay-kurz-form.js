// Check for required environment variables
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    console.log('Environment variables not set. Looking for .env file...');
    try {
        require('dotenv').config();
    } catch (e) {
        console.log('dotenv not available, using defaults or env vars');
    }
}

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL || 'https://fknfkqovqfjdvujepxsw.supabase.co',
    process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY
);

async function findLindsayKurzForm() {
    try {
        console.log('Searching for Lindsay Kurz massage intake forms...\n');
        
        // Search for forms where patient name contains "Kurz" or "Lindsay"
        const { data: forms, error } = await supabase
            .from('patient_forms')
            .select('*')
            .eq('form_type', 'massage-intake')
            .or(`patient_name.ilike.%Kurz%,patient_name.ilike.%Lindsay%`)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Database error:', error);
            return;
        }

        // Also try searching in form_data JSON field
        const { data: jsonForms, error: jsonError } = await supabase
            .from('patient_forms')
            .select('*')
            .eq('form_type', 'massage-intake')
            .or(`form_data->>patient_name.ilike.%Kurz%,form_data->>patient_name.ilike.%Lindsay%,form_data->>full_name.ilike.%Kurz%,form_data->>full_name.ilike.%Lindsay%`)
            .order('created_at', { ascending: false });

        if (jsonError) {
            console.error('JSON search error:', jsonError);
        }

        // Combine results
        const allForms = [...(forms || []), ...(jsonForms || [])];
        
        // Remove duplicates based on id
        const uniqueForms = Array.from(new Map(allForms.map(form => [form.id, form])).values());

        console.log(`Found ${uniqueForms.length} form(s)\n`);

        // Display each form
        uniqueForms.forEach((form, index) => {
            console.log(`\n${'='.repeat(80)}`);
            console.log(`FORM ${index + 1}:`);
            console.log(`${'='.repeat(80)}`);
            console.log(`ID: ${form.id}`);
            console.log(`Form Type: ${form.form_type}`);
            console.log(`Patient Name (top level): ${form.patient_name}`);
            console.log(`Created At: ${form.created_at}`);
            console.log(`\nFORM_DATA STRUCTURE:`);
            console.log(`${'~'.repeat(80)}`);
            
            if (form.form_data) {
                // Show all keys in form_data
                const keys = Object.keys(form.form_data).sort();
                console.log(`\nTotal fields in form_data: ${keys.length}`);
                console.log(`\nAll field names:`);
                keys.forEach(key => {
                    const value = form.form_data[key];
                    const valueType = Array.isArray(value) ? 'array' : typeof value;
                    console.log(`  - ${key}: (${valueType})`);
                });
                
                console.log(`\nFULL form_data JSON:`);
                console.log(JSON.stringify(form.form_data, null, 2));
            } else {
                console.log('No form_data found');
            }
            console.log(`\n${'='.repeat(80)}\n`);
        });

    } catch (error) {
        console.error('Script error:', error);
    }
}

// Run the search
findLindsayKurzForm();
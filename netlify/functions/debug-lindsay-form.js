const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    try {
        console.log('Searching for Lindsay Kurz forms...');
        
        // Search for forms where patient name contains "Kurz" or "Lindsay"
        const { data: forms, error } = await supabase
            .from('patient_forms')
            .select('*')
            .eq('form_type', 'massage-intake')
            .or(`patient_name.ilike.%Kurz%,patient_name.ilike.%Lindsay%`)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Database error:', error);
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ error: 'Database query failed', details: error })
            };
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

        console.log(`Found ${uniqueForms.length} forms`);

        // Format response with detailed form_data structure
        const response = uniqueForms.map(form => ({
            id: form.id,
            form_type: form.form_type,
            patient_name: form.patient_name,
            created_at: form.created_at,
            form_data_keys: form.form_data ? Object.keys(form.form_data).sort() : [],
            form_data_full: form.form_data, // Full JSON structure
            form_data_sample: form.form_data ? {
                // Show a sample of the structure
                patient_name: form.form_data.patient_name || form.form_data.full_name || 'NOT FOUND',
                email: form.form_data.email || 'NOT FOUND',
                phone: form.form_data.phone || 'NOT FOUND',
                date_of_birth: form.form_data.date_of_birth || form.form_data.dob || 'NOT FOUND',
                // Show first 5 keys as a sample
                ...Object.fromEntries(
                    Object.entries(form.form_data).slice(0, 5)
                )
            } : null
        }));

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                count: uniqueForms.length,
                forms: response
            }, null, 2)
        };

    } catch (error) {
        console.error('Handler error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Internal server error', details: error.message })
        };
    }
};
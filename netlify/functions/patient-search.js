const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    // Handle both GET and POST methods
    let query;
    if (event.httpMethod === 'GET') {
        query = event.queryStringParameters?.query;
    } else if (event.httpMethod === 'POST') {
        const body = JSON.parse(event.body || '{}');
        query = body.query;
    } else {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {

        if (!query || query.length < 2) {
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ patients: [] })
            };
        }

        console.log('Searching for:', query);
        
        // Search in master_patients table
        let searchResults = [];

        // Try phone search first (if it looks like a phone number)
        if (/^\d/.test(query)) {
            const phoneQuery = query.replace(/\D/g, ''); // Remove non-digits
            console.log('Searching by phone:', phoneQuery);
            const { data: phoneResults, error: phoneError } = await supabase
                .from('master_patients')
                .select('id, client_id, first_name, last_name, email, phone, date_of_birth, city, state')
                .ilike('phone', `%${phoneQuery}%`)
                .limit(10);
            
            if (phoneError) {
                console.error('Phone search error:', phoneError);
            } else if (phoneResults && phoneResults.length > 0) {
                searchResults = phoneResults;
                console.log('Found by phone:', phoneResults.length, 'results');
            }
        }

        // If no phone results, try email
        if (searchResults.length === 0 && query.includes('@')) {
            console.log('Searching by email:', query);
            const { data: emailResults, error: emailError } = await supabase
                .from('master_patients')
                .select('id, client_id, first_name, last_name, email, phone, date_of_birth, city, state')
                .ilike('email', `%${query}%`)
                .limit(10);
            
            if (emailError) {
                console.error('Email search error:', emailError);
            } else if (emailResults && emailResults.length > 0) {
                searchResults = emailResults;
                console.log('Found by email:', emailResults.length, 'results');
            }
        }

        // If still no results, try name search (search both first and last name)
        if (searchResults.length === 0) {
            console.log('Searching by name:', query);
            const { data: nameResults, error: nameError } = await supabase
                .from('master_patients')
                .select('id, client_id, first_name, last_name, email, phone, date_of_birth, city, state')
                .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%`)
                .limit(10);
            
            if (nameError) {
                console.error('Name search error:', nameError);
            } else if (nameResults && nameResults.length > 0) {
                searchResults = nameResults;
                console.log('Found by name:', nameResults.length, 'results');
            }
        }

        // Try client ID search
        if (searchResults.length === 0 && query.toUpperCase().startsWith('BW')) {
            console.log('Searching by client ID:', query);
            const { data: clientResults, error: clientError } = await supabase
                .from('master_patients')
                .select('id, client_id, first_name, last_name, email, phone, date_of_birth, city, state')
                .ilike('client_id', `%${query}%`)
                .limit(10);
            
            if (clientError) {
                console.error('Client ID search error:', clientError);
            } else if (clientResults && clientResults.length > 0) {
                searchResults = clientResults;
                console.log('Found by client ID:', clientResults.length, 'results');
            }
        }

        // Also search in patient_forms table for recent submissions
        if (searchResults.length === 0) {
            const { data: formResults } = await supabase
                .from('patient_forms')
                .select('form_data')
                .or(`form_data->>patient_name.ilike.%${query}%,form_data->>email.ilike.%${query}%,form_data->>phone.ilike.%${query}%`)
                .limit(10);

            if (formResults) {
                searchResults = formResults.map(result => ({
                    id: null,
                    full_name: result.form_data.patient_name || '',
                    email: result.form_data.email || '',
                    phone: result.form_data.phone || '',
                    date_of_birth: result.form_data.date_of_birth || ''
                }));
            }
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                patients: searchResults.map(patient => ({
                    id: patient.id,
                    client_id: patient.client_id,
                    first_name: patient.first_name,
                    last_name: patient.last_name,
                    name: patient.first_name && patient.last_name 
                        ? `${patient.first_name} ${patient.last_name}` 
                        : patient.full_name || patient.first_name || patient.last_name || 'Unknown',
                    email: patient.email || '',
                    phone: patient.phone || '',
                    date_of_birth: patient.date_of_birth || '',
                    city: patient.city || '',
                    state: patient.state || ''
                }))
            })
        };

    } catch (error) {
        console.error('Patient search error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Search failed', details: error.message })
        };
    }
};
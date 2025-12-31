const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

exports.handler = async (event, context) => {
    // CORS headers
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'GET, OPTIONS'
            },
            body: ''
        };
    }

    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const supabase = createClient(supabaseUrl, supabaseKey);
        const query = event.queryStringParameters?.q;

        if (!query || query.length < 2) {
            return {
                statusCode: 400,
                headers: { 
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({ 
                    error: 'Query parameter "q" must be at least 2 characters long' 
                })
            };
        }

        // Search patients by first name, last name, or combination
        const { data: patients, error } = await supabase
            .from('master_patients')
            .select('id, client_id, first_name, last_name, phone, email')
            .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%`)
            .order('last_name')
            .limit(10);

        if (error) {
            console.error('Database error:', error);
            return {
                statusCode: 500,
                headers: { 
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({ error: 'Database query failed' })
            };
        }

        // Format results for display
        const formattedPatients = patients.map(patient => ({
            id: patient.id,
            clientId: patient.client_id,
            name: `${patient.first_name || ''} ${patient.last_name || ''}`.trim(),
            phone: patient.phone || '',
            email: patient.email || '',
            display: `${patient.first_name || ''} ${patient.last_name || ''}`.trim() + 
                    (patient.phone ? ` - ${patient.phone}` : '')
        }));

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                success: true,
                patients: formattedPatients,
                count: formattedPatients.length
            })
        };

    } catch (error) {
        console.error('Patient search error:', error);
        return {
            statusCode: 500,
            headers: { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                error: 'Internal server error' 
            })
        };
    }
};
const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Content-Type': 'application/json'
    };

    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers,
            body: ''
        };
    }

    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ success: false, error: 'Method not allowed' })
        };
    }

    const intakeId = event.queryStringParameters?.id;
    
    if (!intakeId) {
        return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ success: false, error: 'Missing intake ID' })
        };
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);
    
    if (!supabaseUrl || !supabaseServiceKey) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ success: false, error: 'Server configuration error' })
        };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    try {
        const { data: intake, error } = await supabase
            .from('tt_intakes')
            .select('*')
            .eq('id', intakeId)
            .single();

        if (error) throw error;

        if (!intake) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ success: false, error: 'Intake not found' })
            };
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                success: true, 
                intake: intake 
            })
        };

    } catch (error) {
        console.error('Error fetching intake:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                success: false, 
                error: error.message || 'Failed to fetch intake' 
            })
        };
    }
};
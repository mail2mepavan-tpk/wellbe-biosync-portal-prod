const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
    // Get the request origin
    const origin = event.headers.origin || event.headers.Origin || '';
    
    // Allow requests from production domain and localhost for testing
    const allowedOrigins = [
        'https://bewelllifestylecenters.com',
        'https://www.bewelllifestylecenters.com',
        'http://localhost:8888',
        'http://localhost:3000',
        'http://127.0.0.1:8888',
        'http://127.0.0.1:3000'
    ];
    
    // Determine the appropriate origin for CORS
    const corsOrigin = allowedOrigins.includes(origin) ? origin : 'https://bewelllifestylecenters.com';
    
    const headers = {
        'Access-Control-Allow-Origin': corsOrigin,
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

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);

    if (!supabaseUrl || !supabaseServiceKey) {
        console.error('Missing Supabase configuration');
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ success: false, error: 'Missing configuration' })
        };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    });

    try {
        console.log('Fetching TT intakes...');
        
        // Get all intakes with patient info
        const { data: intakes, error: intakeError } = await supabase
            .from('tt_intakes')
            .select(`
                *,
                patient:master_patients(*)
            `)
            .order('created_at', { ascending: false });
        
        if (intakeError) {
            console.error('Intake error:', intakeError);
            throw intakeError;
        }
        
        console.log(`Found ${intakes?.length || 0} intakes`);
        
        // Get all weekly plans
        const { data: plans, error: planError } = await supabase
            .from('tt_weekly_plans')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (planError) {
            console.error('Plan error:', planError);
            throw planError;
        }
        
        console.log(`Found ${plans?.length || 0} plans`);
        
        // Get all documents
        const { data: documents, error: docError } = await supabase
            .from('tt_documents')
            .select('patient_id')
            .eq('deleted', false)
            .order('patient_id');
        
        if (docError) {
            console.error('Error loading documents:', docError);
            // Don't fail the whole request just for documents
        }
        
        console.log(`Found ${documents?.length || 0} documents`);

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                data: {
                    intakes: intakes || [],
                    plans: plans || [],
                    documents: documents || []
                }
            })
        };

    } catch (error) {
        console.error('Error in tt-get-all-reports:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                error: error.message,
                details: error.details || error.hint || 'No additional details available'
            })
        };
    }
};
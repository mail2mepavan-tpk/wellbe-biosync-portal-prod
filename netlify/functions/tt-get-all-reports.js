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

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);

    if (!supabaseUrl || !supabaseServiceKey) {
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
        // Get all intakes with patient info
        const { data: intakes, error: intakeError } = await supabase
            .from('tt_intakes')
            .select(`
                *,
                patient:master_patients(*)
            `)
            .order('created_at', { ascending: false });
        
        if (intakeError) throw intakeError;
        
        // Get all weekly plans
        const { data: plans, error: planError } = await supabase
            .from('tt_weekly_plans')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (planError) throw planError;
        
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
        console.error('Error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};
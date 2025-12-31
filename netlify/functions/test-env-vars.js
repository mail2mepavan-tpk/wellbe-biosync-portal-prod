// Test endpoint to check environment variables
exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
    };

    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    // Check which env vars are present (not showing values for security)
    const envVars = {
        SUPABASE_URL: !!process.env.SUPABASE_URL,
        SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
        SUPABASE_SERVICE_KEY: !!process.env.SUPABASE_SERVICE_KEY,
        SUPABASE_ANON_KEY: !!process.env.SUPABASE_ANON_KEY,
        STRIPE_SECRET_KEY: !!process.env.STRIPE_SECRET_KEY,
        STRIPE_SECRET_KEY_CAFE: !!process.env.STRIPE_SECRET_KEY_CAFE,
        STRIPE_PUBLIC_KEY: !!process.env.STRIPE_PUBLIC_KEY,
        STRIPE_WEBHOOK_SECRET: !!process.env.STRIPE_WEBHOOK_SECRET
    };

    // Test Supabase connection
    let supabaseStatus = 'Not tested';
    try {
        const { createClient } = require('@supabase/supabase-js');
        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
        
        if (supabaseUrl && supabaseKey) {
            const supabase = createClient(supabaseUrl, supabaseKey);
            const { data, error } = await supabase
                .from('cafe_locations')
                .select('id')
                .limit(1);
            
            if (error) {
                supabaseStatus = `Error: ${error.message}`;
            } else {
                supabaseStatus = 'Connected successfully';
            }
        } else {
            supabaseStatus = 'Missing URL or key';
        }
    } catch (error) {
        supabaseStatus = `Exception: ${error.message}`;
    }

    return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
            environment_variables: envVars,
            supabase_test: supabaseStatus,
            node_version: process.version,
            function_region: process.env.AWS_REGION || 'unknown'
        }, null, 2)
    };
};
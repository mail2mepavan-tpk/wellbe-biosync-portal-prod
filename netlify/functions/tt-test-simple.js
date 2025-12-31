// Simple test to check Supabase connection
exports.handler = async (event) => {
    console.log('tt-test-simple: Starting');
    
    try {
        // Check environment variables
        const hasUrl = !!process.env.SUPABASE_URL;
        const hasKey = !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);
        const skipAI = process.env.TT_SKIP_AI;
        
        console.log('Environment check:', { hasUrl, hasKey, skipAI });
        
        // Try to create Supabase client
        const { createClient } = require('@supabase/supabase-js');
        const supabase = createClient(
            process.env.SUPABASE_URL,
            (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
        );
        
        // Try a simple query
        const { data, error, count } = await supabase
            .from('tt_intakes')
            .select('id', { count: 'exact', head: true })
            .eq('patient_id', '55c3850c-8f71-4ecb-b860-697d2bdd8054');
        
        console.log('Query result:', { error, count });
        
        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                status: 'ok',
                env: { hasUrl, hasKey, skipAI },
                query: { error: error?.message, count }
            })
        };
        
    } catch (err) {
        console.error('Error:', err);
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                error: err.message,
                stack: err.stack
            })
        };
    }
};
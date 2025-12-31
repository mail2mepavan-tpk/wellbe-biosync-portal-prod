// Test function to check TT environment variables
exports.handler = async (event, context) => {
    // Only allow GET requests
    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    // Check environment variables
    const anthropicKeySet = !!process.env.ANTHROPIC_API_KEY;
    const ttSkipAI = process.env.TT_SKIP_AI;
    const supabaseUrlSet = !!process.env.SUPABASE_URL;
    const supabaseServiceKeySet = !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);
    
    // Determine if AI is enabled
    const aiEnabled = anthropicKeySet && (ttSkipAI !== 'true');
    
    const response = {
        anthropic_api_key_set: anthropicKeySet,
        tt_skip_ai: ttSkipAI === 'true' ? true : (ttSkipAI === 'false' ? false : ttSkipAI),
        supabase_url_set: supabaseUrlSet,
        supabase_service_key_set: supabaseServiceKeySet,
        ai_enabled: aiEnabled,
        // Debug info (only show in test environment)
        debug: {
            tt_skip_ai_raw: ttSkipAI,
            anthropic_key_length: anthropicKeySet ? process.env.ANTHROPIC_API_KEY.length : 0
        }
    };

    return {
        statusCode: 200,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify(response)
    };
};
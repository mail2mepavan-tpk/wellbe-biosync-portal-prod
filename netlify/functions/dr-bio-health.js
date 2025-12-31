/**
 * Dr. Bio Health Check
 * Simple endpoint to verify configuration
 */

exports.handler = async (event, context) => {
    // Only accept GET requests
    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    // Check environment variables
    const checks = {
        anthropic_api_key: !!process.env.ANTHROPIC_API_KEY,
        anthropic_key_length: process.env.ANTHROPIC_API_KEY ? process.env.ANTHROPIC_API_KEY.length : 0,
        anthropic_key_prefix: process.env.ANTHROPIC_API_KEY ? process.env.ANTHROPIC_API_KEY.substring(0, 10) + '...' : 'not set',
        supabase_url: !!process.env.SUPABASE_URL,
        supabase_key: !!((process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY),
        node_version: process.version,
        function_region: process.env.AWS_REGION || 'unknown'
    };

    // Test Anthropic API if key is present
    let anthropic_test = { status: 'not tested', error: null };
    
    if (process.env.ANTHROPIC_API_KEY) {
        try {
            const testResponse = await fetch('https://api.anthropic.com/v1/messages', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': process.env.ANTHROPIC_API_KEY,
                    'anthropic-version': '2023-06-01',
                    'anthropic-dangerous-direct-browser-access': 'true'
                },
                body: JSON.stringify({
                    model: 'claude-3-5-sonnet-20241022',
                    max_tokens: 100,
                    temperature: 0,
                    system: 'You are a health check bot. Reply with "OK" only.',
                    messages: [
                        {
                            role: 'user',
                            content: 'Health check'
                        }
                    ]
                })
            });

            if (testResponse.ok) {
                anthropic_test.status = 'success';
                anthropic_test.response_status = testResponse.status;
            } else {
                anthropic_test.status = 'failed';
                anthropic_test.response_status = testResponse.status;
                anthropic_test.error = await testResponse.text();
            }
        } catch (error) {
            anthropic_test.status = 'error';
            anthropic_test.error = error.message;
        }
    }

    return {
        statusCode: 200,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({
            status: 'ok',
            timestamp: new Date().toISOString(),
            environment_checks: checks,
            anthropic_api_test: anthropic_test,
            message: 'Dr. Bio health check complete'
        }, null, 2)
    };
};
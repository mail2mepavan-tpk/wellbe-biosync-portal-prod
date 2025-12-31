/**
 * Dr. Bio Simple Test - Direct API call without file processing
 */

exports.handler = async (event, context) => {
    console.log('Dr. Bio Simple Test - Request received');
    
    // Only accept POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
    
    if (!ANTHROPIC_API_KEY) {
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ error: 'API key not configured' })
        };
    }

    try {
        // Simple direct API call
        console.log('Making direct Claude API call...');
        
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': ANTHROPIC_API_KEY,
                'anthropic-version': '2023-06-01',
                'anthropic-dangerous-direct-browser-access': 'true'
            },
            body: JSON.stringify({
                model: 'claude-3-5-sonnet-20241022',
                max_tokens: 1000,
                temperature: 0.5,
                system: 'You are Dr. Bio, a helpful medical assistant. Answer briefly.',
                messages: [
                    {
                        role: 'user',
                        content: 'What is the normal range for vitamin D levels?'
                    }
                ]
            })
        });

        console.log('API Response status:', response.status);
        const responseText = await response.text();
        console.log('API Response:', responseText);

        if (!response.ok) {
            // Return the exact error from Claude
            return {
                statusCode: response.status,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                },
                body: JSON.stringify({ 
                    error: 'Claude API error',
                    status: response.status,
                    details: responseText
                })
            };
        }

        const data = JSON.parse(responseText);
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({
                success: true,
                message: data.content[0].text,
                model: data.model,
                usage: data.usage
            })
        };

    } catch (error) {
        console.error('Simple test error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ 
                error: 'Internal error',
                message: error.message,
                stack: error.stack
            })
        };
    }
};
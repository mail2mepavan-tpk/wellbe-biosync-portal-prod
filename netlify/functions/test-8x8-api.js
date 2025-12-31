exports.handler = async (event) => {
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Content-Type': 'application/json'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    try {
        // Get API configuration
        const apiKey = process.env.EIGHT_BY_EIGHT_API_KEY;
        const senderNumber = process.env.EIGHT_BY_EIGHT_SENDER_NUMBER || '+12487926570';
        const usingEnvKey = !!process.env.EIGHT_BY_EIGHT_API_KEY;
        
        // Check if we're using the new key
        const keyPreview = apiKey ? 
            `${apiKey.substring(0, 6)}...${apiKey.substring(apiKey.length - 6)}` : 
            'No key found';
        
        // Test API endpoint to get account info (if 8x8 supports it)
        let accountStatus = 'Not tested';
        
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                configuration: {
                    apiKeySource: usingEnvKey ? 'Environment Variable' : 'Hardcoded Fallback',
                    apiKeyPreview: keyPreview,
                    fullApiKey: apiKey, // Show full key for debugging
                    senderNumber: senderNumber,
                    subaccount: 'BeWellLifeStyleCenters_7rR87_hq',
                    endpoint: 'https://sms.8x8.com/api/v1/subaccounts/BeWellLifeStyleCenters_7rR87_hq/messages'
                },
                diagnosis: {
                    newKeyDetected: apiKey && apiKey.startsWith('6U2jAD'),
                    expectedKey: '6U2jAD913MyO3e0yr44gpCjow0XDB2mBImATfS8E',
                    keysMatch: apiKey === '6U2jAD913MyO3e0yr44gpCjow0XDB2mBImATfS8E'
                }
            }, null, 2)
        };
    } catch (error) {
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
const axios = require('axios');

exports.handler = async (event) => {
    // Handle CORS
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'POST, OPTIONS'
            },
            body: ''
        };
    }

    try {
        const apiKey = process.env.EIGHT_BY_EIGHT_API_KEY;
        const senderNumber = '+12487926570';
        
        console.log('Testing CPaaS with API key:', apiKey ? `${apiKey.substring(0, 6)}...` : 'No key');
        
        // Test multiple CPaaS endpoint formats
        const endpoints = [
            {
                name: 'Wavecell v1 SMS',
                url: 'https://api.wavecell.com/v1/sms/single/send',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: {
                    source: senderNumber,
                    destination: '+12487222005',
                    text: 'CPaaS test message',
                    encoding: 'AUTO'
                }
            },
            {
                name: 'Wavecell v1 Messages',
                url: 'https://api.wavecell.com/v1/messages',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: {
                    from: senderNumber,
                    to: '+12487222005',
                    body: 'CPaaS test message'
                }
            },
            {
                name: 'Direct API Key Auth',
                url: 'https://api.wavecell.com/v1/sms/single/send',
                headers: {
                    'X-API-Key': apiKey,
                    'Content-Type': 'application/json'
                },
                body: {
                    source: senderNumber,
                    destination: '+12487222005',
                    text: 'CPaaS test message'
                }
            }
        ];
        
        const results = [];
        
        for (const endpoint of endpoints) {
            try {
                console.log(`Testing ${endpoint.name}:`, endpoint.url);
                
                const response = await axios.post(endpoint.url, endpoint.body, {
                    headers: endpoint.headers,
                    timeout: 10000
                });
                
                results.push({
                    endpoint: endpoint.name,
                    status: 'SUCCESS',
                    statusCode: response.status,
                    data: response.data
                });
                
                console.log(`${endpoint.name} SUCCESS:`, response.data);
                
            } catch (error) {
                results.push({
                    endpoint: endpoint.name,
                    status: 'ERROR',
                    statusCode: error.response?.status || 'Network Error',
                    error: error.response?.data || error.message,
                    details: {
                        url: endpoint.url,
                        headers: Object.keys(endpoint.headers),
                        bodyKeys: Object.keys(endpoint.body)
                    }
                });
                
                console.log(`${endpoint.name} ERROR:`, {
                    status: error.response?.status,
                    data: error.response?.data,
                    message: error.message
                });
            }
        }
        
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: true,
                message: 'CPaaS endpoint testing complete',
                apiKeyPreview: apiKey ? `${apiKey.substring(0, 8)}...${apiKey.substring(apiKey.length - 6)}` : 'No key found',
                results: results,
                recommendation: results.find(r => r.status === 'SUCCESS') ? 
                    `Use endpoint: ${results.find(r => r.status === 'SUCCESS').endpoint}` : 
                    'No working endpoints found - check API key or account settings'
            }, null, 2)
        };

    } catch (error) {
        console.error('Test handler error:', error);
        
        return {
            statusCode: 500,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: false,
                error: error.message || 'Failed to test CPaaS endpoints'
            })
        };
    }
};
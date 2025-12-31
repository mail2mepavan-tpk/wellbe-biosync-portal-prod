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

    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const payload = JSON.parse(event.body);
        
        console.log('Direct 8x8 Test - Sending with payload:', JSON.stringify(payload, null, 2));
        
        // Use the exact API format from the curl command
        const response = await axios.post(
            'https://sms.8x8.com/api/v1/subaccounts/BeWellLifeStyleCenters_7rR87_hq/messages',
            payload,
            {
                headers: {
                    'Authorization': 'Bearer wLf7nPt3J7r01WSwHEgyEp8VsV0EhA7IPnIBemHF9Cw',
                    'Content-Type': 'application/json'
                }
            }
        );
        
        console.log('8x8 API Raw Response:', {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
            data: response.data
        });

        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: true,
                response: response.data,
                status: response.status,
                statusText: response.statusText
            })
        };

    } catch (error) {
        console.error('8x8 API Error:', {
            message: error.message,
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
            headers: error.response?.headers
        });
        
        return {
            statusCode: error.response?.status || 500,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: false,
                error: error.message,
                details: error.response?.data,
                status: error.response?.status,
                statusText: error.response?.statusText
            })
        };
    }
};
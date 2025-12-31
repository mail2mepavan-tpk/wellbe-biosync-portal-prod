// Simple config endpoint to provide Dropbox access token to client
exports.handler = async (event, context) => {
    // Enable CORS
    const headers = {
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS'
    };

    // Handle preflight requests
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers,
            body: ''
        };
    }

    // Only allow GET
    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    // Check for Dropbox access token
    const dropboxAccessToken = process.env.DROPBOX_ACCESS_TOKEN;
    
    if (!dropboxAccessToken) {
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                dropboxAccessToken: null,
                message: 'Dropbox access token not configured'
            })
        };
    }

    // Return the token
    return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
            dropboxAccessToken: dropboxAccessToken,
            message: 'Configuration loaded successfully'
        })
    };
};
const https = require('https');

// Dropbox API endpoints
const DROPBOX_CONTENT_URL = 'https://content.dropboxapi.com/2';

// Make HTTP request helper for binary data
function uploadBinaryFile(url, options, data) {
    return new Promise((resolve, reject) => {
        const req = https.request(url, options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    try {
                        resolve(JSON.parse(body));
                    } catch (e) {
                        resolve(body);
                    }
                } else {
                    reject(new Error(`HTTP ${res.statusCode}: ${body}`));
                }
            });
        });
        
        req.on('error', reject);
        
        if (data) {
            req.write(data);
        }
        req.end();
    });
}

exports.handler = async (event, context) => {
    // Enable CORS
    const headers = {
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    // Handle preflight requests
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers,
            body: ''
        };
    }

    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    // Check for Dropbox access token
    const accessToken = process.env.DROPBOX_ACCESS_TOKEN;
    if (!accessToken) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Dropbox access token not configured',
                setup_required: true 
            })
        };
    }

    try {
        const body = JSON.parse(event.body);
        const { pdfData, filename, office, date } = body;
        
        if (!pdfData || !filename) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required fields: pdfData and filename' })
            };
        }

        // Convert base64 to binary
        const binaryData = Buffer.from(pdfData, 'base64');
        
        // Create the folder path in Dropbox
        // Updated to use the correct accounting reports folder
        const folderPath = '/Be Well accounting reports';
        const fullPath = `${folderPath}/${filename}`;
        
        // Upload to Dropbox
        const options = {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Dropbox-API-Arg': JSON.stringify({
                    path: fullPath,
                    mode: 'add',
                    autorename: true,
                    mute: false
                }),
                'Content-Type': 'application/octet-stream'
            }
        };
        
        const result = await uploadBinaryFile(`${DROPBOX_CONTENT_URL}/files/upload`, options, binaryData);
        
        console.log('PDF uploaded successfully:', result);
        
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                message: 'PDF uploaded to Dropbox successfully',
                path: fullPath,
                details: result
            })
        };
        
    } catch (error) {
        console.error('Dropbox upload error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to upload PDF to Dropbox',
                details: error.message
            })
        };
    }
};
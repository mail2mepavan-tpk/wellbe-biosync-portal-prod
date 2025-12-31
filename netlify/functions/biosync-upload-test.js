/**
 * Simplified BioSync Upload Test
 * Tests basic file upload functionality
 */

exports.handler = async (event, context) => {
    console.log('Upload test handler called:', {
        method: event.httpMethod,
        headers: event.headers,
        bodyLength: event.body?.length,
        isBase64: event.isBase64Encoded
    });

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Parse multipart form data manually for testing
        const boundary = event.headers['content-type']?.split('boundary=')[1];
        if (!boundary) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'No boundary found in content-type header' })
            };
        }

        // Decode body if base64 encoded
        const bodyBuffer = event.isBase64Encoded 
            ? Buffer.from(event.body, 'base64')
            : Buffer.from(event.body);

        const bodyText = bodyBuffer.toString();
        
        // Count the number of files in the request
        const fileMatches = bodyText.match(/Content-Disposition: form-data; name="file"/g);
        const fileCount = fileMatches ? fileMatches.length : 0;

        // Extract form fields
        const fields = {};
        const fieldRegex = /Content-Disposition: form-data; name="([^"]+)"\r?\n\r?\n([^\r\n-]+)/g;
        let match;
        while ((match = fieldRegex.exec(bodyText)) !== null) {
            if (match[1] !== 'file') {
                fields[match[1]] = match[2].trim();
            }
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({
                success: true,
                debug: {
                    boundary: boundary,
                    bodyLength: bodyBuffer.length,
                    filesDetected: fileCount,
                    fields: fields,
                    contentType: event.headers['content-type'],
                    isBase64: event.isBase64Encoded
                }
            })
        };

    } catch (error) {
        console.error('Test upload error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: error.message,
                stack: error.stack
            })
        };
    }
};
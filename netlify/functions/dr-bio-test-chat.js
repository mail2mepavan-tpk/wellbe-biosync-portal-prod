/**
 * Dr. Bio Test Chat - Simplified version for debugging
 */

exports.handler = async (event, context) => {
    console.log('Dr. Bio Test Chat - Request received');
    console.log('Method:', event.httpMethod);
    console.log('Headers:', event.headers);
    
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

    try {
        // Parse body
        const body = event.isBase64Encoded 
            ? Buffer.from(event.body, 'base64').toString('utf-8')
            : event.body;
            
        const { message, files, sessionId } = JSON.parse(body);
        
        console.log('Parsed request:', {
            message: message,
            filesCount: files?.length || 0,
            sessionId: sessionId
        });
        
        // Check if we have files
        if (files && files.length > 0) {
            console.log('Files received:', files.map(f => ({
                name: f.name,
                type: f.type,
                hasPath: !!f.path,
                hasUrl: !!f.url
            })));
        }
        
        // Simple test response
        let responseMessage = `Hello! I'm Dr. Bio (test mode).\n\n`;
        
        if (message) {
            responseMessage += `You said: "${message}"\n\n`;
        }
        
        if (files && files.length > 0) {
            responseMessage += `I see you uploaded ${files.length} file(s):\n`;
            files.forEach(file => {
                responseMessage += `- ${file.name} (${file.type})\n`;
            });
            responseMessage += `\nIn production, I would analyze these files using Claude Vision API.`;
        } else {
            responseMessage += `No files were uploaded.`;
        }
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({
                message: responseMessage,
                sessionId: sessionId,
                debug: {
                    filesReceived: files?.length || 0,
                    messageLength: message?.length || 0,
                    timestamp: new Date().toISOString()
                }
            })
        };
        
    } catch (error) {
        console.error('Test chat error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ 
                error: 'Test chat error',
                details: error.message
            })
        };
    }
};
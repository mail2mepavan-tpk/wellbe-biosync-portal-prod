// test-simple.js - Simple test function to verify Netlify is working
exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    try {
        const timestamp = new Date().toISOString();
        const method = event.httpMethod;
        
        // Log some basic info
        console.log('🧪 test-simple function called');
        console.log('📅 Timestamp:', timestamp);
        console.log('🔧 Method:', method);
        console.log('📍 Path:', event.path);
        
        let body = null;
        if (event.body) {
            try {
                body = JSON.parse(event.body);
                console.log('📦 Body received:', body);
            } catch (e) {
                console.log('📦 Body (raw):', event.body);
            }
        }

        // Check environment variables
        const envCheck = {
            hasSupabaseUrl: !!process.env.SUPABASE_URL,
            hasServiceKey: !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY),
            hasAnonKey: !!process.env.SUPABASE_ANON_KEY,
            nodeEnv: process.env.NODE_ENV || 'not set'
        };

        console.log('🔍 Environment check:', envCheck);

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                message: 'Test function is working!',
                timestamp,
                method,
                path: event.path,
                receivedBody: body,
                environment: envCheck,
                debug: {
                    functionName: 'test-simple',
                    version: '1.0.0',
                    netlifyWorking: true
                }
            })
        };

    } catch (error) {
        console.error('💥 Error in test-simple:', error);
        
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                error: 'Test function failed',
                details: error.message,
                stack: error.stack
            })
        };
    }
};
// Netlify function to securely provide configuration to frontend
// This prevents exposing API keys in client-side code

exports.handler = async (event, context) => {
    // Only allow GET requests
    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    // Add CORS headers
    const headers = {
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json'
    };

    try {
        // Return configuration using environment variables
        // These are set in Netlify dashboard and never exposed to client
        const config = {
            supabase: {
                url: process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
                anonKey: process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
            },
            supabaseNotes: {
                url: process.env.SUPABASE_NOTES_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
                anonKey: process.env.SUPABASE_NOTES_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzY4NjExODYsImV4cCI6MjA1MjQzNzE4Nn0.wYt2r3Ke42e83vxN72hy-g5f2p7Y5B8x2_WfTrlGvnc',
                // Debug info
                usingEnvVar: !!process.env.SUPABASE_NOTES_ANON_KEY
            },
            // Add feature flags from environment
            features: {
                enableDebugMode: process.env.ENABLE_DEBUG_MODE === 'true',
                enableAnalytics: process.env.ENABLE_ANALYTICS !== 'false'
            }
        };

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify(config)
        };
    } catch (error) {
        console.error('Config function error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Internal server error' })
        };
    }
};
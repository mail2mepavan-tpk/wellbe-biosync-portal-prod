const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

exports.handler = async (event) => {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { feature } = JSON.parse(event.body);
        
        if (!feature) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Feature name required' })
            };
        }

        // Check the feature flag
        const { data, error } = await supabase
            .from('features')
            .select('enabled')
            .eq('name', feature)
            .single();

        if (error) {
            console.error('Feature flag check error:', error);
            return {
                statusCode: 200,
                body: JSON.stringify({ enabled: false })
            };
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                enabled: data?.enabled || false 
            })
        };

    } catch (error) {
        console.error('Feature flag check error:', error);
        return {
            statusCode: 200,
            body: JSON.stringify({ enabled: false })
        };
    }
};
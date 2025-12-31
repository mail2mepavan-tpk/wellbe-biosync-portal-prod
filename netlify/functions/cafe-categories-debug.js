// cafe-categories-debug.js - Debug version to diagnose the 500 error
const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    // Only allow GET
    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        console.log('🔍 Starting debug function...');
        
        // Check environment variables
        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_ANON_KEY;
        
        console.log('🔍 Environment check:', {
            hasUrl: !!supabaseUrl,
            hasKey: !!supabaseKey,
            urlPrefix: supabaseUrl ? supabaseUrl.substring(0, 20) + '...' : 'missing'
        });

        if (!supabaseUrl || !supabaseKey) {
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({
                    error: 'Missing environment variables',
                    debug: {
                        hasUrl: !!supabaseUrl,
                        hasKey: !!supabaseKey
                    }
                })
            };
        }

        const supabase = createClient(supabaseUrl, supabaseKey);
        console.log('🔍 Supabase client created');

        // Test basic connection
        console.log('🔍 Testing database connection...');
        const { data: testData, error: testError } = await supabase
            .from('cafe_categories')
            .select('count', { count: 'exact', head: true });

        if (testError) {
            console.error('🔍 Database connection test failed:', testError);
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({
                    error: 'Database connection failed',
                    debug: {
                        testError: testError.message,
                        code: testError.code,
                        details: testError.details
                    }
                })
            };
        }

        console.log('🔍 Database connection successful, count:', testData);

        // Try to get actual categories
        console.log('🔍 Querying categories...');
        const { data: categories, error } = await supabase
            .from('cafe_categories')
            .select('id, name, description, display_order, sort_index, is_active, created_at, updated_at')
            .limit(50); // Don't filter by is_active for debugging

        if (error) {
            console.error('🔍 Categories query failed:', error);
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({
                    error: 'Categories query failed',
                    debug: {
                        queryError: error.message,
                        code: error.code,
                        details: error.details,
                        hint: error.hint
                    }
                })
            };
        }

        console.log('🔍 Categories query successful, found:', categories?.length || 0);

        // Return debug info
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                debug: {
                    categoriesFound: categories?.length || 0,
                    sampleCategory: categories?.[0] || null,
                    allCategories: categories || []
                },
                categories: categories || []
            })
        };

    } catch (error) {
        console.error('🔍 Unexpected error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Unexpected server error',
                debug: {
                    message: error.message,
                    stack: error.stack,
                    name: error.name
                }
            })
        };
    }
};
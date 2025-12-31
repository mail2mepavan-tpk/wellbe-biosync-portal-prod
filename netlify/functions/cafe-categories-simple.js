// cafe-categories-simple.js - Simplified version that returns hardcoded categories for testing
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

    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        console.log('🔍 Simple function starting...');

        // Test environment variables
        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_ANON_KEY;
        
        console.log('🔍 Environment check:', {
            hasUrl: !!supabaseUrl,
            hasKey: !!supabaseKey
        });

        // Return working categories first, then try database
        const workingCategories = [
            { id: 1, name: 'Add Ons', sort_index: 0, display_order: 0, item_count: 0 },
            { id: 2, name: 'Bagels', sort_index: 1, display_order: 1, item_count: 0 },
            { id: 3, name: 'Bowls', sort_index: 2, display_order: 2, item_count: 0 },
            { id: 4, name: 'Cleanses', sort_index: 3, display_order: 3, item_count: 0 },
            { id: 5, name: 'Combos', sort_index: 4, display_order: 4, item_count: 0 },
            { id: 6, name: 'Hot & Cold Drinks', sort_index: 5, display_order: 5, item_count: 0 },
            { id: 7, name: 'Juices', sort_index: 6, display_order: 6, item_count: 0 },
            { id: 8, name: 'Salads', sort_index: 7, display_order: 7, item_count: 0 },
            { id: 9, name: 'Services', sort_index: 8, display_order: 8, item_count: 0 },
            { id: 10, name: 'Shots', sort_index: 9, display_order: 9, item_count: 0 },
            { id: 11, name: 'Smoothies', sort_index: 10, display_order: 10, item_count: 0 },
            { id: 12, name: 'Superfoods', sort_index: 11, display_order: 11, item_count: 0 },
            { id: 13, name: 'Wraps', sort_index: 12, display_order: 12, item_count: 0 }
        ];

        let dbCategories = null;
        let dbError = null;

        // Try to get database categories
        if (supabaseUrl && supabaseKey) {
            try {
                const supabase = createClient(supabaseUrl, supabaseKey);
                
                // Simple query first
                const { data, error } = await supabase
                    .from('cafe_categories')
                    .select('*')
                    .limit(50);

                if (error) {
                    dbError = error;
                    console.log('🔍 Database query failed:', error);
                } else {
                    dbCategories = data;
                    console.log('🔍 Database query successful:', data?.length || 0, 'categories');
                }
            } catch (err) {
                dbError = err;
                console.log('🔍 Database connection failed:', err);
            }
        }

        // Return categories with debug info
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                categories: dbCategories || workingCategories,
                source: dbCategories ? 'database' : 'hardcoded',
                debug: {
                    dbCategoriesCount: dbCategories?.length || 0,
                    hasDbError: !!dbError,
                    dbError: dbError?.message || null,
                    environmentOk: !!(supabaseUrl && supabaseKey)
                }
            })
        };

    } catch (error) {
        console.error('🔍 Function error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Function failed',
                debug: {
                    message: error.message,
                    stack: error.stack
                }
            })
        };
    }
};
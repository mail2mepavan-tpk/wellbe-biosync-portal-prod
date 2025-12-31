// cafe-categories.js - Get all categories
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
);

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
        // Get all categories from database - use simple query that works
        const { data: categories, error } = await supabase
            .from('cafe_categories')
            .select('*')
            .order('display_order', { ascending: true, nullsFirst: false });

        if (error) throw error;

        // If no categories in database, return default categories
        if (!categories || categories.length === 0) {
            const defaultCategories = [
                { id: 1, name: 'Add Ons', sort_index: 0, display_order: 0 },
                { id: 2, name: 'Bagels', sort_index: 1, display_order: 1 },
                { id: 3, name: 'Bowls', sort_index: 2, display_order: 2 },
                { id: 4, name: 'Cleanses', sort_index: 3, display_order: 3 },
                { id: 5, name: 'Combos', sort_index: 4, display_order: 4 },
                { id: 6, name: 'Hot & Cold Drinks', sort_index: 5, display_order: 5 },
                { id: 7, name: 'Juices', sort_index: 6, display_order: 6 },
                { id: 8, name: 'Salads', sort_index: 7, display_order: 7 },
                { id: 9, name: 'Services', sort_index: 8, display_order: 8 },
                { id: 10, name: 'Shots', sort_index: 9, display_order: 9 },
                { id: 11, name: 'Smoothies', sort_index: 10, display_order: 10 },
                { id: 12, name: 'Superfoods', sort_index: 11, display_order: 11 },
                { id: 13, name: 'Wraps', sort_index: 12, display_order: 12 }
            ];
            
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    categories: defaultCategories,
                    source: 'default'
                })
            };
        }

        // Return actual database categories
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                categories: categories,
                source: 'database',
                count: categories.length
            })
        };

    } catch (error) {
        console.error('Categories error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to load categories', 
                details: error.message 
            })
        };
    }
};
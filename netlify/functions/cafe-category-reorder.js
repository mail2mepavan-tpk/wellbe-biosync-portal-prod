// cafe-category-reorder.js - Update category display order
const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'PUT, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    if (event.httpMethod !== 'PUT') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Use service key for admin operations
        const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY;
        
        if (!process.env.SUPABASE_URL || !supabaseKey) {
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Configuration error',
                    details: 'Missing SUPABASE_URL or authentication key'
                })
            };
        }

        const supabase = createClient(process.env.SUPABASE_URL, supabaseKey);
        
        const { categoryOrders } = JSON.parse(event.body);
        
        if (!Array.isArray(categoryOrders) || categoryOrders.length === 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Validation error',
                    details: 'categoryOrders must be a non-empty array'
                })
            };
        }

        // Validate the order data
        for (const order of categoryOrders) {
            if (!order.id || typeof order.display_order !== 'number') {
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Validation error',
                        details: 'Each order entry must have id and display_order'
                    })
                };
            }
        }

        // Update all categories in a batch
        const updates = categoryOrders.map(order => 
            supabase
                .from('cafe_categories')
                .update({ 
                    display_order: order.display_order,
                    updated_at: new Date().toISOString()
                })
                .eq('id', order.id)
        );

        const results = await Promise.all(updates);
        
        // Check for errors
        const errors = results.filter(result => result.error);
        if (errors.length > 0) {
            console.error('Some updates failed:', errors);
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Failed to update some categories',
                    details: errors.map(err => err.error.message).join(', ')
                })
            };
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                message: 'Category order updated successfully',
                updated: categoryOrders.length
            })
        };

    } catch (error) {
        console.error('Category reorder error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Server error',
                details: error.message,
                code: error.code || 'UNKNOWN_ERROR'
            })
        };
    }
};
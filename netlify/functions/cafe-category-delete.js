// cafe-category-delete.js - Delete café categories with proper cleanup
const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'DELETE, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    if (event.httpMethod !== 'DELETE') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Try service key first, fallback to anon key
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
        
        const { id } = JSON.parse(event.body);
        
        if (!id) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Missing required field',
                    details: 'Category ID is required'
                })
            };
        }

        // Delete in proper order to maintain referential integrity
        
        // 1. Delete category mappings first
        const { error: mappingError } = await supabase
            .from('cafe_item_category_map')
            .delete()
            .eq('category_id', id);

        if (mappingError) {
            console.warn('Failed to delete category mappings:', mappingError);
        }

        // 2. Delete the category itself
        const { error: categoryError } = await supabase
            .from('cafe_categories')
            .delete()
            .eq('id', id);

        if (categoryError) {
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Failed to delete category',
                    details: categoryError.message,
                    code: categoryError.code
                })
            };
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                message: 'Category deleted successfully',
                id: id
            })
        };

    } catch (error) {
        console.error('Delete operation failed:', error);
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
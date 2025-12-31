// cafe-modifier-delete.js - Delete café modifiers with proper cleanup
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
                    details: 'Modifier ID is required'
                })
            };
        }

        // Delete in proper order to maintain referential integrity
        
        // 1. Delete modifier mappings first
        const { error: mappingError } = await supabase
            .from('cafe_item_modifiers')
            .delete()
            .eq('modifier_id', id);

        if (mappingError) {
            console.warn('Failed to delete modifier mappings:', mappingError);
        }

        // 2. Delete modifier options/variations
        const { error: optionsError } = await supabase
            .from('cafe_modifier_options')
            .delete()
            .eq('modifier_id', id);

        if (optionsError) {
            console.warn('Failed to delete modifier options:', optionsError);
        }

        // 3. Delete the modifier itself
        const { error: modifierError } = await supabase
            .from('cafe_modifiers')
            .delete()
            .eq('id', id);

        if (modifierError) {
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Failed to delete modifier',
                    details: modifierError.message,
                    code: modifierError.code
                })
            };
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                message: 'Modifier deleted successfully',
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
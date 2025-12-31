// cafe-bulk-delete.js - Bulk delete operations for Square import cleanup
const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    if (event.httpMethod !== 'POST') {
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
        
        const { operation, data } = JSON.parse(event.body);
        
        if (!operation || !data) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Missing required fields',
                    details: 'Operation and data are required'
                })
            };
        }

        let result = { deleted: 0, errors: [] };

        switch (operation) {
            case 'delete_items':
                result = await bulkDeleteItems(supabase, data.item_ids);
                break;
                
            case 'delete_categories':
                result = await bulkDeleteCategories(supabase, data.category_ids);
                break;
                
            case 'delete_modifiers':
                result = await bulkDeleteModifiers(supabase, data.modifier_ids);
                break;
                
            case 'delete_duplicates':
                result = await deleteDuplicates(supabase, data);
                break;
                
            case 'nuclear_cleanup':
                result = await nuclearCleanup(supabase, data.confirmation);
                break;
                
            default:
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Invalid operation',
                        details: 'Supported operations: delete_items, delete_categories, delete_modifiers, delete_duplicates, nuclear_cleanup'
                    })
                };
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                message: `${operation} completed`,
                result: result
            })
        };

    } catch (error) {
        console.error('Bulk delete operation failed:', error);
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

async function bulkDeleteItems(supabase, itemIds) {
    const result = { deleted: 0, errors: [] };
    
    for (const itemId of itemIds) {
        try {
            // Delete category mappings
            await supabase.from('cafe_item_category_map').delete().eq('item_id', itemId);
            
            // Delete modifier mappings
            await supabase.from('cafe_item_modifiers').delete().eq('item_id', itemId);
            
            // Delete location pricing
            await supabase.from('cafe_item_locations').delete().eq('item_id', itemId);
            
            // Delete the item
            const { error } = await supabase.from('cafe_items').delete().eq('id', itemId);
            
            if (error) throw error;
            result.deleted++;
            
        } catch (error) {
            result.errors.push({ itemId, error: error.message });
        }
    }
    
    return result;
}

async function bulkDeleteCategories(supabase, categoryIds) {
    const result = { deleted: 0, errors: [] };
    
    for (const categoryId of categoryIds) {
        try {
            // Delete category mappings
            await supabase.from('cafe_item_category_map').delete().eq('category_id', categoryId);
            
            // Delete the category
            const { error } = await supabase.from('cafe_categories').delete().eq('id', categoryId);
            
            if (error) throw error;
            result.deleted++;
            
        } catch (error) {
            result.errors.push({ categoryId, error: error.message });
        }
    }
    
    return result;
}

async function bulkDeleteModifiers(supabase, modifierIds) {
    const result = { deleted: 0, errors: [] };
    
    for (const modifierId of modifierIds) {
        try {
            // Delete modifier mappings
            await supabase.from('cafe_item_modifiers').delete().eq('modifier_id', modifierId);
            
            // Delete modifier options
            await supabase.from('cafe_modifier_options').delete().eq('modifier_id', modifierId);
            
            // Delete the modifier
            const { error } = await supabase.from('cafe_modifiers').delete().eq('id', modifierId);
            
            if (error) throw error;
            result.deleted++;
            
        } catch (error) {
            result.errors.push({ modifierId, error: error.message });
        }
    }
    
    return result;
}

async function deleteDuplicates(supabase, data) {
    const result = { deleted: 0, errors: [] };
    
    // Smart duplicate deletion logic
    // Keep the newest version of each duplicate group
    
    if (data.item_groups) {
        for (const group of data.item_groups) {
            try {
                // Sort by creation date, keep the newest
                const sortedItems = group.items.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                const itemsToDelete = sortedItems.slice(1); // Delete all but the first (newest)
                
                for (const item of itemsToDelete) {
                    await deleteItemWithCleanup(supabase, item.id);
                    result.deleted++;
                }
            } catch (error) {
                result.errors.push({ group: group.name, error: error.message });
            }
        }
    }
    
    if (data.category_groups) {
        for (const group of data.category_groups) {
            try {
                // Keep the first category, delete the rest
                const categoriesToDelete = group.categories.slice(1);
                
                for (const category of categoriesToDelete) {
                    await deleteCategoryWithCleanup(supabase, category.id);
                    result.deleted++;
                }
            } catch (error) {
                result.errors.push({ group: group.name, error: error.message });
            }
        }
    }
    
    return result;
}

async function nuclearCleanup(supabase, confirmation) {
    if (confirmation !== 'DELETE EVERYTHING') {
        throw new Error('Invalid confirmation code');
    }
    
    const result = { deleted: 0, errors: [] };
    
    try {
        // Delete all mappings first
        await supabase.from('cafe_item_category_map').delete().gte('id', 0);
        await supabase.from('cafe_item_modifiers').delete().gte('id', 0);
        await supabase.from('cafe_item_locations').delete().gte('id', 0);
        await supabase.from('cafe_modifier_options').delete().gte('id', 0);
        
        // Delete all data
        const { data: items } = await supabase.from('cafe_items').delete().gte('id', 0).select('id');
        const { data: categories } = await supabase.from('cafe_categories').delete().gte('id', 0).select('id');
        const { data: modifiers } = await supabase.from('cafe_modifiers').delete().gte('id', 0).select('id');
        
        result.deleted = (items?.length || 0) + (categories?.length || 0) + (modifiers?.length || 0);
        
    } catch (error) {
        result.errors.push({ operation: 'nuclear_cleanup', error: error.message });
    }
    
    return result;
}

async function deleteItemWithCleanup(supabase, itemId) {
    // Delete category mappings
    await supabase.from('cafe_item_category_map').delete().eq('item_id', itemId);
    
    // Delete modifier mappings
    await supabase.from('cafe_item_modifiers').delete().eq('item_id', itemId);
    
    // Delete location pricing
    await supabase.from('cafe_item_locations').delete().eq('item_id', itemId);
    
    // Delete the item
    await supabase.from('cafe_items').delete().eq('id', itemId);
}

async function deleteCategoryWithCleanup(supabase, categoryId) {
    // Delete category mappings
    await supabase.from('cafe_item_category_map').delete().eq('category_id', categoryId);
    
    // Delete the category
    await supabase.from('cafe_categories').delete().eq('id', categoryId);
}
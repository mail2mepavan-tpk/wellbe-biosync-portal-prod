// cafe-category-manage.js - Create and update café categories
const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, PUT, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    if (!['POST', 'PUT'].includes(event.httpMethod)) {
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
        
        const requestData = JSON.parse(event.body);
        const { name, description, display_order } = requestData;
        
        if (!name || name.trim().length === 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Validation error',
                    details: 'Category name is required'
                })
            };
        }

        if (event.httpMethod === 'POST') {
            // Create new category
            
            // Check for duplicate names
            const { data: existing } = await supabase
                .from('cafe_categories')
                .select('id')
                .eq('name', name.trim())
                .single();

            if (existing) {
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Validation error',
                        details: 'A category with this name already exists'
                    })
                };
            }

            // Get next display order if not provided
            let nextOrder = display_order;
            if (nextOrder === undefined || nextOrder === null) {
                const { data: maxOrderData } = await supabase
                    .from('cafe_categories')
                    .select('display_order')
                    .order('display_order', { ascending: false })
                    .limit(1)
                    .single();
                
                nextOrder = (maxOrderData?.display_order || 0) + 1;
            }

            const { data, error } = await supabase
                .from('cafe_categories')
                .insert({
                    name: name.trim(),
                    description: description?.trim() || null,
                    display_order: nextOrder,
                    is_active: true,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                })
                .select()
                .single();

            if (error) {
                return {
                    statusCode: 500,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Failed to create category',
                        details: error.message,
                        code: error.code
                    })
                };
            }

            return {
                statusCode: 201,
                headers,
                body: JSON.stringify({
                    message: 'Category created successfully',
                    category: data
                })
            };

        } else if (event.httpMethod === 'PUT') {
            // Update existing category
            const { id } = requestData;
            
            if (!id) {
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Validation error',
                        details: 'Category ID is required for updates'
                    })
                };
            }

            // Check for duplicate names (excluding current category)
            const { data: existing } = await supabase
                .from('cafe_categories')
                .select('id')
                .eq('name', name.trim())
                .neq('id', id)
                .single();

            if (existing) {
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Validation error',
                        details: 'A category with this name already exists'
                    })
                };
            }

            const updateData = {
                name: name.trim(),
                description: description?.trim() || null,
                updated_at: new Date().toISOString()
            };

            if (display_order !== undefined && display_order !== null) {
                updateData.display_order = display_order;
            }

            const { data, error } = await supabase
                .from('cafe_categories')
                .update(updateData)
                .eq('id', id)
                .select()
                .single();

            if (error) {
                return {
                    statusCode: 500,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Failed to update category',
                        details: error.message,
                        code: error.code
                    })
                };
            }

            if (!data) {
                return {
                    statusCode: 404,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Category not found',
                        details: `No category found with ID ${id}`
                    })
                };
            }

            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    message: 'Category updated successfully',
                    category: data
                })
            };
        }

    } catch (error) {
        console.error('Category management error:', error);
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
// cafe-item-save-fixed.js - Working version with fallback authentication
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
        
        const itemData = JSON.parse(event.body);
        const isUpdate = event.httpMethod === 'PUT';
        
        // Get locations array
        const locations = itemData.locations || itemData.available_locations || [];
        
        if (!itemData.name || !itemData.price_cents) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Missing required fields',
                    details: 'name and price_cents are required'
                })
            };
        }

        // Prepare basic item data
        const itemRecord = {
            name: itemData.name,
            description: itemData.description || '',
            is_active: itemData.is_available !== false
        };

        // Add optional fields if they exist
        if (itemData.sku) itemRecord.sku = itemData.sku;
        if (itemData.category) itemRecord.reporting_category = itemData.category;

        let itemResult;

        if (isUpdate && itemData.id) {
            // Update existing item
            const { data, error } = await supabase
                .from('cafe_items')
                .update(itemRecord)
                .eq('id', itemData.id)
                .select()
                .single();

            if (error) {
                return {
                    statusCode: 500,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Update failed',
                        details: error.message,
                        code: error.code
                    })
                };
            }
            itemResult = data;
        } else {
            // Create new item
            const { data, error } = await supabase
                .from('cafe_items')
                .insert(itemRecord)
                .select()
                .single();

            if (error) {
                return {
                    statusCode: 500,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Insert failed',
                        details: error.message,
                        code: error.code
                    })
                };
            }
            itemResult = data;
        }

        // Handle location pricing
        for (const locationCode of locations) {
            try {
                // Get location ID
                const { data: locationData } = await supabase
                    .from('cafe_locations')
                    .select('id')
                    .eq('code', locationCode.toUpperCase())
                    .single();

                if (locationData) {
                    // Upsert location pricing
                    await supabase
                        .from('cafe_item_locations')
                        .upsert({
                            item_id: itemResult.id,
                            location_id: locationData.id,
                            price_cents: parseInt(itemData.price_cents),
                            is_available: itemData.is_available !== false,
                            sold_out: false
                        }, {
                            onConflict: 'item_id,location_id'
                        });
                }
            } catch (locError) {
                // Continue if location processing fails
                console.error('Location processing error:', locError);
            }
        }

        return {
            statusCode: isUpdate ? 200 : 201,
            headers,
            body: JSON.stringify({
                message: `Item ${isUpdate ? 'updated' : 'created'} successfully`,
                item: itemResult
            })
        };

    } catch (error) {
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
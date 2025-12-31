// cafe-item-save-simple.js - Simplified version to debug issues
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, PUT, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    // Only allow POST and PUT
    if (!['POST', 'PUT'].includes(event.httpMethod)) {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const itemData = JSON.parse(event.body);
        const isUpdate = event.httpMethod === 'PUT';

        console.log('Received item data:', JSON.stringify(itemData, null, 2));

        // Validate required fields
        if (!itemData.name) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required field: name' })
            };
        }

        // First, let's check what columns actually exist in the table
        const { data: tableInfo, error: tableError } = await supabase
            .from('cafe_items')
            .select('*')
            .limit(1);

        if (tableError) {
            console.error('Error checking table structure:', tableError);
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Database schema error',
                    details: tableError.message 
                })
            };
        }

        console.log('Table structure check passed');

        // Prepare basic item data with only guaranteed columns
        const basicItemData = {
            name: itemData.name,
            description: itemData.description || '',
            is_active: itemData.is_active !== false
        };

        // Add optional columns if they exist in the data
        if (itemData.sku) basicItemData.sku = itemData.sku;
        if (itemData.category) basicItemData.reporting_category = itemData.category;

        let itemResult;

        if (isUpdate && itemData.id) {
            console.log('Updating item with ID:', itemData.id);
            const { data, error } = await supabase
                .from('cafe_items')
                .update(basicItemData)
                .eq('id', itemData.id)
                .select()
                .single();

            if (error) {
                console.error('Update error:', error);
                throw error;
            }
            itemResult = data;
        } else {
            console.log('Creating new item');
            const { data, error } = await supabase
                .from('cafe_items')
                .insert(basicItemData)
                .select()
                .single();

            if (error) {
                console.error('Insert error:', error);
                throw error;
            }
            itemResult = data;
        }

        console.log('Item operation successful:', itemResult);

        // Handle location pricing if provided
        if (itemData.locations && itemData.price_cents && Array.isArray(itemData.locations)) {
            console.log('Processing location data for', itemData.locations.length, 'locations');

            for (const locationCode of itemData.locations) {
                try {
                    // Get location ID
                    const { data: locationData, error: locationError } = await supabase
                        .from('cafe_locations')
                        .select('id')
                        .eq('code', locationCode.toUpperCase())
                        .single();

                    if (locationError || !locationData) {
                        console.warn(`Location ${locationCode} not found, skipping`);
                        continue;
                    }

                    // Upsert location pricing
                    const { error: upsertError } = await supabase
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

                    if (upsertError) {
                        console.error(`Error upserting location ${locationCode}:`, upsertError);
                    } else {
                        console.log(`Successfully processed location ${locationCode}`);
                    }
                } catch (locError) {
                    console.error(`Location processing error for ${locationCode}:`, locError);
                }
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
        console.error('Save item error:', error);
        console.error('Error details:', {
            message: error.message,
            stack: error.stack,
            code: error.code,
            hint: error.hint,
            details: error.details
        });
        
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to save item',
                details: error.message,
                code: error.code || 'UNKNOWN_ERROR',
                hint: error.hint || 'No additional information'
            })
        };
    }
};
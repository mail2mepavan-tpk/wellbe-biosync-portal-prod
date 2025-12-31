// cafe-item-save-debug.js - Debug version with extensive logging
const { createClient } = require('@supabase/supabase-js');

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
        console.log('🔧 Starting cafe-item-save-debug');
        console.log('Environment check:', {
            hasSupabaseUrl: !!process.env.SUPABASE_URL,
            hasServiceKey: !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY),
            hasAnonKey: !!process.env.SUPABASE_ANON_KEY
        });

        // Check if we have required environment variables
        if (!process.env.SUPABASE_URL) {
            throw new Error('SUPABASE_URL environment variable not found');
        }
        if (!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)) {
            throw new Error('SUPABASE_SERVICE_KEY environment variable not found');
        }

        // Initialize Supabase client
        const supabase = createClient(
            process.env.SUPABASE_URL,
            (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
        );

        console.log('✅ Supabase client initialized');

        // Parse request body
        let itemData;
        try {
            itemData = JSON.parse(event.body);
            console.log('📦 Received item data:', JSON.stringify(itemData, null, 2));
        } catch (parseError) {
            console.error('❌ JSON parse error:', parseError);
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid JSON in request body' })
            };
        }

        const isUpdate = event.httpMethod === 'PUT';
        console.log('🔄 Operation type:', isUpdate ? 'UPDATE' : 'CREATE');

        // Validate required fields
        const locations = itemData.locations || itemData.available_locations || [];
        console.log('📍 Locations provided:', locations);

        if (!itemData.name) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required field: name' })
            };
        }

        if (!itemData.price_cents && itemData.price_cents !== 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required field: price_cents' })
            };
        }

        // Test database connection first
        console.log('🔍 Testing database connection...');
        try {
            const { data: testData, error: testError } = await supabase
                .from('cafe_items')
                .select('id')
                .limit(1);
            
            if (testError) {
                console.error('❌ Database connection test failed:', testError);
                throw new Error(`Database connection failed: ${testError.message}`);
            }
            console.log('✅ Database connection successful');
        } catch (dbTestError) {
            console.error('❌ Database test exception:', dbTestError);
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Database connection failed',
                    details: dbTestError.message 
                })
            };
        }

        // Prepare minimal item data to avoid column issues
        const minimalItemData = {
            name: itemData.name,
            description: itemData.description || '',
            is_active: itemData.is_active !== false
        };

        // Add optional fields only if they have values
        if (itemData.sku && itemData.sku.trim()) {
            minimalItemData.sku = itemData.sku.trim();
        }
        if (itemData.category && itemData.category.trim()) {
            minimalItemData.reporting_category = itemData.category.trim();
        }

        console.log('💾 Minimal item data prepared:', minimalItemData);

        let itemResult;

        if (isUpdate && itemData.id) {
            console.log('🔄 Updating existing item with ID:', itemData.id);
            
            try {
                const { data, error } = await supabase
                    .from('cafe_items')
                    .update(minimalItemData)
                    .eq('id', itemData.id)
                    .select()
                    .single();

                if (error) {
                    console.error('❌ Update error:', error);
                    throw error;
                }
                
                itemResult = data;
                console.log('✅ Item updated successfully:', itemResult.id);
            } catch (updateError) {
                console.error('❌ Update exception:', updateError);
                throw updateError;
            }
        } else {
            console.log('➕ Creating new item');
            
            try {
                const { data, error } = await supabase
                    .from('cafe_items')
                    .insert(minimalItemData)
                    .select()
                    .single();

                if (error) {
                    console.error('❌ Insert error:', error);
                    throw error;
                }
                
                itemResult = data;
                console.log('✅ Item created successfully:', itemResult.id);
            } catch (insertError) {
                console.error('❌ Insert exception:', insertError);
                throw insertError;
            }
        }

        // Handle location pricing if provided
        if (locations && locations.length > 0 && itemData.price_cents) {
            console.log('📍 Processing location pricing for', locations.length, 'locations');

            for (const locationCode of locations) {
                console.log(`🏪 Processing location: ${locationCode}`);
                
                try {
                    // Get location ID
                    const { data: locationData, error: locationError } = await supabase
                        .from('cafe_locations')
                        .select('id')
                        .eq('code', locationCode.toUpperCase())
                        .single();

                    if (locationError || !locationData) {
                        console.warn(`⚠️ Location ${locationCode} not found, skipping`);
                        continue;
                    }

                    console.log(`✅ Found location ${locationCode} with ID:`, locationData.id);

                    // Upsert location pricing
                    const locationPricing = {
                        item_id: itemResult.id,
                        location_id: locationData.id,
                        price_cents: parseInt(itemData.price_cents),
                        is_available: itemData.is_available !== false,
                        sold_out: false
                    };

                    console.log('💰 Upserting location pricing:', locationPricing);

                    const { error: upsertError } = await supabase
                        .from('cafe_item_locations')
                        .upsert(locationPricing, {
                            onConflict: 'item_id,location_id'
                        });

                    if (upsertError) {
                        console.error(`❌ Error upserting location ${locationCode}:`, upsertError);
                        throw upsertError;
                    } else {
                        console.log(`✅ Successfully processed location ${locationCode}`);
                    }
                } catch (locError) {
                    console.error(`❌ Location processing error for ${locationCode}:`, locError);
                    throw locError;
                }
            }
        }

        console.log('🎉 Operation completed successfully');

        return {
            statusCode: isUpdate ? 200 : 201,
            headers,
            body: JSON.stringify({
                message: `Item ${isUpdate ? 'updated' : 'created'} successfully`,
                item: itemResult,
                debug: {
                    processed_locations: locations,
                    operation_type: isUpdate ? 'update' : 'create'
                }
            })
        };

    } catch (error) {
        console.error('💥 Fatal error in cafe-item-save-debug:', error);
        console.error('Error stack:', error.stack);
        
        // Return detailed error information
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to save item',
                details: error.message,
                code: error.code || 'UNKNOWN_ERROR',
                hint: error.hint || 'No additional information',
                stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
            })
        };
    }
};
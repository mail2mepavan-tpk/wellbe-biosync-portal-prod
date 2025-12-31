// cafe-import-square-chunked.js - Import Square catalog in chunks to avoid timeouts
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

// Parse CSV row
function parseCSVRow(row) {
    return {
        item_name: row.item_name || row['Item Name'],
        description: row.description || row['Description'],
        reporting_category: row.reporting_category || row['Reporting Category'],
        category: row.category || row['Category'],
        image_url: row.image_url || row['Image URL'],
        location_code: row.location_code || row['Location Code'],
        price: parseFloat(row.price || row['Price'] || '0'),
        availability: row.availability || row['Availability'],
        sku: row.sku || row['SKU'],
        modifier_group: row.modifier_group || row['Modifier Group'],
        modifier_name: row.modifier_name || row['Modifier Name'],
        modifier_price: parseFloat(row.modifier_price || row['Modifier Price'] || '0')
    };
}

// Convert price to cents
function priceToCents(price) {
    return Math.round(price * 100);
}

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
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
        const { rows, chunk_index = 0, chunk_size = 25, total_chunks = 1 } = JSON.parse(event.body);

        if (!rows || !Array.isArray(rows) || rows.length === 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'No rows provided' })
            };
        }

        console.log(`Processing chunk ${chunk_index + 1}/${total_chunks} with ${rows.length} rows`);
        const startTime = Date.now();

        // Parse and validate rows
        const parsedRows = rows.map(parseCSVRow);
        
        // Group data by type
        const items = new Map();
        const categories = new Set();
        const itemCategories = new Map();
        const itemLocations = new Map();

        for (const row of parsedRows) {
            if (!row.item_name) continue;

            // Categories
            if (row.category) {
                categories.add(row.category);
            }

            // Items
            const itemKey = row.item_name;
            if (!items.has(itemKey)) {
                items.set(itemKey, {
                    name: row.item_name,
                    description: row.description,
                    sku: row.sku,
                    base_image_url: row.image_url,
                    reporting_category: row.reporting_category
                });
            }

            // Item-Category mapping
            if (row.category) {
                if (!itemCategories.has(itemKey)) {
                    itemCategories.set(itemKey, new Set());
                }
                itemCategories.get(itemKey).add(row.category);
            }

            // Item-Location pricing
            if (row.location_code && row.price !== undefined) {
                const locationKey = `${itemKey}|${row.location_code}`;
                itemLocations.set(locationKey, {
                    item_name: itemKey,
                    location_code: row.location_code.toUpperCase(),
                    price_cents: priceToCents(row.price),
                    is_available: row.availability === 'Available',
                    sold_out: row.availability === 'Sold out'
                });
            }
        }

        // Results tracking
        const results = {
            categories: { created: 0, errors: [] },
            items: { created: 0, updated: 0, errors: [] },
            locations: { created: 0, errors: [] }
        };

        // 1. Insert categories (only on first chunk)
        if (chunk_index === 0) {
            for (const categoryName of categories) {
                try {
                    const { error } = await supabase
                        .from('cafe_categories')
                        .upsert({
                            name: categoryName,
                            sort_index: 0
                        }, { onConflict: 'name' });

                    if (!error) results.categories.created++;
                    else results.categories.errors.push({ name: categoryName, error: error.message });
                } catch (err) {
                    results.categories.errors.push({ name: categoryName, error: err.message });
                }
            }
        }

        // 2. Get mappings
        const { data: allCategories } = await supabase
            .from('cafe_categories')
            .select('id, name');
        const categoryMap = new Map(allCategories?.map(c => [c.name, c.id]) || []);

        const { data: allLocations } = await supabase
            .from('cafe_locations')
            .select('id, code');
        const locationMap = new Map(allLocations?.map(l => [l.code, l.id]) || []);

        // 3. Process items - smaller batches to avoid timeouts
        for (const [itemName, itemData] of items) {
            try {
                let item;
                
                // Check if item exists by SKU
                if (itemData.sku) {
                    const { data: existingItem } = await supabase
                        .from('cafe_items')
                        .select('id')
                        .eq('sku', itemData.sku)
                        .maybeSingle();
                    
                    if (existingItem) {
                        // Update existing item
                        const { data: updatedItem, error } = await supabase
                            .from('cafe_items')
                            .update(itemData)
                            .eq('sku', itemData.sku)
                            .select()
                            .single();
                        
                        if (error) {
                            results.items.errors.push({ name: itemName, error: error.message });
                            continue;
                        }
                        item = updatedItem;
                        results.items.updated++;
                    } else {
                        // Create new item
                        const { data: newItem, error } = await supabase
                            .from('cafe_items')
                            .insert(itemData)
                            .select()
                            .single();
                        
                        if (error) {
                            results.items.errors.push({ name: itemName, error: error.message });
                            continue;
                        }
                        item = newItem;
                        results.items.created++;
                    }
                } else {
                    // No SKU, try by name
                    const { data: existingItem } = await supabase
                        .from('cafe_items')
                        .select('id')
                        .eq('name', itemData.name)
                        .maybeSingle();
                    
                    if (existingItem) {
                        const { data: updatedItem, error } = await supabase
                            .from('cafe_items')
                            .update(itemData)
                            .eq('name', itemData.name)
                            .select()
                            .single();
                        
                        if (error) {
                            results.items.errors.push({ name: itemName, error: error.message });
                            continue;
                        }
                        item = updatedItem;
                        results.items.updated++;
                    } else {
                        const { data: newItem, error } = await supabase
                            .from('cafe_items')
                            .insert(itemData)
                            .select()
                            .single();
                        
                        if (error) {
                            results.items.errors.push({ name: itemName, error: error.message });
                            continue;
                        }
                        item = newItem;
                        results.items.created++;
                    }
                }

                // Insert item-category mappings
                const itemCats = itemCategories.get(itemName);
                if (itemCats) {
                    for (const catName of itemCats) {
                        const categoryId = categoryMap.get(catName);
                        if (categoryId) {
                            await supabase
                                .from('cafe_item_category_map')
                                .upsert({
                                    item_id: item.id,
                                    category_id: categoryId
                                }, { onConflict: 'item_id,category_id' });
                        }
                    }
                }

                // Insert item-location pricing
                for (const [key, locData] of itemLocations) {
                    if (locData.item_name === itemName) {
                        const locationId = locationMap.get(locData.location_code);
                        if (locationId) {
                            await supabase
                                .from('cafe_item_locations')
                                .upsert({
                                    item_id: item.id,
                                    location_id: locationId,
                                    price_cents: locData.price_cents,
                                    is_available: locData.is_available,
                                    sold_out: locData.sold_out
                                }, { onConflict: 'item_id,location_id' });
                            results.locations.created++;
                        }
                    }
                }

            } catch (err) {
                results.items.errors.push({ name: itemName, error: err.message });
            }
        }

        const totalTime = Date.now() - startTime;
        console.log(`Chunk ${chunk_index + 1} completed in ${totalTime}ms`);

        // Log audit (only on last chunk)
        if (chunk_index === total_chunks - 1) {
            await supabase
                .from('cafe_audit')
                .insert({
                    user_info: event.headers['x-user-id'] || 'anonymous',
                    route: 'cafe-import-square-chunked',
                    payload_hash: `${total_chunks} chunks`,
                    action: `Completed chunked import in ${totalTime}ms`
                });
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                chunk_index: chunk_index,
                total_chunks: total_chunks,
                is_last_chunk: chunk_index === total_chunks - 1,
                results: results,
                processingTime: totalTime
            })
        };

    } catch (error) {
        console.error('Import error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Import failed', details: error.message })
        };
    }
};
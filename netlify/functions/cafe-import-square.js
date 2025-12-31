// cafe-import-square.js - Import Square catalog from CSV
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
        const { rows, dry_run = false } = JSON.parse(event.body);

        if (!rows || !Array.isArray(rows) || rows.length === 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'No rows provided' })
            };
        }

        console.log(`Starting import of ${rows.length} rows`);
        const startTime = Date.now();

        // Parse and validate rows
        const parsedRows = rows.map(parseCSVRow);
        
        // Group data by type
        const items = new Map();
        const categories = new Set();
        const modifiers = new Map();
        const itemCategories = new Map();
        const itemLocations = new Map();
        const itemModifiers = new Map();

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

            // Modifiers
            if (row.modifier_name) {
                const modKey = `${row.modifier_group}|${row.modifier_name}`;
                if (!modifiers.has(modKey)) {
                    modifiers.set(modKey, {
                        name: row.modifier_name,
                        group_name: row.modifier_group,
                        price_delta_cents: priceToCents(row.modifier_price)
                    });
                }

                // Item-Modifier mapping
                const itemModKey = `${itemKey}|${modKey}`;
                itemModifiers.set(itemModKey, {
                    item_name: itemKey,
                    modifier_key: modKey
                });
            }
        }

        // If dry run, just return the parsed data
        if (dry_run) {
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    dry_run: true,
                    summary: {
                        items: items.size,
                        categories: categories.size,
                        modifiers: modifiers.size,
                        item_locations: itemLocations.size,
                        item_modifiers: itemModifiers.size
                    },
                    data: {
                        items: Array.from(items.values()),
                        categories: Array.from(categories),
                        modifiers: Array.from(modifiers.values())
                    }
                })
            };
        }

        // Start transaction
        const results = {
            categories: { created: 0, errors: [] },
            items: { created: 0, errors: [] },
            modifiers: { created: 0, errors: [] },
            locations: { created: 0, errors: [] }
        };

        // 1. Insert categories
        for (const categoryName of categories) {
            try {
                const { error } = await supabase
                    .from('cafe_categories')
                    .upsert({
                        name: categoryName,
                        sort_index: 0
                    });

                if (!error) results.categories.created++;
                else results.categories.errors.push({ name: categoryName, error: error.message });
            } catch (err) {
                results.categories.errors.push({ name: categoryName, error: err.message });
            }
        }

        // 2. Get all categories for mapping
        const { data: allCategories } = await supabase
            .from('cafe_categories')
            .select('id, name');
        
        const categoryMap = new Map(allCategories?.map(c => [c.name, c.id]) || []);

        // 3. Get all locations for mapping
        const { data: allLocations } = await supabase
            .from('cafe_locations')
            .select('id, code');
        
        const locationMap = new Map(allLocations?.map(l => [l.code, l.id]) || []);

        // 4. Insert items in batches to avoid timeout
        const itemArray = Array.from(items.entries());
        const batchSize = 50; // Process 50 items at a time
        
        for (let i = 0; i < itemArray.length; i += batchSize) {
            const batch = itemArray.slice(i, i + batchSize);
            
            for (const [itemName, itemData] of batch) {
                try {
                    // First, try to find existing item by SKU
                    let item;
                    if (itemData.sku) {
                        const { data: existingItem } = await supabase
                            .from('cafe_items')
                            .select('id')
                            .eq('sku', itemData.sku)
                            .single();
                        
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
                        }
                    } else {
                        // No SKU, just insert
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
                    }

                    results.items.created++;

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
            
            // Log progress
            console.log(`Processed batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(itemArray.length / batchSize)}`);
            
            // Small delay between batches to prevent overwhelming the database
            if (i + batchSize < itemArray.length) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }
        
        console.log(`Items processing completed in ${Date.now() - startTime}ms`);

        // 5. Insert modifiers
        const modifierMap = new Map();
        for (const [modKey, modData] of modifiers) {
            try {
                const { data: modifier, error } = await supabase
                    .from('cafe_modifiers')
                    .insert(modData)
                    .select()
                    .single();

                if (!error) {
                    results.modifiers.created++;
                    modifierMap.set(modKey, modifier.id);
                } else {
                    results.modifiers.errors.push({ key: modKey, error: error.message });
                }
            } catch (err) {
                results.modifiers.errors.push({ key: modKey, error: err.message });
            }
        }

        // 6. Get all items for modifier mapping
        const { data: allItems } = await supabase
            .from('cafe_items')
            .select('id, name');
        
        const itemMap = new Map(allItems?.map(i => [i.name, i.id]) || []);

        // 7. Insert item-modifier mappings
        for (const [key, mapping] of itemModifiers) {
            const itemId = itemMap.get(mapping.item_name);
            const modifierId = modifierMap.get(mapping.modifier_key);
            
            if (itemId && modifierId) {
                await supabase
                    .from('cafe_item_modifiers')
                    .upsert({
                        item_id: itemId,
                        modifier_id: modifierId
                    });
            }
        }

        // Log final results
        const totalTime = Date.now() - startTime;
        console.log(`Import completed in ${totalTime}ms`);
        console.log('Results:', results);

        // Log audit
        await supabase
            .from('cafe_audit')
            .insert({
                user_info: event.headers['x-user-id'] || 'anonymous',
                route: 'cafe-import-square',
                payload_hash: `${rows.length} rows`,
                action: `Imported: ${results.items.created} items, ${results.categories.created} categories, ${results.locations.created} locations in ${totalTime}ms`
            });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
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
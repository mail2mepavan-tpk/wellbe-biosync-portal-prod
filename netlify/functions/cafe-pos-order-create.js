// cafe-pos-order-create.js - Create POS order with calculated totals
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

// Generate order number: LOCATION-YYYY-MM-DD-XXXX
function generateOrderNumber(locationCode) {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10); // YYYY-MM-DD
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `${locationCode}-${dateStr}-${random}`;
}

// Calculate order totals
async function calculateOrderTotals(items, locationId) {
    let subtotal = 0;
    const itemsWithPricing = [];

    for (const orderItem of items) {
        // Get item price for this location
        const { data: itemData, error } = await supabase
            .from('cafe_items')
            .select(`
                *,
                cafe_item_locations!inner(
                    price_cents
                )
            `)
            .eq('id', orderItem.item_id)
            .eq('cafe_item_locations.location_id', locationId)
            .single();

        if (error || !itemData) {
            throw new Error(`Item ${orderItem.item_id} not found or not available at this location`);
        }

        let unitPrice = itemData.cafe_item_locations[0].price_cents;
        let lineTotal = unitPrice * orderItem.quantity;
        
        console.log(`Processing item: ${itemData.name}, base price: ${unitPrice}, quantity: ${orderItem.quantity}, modifiers:`, orderItem.modifiers);

        // Calculate modifier costs
        let modifierTotal = 0;
        const modifierSnapshots = [];
        
        if (orderItem.modifiers && orderItem.modifiers.length > 0) {
            // Extract modifier IDs and info handling both string and object formats
            const modifierIds = orderItem.modifiers.map(mod => 
                typeof mod === 'string' ? mod : mod.id
            );
            
            // First try to get from cafe_modifiers table
            const { data: modifiers, error: modError } = await supabase
                .from('cafe_modifiers')
                .select('*')
                .in('id', modifierIds);

            // Create a map for modifiers found in cafe_modifiers
            const modifierMap = {};
            if (!modError && modifiers) {
                modifiers.forEach(mod => {
                    modifierMap[mod.id] = {
                        ...mod,
                        source: 'cafe_modifiers'
                    };
                });
            }

            // For any modifiers not found in cafe_modifiers, check cafe_add_ons (for variations)
            const missingIds = modifierIds.filter(id => !modifierMap[id]);
            if (missingIds.length > 0) {
                const { data: addOns, error: addOnError } = await supabase
                    .from('cafe_add_ons')
                    .select('*')
                    .in('id', missingIds);

                if (!addOnError && addOns) {
                    addOns.forEach(addOn => {
                        modifierMap[addOn.id] = {
                            id: addOn.id,
                            name: addOn.name,
                            price_delta_cents: addOn.price_cents, // Add-ons use price_cents not price_delta_cents
                            source: 'cafe_add_ons'
                        };
                    });
                }
            }
            
            // Process modifiers preserving quantity information
            let hasVariation = false;
            let variationPrice = 0;
            
            orderItem.modifiers.forEach(modItem => {
                const modId = typeof modItem === 'string' ? modItem : modItem.id;
                const quantity = typeof modItem === 'string' ? 1 : (modItem.quantity || 1);
                const mod = modifierMap[modId];
                const modGroup = typeof modItem === 'object' ? modItem.group : null;
                
                if (mod) {
                    // Check if this is a variation on a zero-price item
                    if (unitPrice === 0 && (modGroup === 'variation' || mod.source === 'cafe_add_ons')) {
                        // For zero-price items, variation replaces the base price
                        hasVariation = true;
                        variationPrice = mod.price_delta_cents;
                        console.log(`Item has zero price, using variation as base: ${mod.name} = ${variationPrice} cents`);
                    } else {
                        // Regular modifier adds to the price
                        modifierTotal += mod.price_delta_cents * quantity;
                    }
                    
                    modifierSnapshots.push({
                        modifier_id: mod.id,
                        modifier_name_snapshot: mod.name + (quantity > 1 ? ` (×${quantity})` : ''),
                        price_delta_cents: mod.price_delta_cents
                    });
                } else {
                    console.warn(`Modifier ${modId} not found in either cafe_modifiers or cafe_add_ons`);
                }
            });
            
            // If item has zero price and a variation was selected, use variation as base price
            if (unitPrice === 0 && hasVariation) {
                unitPrice = variationPrice;
                lineTotal = unitPrice * orderItem.quantity;
            }
        }

        lineTotal += modifierTotal * orderItem.quantity;
        subtotal += lineTotal;
        
        console.log(`Item total: ${itemData.name} = ${lineTotal} cents (unit: ${unitPrice}, modifiers: ${modifierTotal})`);

        itemsWithPricing.push({
            item_id: itemData.id,
            item_name_snapshot: itemData.name,
            unit_price_cents: unitPrice,
            quantity: orderItem.quantity,
            line_subtotal_cents: unitPrice * orderItem.quantity,
            line_total_cents: lineTotal,
            modifiers: modifierSnapshots
        });
    }

    // Calculate tax (8% default - adjust as needed)
    const TAX_RATE = 0.08;
    const taxCents = Math.round(subtotal * TAX_RATE);
    const totalCents = subtotal + taxCents;
    
    console.log(`Order totals: subtotal=${subtotal}, tax=${taxCents}, total=${totalCents}`);

    return {
        subtotal_cents: subtotal,
        tax_cents: taxCents,
        total_cents: totalCents,
        items: itemsWithPricing
    };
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
        const body = JSON.parse(event.body);
        const { 
            location, 
            items, 
            customer, 
            notes, 
            service_type = 'for_here',
            preparation_time = 'now',
            prep_time_display = 'Prepare Now',
            channel = 'pos' 
        } = body;

        if (!location || !items || !Array.isArray(items) || items.length === 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Location and items required' })
            };
        }

        // Get location data
        const { data: locationData, error: locationError } = await supabase
            .from('cafe_locations')
            .select('*')
            .eq('code', location.toUpperCase())
            .single();

        if (locationError || !locationData) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Location not found' })
            };
        }

        // Calculate totals
        const orderData = await calculateOrderTotals(items, locationData.id);
        
        // Calculate estimated ready time
        let estimated_ready_time = null;
        if (preparation_time === 'now') {
            // Default to 18 minutes from now for immediate orders
            estimated_ready_time = new Date(Date.now() + (18 * 60 * 1000));
        } else if (preparation_time && preparation_time !== 'now') {
            // Use the provided preparation time
            if (preparation_time.includes(':')) {
                // It's a time string like "15:30"
                const today = new Date();
                const [hours, minutes] = preparation_time.split(':');
                estimated_ready_time = new Date(today.getFullYear(), today.getMonth(), today.getDate(), hours, minutes);
            } else {
                // It's probably an ISO string or timestamp
                estimated_ready_time = new Date(preparation_time);
            }
        }

        // Create order - try with new columns first, fallback if they don't exist
        const orderNumber = generateOrderNumber(locationData.code);
        let order, orderError;
        
        try {
            // Try with new timing columns
            const result = await supabase
                .from('cafe_orders')
                .insert({
                    order_number: orderNumber,
                    location_id: locationData.id,
                    channel: channel,
                    customer_name: customer?.name || null,
                    customer_phone: customer?.phone || null,
                    patient_id: customer?.patient_id || null,
                    notes: notes || null,
                    service_type: service_type,
                    preparation_time: preparation_time,
                    prep_time_display: prep_time_display,
                    estimated_ready_time: estimated_ready_time?.toISOString(),
                    subtotal_cents: orderData.subtotal_cents,
                    tax_cents: orderData.tax_cents,
                    total_cents: orderData.total_cents,
                    status: 'placed',
                    payment_status: 'unpaid'
                })
                .select('*, subtotal_cents, tax_cents, total_cents')
                .single();
            
            order = result.data;
            orderError = result.error;
        } catch (error) {
            orderError = error;
        }

        // If new columns failed, try without them and store info in notes
        if (orderError) {
            console.log('New columns failed, using fallback method:', orderError.message);
            
            const timingInfo = `Service: ${service_type}, Prep: ${prep_time_display}`;
            const combinedNotes = notes ? `${notes} | ${timingInfo}` : timingInfo;
            
            const { data: fallbackOrder, error: fallbackError } = await supabase
                .from('cafe_orders')
                .insert({
                    order_number: orderNumber,
                    location_id: locationData.id,
                    channel: channel,
                    customer_name: customer?.name || null,
                    customer_phone: customer?.phone || null,
                    patient_id: customer?.patient_id || null,
                    notes: combinedNotes,
                    subtotal_cents: orderData.subtotal_cents,
                    tax_cents: orderData.tax_cents,
                    total_cents: orderData.total_cents,
                    status: 'placed',
                    payment_status: 'unpaid'
                })
                .select()
                .single();
                
            if (fallbackError) throw fallbackError;
            order = fallbackOrder;
        }

        // Create order items
        for (const item of orderData.items) {
            const { data: orderItem, error: itemError } = await supabase
                .from('cafe_order_items')
                .insert({
                    order_id: order.id,
                    item_id: item.item_id,
                    item_name_snapshot: item.item_name_snapshot,
                    unit_price_cents: item.unit_price_cents,
                    quantity: item.quantity,
                    line_subtotal_cents: item.line_subtotal_cents,
                    line_total_cents: item.line_total_cents
                })
                .select()
                .single();

            if (itemError) throw itemError;

            // Create modifier records
            if (item.modifiers && item.modifiers.length > 0) {
                const modifierRecords = item.modifiers.map(mod => ({
                    order_item_id: orderItem.id,
                    ...mod
                }));

                const { error: modError } = await supabase
                    .from('cafe_order_item_mods')
                    .insert(modifierRecords);

                if (modError) throw modError;
            }
        }

        // Log audit
        await supabase
            .from('cafe_audit')
            .insert({
                user_info: event.headers['x-user-id'] || 'anonymous',
                route: 'cafe-pos-order-create',
                payload_hash: JSON.stringify(body).length.toString(),
                action: `Created order ${orderNumber}`
            });

        const responseOrder = {
            ...order,
            items: orderData.items,
            location: locationData
        };
        
        console.log('Order created successfully:', {
            id: responseOrder.id,
            order_number: responseOrder.order_number,
            total_cents: responseOrder.total_cents,
            location_name: responseOrder.location?.name
        });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                order: responseOrder
            })
        };

    } catch (error) {
        console.error('Order creation error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Failed to create order', details: error.message })
        };
    }
};
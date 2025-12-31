// cafe-stock-alerts.js - Low stock monitoring and alert system
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

// Check for low stock items and send alerts
async function checkLowStock() {
    try {
        // Get all items with stock levels
        const { data: items, error: itemsError } = await supabase
            .from('cafe_items')
            .select(`
                *,
                cafe_item_locations!inner(
                    location_code,
                    stock_on_hand,
                    is_available,
                    sold_out
                ),
                cafe_item_category_map(
                    cafe_categories(name)
                )
            `)
            .eq('is_active', true);

        if (itemsError) throw itemsError;

        // Process items and find low stock
        const lowStockItems = [];
        const outOfStockItems = [];
        
        items.forEach(item => {
            item.cafe_item_locations.forEach(location => {
                const stock = location.stock_on_hand || 0;
                const itemData = {
                    item_id: item.id,
                    item_name: item.name,
                    sku: item.sku,
                    location: location.location_code,
                    current_stock: stock,
                    category: item.cafe_item_category_map?.[0]?.cafe_categories?.name || 'Uncategorized'
                };

                if (stock === 0) {
                    outOfStockItems.push(itemData);
                } else if (stock <= 5) { // Low stock threshold
                    lowStockItems.push(itemData);
                }
            });
        });

        return {
            success: true,
            lowStock: lowStockItems,
            outOfStock: outOfStockItems,
            totalItems: items.length,
            checkTimestamp: new Date().toISOString()
        };

    } catch (error) {
        console.error('Error checking stock levels:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

// Update stock levels (for automated inventory adjustments)
async function updateStockLevel(itemId, locationCode, newStock, reason = 'Manual adjustment') {
    try {
        // Update stock level
        const { data, error } = await supabase
            .from('cafe_item_locations')
            .update({
                stock_on_hand: newStock,
                sold_out: newStock === 0,
                updated_at: new Date().toISOString()
            })
            .eq('item_id', itemId)
            .eq('location_code', locationCode)
            .select()
            .single();

        if (error) throw error;

        // Log the stock change
        await supabase
            .from('cafe_stock_history')
            .insert({
                item_id: itemId,
                location_code: locationCode,
                old_stock: data.stock_on_hand,
                new_stock: newStock,
                change_reason: reason,
                changed_by: 'system',
                created_at: new Date().toISOString()
            });

        return {
            success: true,
            data: data
        };

    } catch (error) {
        console.error('Error updating stock level:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

// Get stock history for an item
async function getStockHistory(itemId, locationCode = null, limit = 50) {
    try {
        let query = supabase
            .from('cafe_stock_history')
            .select(`
                *,
                cafe_items!inner(name, sku)
            `)
            .eq('item_id', itemId)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (locationCode) {
            query = query.eq('location_code', locationCode);
        }

        const { data, error } = await query;

        if (error) throw error;

        return {
            success: true,
            history: data
        };

    } catch (error) {
        console.error('Error getting stock history:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

// Send low stock notifications (placeholder for email/Slack integration)
async function sendLowStockNotification(lowStockItems, outOfStockItems) {
    try {
        // This would integrate with email service or Slack
        // For now, we'll log the alerts and store them in database
        
        const alertData = {
            alert_type: 'low_stock',
            alert_data: {
                lowStock: lowStockItems,
                outOfStock: outOfStockItems,
                totalAffectedItems: lowStockItems.length + outOfStockItems.length
            },
            created_at: new Date().toISOString(),
            status: 'pending'
        };

        const { data, error } = await supabase
            .from('cafe_alerts')
            .insert(alertData)
            .select()
            .single();

        if (error) throw error;

        return {
            success: true,
            alert: data
        };

    } catch (error) {
        console.error('Error sending notification:', error);
        return {
            success: false,
            error: error.message
        };
    }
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

    try {
        const { action, ...params } = event.httpMethod === 'GET' 
            ? event.queryStringParameters || {}
            : JSON.parse(event.body || '{}');

        switch (action) {
            case 'check':
                const stockCheck = await checkLowStock();
                
                // Send notifications if there are alerts
                if (stockCheck.success && (stockCheck.lowStock.length > 0 || stockCheck.outOfStock.length > 0)) {
                    await sendLowStockNotification(stockCheck.lowStock, stockCheck.outOfStock);
                }
                
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify(stockCheck)
                };

            case 'update':
                const { item_id, location_code, new_stock, reason } = params;
                
                if (!item_id || !location_code || new_stock === undefined) {
                    return {
                        statusCode: 400,
                        headers,
                        body: JSON.stringify({ error: 'Missing required parameters' })
                    };
                }

                const updateResult = await updateStockLevel(item_id, location_code, parseInt(new_stock), reason);
                
                return {
                    statusCode: updateResult.success ? 200 : 400,
                    headers,
                    body: JSON.stringify(updateResult)
                };

            case 'history':
                const { item_id: historyItemId, location_code: historyLocationCode, limit } = params;
                
                if (!historyItemId) {
                    return {
                        statusCode: 400,
                        headers,
                        body: JSON.stringify({ error: 'item_id is required' })
                    };
                }

                const historyResult = await getStockHistory(historyItemId, historyLocationCode, limit);
                
                return {
                    statusCode: historyResult.success ? 200 : 400,
                    headers,
                    body: JSON.stringify(historyResult)
                };

            case 'alerts':
                // Get recent alerts
                const { data: alerts, error: alertsError } = await supabase
                    .from('cafe_alerts')
                    .select('*')
                    .eq('alert_type', 'low_stock')
                    .order('created_at', { ascending: false })
                    .limit(10);

                if (alertsError) throw alertsError;

                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({
                        success: true,
                        alerts: alerts
                    })
                };

            default:
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ error: 'Invalid action. Use: check, update, history, or alerts' })
                };
        }

    } catch (error) {
        console.error('Stock alerts error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Internal server error', details: error.message })
        };
    }
};
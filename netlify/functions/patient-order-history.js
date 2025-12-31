const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

exports.handler = async (event, context) => {
    // CORS headers
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'GET, OPTIONS'
            },
            body: ''
        };
    }

    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const supabase = createClient(supabaseUrl, supabaseKey);
        const patientId = event.queryStringParameters?.patient_id;
        const period = event.queryStringParameters?.period || '90'; // days
        const orderType = event.queryStringParameters?.type || ''; // cafe, retail, peptide

        if (!patientId) {
            return {
                statusCode: 400,
                headers: { 
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({ 
                    error: 'Patient ID is required' 
                })
            };
        }

        // Calculate date filter
        let dateFilter = null;
        const now = new Date();
        
        if (period === 'today') {
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            dateFilter = today.toISOString();
        } else if (period !== 'all') {
            const daysAgo = new Date(now.getTime() - (parseInt(period) * 24 * 60 * 60 * 1000));
            dateFilter = daysAgo.toISOString();
        }

        // First, get the patient's client_id to match with cafe_orders
        const { data: patientData, error: patientError } = await supabase
            .from('master_patients')
            .select('client_id, first_name, last_name')
            .eq('id', patientId)
            .single();

        if (patientError || !patientData) {
            console.error('Error fetching patient:', patientError);
            return {
                statusCode: 404,
                headers: { 
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({ 
                    error: 'Patient not found' 
                })
            };
        }

        const customerName = `${patientData.first_name} ${patientData.last_name}`.trim();

        // Build query for cafe orders
        let query = supabase
            .from('cafe_orders')
            .select(`
                *,
                cafe_locations(
                    name,
                    code
                ),
                cafe_order_items(
                    id,
                    item_name_snapshot,
                    quantity,
                    unit_price_cents,
                    line_total_cents,
                    cafe_order_item_mods(
                        modifier_name_snapshot,
                        price_delta_cents
                    )
                )
            `)
            .or(`patient_id.eq.${patientId},customer_name.ilike.%25${customerName}%25,customer_name.ilike.%25${patientData.first_name}%25`)
            .order('created_at', { ascending: false });

        // Apply date filter
        if (dateFilter) {
            query = query.gte('created_at', dateFilter);
        }

        // Apply type filter if specified
        if (orderType === 'cafe') {
            query = query.in('channel', ['pos', 'kiosk', 'web']);
        }

        const { data: cafeOrders, error: ordersError } = await query;

        if (ordersError) {
            console.error('Error fetching orders:', ordersError);
            console.error('Query details:', {
                patientId,
                customerName,
                dateFilter,
                orderType,
                error_code: ordersError.code,
                error_message: ordersError.message,
                error_hint: ordersError.hint
            });
            throw ordersError;
        }

        // Format orders for display
        let orders = (cafeOrders || []).map(order => ({
            id: order.id,
            order_number: order.order_number,
            order_date: order.created_at,
            order_type: 'cafe',
            location: order.cafe_locations?.name || 'Unknown',
            status: order.status,
            total_amount: order.total_cents / 100,
            channel: order.channel,
            payment_status: order.payment_status,
            items: (order.cafe_order_items || []).map(item => ({
                name: item.item_name_snapshot,
                quantity: item.quantity,
                price: item.unit_price_cents / 100,
                modifiers: (item.cafe_order_item_mods || []).map(mod => mod.modifier_name_snapshot),
                notes: null  // Notes are at order level, not item level
            })),
            notes: order.notes || '',
            reserve_applied: order.reserve_applied_cents ? order.reserve_applied_cents / 100 : 0
        }));

        // Calculate stats
        const today = new Date().toDateString();
        const todayCount = orders.filter(order => 
            new Date(order.order_date).toDateString() === today
        ).length;

        const totalSpent = orders.reduce((sum, order) => sum + order.total_amount, 0);

        // Filter by order type if specified
        if (orderType) {
            orders = orders.filter(order => order.order_type === orderType);
        }

        // Sort by date (newest first)
        orders.sort((a, b) => new Date(b.order_date) - new Date(a.order_date));

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                success: true,
                patient_id: patientId,
                period: period,
                order_type: orderType,
                orders: orders,
                stats: {
                    today_count: todayCount,
                    total_count: orders.length,
                    total_spent: totalSpent
                }
            })
        };

    } catch (error) {
        console.error('Order history error:', error);
        console.error('Full error details:', {
            message: error.message,
            code: error.code,
            hint: error.hint,
            details: error.details,
            stack: error.stack
        });
        
        return {
            statusCode: 500,
            headers: { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                error: 'Internal server error',
                message: error.message,
                code: error.code
            })
        };
    }
};
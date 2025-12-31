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
                'Access-Control-Allow-Methods': 'POST, OPTIONS'
            },
            body: ''
        };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const requestData = JSON.parse(event.body);
        const { order_id, payment_intent_id, status, payment_status, paid_at, payment_method, reserve_applied_cents } = requestData;

        if (!order_id || !status) {
            return {
                statusCode: 400,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Missing required fields: order_id, status' 
                })
            };
        }

        const supabase = createClient(supabaseUrl, supabaseKey);
        
        // CRITICAL: Prevent automatic completion of cafe orders
        // Orders should only be completed manually by kitchen staff
        let finalStatus = status;
        if (status === 'completed' && payment_intent_id) {
            console.log('🚫 BLOCKING automatic completion after payment - keeping as placed');
            finalStatus = 'placed'; // Keep as placed for kitchen processing
        }
        
        console.log('🔄 Order update:', { order_id, originalStatus: status, finalStatus, payment_intent_id, payment_status });
        
        const updateData = {
            status: finalStatus,
            updated_at: new Date().toISOString()
        };

        if (payment_intent_id) {
            updateData.payment_intent_id = payment_intent_id;
        }

        // Handle payment timestamp when payment is made or order is completed
        if ((payment_intent_id && payment_status === 'paid') || status === 'completed') {
            updateData.paid_at = new Date().toISOString();
        }
        
        // IMPORTANT: Do not auto-complete orders when paid - they need to stay 'placed' for kitchen processing
        // Only set to completed when explicitly requested
        
        // Also accept payment_status field
        if (payment_status) {
            updateData.payment_status = payment_status;
        }
        if (paid_at) {
            updateData.paid_at = paid_at;
        }
        
        // Add Reserve payment tracking
        // Note: payment_method column doesn't exist in cafe_orders table
        // We can track this via payment_intent_id prefix (e.g., RESERVE_xxx)
        if (reserve_applied_cents !== undefined && reserve_applied_cents !== null) {
            updateData.reserve_applied_cents = reserve_applied_cents;
        }

        const { data, error: updateError } = await supabase
            .from('cafe_orders')
            .update(updateData)
            .eq('id', order_id)
            .select()
            .single();

        if (updateError) {
            throw updateError;
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                success: true,
                order: data
            })
        };

    } catch (error) {
        console.error('Order update error:', error);
        return {
            statusCode: 500,
            headers: { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                success: false, 
                error: error.message || 'Failed to update order' 
            })
        };
    }
};
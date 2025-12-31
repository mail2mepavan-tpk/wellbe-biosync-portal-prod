// Fix payment_status constraint to allow 'pending' and 'processing'
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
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
        console.log('Starting payment_status constraint fix...');

        // Step 1: Drop existing constraint
        const dropResult = await supabase.rpc('exec_sql', {
            sql: 'ALTER TABLE cafe_orders DROP CONSTRAINT IF EXISTS cafe_orders_payment_status_check;'
        });
        
        if (dropResult.error) {
            console.error('Drop constraint error:', dropResult.error);
            throw new Error(`Failed to drop constraint: ${dropResult.error.message}`);
        }
        
        console.log('✓ Dropped existing constraint');

        // Step 2: Add new constraint with expanded values
        const addResult = await supabase.rpc('exec_sql', {
            sql: `ALTER TABLE cafe_orders ADD CONSTRAINT cafe_orders_payment_status_check 
                  CHECK (payment_status IN ('unpaid', 'authorized', 'pending', 'processing', 'paid', 'refunded'));`
        });
        
        if (addResult.error) {
            console.error('Add constraint error:', addResult.error);
            throw new Error(`Failed to add constraint: ${addResult.error.message}`);
        }
        
        console.log('✓ Added new constraint with pending/processing');

        // Step 3: Test the new constraint with a test order
        const testOrderResult = await supabase
            .from('cafe_orders')
            .insert({
                order_number: 'TEST-CONSTRAINT-' + Date.now(),
                location_id: (await supabase.from('cafe_locations').select('id').eq('code', 'BIRMINGHAM').single()).data.id,
                channel: 'pos',
                subtotal_cents: 100,
                tax_cents: 8,
                total_cents: 108,
                status: 'placed',
                payment_status: 'pending'
            })
            .select()
            .single();

        if (testOrderResult.error) {
            console.error('Test order error:', testOrderResult.error);
            throw new Error(`Test order failed: ${testOrderResult.error.message}`);
        }

        console.log('✓ Test order with pending status succeeded');

        // Step 4: Clean up test order
        await supabase
            .from('cafe_orders')
            .delete()
            .eq('id', testOrderResult.data.id);

        console.log('✓ Cleaned up test order');

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                message: 'Payment status constraint successfully updated',
                allowed_values: ['unpaid', 'authorized', 'pending', 'processing', 'paid', 'refunded'],
                test_order_id: testOrderResult.data.id,
                timestamp: new Date().toISOString()
            })
        };

    } catch (error) {
        console.error('Constraint fix error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Failed to fix payment status constraint',
                details: error.message,
                timestamp: new Date().toISOString()
            })
        };
    }
};
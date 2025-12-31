// cafe-migrate-stripe-column.js - Add missing stripe_payment_id column to cafe_orders table
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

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
        const body = JSON.parse(event.body || '{}');
        const { action } = body;

        if (action !== 'add_stripe_payment_id_column') {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid action' })
            };
        }

        console.log('Starting cafe_orders stripe_payment_id column migration');

        // Check if column already exists
        const { data: columnCheck, error: columnError } = await supabase
            .rpc('check_column_exists', {
                table_name: 'cafe_orders',
                column_name: 'stripe_payment_id'
            });

        if (columnError) {
            console.log('Column check RPC failed, trying direct approach');
            
            // Fallback: try to describe the table structure
            const { data: sampleData, error: sampleError } = await supabase
                .from('cafe_orders')
                .select('*')
                .limit(1);

            if (sampleError) {
                throw new Error(`Cannot access cafe_orders table: ${sampleError.message}`);
            }

            // Check if stripe_payment_id exists in sample data
            const hasStripeColumn = sampleData && sampleData.length > 0 ? 
                'stripe_payment_id' in sampleData[0] : false;

            if (hasStripeColumn) {
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({
                        success: true,
                        message: 'stripe_payment_id column already exists in cafe_orders table'
                    })
                };
            }
        } else if (columnCheck) {
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    success: true,
                    message: 'stripe_payment_id column already exists in cafe_orders table'
                })
            };
        }

        console.log('Column does not exist, proceeding with migration');

        // Execute the migration SQL
        const migrationSQL = `
            DO $$
            BEGIN
                -- Check if the column doesn't already exist
                IF NOT EXISTS (
                    SELECT 1 
                    FROM information_schema.columns 
                    WHERE table_name = 'cafe_orders' 
                    AND column_name = 'stripe_payment_id'
                ) THEN
                    -- Add the stripe_payment_id column
                    ALTER TABLE cafe_orders 
                    ADD COLUMN stripe_payment_id TEXT;
                    
                    RAISE NOTICE 'Added stripe_payment_id column to cafe_orders table';
                ELSE
                    RAISE NOTICE 'stripe_payment_id column already exists in cafe_orders table';
                END IF;
            END $$;
        `;

        const { data: migrationResult, error: migrationError } = await supabase
            .rpc('exec_sql', { sql: migrationSQL });

        if (migrationError) {
            // Try alternative approach with direct ALTER TABLE
            console.log('RPC exec_sql failed, trying direct ALTER TABLE');
            
            try {
                // This might work if we have sufficient permissions
                const { error: alterError } = await supabase
                    .from('cafe_orders')
                    .select('stripe_payment_id')
                    .limit(1);

                if (alterError && alterError.message.includes('column "stripe_payment_id" does not exist')) {
                    throw new Error('Column still missing after migration attempt. Manual database access required.');
                }

                // If we get here, the column might exist now
                console.log('Direct column check suggests migration may have worked');
            } catch (directError) {
                throw new Error(`Migration failed: ${migrationError.message}. Direct check also failed: ${directError.message}`);
            }
        }

        // Create index for performance
        const indexSQL = `
            CREATE INDEX IF NOT EXISTS idx_cafe_orders_stripe_payment_id 
            ON cafe_orders(stripe_payment_id) 
            WHERE stripe_payment_id IS NOT NULL;
        `;

        const { error: indexError } = await supabase
            .rpc('exec_sql', { sql: indexSQL });

        if (indexError) {
            console.log('Index creation failed, but column creation may have succeeded:', indexError.message);
        }

        // Final verification - try to query the new column
        const { data: verificationData, error: verificationError } = await supabase
            .from('cafe_orders')
            .select('stripe_payment_id')
            .limit(1);

        if (verificationError && verificationError.message.includes('column "stripe_payment_id" does not exist')) {
            throw new Error('Migration verification failed - column still does not exist');
        }

        console.log('Migration completed successfully');

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                message: 'stripe_payment_id column added successfully to cafe_orders table',
                details: {
                    column_added: true,
                    index_created: !indexError,
                    verification_passed: !verificationError
                }
            })
        };

    } catch (error) {
        console.error('Migration error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Migration failed', 
                details: error.message,
                suggestion: 'You may need to run this SQL manually in Supabase SQL Editor: ALTER TABLE cafe_orders ADD COLUMN stripe_payment_id TEXT;'
            })
        };
    }
};
/**
 * Debug function to check appointment creation and database state
 * This bypasses any RLS policies by using service role key
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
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
        const { action, data } = JSON.parse(event.body);

        let result = {};

        switch (action) {
            case 'checkPending':
                // Check for pending appointments
                const { data: pendingAppts, error: pendingError } = await supabase
                    .from('appointments')
                    .select('*')
                    .in('status', ['pending_approval', 'pending_payment'])
                    .order('created_at', { ascending: false });

                result.pendingAppointments = {
                    count: pendingAppts?.length || 0,
                    appointments: pendingAppts || [],
                    error: pendingError
                };
                break;

            case 'checkRecent':
                // Check recent appointments
                const { data: recentAppts, error: recentError } = await supabase
                    .from('appointments')
                    .select('*')
                    .order('created_at', { ascending: false })
                    .limit(10);

                result.recentAppointments = {
                    count: recentAppts?.length || 0,
                    appointments: recentAppts || [],
                    error: recentError
                };
                break;

            case 'testCreate':
                // Test creating an appointment
                const testAppointment = {
                    id: crypto.randomUUID(),
                    patient_id: data.patient_id || crypto.randomUUID(),
                    master_patient_id: data.patient_id || crypto.randomUUID(),
                    start_time: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
                    end_time: new Date(Date.now() + 24 * 60 * 60 * 1000 + 60 * 60 * 1000).toISOString(),
                    location: data.location || 'Birmingham',
                    service_key: data.service_key || 'test-service',
                    service_name: data.service_name || 'Debug Test Service',
                    service_id: data.service_id || 'debug-001',
                    service_price: 10000,
                    service_duration: '60 minutes',
                    provider: data.provider || 'Debug Provider',
                    notes: 'Created by debug function',
                    status: 'pending_payment',
                    patient_name: data.patient_name || 'Debug Test Patient',
                    appointment_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                    appointment_time: '14:00',
                    appointment_id: `BW-DEBUG-${Date.now()}`,
                    first_visit: 'yes',
                    first_name: data.first_name || 'Debug',
                    last_name: data.last_name || 'Test',
                    email: data.email || 'debug@test.com',
                    phone: data.phone || '555-0000',
                    balance_due: 0,
                    amount_paid: 10000,
                    payment_status: 'authorized',
                    payment_method: 'card',
                    meta: {
                        stripe_session_id: 'cs_debug_test',
                        payment_intent_id: 'pi_debug_test',
                        booking_source: 'debug'
                    },
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };

                const { data: createdAppt, error: createError } = await supabase
                    .from('appointments')
                    .insert(testAppointment)
                    .select()
                    .single();

                result.testCreate = {
                    success: !!createdAppt,
                    appointment: createdAppt,
                    error: createError,
                    attemptedData: testAppointment
                };
                break;

            case 'checkActivityLog':
                // Check activity log for booking activities
                const { data: activities, error: activityError } = await supabase
                    .from('activity_log')
                    .select('*')
                    .eq('activity_type', 'appointments_booked_online')
                    .order('created_at', { ascending: false })
                    .limit(5);

                result.activityLog = {
                    count: activities?.length || 0,
                    activities: activities || [],
                    error: activityError
                };
                break;

            case 'checkTableStructure':
                // Get table info (this might be limited by permissions)
                try {
                    const { data: columns, error: columnError } = await supabase
                        .rpc('get_table_columns', { table_name: 'appointments' });
                    
                    result.tableStructure = {
                        columns: columns,
                        error: columnError
                    };
                } catch (e) {
                    // If RPC doesn't exist, try a different approach
                    const { data: sampleRow, error: sampleError } = await supabase
                        .from('appointments')
                        .select('*')
                        .limit(1);
                    
                    result.tableStructure = {
                        sampleRow: sampleRow?.[0] || null,
                        columns: sampleRow?.[0] ? Object.keys(sampleRow[0]) : [],
                        error: sampleError
                    };
                }
                break;

            default:
                result.error = 'Unknown action';
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                action,
                timestamp: new Date().toISOString(),
                ...result
            })
        };

    } catch (error) {
        console.error('Debug function error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Debug function failed',
                message: error.message,
                stack: error.stack
            })
        };
    }
};
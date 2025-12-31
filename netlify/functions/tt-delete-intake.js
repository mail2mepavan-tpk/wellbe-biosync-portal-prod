const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);

    if (!supabaseUrl || !supabaseServiceKey) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Missing configuration' })
        };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    try {
        const { reportId, reportType, patientId } = JSON.parse(event.body);

        if (!reportId) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing reportId' })
            };
        }

        let error;

        if (reportType === 'intake' || reportType === 'pending_intake') {
            // For intakes, check if it's a real ID or a pending ID
            if (reportId.startsWith('pending-')) {
                // No actual intake to delete
                return {
                    statusCode: 200,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ success: true, message: 'No intake to delete' })
                };
            }

            // Delete from tt_intakes
            const { error: deleteError } = await supabase
                .from('tt_intakes')
                .delete()
                .eq('id', reportId);

            error = deleteError;
        } else if (reportType === 'plan') {
            // Delete from tt_weekly_plans
            const { error: deleteError } = await supabase
                .from('tt_weekly_plans')
                .delete()
                .eq('id', reportId);

            error = deleteError;
        } else {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Invalid report type' })
            };
        }

        if (error) {
            throw error;
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com',
            },
            body: JSON.stringify({ success: true, message: 'Report deleted successfully' })
        };

    } catch (error) {
        console.error('Error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com',
            },
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};
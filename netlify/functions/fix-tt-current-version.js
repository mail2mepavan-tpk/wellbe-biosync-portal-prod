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
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Missing configuration' })
        };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    try {
        // Update all TT intakes to ensure they have proper versioning
        const { data: intakes, error: fetchError } = await supabase
            .from('tt_intakes')
            .select('*');

        if (fetchError) throw fetchError;

        let updated = 0;
        const results = [];

        for (const intake of intakes) {
            // Update intakes that don't have version info
            if (intake.is_current_version === null || intake.version_number === null) {
                const { error: updateError } = await supabase
                    .from('tt_intakes')
                    .update({
                        is_current_version: true,
                        version_number: 1
                    })
                    .eq('id', intake.id);

                if (updateError) {
                    results.push({
                        id: intake.id,
                        status: 'error',
                        error: updateError.message
                    });
                } else {
                    updated++;
                    results.push({
                        id: intake.id,
                        status: 'updated'
                    });
                }
            }
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                success: true,
                message: `Updated ${updated} intake records`,
                total_intakes: intakes.length,
                results: results
            })
        };

    } catch (error) {
        console.error('Error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};
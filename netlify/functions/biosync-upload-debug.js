/**
 * BioSync Upload Debug Handler
 * Shows detailed error messages for troubleshooting
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Simple test - try to insert a test record
        const testRecord = {
            report_id: '4e73a58a-d411-415c-b73f-51c45b615a1d',
            file_name: 'test-' + Date.now() + '.pdf',
            file_type: 'test',
            file_url: 'https://example.com/test.pdf',
            uploaded_by: 'Debug Handler'
        };

        console.log('Attempting to insert:', testRecord);

        const { data, error } = await supabase
            .from('biosync_uploaded_files')
            .insert(testRecord)
            .select()
            .single();

        if (error) {
            console.error('Database error details:', error);
            return {
                statusCode: 200,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    success: false,
                    error: 'Database insert failed',
                    details: {
                        message: error.message,
                        code: error.code,
                        details: error.details,
                        hint: error.hint,
                        testRecord: testRecord
                    }
                })
            };
        }

        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                success: true,
                message: 'Test insert successful',
                data: data
            })
        };

    } catch (error) {
        console.error('Handler error:', error);
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                error: error.message,
                stack: error.stack
            })
        };
    }
};
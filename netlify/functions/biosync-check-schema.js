/**
 * BioSync Schema Checker - Shows actual patient_forms table structure
 */

const { createClient } = require('@supabase/supabase-js');

const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || 
                   process.env.SUPABASE_SERVICE_ROLE_KEY || 
                   process.env.SUPABASE_ANON_KEY;

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  supabaseKey || ''
);

exports.handler = async (event, context) => {
    try {
        console.log('Checking patient_forms table schema...');
        
        // Try to get table information
        const { data: tableInfo, error: infoError } = await supabase
            .rpc('get_table_columns', { table_name: 'patient_forms' });
        
        if (infoError) {
            console.log('RPC failed, trying direct query...');
            
            // Try a simple select to see what columns exist
            const { data: sampleData, error: selectError } = await supabase
                .from('patient_forms')
                .select('*')
                .limit(1);
            
            if (selectError) {
                return {
                    statusCode: 500,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        status: 'FAILED',
                        error: 'Cannot access patient_forms table',
                        selectError: selectError.message,
                        details: selectError
                    })
                };
            }
            
            return {
                statusCode: 200,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    status: 'SUCCESS',
                    method: 'sample_query',
                    tableExists: true,
                    sampleRecord: sampleData?.[0] || null,
                    availableColumns: sampleData?.[0] ? Object.keys(sampleData[0]) : [],
                    recordCount: sampleData?.length || 0
                })
            };
        }
        
        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                status: 'SUCCESS',
                method: 'rpc_query',
                tableInfo
            })
        };
        
    } catch (error) {
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                status: 'FAILED',
                error: error.message,
                stack: error.stack
            })
        };
    }
};
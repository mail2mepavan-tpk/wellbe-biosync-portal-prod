// Get actual staff table schema
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
  // Handle CORS
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
      },
      body: ''
    };
  }

  try {
    console.log('🔍 Investigating actual staff table schema...');
    
    // Try to get any existing records to see the actual columns
    const { data: existingData, error: selectError } = await supabase
      .from('staff')
      .select('*')
      .limit(5);
    
    console.log('Select result:', { data: existingData, error: selectError });
    
    // Try a minimal insert to see what columns are required
    const { data: insertData, error: insertError } = await supabase
      .from('staff')
      .insert({
        test_column: 'test_value'
      })
      .select();
    
    console.log('Insert test result:', { data: insertData, error: insertError });
    
    // Try to get table information
    const { data: tableInfo, error: tableError } = await supabase
      .rpc('get_table_columns', { table_name: 'staff' })
      .single();
    
    console.log('Table info result:', { data: tableInfo, error: tableError });
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        success: true,
        investigation: {
          existingRecords: {
            count: existingData?.length || 0,
            columns: existingData?.[0] ? Object.keys(existingData[0]) : [],
            sampleData: existingData?.[0] || null,
            error: selectError?.message || null
          },
          insertTest: {
            success: !insertError,
            error: insertError?.message || null,
            errorDetails: insertError || null,
            insertedData: insertData || null
          },
          tableInfo: {
            data: tableInfo || null,
            error: tableError?.message || null
          }
        },
        timestamp: new Date().toISOString()
      })
    };

  } catch (error) {
    console.error('Schema investigation error:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        success: false,
        error: error.message,
        stack: error.stack
      })
    };
  }
};
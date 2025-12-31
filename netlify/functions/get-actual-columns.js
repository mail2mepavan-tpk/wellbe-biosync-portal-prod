// Get the actual columns that exist in the staff table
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
    console.log('🔍 Getting actual staff table columns...');
    
    // Method 1: Try to query the information schema
    const { data: schemaData, error: schemaError } = await supabase
      .rpc('get_table_info', { table_name: 'staff' });
    
    // Method 2: Try a direct query to see what happens
    const { data: queryData, error: queryError } = await supabase
      .from('staff')
      .select('*')
      .limit(1);
    
    // Method 3: Try inserting with only an ID to see what columns are required
    const { data: insertTest, error: insertError } = await supabase
      .from('staff')
      .insert({
        test_discovery: 'temp'
      })
      .select();
    
    // Method 4: Check if there are ANY existing records that show the schema
    const { data: existingData, error: existingError } = await supabase
      .from('staff')
      .select('*')
      .limit(5);
    
    // Method 5: Try the most minimal insert possible
    const { data: minimalTest, error: minimalError } = await supabase
      .from('staff')
      .insert({})
      .select();

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        success: true,
        investigation: {
          schemaQuery: {
            data: schemaData,
            error: schemaError?.message
          },
          directQuery: {
            success: !queryError,
            error: queryError?.message,
            columns: queryData?.[0] ? Object.keys(queryData[0]) : [],
            recordCount: queryData?.length || 0
          },
          insertTest: {
            success: !insertError,
            error: insertError?.message,
            errorCode: insertError?.code,
            errorDetails: insertError?.details
          },
          existingData: {
            success: !existingError,
            error: existingError?.message,
            recordCount: existingData?.length || 0,
            columns: existingData?.[0] ? Object.keys(existingData[0]) : [],
            sampleRecord: existingData?.[0] || null
          },
          minimalInsert: {
            success: !minimalError,
            error: minimalError?.message,
            errorCode: minimalError?.code,
            hint: minimalError?.hint
          }
        },
        timestamp: new Date().toISOString()
      })
    };

  } catch (error) {
    console.error('Column discovery error:', error);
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
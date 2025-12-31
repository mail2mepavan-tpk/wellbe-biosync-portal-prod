// Discover the actual staff table schema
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
    console.log('🔍 Discovering actual staff table schema...');
    
    const discoveries = [];
    
    // Test 1: Try inserting with just username to see what's required
    try {
      const { data: test1, error: error1 } = await supabase
        .from('staff')
        .insert({ username: 'test_user_temp' })
        .select();
      
      discoveries.push({
        test: 'username_only',
        success: !error1,
        error: error1?.message,
        data: test1
      });
    } catch (e) {
      discoveries.push({
        test: 'username_only',
        success: false,
        error: e.message
      });
    }
    
    // Test 2: Try with username + name (we know name is required)
    try {
      const { data: test2, error: error2 } = await supabase
        .from('staff')
        .insert({ 
          username: 'test_user_temp2',
          name: 'Test User'
        })
        .select();
      
      discoveries.push({
        test: 'username_and_name',
        success: !error2,
        error: error2?.message,
        data: test2
      });
      
      // If successful, delete the test record
      if (!error2 && test2?.[0]?.id) {
        await supabase.from('staff').delete().eq('id', test2[0].id);
      }
    } catch (e) {
      discoveries.push({
        test: 'username_and_name',
        success: false,
        error: e.message
      });
    }
    
    // Test 3: Try common variations
    const variations = [
      { username: 'test3', name: 'Test', email: 'test@test.com' },
      { username: 'test4', name: 'Test', role: 'staff' },
      { username: 'test5', name: 'Test', password_hash: 'hash123' },
      { username: 'test6', name: 'Test', full_name: 'Test User' }
    ];
    
    for (let i = 0; i < variations.length; i++) {
      try {
        const { data: testData, error: testError } = await supabase
          .from('staff')
          .insert(variations[i])
          .select();
        
        discoveries.push({
          test: `variation_${i + 1}`,
          attempted: variations[i],
          success: !testError,
          error: testError?.message,
          data: testData
        });
        
        // Clean up if successful
        if (!testError && testData?.[0]?.id) {
          await supabase.from('staff').delete().eq('id', testData[0].id);
        }
      } catch (e) {
        discoveries.push({
          test: `variation_${i + 1}`,
          attempted: variations[i],
          success: false,
          error: e.message
        });
      }
    }
    
    // Try to get existing data structure if any exists
    const { data: existing, error: existingError } = await supabase
      .from('staff')
      .select('*')
      .limit(1);
    
    discoveries.push({
      test: 'existing_data',
      success: !existingError,
      error: existingError?.message,
      columns: existing?.[0] ? Object.keys(existing[0]) : [],
      sample: existing?.[0] || null
    });

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        success: true,
        discoveries,
        summary: {
          requiredColumns: ['name'], // We know this from the error
          missingColumns: ['password'], // We know this from the error
          timestamp: new Date().toISOString()
        }
      })
    };

  } catch (error) {
    console.error('Schema discovery error:', error);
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
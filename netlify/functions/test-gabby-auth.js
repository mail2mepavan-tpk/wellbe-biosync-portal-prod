// Test Gabby's authentication directly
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
    console.log('🔍 Testing Gabby authentication...');
    
    const username = 'gabymazur';
    const password = '$Be7926570!';
    
    // Step 1: Get Gabby's record
    const { data: gabbyRecord, error: fetchError } = await supabase
      .from('staff')
      .select('*')
      .eq('username', username)
      .single();
    
    if (fetchError) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({
          success: false,
          error: 'Cannot find Gabby in database',
          details: fetchError
        })
      };
    }
    
    // Step 2: Test password hashing using the database function
    const { data: hashTest, error: hashError } = await supabase
      .rpc('hash_password', { password: password });
    
    // Step 3: Test authentication using the database function
    const { data: authTest, error: authError } = await supabase
      .rpc('authenticate_staff', { 
        p_username: username, 
        p_password: password 
      });
    
    // Step 4: Manual hash comparison using crypto
    const crypto = require('crypto');
    const manualHash = crypto.createHash('sha256').update(password).digest('hex');
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        success: true,
        results: {
          gabbyRecord: {
            found: !!gabbyRecord,
            username: gabbyRecord?.username,
            email: gabbyRecord?.email,
            role: gabbyRecord?.role,
            active: gabbyRecord?.active,
            storedHash: gabbyRecord?.password_hash,
            hashLength: gabbyRecord?.password_hash?.length
          },
          hashTest: {
            databaseFunctionHash: hashTest,
            hashError: hashError?.message,
            manualHash: manualHash,
            hashesMatch: hashTest === manualHash,
            storedVsDatabase: gabbyRecord?.password_hash === hashTest,
            storedVsManual: gabbyRecord?.password_hash === manualHash
          },
          authTest: {
            authResult: authTest,
            authError: authError?.message,
            authSuccessful: authTest?.success === true
          },
          recommendation: gabbyRecord?.password_hash === manualHash 
            ? 'Hash matches - check auth-system.js database query'
            : 'Hash mismatch - need to update password in database'
        }
      })
    };

  } catch (error) {
    console.error('Gabby auth test error:', error);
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
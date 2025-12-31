// wallet-get.js - Get wallet information for a patient
// GET /api/wallet/:patient_id
// Part of Be Well Wallet Foundation - DEV LAYER

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper function to format wallet response
function formatWalletResponse(walletData, patientId) {
  if (!walletData || walletData.length === 0) {
    // No wallet exists yet
    return {
      patient_id: patientId,
      wallet_id: null,
      balances: {
        promo_cents: 0,
        purchased_cents: 0,
        gift_card_shadow_cents: 0,
        total_cents: 0,
        total_display: "$0.00"
      },
      breakdown: [],
      last_updated: null,
      message: "No wallet found - will be created on first transaction"
    };
  }

  const wallet = walletData[0];
  const totalCents = wallet.promo_cents + wallet.purchased_cents + wallet.gift_card_shadow_cents;
  
  return {
    patient_id: patientId,
    wallet_id: wallet.wallet_id,
    balances: {
      promo_cents: wallet.promo_cents,
      purchased_cents: wallet.purchased_cents,
      gift_card_shadow_cents: wallet.gift_card_shadow_cents,
      total_cents: totalCents,
      total_display: `$${(totalCents / 100).toFixed(2)}`
    },
    breakdown: [
      {
        bucket: "promo",
        amount_cents: wallet.promo_cents,
        amount_display: `$${(wallet.promo_cents / 100).toFixed(2)}`,
        source: "affiliate_rewards",
        expires_at: null // TODO: Add expiration logic later
      },
      {
        bucket: "purchased",
        amount_cents: wallet.purchased_cents,
        amount_display: `$${(wallet.purchased_cents / 100).toFixed(2)}`,
        source: "credit_purchase",
        expires_at: null
      },
      {
        bucket: "gift_card",
        amount_cents: wallet.gift_card_shadow_cents,
        amount_display: `$${(wallet.gift_card_shadow_cents / 100).toFixed(2)}`,
        source: "existing_gift_cards",
        expires_at: null
      }
    ].filter(bucket => bucket.amount_cents > 0), // Only show buckets with balance
    last_updated: wallet.last_updated
  };
}

// Helper function to validate UUID format
function isValidUUID(uuid) {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

exports.handler = async (event, context) => {
  // CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, OPTIONS'
  };

  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: corsHeaders,
      body: ''
    };
  }

  // Only allow GET requests
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: false,
        error: {
          code: 'METHOD_NOT_ALLOWED',
          message: 'Only GET requests are allowed for this endpoint'
        }
      })
    };
  }

  try {
    // Extract patient_id from query parameters first, then fall back to path
    let patient_id = event.queryStringParameters?.patient_id;
    
    if (!patient_id) {
      // Try to extract from path
      const pathParts = event.path.split('/');
      const pathId = pathParts[pathParts.length - 1];
      if (pathId && pathId !== 'wallet-get' && pathId !== 'undefined' && pathId !== 'null') {
        patient_id = pathId;
      }
    }

    // Validate patient_id
    if (!patient_id || patient_id === 'undefined' || patient_id === 'null') {
      return {
        statusCode: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          error: {
            code: 'MISSING_PATIENT_ID',
            message: 'Patient ID is required',
            details: {
              provided_path: event.path,
              provided_params: event.queryStringParameters,
              expected_formats: [
                '/api/wallet/{patient_id}',
                '?patient_id={patient_id}'
              ]
            }
          }
        })
      };
    }

    // Validate UUID format
    if (!isValidUUID(patient_id)) {
      return {
        statusCode: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          error: {
            code: 'INVALID_PATIENT_ID',
            message: 'Patient ID must be a valid UUID',
            details: {
              provided_id: patient_id,
              expected_format: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'
            }
          }
        })
      };
    }

    console.log(`📝 Getting wallet for patient: ${patient_id}`);

    // Get wallet summary using the helper function
    const { data: walletData, error: walletError } = await supabase
      .rpc('get_wallet_summary', { p_patient_id: patient_id });

    if (walletError) {
      console.error('❌ Supabase wallet query error:', walletError);
      throw new Error(`Database error: ${walletError.message}`);
    }

    console.log(`✅ Wallet data retrieved:`, walletData);

    // Format response
    const responseData = formatWalletResponse(walletData, patient_id);

    return {
      statusCode: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        data: responseData,
        _debug: {
          function: 'wallet-get',
          patient_id: patient_id,
          timestamp: new Date().toISOString(),
          raw_data: walletData
        }
      })
    };

  } catch (error) {
    console.error('❌ Wallet GET error:', error);
    
    // Determine appropriate error status
    let statusCode = 500;
    let errorCode = 'WALLET_ERROR';
    
    if (error.message.includes('Patient not found')) {
      statusCode = 404;
      errorCode = 'PATIENT_NOT_FOUND';
    } else if (error.message.includes('Database error')) {
      statusCode = 503;
      errorCode = 'DATABASE_ERROR';
    }

    return {
      statusCode: statusCode,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: false,
        error: {
          code: errorCode,
          message: error.message,
          details: {
            function: 'wallet-get',
            timestamp: new Date().toISOString()
          }
        },
        _debug: {
          stack: error.stack,
          event_path: event.path,
          event_method: event.httpMethod
        }
      })
    };
  }
};
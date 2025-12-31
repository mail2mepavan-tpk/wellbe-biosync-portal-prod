// wallet-transactions.js - Retrieve transaction history for a patient's wallet
// GET /api/wallet/:patient_id/transactions
// Part of Be Well Wallet Foundation - DEV LAYER

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper function to validate UUID format
function isValidUUID(uuid) {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

// Helper function to validate query parameters
function validateQueryParams(query) {
  const errors = [];
  const params = {
    limit: 50,
    offset: 0,
    type: null,
    bucket: null,
    start_date: null,
    end_date: null
  };
  
  // Validate limit
  if (query.limit !== undefined) {
    const limit = parseInt(query.limit);
    if (isNaN(limit)) {
      errors.push('limit must be a number');
    } else if (limit < 1) {
      errors.push('limit must be at least 1');
    } else if (limit > 1000) {
      errors.push('limit must be at most 1000');
    } else {
      params.limit = limit;
    }
  }
  
  // Validate offset
  if (query.offset !== undefined) {
    const offset = parseInt(query.offset);
    if (isNaN(offset)) {
      errors.push('offset must be a number');
    } else if (offset < 0) {
      errors.push('offset must be 0 or greater');
    } else {
      params.offset = offset;
    }
  }
  
  // Validate type filter
  if (query.type !== undefined) {
    const validTypes = ['load_purchased', 'load_promo', 'spend', 'adjust', 'transfer'];
    if (!validTypes.includes(query.type)) {
      errors.push(`type must be one of: ${validTypes.join(', ')}`);
    } else {
      params.type = query.type;
    }
  }
  
  // Validate bucket filter
  if (query.bucket !== undefined) {
    const validBuckets = ['promo', 'purchased', 'gift_card', 'multiple'];
    if (!validBuckets.includes(query.bucket)) {
      errors.push(`bucket must be one of: ${validBuckets.join(', ')}`);
    } else {
      params.bucket = query.bucket;
    }
  }
  
  // Validate date filters
  if (query.start_date !== undefined) {
    try {
      params.start_date = new Date(query.start_date);
      if (isNaN(params.start_date.getTime())) {
        errors.push('start_date must be a valid date');
      }
    } catch (e) {
      errors.push('start_date must be a valid date');
    }
  }
  
  if (query.end_date !== undefined) {
    try {
      params.end_date = new Date(query.end_date);
      if (isNaN(params.end_date.getTime())) {
        errors.push('end_date must be a valid date');
      }
    } catch (e) {
      errors.push('end_date must be a valid date');
    }
  }
  
  // Validate date range
  if (params.start_date && params.end_date && params.start_date > params.end_date) {
    errors.push('start_date must be before or equal to end_date');
  }
  
  return { errors, params };
}

// Helper function to format transaction for response
function formatTransaction(transaction) {
  return {
    id: transaction.id,
    type: transaction.type,
    bucket: transaction.bucket,
    amount_cents: transaction.amount_cents,
    amount_display: `${transaction.amount_cents < 0 ? '-' : '+'}$${(Math.abs(transaction.amount_cents) / 100).toFixed(2)}`,
    note: transaction.note,
    external_ref: transaction.external_ref,
    balances_after: {
      promo_cents: transaction.balance_promo_after,
      purchased_cents: transaction.balance_purchased_after,
      gift_card_shadow_cents: transaction.balance_gift_card_after,
      total_cents: transaction.balance_promo_after + transaction.balance_purchased_after + transaction.balance_gift_card_after
    },
    created_at: transaction.created_at
  };
}

// Helper function to get wallet transactions
async function getWalletTransactions(patientId, queryParams) {
  // First get or check if wallet exists
  const { data: walletId, error: walletError } = await supabase
    .rpc('get_or_create_wallet', { p_patient_id: patientId });

  if (walletError) {
    throw new Error(`Failed to get wallet: ${walletError.message}`);
  }

  // Build the query
  let query = supabase
    .from('wallet_transactions')
    .select('*', { count: 'exact' })
    .eq('wallet_id', walletId)
    .order('created_at', { ascending: false });

  // Apply filters
  if (queryParams.type) {
    query = query.eq('type', queryParams.type);
  }
  
  if (queryParams.bucket) {
    query = query.eq('bucket', queryParams.bucket);
  }
  
  if (queryParams.start_date) {
    query = query.gte('created_at', queryParams.start_date.toISOString());
  }
  
  if (queryParams.end_date) {
    query = query.lte('created_at', queryParams.end_date.toISOString());
  }

  // Apply pagination
  query = query.range(queryParams.offset, queryParams.offset + queryParams.limit - 1);

  // Execute query
  const { data: transactions, error: queryError, count } = await query;

  if (queryError) {
    throw new Error(`Failed to query transactions: ${queryError.message}`);
  }

  return {
    wallet_id: walletId,
    transactions: transactions || [],
    total_count: count || 0
  };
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
    // Extract patient_id from path - handle both /wallet-transactions/UUID and /wallet/UUID/transactions
    const pathParts = event.path.split('/');
    let patient_id;
    
    // Check for /wallet-transactions/{patient_id} pattern
    if (pathParts.includes('wallet-transactions')) {
      const transactionIndex = pathParts.findIndex(part => part === 'wallet-transactions');
      patient_id = pathParts[transactionIndex + 1];
    } else {
      // Check for /wallet/{patient_id}/transactions pattern
      const walletIndex = pathParts.findIndex(part => part === 'wallet');
      patient_id = pathParts[walletIndex + 1];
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
              expected_format: '/api/wallet/{patient_id}/transactions'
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

    // Parse and validate query parameters
    const queryString = event.queryStringParameters || {};
    const { errors: validationErrors, params: queryParams } = validateQueryParams(queryString);
    
    if (validationErrors.length > 0) {
      return {
        statusCode: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Query parameter validation failed',
            details: { errors: validationErrors }
          }
        })
      };
    }

    console.log(`📝 Getting transactions for patient ${patient_id}:`, queryParams);

    // Get wallet transactions
    const result = await getWalletTransactions(patient_id, queryParams);

    console.log(`✅ Retrieved ${result.transactions.length} transactions (${result.total_count} total)`);

    // Format transactions
    const formattedTransactions = result.transactions.map(formatTransaction);

    return {
      statusCode: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        data: {
          patient_id: patient_id,
          wallet_id: result.wallet_id,
          transactions: formattedTransactions,
          pagination: {
            limit: queryParams.limit,
            offset: queryParams.offset,
            total_count: result.total_count,
            has_more: queryParams.offset + queryParams.limit < result.total_count,
            next_offset: queryParams.offset + queryParams.limit < result.total_count 
              ? queryParams.offset + queryParams.limit 
              : null
          },
          filters: {
            type: queryParams.type,
            bucket: queryParams.bucket,
            start_date: queryParams.start_date?.toISOString(),
            end_date: queryParams.end_date?.toISOString()
          }
        },
        _debug: {
          function: 'wallet-transactions',
          patient_id: patient_id,
          query_params: queryParams,
          transaction_count: result.transactions.length,
          timestamp: new Date().toISOString()
        }
      })
    };

  } catch (error) {
    console.error('❌ Wallet transactions error:', error);
    
    // Determine appropriate error status
    let statusCode = 500;
    let errorCode = 'WALLET_TRANSACTIONS_ERROR';
    
    if (error.message.includes('Wallet not found') || error.message.includes('Patient not found')) {
      statusCode = 404;
      errorCode = 'WALLET_NOT_FOUND';
    } else if (error.message.includes('Database error') || error.message.includes('Failed to query')) {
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
            function: 'wallet-transactions',
            timestamp: new Date().toISOString()
          }
        },
        _debug: {
          stack: error.stack,
          event_path: event.path,
          query_params: event.queryStringParameters
        }
      })
    };
  }
};
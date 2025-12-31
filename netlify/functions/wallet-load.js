// wallet-load.js - Load credits into a patient's wallet
// POST /api/wallet/load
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

// Helper function to validate load request
function validateLoadRequest(body) {
  const errors = [];
  
  // Required fields
  if (!body.patient_id) {
    errors.push('patient_id is required');
  } else if (!isValidUUID(body.patient_id)) {
    errors.push('patient_id must be a valid UUID');
  }
  
  if (!body.type) {
    errors.push('type is required');
  } else if (!['purchased', 'promo'].includes(body.type)) {
    errors.push('type must be either "purchased" or "promo"');
  }
  
  if (body.amount_cents === undefined || body.amount_cents === null) {
    errors.push('amount_cents is required');
  } else {
    const amount = parseInt(body.amount_cents);
    if (isNaN(amount)) {
      errors.push('amount_cents must be a number');
    } else if (amount < 100) { // Minimum $1
      errors.push('amount_cents must be at least 100 (minimum $1.00)');
    } else if (amount > 500000) { // Maximum $5000
      errors.push('amount_cents must be at most 500000 (maximum $5000.00)');
    }
  }
  
  // Optional field validation
  if (body.note && typeof body.note !== 'string') {
    errors.push('note must be a string');
  } else if (body.note && body.note.length > 1000) {
    errors.push('note must be 1000 characters or less');
  }
  
  if (body.external_ref && typeof body.external_ref !== 'string') {
    errors.push('external_ref must be a string');
  } else if (body.external_ref && body.external_ref.length > 255) {
    errors.push('external_ref must be 255 characters or less');
  }
  
  return errors;
}

// Helper function to perform wallet load transaction
async function performWalletLoad(patientId, type, amountCents, note, externalRef, sourceDetails) {
  try {
    // Start transaction
    const { data: result, error } = await supabase.rpc('wallet_load_credits', {
      p_patient_id: patientId,
      p_type: type,
      p_amount_cents: amountCents,
      p_note: note || null,
      p_external_ref: externalRef || null,
      p_source_details: sourceDetails ? JSON.stringify(sourceDetails) : null
    });

    if (error) {
      throw new Error(`Transaction failed: ${error.message}`);
    }

    return result;
  } catch (error) {
    // If the function doesn't exist, create the transaction manually
    console.log('📝 RPC function not found, performing manual transaction...');
    
    // Get or create wallet
    const { data: walletId, error: walletError } = await supabase
      .rpc('get_or_create_wallet', { p_patient_id: patientId });

    if (walletError) {
      throw new Error(`Failed to get/create wallet: ${walletError.message}`);
    }

    // Get current balances
    let { data: currentBalance, error: balanceError } = await supabase
      .from('wallet_balances')
      .select('*')
      .eq('wallet_id', walletId)
      .maybeSingle();

    if (balanceError && !balanceError.code?.includes('PGRST116')) {
      throw new Error(`Failed to get current balance: ${balanceError.message}`);
    }
    
    // If no balance record exists, create one
    if (!currentBalance) {
      console.log('📝 No balance record found, creating initial balance...');
      const { data: newBalance, error: createError } = await supabase
        .from('wallet_balances')
        .insert({
          wallet_id: walletId,
          promo_cents: 0,
          purchased_cents: 0,
          gift_card_shadow_cents: 0
          // Note: wallet_balances table doesn't have created_at/updated_at columns
        })
        .select()
        .single();
        
      if (createError) {
        throw new Error(`Failed to create balance record: ${createError.message}`);
      }
      
      currentBalance = newBalance;
    }

    // Calculate new balances
    const bucket = type === 'promo' ? 'promo' : 'purchased';
    const newPromoCents = type === 'promo' 
      ? currentBalance.promo_cents + amountCents 
      : currentBalance.promo_cents;
    const newPurchasedCents = type === 'purchased' 
      ? currentBalance.purchased_cents + amountCents 
      : currentBalance.purchased_cents;

    // Update balance
    const { error: updateError } = await supabase
      .from('wallet_balances')
      .update({
        promo_cents: newPromoCents,
        purchased_cents: newPurchasedCents
        // Note: wallet_balances table doesn't have updated_at column
      })
      .eq('wallet_id', walletId);

    if (updateError) {
      throw new Error(`Failed to update balance: ${updateError.message}`);
    }

    // Create transaction record
    const { data: transaction, error: transactionError } = await supabase
      .from('wallet_transactions')
      .insert({
        wallet_id: walletId,
        type: `load_${type}`,
        bucket: bucket,
        amount_cents: amountCents,
        balance_promo_after: newPromoCents,
        balance_purchased_after: newPurchasedCents,
        balance_gift_card_after: currentBalance.gift_card_shadow_cents,
        note: note,
        external_ref: externalRef
      })
      .select()
      .single();

    if (transactionError) {
      throw new Error(`Failed to create transaction record: ${transactionError.message}`);
    }

    return {
      transaction_id: transaction.id,
      wallet_id: walletId,
      type: `load_${type}`,
      amount_cents: amountCents,
      balances_after: {
        promo_cents: newPromoCents,
        purchased_cents: newPurchasedCents,
        gift_card_shadow_cents: currentBalance.gift_card_shadow_cents,
        total_cents: newPromoCents + newPurchasedCents + currentBalance.gift_card_shadow_cents
      },
      created_at: transaction.created_at
    };
  }
}

exports.handler = async (event, context) => {
  // CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: corsHeaders,
      body: ''
    };
  }

  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: false,
        error: {
          code: 'METHOD_NOT_ALLOWED',
          message: 'Only POST requests are allowed for this endpoint'
        }
      })
    };
  }

  try {
    // Parse request body
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch (parseError) {
      return {
        statusCode: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          error: {
            code: 'INVALID_JSON',
            message: 'Request body must be valid JSON',
            details: { error: parseError.message }
          }
        })
      };
    }

    // Validate request
    const validationErrors = validateLoadRequest(body);
    if (validationErrors.length > 0) {
      return {
        statusCode: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Request validation failed',
            details: { errors: validationErrors }
          }
        })
      };
    }

    const { patient_id, type, amount_cents, note, external_ref, source_details } = body;

    console.log(`📝 Loading ${type} credits for patient ${patient_id}: $${(amount_cents / 100).toFixed(2)}`);

    // Perform the wallet load transaction
    const result = await performWalletLoad(
      patient_id,
      type,
      parseInt(amount_cents),
      note,
      external_ref,
      source_details
    );

    console.log(`✅ Wallet load successful:`, result);

    return {
      statusCode: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        data: {
          transaction_id: result.transaction_id,
          wallet_id: result.wallet_id,
          type: result.type,
          amount_cents: result.amount_cents,
          amount_display: `$${(result.amount_cents / 100).toFixed(2)}`,
          balances_after: {
            ...result.balances_after,
            total_display: `$${(result.balances_after.total_cents / 100).toFixed(2)}`
          },
          created_at: result.created_at
        },
        _debug: {
          function: 'wallet-load',
          patient_id: patient_id,
          load_type: type,
          amount_cents: amount_cents,
          timestamp: new Date().toISOString()
        }
      })
    };

  } catch (error) {
    console.error('❌ Wallet load error:', error);
    
    return {
      statusCode: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: false,
        error: {
          code: 'WALLET_LOAD_ERROR',
          message: error.message,
          details: {
            function: 'wallet-load',
            timestamp: new Date().toISOString()
          }
        },
        _debug: {
          stack: error.stack,
          request_body: event.body
        }
      })
    };
  }
};
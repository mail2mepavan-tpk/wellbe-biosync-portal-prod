// wallet-adjust.js - Manual balance adjustments (admin/dev only)
// POST /api/wallet/adjust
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

// Helper function to validate adjust request
function validateAdjustRequest(body) {
  const errors = [];
  
  // Required fields
  if (!body.patient_id) {
    errors.push('patient_id is required');
  } else if (!isValidUUID(body.patient_id)) {
    errors.push('patient_id must be a valid UUID');
  }
  
  if (!body.bucket) {
    errors.push('bucket is required');
  } else if (!['promo', 'purchased', 'gift_card', 'money'].includes(body.bucket)) {
    errors.push('bucket must be one of: promo, purchased, gift_card, money');
  }
  
  if (body.amount_cents === undefined || body.amount_cents === null) {
    errors.push('amount_cents is required');
  } else {
    const amount = parseInt(body.amount_cents);
    if (isNaN(amount)) {
      errors.push('amount_cents must be a number');
    } else if (amount === 0) {
      errors.push('amount_cents cannot be zero');
    } else if (Math.abs(amount) > 10000000) { // Maximum ±$100,000
      errors.push('amount_cents must be between -10000000 and 10000000 (±$100,000.00)');
    }
  }
  
  if (!body.note || typeof body.note !== 'string') {
    errors.push('note is required and must be a string');
  } else if (body.note.length < 10) {
    errors.push('note must be at least 10 characters (adjustment reason required)');
  } else if (body.note.length > 1000) {
    errors.push('note must be 1000 characters or less');
  }
  
  // Optional field validation
  if (body.external_ref && typeof body.external_ref !== 'string') {
    errors.push('external_ref must be a string');
  } else if (body.external_ref && body.external_ref.length > 255) {
    errors.push('external_ref must be 255 characters or less');
  }
  
  if (body.admin_user && typeof body.admin_user !== 'string') {
    errors.push('admin_user must be a string');
  } else if (body.admin_user && body.admin_user.length > 255) {
    errors.push('admin_user must be 255 characters or less');
  }
  
  if (body.reason && typeof body.reason !== 'string') {
    errors.push('reason must be a string');
  } else if (body.reason && body.reason.length > 100) {
    errors.push('reason must be 100 characters or less');
  }
  
  return errors;
}

// Helper function to perform wallet adjustment
async function performWalletAdjustment(patientId, bucket, amountCents, note, externalRef, adminUser, reason) {
  // Get or create wallet
  const { data: walletId, error: walletError } = await supabase
    .rpc('get_or_create_wallet', { p_patient_id: patientId });

  if (walletError) {
    throw new Error(`Failed to get/create wallet: ${walletError.message}`);
  }

  // Get current balances
  const { data: currentBalance, error: balanceError } = await supabase
    .from('wallet_balances')
    .select('*')
    .eq('wallet_id', walletId)
    .single();

  if (balanceError) {
    throw new Error(`Failed to get current balance: ${balanceError.message}`);
  }

  // Calculate new balances
  let newPromoCents = currentBalance.promo_cents || 0;
  let newPurchasedCents = currentBalance.purchased_cents || 0;
  let newGiftCardCents = currentBalance.gift_card_shadow_cents || 0;
  let newMoneyCents = currentBalance.money_cents || 0;

  if (bucket === 'promo') {
    newPromoCents += amountCents;
    if (newPromoCents < 0) {
      throw new Error(`Adjustment would result in negative promo balance: ${newPromoCents} cents`);
    }
  } else if (bucket === 'purchased') {
    newPurchasedCents += amountCents;
    if (newPurchasedCents < 0) {
      throw new Error(`Adjustment would result in negative purchased balance: ${newPurchasedCents} cents`);
    }
  } else if (bucket === 'gift_card') {
    newGiftCardCents += amountCents;
    if (newGiftCardCents < 0) {
      throw new Error(`Adjustment would result in negative gift card balance: ${newGiftCardCents} cents`);
    }
  } else if (bucket === 'money') {
    newMoneyCents += amountCents;
    if (newMoneyCents < 0) {
      throw new Error(`Adjustment would result in negative money credit balance: ${newMoneyCents} cents`);
    }
  }

  // Create comprehensive adjustment note
  const adjustmentNote = `${note}${adminUser ? ` | Admin: ${adminUser}` : ''}${reason ? ` | Reason: ${reason}` : ''}`;

  // Create transaction record
  const { data: transaction, error: transactionError } = await supabase
    .from('wallet_transactions')
    .insert({
      wallet_id: walletId,
      type: 'adjust',
      bucket: bucket,
      amount_cents: amountCents,
      balance_promo_after: newPromoCents,
      balance_purchased_after: newPurchasedCents,
      balance_gift_card_after: newGiftCardCents,
      note: adjustmentNote,
      external_ref: externalRef
    })
    .select()
    .single();

  if (transactionError) {
    throw new Error(`Failed to create transaction record: ${transactionError.message}`);
  }

  // Update wallet balances
  const { error: updateError } = await supabase
    .from('wallet_balances')
    .update({
      promo_cents: newPromoCents,
      purchased_cents: newPurchasedCents,
      gift_card_shadow_cents: newGiftCardCents,
      money_cents: newMoneyCents,
      updated_at: new Date().toISOString()
    })
    .eq('wallet_id', walletId);

  if (updateError) {
    throw new Error(`Failed to update balance: ${updateError.message}`);
  }

  return {
    transaction_id: transaction.id,
    wallet_id: walletId,
    adjustment_type: 'manual_adjustment',
    bucket: bucket,
    amount_cents: amountCents,
    balances_before: {
      promo_cents: currentBalance.promo_cents || 0,
      purchased_cents: currentBalance.purchased_cents || 0,
      gift_card_shadow_cents: currentBalance.gift_card_shadow_cents || 0,
      money_cents: currentBalance.money_cents || 0
    },
    balances_after: {
      promo_cents: newPromoCents,
      purchased_cents: newPurchasedCents,
      gift_card_shadow_cents: newGiftCardCents,
      money_cents: newMoneyCents,
      total_cents: newPromoCents + newPurchasedCents + newGiftCardCents + newMoneyCents
    },
    created_at: transaction.created_at,
    note: adjustmentNote
  };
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
    const validationErrors = validateAdjustRequest(body);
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

    const { patient_id, bucket, amount_cents, note, external_ref, admin_user, reason } = body;

    console.log(`📝 Processing wallet adjustment for patient ${patient_id}: ${bucket} bucket, ${amount_cents > 0 ? '+' : ''}$${(amount_cents / 100).toFixed(2)}`);
    console.log(`📝 Admin: ${admin_user || 'unknown'}, Reason: ${reason || 'none'}`);

    // Perform the wallet adjustment
    const result = await performWalletAdjustment(
      patient_id,
      bucket,
      parseInt(amount_cents),
      note,
      external_ref,
      admin_user,
      reason
    );

    console.log(`✅ Wallet adjustment completed:`, result);

    return {
      statusCode: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        data: {
          transaction_id: result.transaction_id,
          wallet_id: result.wallet_id,
          adjustment_type: result.adjustment_type,
          bucket: result.bucket,
          amount_cents: result.amount_cents,
          amount_display: `${result.amount_cents > 0 ? '+' : ''}$${(Math.abs(result.amount_cents) / 100).toFixed(2)}`,
          balances_before: {
            ...result.balances_before,
            total_cents: result.balances_before.promo_cents + result.balances_before.purchased_cents + result.balances_before.gift_card_shadow_cents,
            total_display: `$${((result.balances_before.promo_cents + result.balances_before.purchased_cents + result.balances_before.gift_card_shadow_cents) / 100).toFixed(2)}`
          },
          balances_after: {
            ...result.balances_after,
            total_display: `$${(result.balances_after.total_cents / 100).toFixed(2)}`
          },
          created_at: result.created_at
        },
        _debug: {
          function: 'wallet-adjust',
          patient_id: patient_id,
          bucket: bucket,
          amount_cents: amount_cents,
          admin_user: admin_user,
          reason: reason,
          timestamp: new Date().toISOString()
        }
      })
    };

  } catch (error) {
    console.error('❌ Wallet adjustment error:', error);
    
    // Handle specific error types
    let statusCode = 500;
    let errorCode = 'WALLET_ADJUST_ERROR';
    
    if (error.message.includes('negative balance')) {
      statusCode = 400;
      errorCode = 'INVALID_BALANCE';
    } else if (error.message.includes('Wallet not found')) {
      statusCode = 404;
      errorCode = 'WALLET_NOT_FOUND';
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
            function: 'wallet-adjust',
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
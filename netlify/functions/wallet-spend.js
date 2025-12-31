// wallet-spend.js - Spend from wallet with automatic bucket allocation
// POST /api/wallet/spend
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

// Helper function to validate spend request
function validateSpendRequest(body) {
  const errors = [];
  
  // Required fields
  if (!body.patient_id) {
    errors.push('patient_id is required');
  } else if (!isValidUUID(body.patient_id)) {
    errors.push('patient_id must be a valid UUID');
  }
  
  if (body.amount_cents === undefined || body.amount_cents === null) {
    errors.push('amount_cents is required');
  } else {
    const amount = parseInt(body.amount_cents);
    if (isNaN(amount)) {
      errors.push('amount_cents must be a number');
    } else if (amount <= 0) {
      errors.push('amount_cents must be greater than 0');
    } else if (amount > 10000000) { // Maximum $100,000 (reasonable limit)
      errors.push('amount_cents must be at most 10000000 ($100,000.00)');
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

// Helper function to calculate payment allocation
function calculatePaymentAllocation(totalAmountCents, promoCents, purchasedCents, giftCardCents) {
  const allocation = [];
  let remainingAmount = totalAmountCents;
  
  // Priority 1: Use promo credits first
  if (promoCents > 0 && remainingAmount > 0) {
    const promoUsed = Math.min(promoCents, remainingAmount);
    allocation.push({
      bucket: 'promo',
      amount_cents: promoUsed,
      amount_display: `$${(promoUsed / 100).toFixed(2)}`
    });
    remainingAmount -= promoUsed;
  }
  
  // Priority 2: Use purchased credits
  if (purchasedCents > 0 && remainingAmount > 0) {
    const purchasedUsed = Math.min(purchasedCents, remainingAmount);
    allocation.push({
      bucket: 'purchased',
      amount_cents: purchasedUsed,
      amount_display: `$${(purchasedUsed / 100).toFixed(2)}`
    });
    remainingAmount -= purchasedUsed;
  }
  
  // Priority 3: Use gift card credits (shadow balance)
  if (giftCardCents > 0 && remainingAmount > 0) {
    const giftCardUsed = Math.min(giftCardCents, remainingAmount);
    allocation.push({
      bucket: 'gift_card',
      amount_cents: giftCardUsed,
      amount_display: `$${(giftCardUsed / 100).toFixed(2)}`
    });
    remainingAmount -= giftCardUsed;
  }
  
  return { allocation, remainingAmount };
}

// Helper function to perform wallet spend transaction
async function performWalletSpend(patientId, amountCents, note, externalRef, serviceDetails) {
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

  // Calculate payment allocation
  const { allocation, remainingAmount } = calculatePaymentAllocation(
    amountCents,
    currentBalance.promo_cents,
    currentBalance.purchased_cents,
    currentBalance.gift_card_shadow_cents
  );

  // Calculate new balances after spending
  let newPromoCents = currentBalance.promo_cents;
  let newPurchasedCents = currentBalance.purchased_cents;
  let newGiftCardCents = currentBalance.gift_card_shadow_cents;

  const transactions = [];

  // Process each allocation and create transaction records
  for (const alloc of allocation) {
    let transactionId;
    
    if (alloc.bucket === 'promo') {
      newPromoCents -= alloc.amount_cents;
      
      // Create promo spend transaction
      const { data: transaction, error: transactionError } = await supabase
        .from('wallet_transactions')
        .insert({
          wallet_id: walletId,
          type: 'spend',
          bucket: 'promo',
          amount_cents: -alloc.amount_cents, // Negative for spend
          balance_promo_after: newPromoCents,
          balance_purchased_after: newPurchasedCents,
          balance_gift_card_after: newGiftCardCents,
          note: note,
          external_ref: externalRef
        })
        .select('id')
        .single();

      if (transactionError) {
        throw new Error(`Failed to create promo transaction: ${transactionError.message}`);
      }
      transactionId = transaction.id;
      
    } else if (alloc.bucket === 'purchased') {
      newPurchasedCents -= alloc.amount_cents;
      
      // Create purchased spend transaction
      const { data: transaction, error: transactionError } = await supabase
        .from('wallet_transactions')
        .insert({
          wallet_id: walletId,
          type: 'spend',
          bucket: 'purchased',
          amount_cents: -alloc.amount_cents, // Negative for spend
          balance_promo_after: newPromoCents,
          balance_purchased_after: newPurchasedCents,
          balance_gift_card_after: newGiftCardCents,
          note: note,
          external_ref: externalRef
        })
        .select('id')
        .single();

      if (transactionError) {
        throw new Error(`Failed to create purchased transaction: ${transactionError.message}`);
      }
      transactionId = transaction.id;
      
    } else if (alloc.bucket === 'gift_card') {
      newGiftCardCents -= alloc.amount_cents;
      
      // Create gift card spend transaction (shadow only for now)
      const { data: transaction, error: transactionError } = await supabase
        .from('wallet_transactions')
        .insert({
          wallet_id: walletId,
          type: 'spend',
          bucket: 'gift_card',
          amount_cents: -alloc.amount_cents, // Negative for spend
          balance_promo_after: newPromoCents,
          balance_purchased_after: newPurchasedCents,
          balance_gift_card_after: newGiftCardCents,
          note: note,
          external_ref: externalRef
        })
        .select('id')
        .single();

      if (transactionError) {
        throw new Error(`Failed to create gift card transaction: ${transactionError.message}`);
      }
      transactionId = transaction.id;
    }
    
    // Add transaction ID to allocation
    alloc.transaction_id = transactionId;
    transactions.push(transactionId);
  }

  // Update wallet balances
  const { error: updateError } = await supabase
    .from('wallet_balances')
    .update({
      promo_cents: newPromoCents,
      purchased_cents: newPurchasedCents,
      gift_card_shadow_cents: newGiftCardCents,
      updated_at: new Date().toISOString()
    })
    .eq('wallet_id', walletId);

  if (updateError) {
    throw new Error(`Failed to update balance: ${updateError.message}`);
  }

  // Determine payment status
  const paymentStatus = remainingAmount > 0 ? 'PARTIAL_PAID' : 'FULLY_PAID';
  const totalNewBalance = newPromoCents + newPurchasedCents + newGiftCardCents;

  return {
    transaction_ids: transactions,
    wallet_id: walletId,
    total_amount_cents: amountCents,
    payment_allocation: allocation,
    remaining_amount_cents: remainingAmount,
    balances_after: {
      promo_cents: newPromoCents,
      purchased_cents: newPurchasedCents,
      gift_card_shadow_cents: newGiftCardCents,
      total_cents: totalNewBalance
    },
    payment_status: paymentStatus,
    created_at: new Date().toISOString()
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
    const validationErrors = validateSpendRequest(body);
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

    const { patient_id, amount_cents, note, external_ref, service_details } = body;

    console.log(`📝 Processing wallet spend for patient ${patient_id}: $${(amount_cents / 100).toFixed(2)}`);

    // Perform the wallet spend transaction
    const result = await performWalletSpend(
      patient_id,
      parseInt(amount_cents),
      note,
      external_ref,
      service_details
    );

    console.log(`✅ Wallet spend processed:`, result);

    // Format response
    const responseData = {
      transaction_id: result.transaction_ids[0] || `compound_${Date.now()}`, // Main transaction ID
      wallet_id: result.wallet_id,
      total_amount_cents: result.total_amount_cents,
      total_amount_display: `$${(result.total_amount_cents / 100).toFixed(2)}`,
      payment_allocation: result.payment_allocation,
      remaining_amount_cents: result.remaining_amount_cents,
      balances_after: {
        ...result.balances_after,
        total_display: `$${(result.balances_after.total_cents / 100).toFixed(2)}`
      },
      payment_status: result.payment_status,
      created_at: result.created_at
    };

    // Add external payment info if needed
    if (result.remaining_amount_cents > 0) {
      responseData.remaining_amount_display = `$${(result.remaining_amount_cents / 100).toFixed(2)}`;
      responseData.external_payment_required = {
        amount_cents: result.remaining_amount_cents,
        amount_display: `$${(result.remaining_amount_cents / 100).toFixed(2)}`,
        suggested_methods: ["credit_card", "cash", "check"]
      };
    }

    return {
      statusCode: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        data: responseData,
        _debug: {
          function: 'wallet-spend',
          patient_id: patient_id,
          amount_cents: amount_cents,
          allocation_count: result.payment_allocation.length,
          transaction_ids: result.transaction_ids,
          timestamp: new Date().toISOString()
        }
      })
    };

  } catch (error) {
    console.error('❌ Wallet spend error:', error);
    
    // Handle specific error types
    let statusCode = 500;
    let errorCode = 'WALLET_SPEND_ERROR';
    
    if (error.message.includes('Insufficient funds') || error.message.includes('No wallet found')) {
      statusCode = 402; // Payment Required
      errorCode = 'INSUFFICIENT_FUNDS';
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
            function: 'wallet-spend',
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
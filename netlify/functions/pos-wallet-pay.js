// pos-wallet-pay.js - Process POS wallet payment
// Deducts from wallet following spend order: promo -> purchased -> gift_card

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper to validate UUID format
function isValidUUID(uuid) {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

// Helper to validate payment request
function validatePaymentRequest(body) {
  const errors = [];
  
  if (!body.patient_id) {
    errors.push('patient_id is required');
  } else if (!isValidUUID(body.patient_id)) {
    errors.push('patient_id must be a valid UUID');
  }
  
  if (body.order_total_cents === undefined || body.order_total_cents === null) {
    errors.push('order_total_cents is required');
  } else if (body.order_total_cents < 0) {
    errors.push('order_total_cents cannot be negative');
  }
  
  if (!body.external_ref) {
    errors.push('external_ref is required for order tracking');
  }
  
  return errors;
}

// Process wallet payment following spend order
async function processWalletPayment(patientId, orderTotalCents, externalRef, staffUserId) {
  try {
    // Get patient wallet summary using RPC function
    const { data: walletSummary, error: walletError } = await supabase
      .rpc('get_wallet_summary', { 
        p_patient_id: patientId 
      });

    if (walletError || !walletSummary) {
      throw new Error('Patient wallet not found');
    }

    const walletId = walletSummary.wallet_id;
    if (!walletId) {
      throw new Error('Wallet ID not found');
    }

    // Get current balances
    const { data: currentBalance, error: balanceError } = await supabase
      .from('wallet_balances')
      .select('*')
      .eq('wallet_id', walletId)
      .single();

    if (balanceError || !currentBalance) {
      throw new Error('Wallet balance not found');
    }

    // Calculate available total
    const totalAvailable = (currentBalance.promo_cents || 0) + 
                          (currentBalance.purchased_cents || 0) + 
                          (currentBalance.gift_card_shadow_cents || 0);

    // Determine payment amount
    const paymentAmount = Math.min(totalAvailable, orderTotalCents);
    const remaining = orderTotalCents - paymentAmount;

    if (paymentAmount === 0) {
      return {
        success: true,
        wallet_applied_cents: 0,
        remaining_cents: orderTotalCents,
        payment_status: 'NO_COVERAGE',
        transaction_id: null
      };
    }

    // Calculate spend breakdown (same logic as quote)
    let remainingToSpend = paymentAmount;
    let promoSpent = 0;
    let purchasedSpent = 0;
    let giftCardSpent = 0;

    // 1. Spend promo credits first
    if (remainingToSpend > 0 && currentBalance.promo_cents > 0) {
      promoSpent = Math.min(remainingToSpend, currentBalance.promo_cents);
      remainingToSpend -= promoSpent;
    }

    // 2. Then purchased credits
    if (remainingToSpend > 0 && currentBalance.purchased_cents > 0) {
      purchasedSpent = Math.min(remainingToSpend, currentBalance.purchased_cents);
      remainingToSpend -= purchasedSpent;
    }

    // 3. Finally gift card shadow
    if (remainingToSpend > 0 && currentBalance.gift_card_shadow_cents > 0) {
      giftCardSpent = Math.min(remainingToSpend, currentBalance.gift_card_shadow_cents);
      remainingToSpend -= giftCardSpent;
    }

    // Calculate new balances
    const newBalances = {
      promo_cents: currentBalance.promo_cents - promoSpent,
      purchased_cents: currentBalance.purchased_cents - purchasedSpent,
      gift_card_shadow_cents: currentBalance.gift_card_shadow_cents - giftCardSpent
    };

    // Create spend transaction note
    const spendDetails = [];
    if (promoSpent > 0) spendDetails.push(`$${(promoSpent/100).toFixed(2)} promo`);
    if (purchasedSpent > 0) spendDetails.push(`$${(purchasedSpent/100).toFixed(2)} purchased`);
    if (giftCardSpent > 0) spendDetails.push(`$${(giftCardSpent/100).toFixed(2)} gift card`);
    
    const transactionNote = `POS payment: ${spendDetails.join(' + ')} = $${(paymentAmount/100).toFixed(2)}`;

    // Start transaction
    const { data: transaction, error: txError } = await supabase
      .from('wallet_transactions')
      .insert({
        wallet_id: walletId,
        type: 'spend',
        bucket: 'mixed', // Multiple buckets used
        amount_cents: -paymentAmount, // Negative for spend
        balance_promo_after: newBalances.promo_cents,
        balance_purchased_after: newBalances.purchased_cents,
        balance_gift_card_after: newBalances.gift_card_shadow_cents,
        note: transactionNote,
        external_ref: externalRef,
        metadata: {
          spend_breakdown: {
            promo_spent: promoSpent,
            purchased_spent: purchasedSpent,
            gift_card_spent: giftCardSpent
          },
          staff_user_id: staffUserId,
          pos_channel: 'cafe'
        }
      })
      .select()
      .single();

    if (txError) {
      throw new Error(`Transaction creation failed: ${txError.message}`);
    }

    // Update balances
    const { error: updateError } = await supabase
      .from('wallet_balances')
      .update({
        promo_cents: newBalances.promo_cents,
        purchased_cents: newBalances.purchased_cents,
        gift_card_shadow_cents: newBalances.gift_card_shadow_cents,
        updated_at: new Date().toISOString()
      })
      .eq('wallet_id', walletId);

    if (updateError) {
      throw new Error(`Balance update failed: ${updateError.message}`);
    }

    // Log activity
    await supabase
      .from('activity_logs')
      .insert({
        activity_type: 'pos_wallet_payment',
        activity_description: `POS wallet payment of $${(paymentAmount/100).toFixed(2)} for ${externalRef}`,
        metadata: {
          patient_id: patientId,
          transaction_id: transaction.id,
          amount_cents: paymentAmount,
          external_ref: externalRef,
          staff_user_id: staffUserId
        }
      });

    return {
      success: true,
      transaction_id: transaction.id,
      wallet_applied_cents: paymentAmount,
      remaining_cents: remaining,
      payment_status: remaining === 0 ? 'FULLY_PAID' : 'PARTIALLY_PAID',
      spend_breakdown: {
        promo_spent: promoSpent,
        purchased_spent: purchasedSpent,
        gift_card_spent: giftCardSpent
      },
      new_balances: {
        promo_cents: newBalances.promo_cents,
        purchased_cents: newBalances.purchased_cents,
        gift_card_shadow_cents: newBalances.gift_card_shadow_cents,
        total_cents: newBalances.promo_cents + newBalances.purchased_cents + newBalances.gift_card_shadow_cents
      }
    };

  } catch (error) {
    console.error('Wallet payment processing error:', error);
    throw error;
  }
}

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ 
        success: false, 
        error: { message: 'Method not allowed' } 
      })
    };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    
    // Validate request
    const errors = validatePaymentRequest(body);
    if (errors.length > 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: { 
            code: 'VALIDATION_ERROR',
            message: errors.join(', ') 
          }
        })
      };
    }

    const { patient_id, order_total_cents, external_ref } = body;
    
    // Extract staff user ID from authorization header if present
    let staffUserId = null;
    const authHeader = event.headers.authorization || event.headers.Authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      // In production, verify the token and extract user ID
      // For now, we'll pass it from the request body
      staffUserId = body.staff_user_id || 'pos_system';
    }

    console.log(`Processing POS wallet payment: Patient ${patient_id}, Amount $${(order_total_cents/100).toFixed(2)}, Ref: ${external_ref}`);

    // Process the payment
    const result = await processWalletPayment(patient_id, order_total_cents, external_ref, staffUserId);

    // Return response with all payment details
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          ...result,
          patient_id,
          order_total_cents,
          order_total_display: `$${(order_total_cents / 100).toFixed(2)}`,
          wallet_applied_display: `$${(result.wallet_applied_cents / 100).toFixed(2)}`,
          remaining_display: `$${(result.remaining_cents / 100).toFixed(2)}`
        }
      })
    };

  } catch (error) {
    console.error('POS wallet payment error:', error);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: {
          code: 'PAYMENT_ERROR',
          message: error.message || 'Failed to process wallet payment'
        }
      })
    };
  }
};
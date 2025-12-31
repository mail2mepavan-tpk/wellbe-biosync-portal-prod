// pos-wallet-pay-v2.js - Process POS wallet payment using card number + PIN
// Deducts from wallet following spend order: promo -> purchased -> gift_card

const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');
const { maskWalletNumber } = require('./utils/wallet-card-utils');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper to validate payment request
function validatePaymentRequest(body) {
  const errors = [];
  
  // Support both new (wallet_number + pin) and legacy (patient_id) formats
  if (!body.wallet_number && !body.patient_id) {
    errors.push('wallet_number and pin are required');
  }
  
  if (body.wallet_number && !body.pin) {
    errors.push('pin is required when using wallet_number');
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
async function processWalletPayment(patientId, walletId, orderTotalCents, externalRef, staffUserId, maskedWalletNumber, context) {
  try {
    // If we already have walletId from auth, use it directly
    let finalWalletId = walletId;
    
    if (!finalWalletId) {
      // Try to get wallet ID - first try RPC, then fallback to direct query
      const rpcResult = await supabase
        .rpc('get_wallet_summary', { 
          p_patient_id: patientId 
        });
      
      if (!rpcResult.error && rpcResult.data) {
        finalWalletId = rpcResult.data.wallet_id;
      } else {
        console.log('RPC get_wallet_summary not available, using direct query');
        
        // Fallback to direct query
        const { data: walletAccount, error: accountError } = await supabase
          .from('wallet_accounts')
          .select('id')
          .eq('patient_id', patientId)
          .eq('wallet_status', 'active')
          .single();
        
        if (accountError || !walletAccount) {
          throw new Error('Patient wallet not found');
        }
        
        finalWalletId = walletAccount.id;
      }
    }
    
    if (!finalWalletId) {
      throw new Error('Wallet ID not found');
    }

    // Get current balances
    const { data: currentBalance, error: balanceError } = await supabase
      .from('wallet_balances')
      .select('*')
      .eq('wallet_id', finalWalletId)
      .single();

    if (balanceError || !currentBalance) {
      throw new Error('Wallet balance not found');
    }

    // Calculate available total (including money credits)
    const totalAvailable = (currentBalance.promo_cents || 0) + 
                          (currentBalance.purchased_cents || 0) + 
                          (currentBalance.gift_card_shadow_cents || 0) +
                          (currentBalance.money_cents || 0);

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
    let moneySpent = 0;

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

    // 3. Then gift card shadow
    if (remainingToSpend > 0 && currentBalance.gift_card_shadow_cents > 0) {
      giftCardSpent = Math.min(remainingToSpend, currentBalance.gift_card_shadow_cents);
      remainingToSpend -= giftCardSpent;
    }
    
    // 4. Finally money credits (NEW)
    if (remainingToSpend > 0 && currentBalance.money_cents > 0) {
      moneySpent = Math.min(remainingToSpend, currentBalance.money_cents);
      remainingToSpend -= moneySpent;
    }

    // Calculate new balances
    const newBalances = {
      promo_cents: currentBalance.promo_cents - promoSpent,
      purchased_cents: currentBalance.purchased_cents - purchasedSpent,
      gift_card_shadow_cents: currentBalance.gift_card_shadow_cents - giftCardSpent,
      money_cents: currentBalance.money_cents - moneySpent
    };

    // Create spend transaction note
    const spendDetails = [];
    if (promoSpent > 0) spendDetails.push(`$${(promoSpent/100).toFixed(2)} promo`);
    if (purchasedSpent > 0) spendDetails.push(`$${(purchasedSpent/100).toFixed(2)} purchased`);
    if (giftCardSpent > 0) spendDetails.push(`$${(giftCardSpent/100).toFixed(2)} gift card`);
    if (moneySpent > 0) spendDetails.push(`$${(moneySpent/100).toFixed(2)} money credits`);
    
    const transactionNote = `${context === 'cafe_pos' ? 'Café' : context === 'services_pos' ? 'Services' : 'POS'} payment: ${spendDetails.join(' + ')} = $${(paymentAmount/100).toFixed(2)}`;

    // Start transaction
    const { data: transaction, error: txError } = await supabase
      .from('wallet_transactions')
      .insert({
        wallet_id: finalWalletId,
        type: 'spend',
        bucket: 'mixed', // Multiple buckets used
        amount_cents: -paymentAmount, // Negative for spend
        balance_promo_after: newBalances.promo_cents,
        balance_purchased_after: newBalances.purchased_cents,
        balance_gift_card_after: newBalances.gift_card_shadow_cents,
        note: `${transactionNote} | Spent: Promo $${(promoSpent/100).toFixed(2)}, Purchased $${(purchasedSpent/100).toFixed(2)}, Gift $${(giftCardSpent/100).toFixed(2)}, Money $${(moneySpent/100).toFixed(2)}`,
        external_ref: externalRef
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
        money_cents: newBalances.money_cents,
        updated_at: new Date().toISOString()
      })
      .eq('wallet_id', finalWalletId);

    if (updateError) {
      throw new Error(`Balance update failed: ${updateError.message}`);
    }

    // Update wallet last_used_at
    await supabase
      .from('wallet_accounts')
      .update({ last_used_at: new Date().toISOString() })
      .eq('id', finalWalletId);

    // Log activity
    await supabase
      .from('activity_logs')
      .insert({
        activity_type: 'pos_wallet_payment',
        activity_description: `POS wallet payment of $${(paymentAmount/100).toFixed(2)} for ${externalRef} | Card: ${maskedWalletNumber}`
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
        gift_card_spent: giftCardSpent,
        money_spent: moneySpent
      },
      new_balances: {
        promo_cents: newBalances.promo_cents,
        purchased_cents: newBalances.purchased_cents,
        gift_card_shadow_cents: newBalances.gift_card_shadow_cents,
        money_cents: newBalances.money_cents,
        total_cents: newBalances.promo_cents + newBalances.purchased_cents + newBalances.gift_card_shadow_cents + newBalances.money_cents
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

    const { wallet_number, pin, patient_id, order_total_cents, external_ref, context } = body;
    
    let walletPatientId = patient_id;
    let walletId = null;
    let maskedWalletNumber = null;

    // If wallet_number provided, authenticate first
    if (wallet_number && pin) {
      // Call wallet-auth to verify credentials
      const authResponse = await fetch(`${process.env.URL}/.netlify/functions/wallet-auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wallet_number, pin })
      });

      const authResult = await authResponse.json();

      if (!authResult.success) {
        return {
          statusCode: authResponse.status,
          headers,
          body: JSON.stringify({
            success: false,
            error: authResult.error || { 
              code: 'AUTH_FAILED',
              message: 'Wallet authentication failed'
            }
          })
        };
      }

      // Extract authenticated data (wallet-auth returns data directly, not nested)
      walletPatientId = authResult.patient_id;
      walletId = authResult.wallet_id;
      maskedWalletNumber = authResult.wallet_number;
    }
    
    // Extract staff user ID from authorization header if present
    let staffUserId = null;
    const authHeader = event.headers.authorization || event.headers.Authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      // In production, verify the token and extract user ID
      // For now, we'll pass it from the request body
      staffUserId = body.staff_user_id || 'pos_system';
    } else {
      staffUserId = body.staff_user_id || 'pos_system';
    }

    console.log(`Processing POS wallet payment: Patient ${walletPatientId}, Amount $${(order_total_cents/100).toFixed(2)}, Ref: ${external_ref}`);

    // Process the payment
    const result = await processWalletPayment(
      walletPatientId, 
      walletId, 
      order_total_cents, 
      external_ref, 
      staffUserId, 
      maskedWalletNumber,
      context
    );

    // Return response with all payment details
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          ...result,
          patient_id: walletPatientId,
          masked_wallet_number: maskedWalletNumber,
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
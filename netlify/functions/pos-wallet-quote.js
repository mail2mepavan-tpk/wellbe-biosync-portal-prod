// pos-wallet-quote.js - Get quote for POS wallet payment
// Shows how much wallet can cover and remaining balance

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper to validate request
function validateQuoteRequest(body) {
  const errors = [];
  
  if (!body.patient_id) {
    errors.push('patient_id is required');
  }
  
  if (body.order_total_cents === undefined || body.order_total_cents === null) {
    errors.push('order_total_cents is required');
  } else if (body.order_total_cents < 0) {
    errors.push('order_total_cents cannot be negative');
  }
  
  return errors;
}

// Calculate wallet spend breakdown following specified order
function calculateSpendBreakdown(balances, amountNeeded) {
  const result = {
    promo_spent: 0,
    purchased_spent: 0,
    gift_card_spent: 0,
    total_spent: 0
  };
  
  let remaining = amountNeeded;
  
  // 1. Spend promo credits first
  if (remaining > 0 && balances.promo_cents > 0) {
    const promoSpend = Math.min(remaining, balances.promo_cents);
    result.promo_spent = promoSpend;
    remaining -= promoSpend;
  }
  
  // 2. Then purchased credits
  if (remaining > 0 && balances.purchased_cents > 0) {
    const purchasedSpend = Math.min(remaining, balances.purchased_cents);
    result.purchased_spent = purchasedSpend;
    remaining -= purchasedSpend;
  }
  
  // 3. Finally gift card shadow
  if (remaining > 0 && balances.gift_card_shadow_cents > 0) {
    const giftCardSpend = Math.min(remaining, balances.gift_card_shadow_cents);
    result.gift_card_spent = giftCardSpend;
    remaining -= giftCardSpend;
  }
  
  result.total_spent = result.promo_spent + result.purchased_spent + result.gift_card_spent;
  
  // Add display values
  result.promo_spent_display = `$${(result.promo_spent / 100).toFixed(2)}`;
  result.purchased_spent_display = `$${(result.purchased_spent / 100).toFixed(2)}`;
  result.gift_card_spent_display = `$${(result.gift_card_spent / 100).toFixed(2)}`;
  result.total_spent_display = `$${(result.total_spent / 100).toFixed(2)}`;
  
  return result;
}

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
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
    const errors = validateQuoteRequest(body);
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

    const { patient_id, order_total_cents } = body;

    // Get patient wallet summary
    const { data: walletSummary, error: walletError } = await supabase
      .rpc('get_wallet_summary', { 
        p_patient_id: patient_id 
      });

    if (walletError || !walletSummary) {
      // No wallet found - return zero balances
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          data: {
            patient_id,
            order_total_cents,
            order_total_display: `$${(order_total_cents / 100).toFixed(2)}`,
            current_balances: {
              promo_cents: 0,
              purchased_cents: 0,
              gift_card_shadow_cents: 0,
              total_cents: 0,
              promo_display: '$0.00',
              purchased_display: '$0.00',
              gift_card_display: '$0.00',
              total_display: '$0.00'
            },
            wallet_can_cover_cents: 0,
            wallet_can_cover_display: '$0.00',
            remaining_cents: order_total_cents,
            remaining_display: `$${(order_total_cents / 100).toFixed(2)}`,
            payment_status: 'NO_WALLET',
            spend_breakdown: {
              promo_spent: 0,
              purchased_spent: 0,
              gift_card_spent: 0,
              total_spent: 0,
              promo_spent_display: '$0.00',
              purchased_spent_display: '$0.00',
              gift_card_spent_display: '$0.00',
              total_spent_display: '$0.00'
            }
          }
        })
      };
    }

    // Extract balances
    const balances = {
      promo_cents: walletSummary.promo_cents || 0,
      purchased_cents: walletSummary.purchased_cents || 0,
      gift_card_shadow_cents: walletSummary.gift_card_shadow_cents || 0,
      total_cents: walletSummary.wallet_total_cents || 0
    };

    // Calculate how much wallet can cover
    const walletCanCover = Math.min(balances.total_cents, order_total_cents);
    const remaining = order_total_cents - walletCanCover;
    
    // Determine payment status
    let paymentStatus = 'NO_COVERAGE';
    if (walletCanCover >= order_total_cents) {
      paymentStatus = 'FULLY_PAID';
    } else if (walletCanCover > 0) {
      paymentStatus = 'PARTIALLY_PAID';
    }

    // Calculate spend breakdown
    const spendBreakdown = calculateSpendBreakdown(balances, walletCanCover);

    // Return quote
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          patient_id,
          patient_name: `${walletSummary.first_name || ''} ${walletSummary.last_name || ''}`.trim(),
          order_total_cents,
          order_total_display: `$${(order_total_cents / 100).toFixed(2)}`,
          current_balances: {
            promo_cents: balances.promo_cents,
            purchased_cents: balances.purchased_cents,
            gift_card_shadow_cents: balances.gift_card_shadow_cents,
            total_cents: balances.total_cents,
            promo_display: `$${(balances.promo_cents / 100).toFixed(2)}`,
            purchased_display: `$${(balances.purchased_cents / 100).toFixed(2)}`,
            gift_card_display: `$${(balances.gift_card_shadow_cents / 100).toFixed(2)}`,
            total_display: walletSummary.wallet_total_display || `$${(balances.total_cents / 100).toFixed(2)}`
          },
          wallet_can_cover_cents: walletCanCover,
          wallet_can_cover_display: `$${(walletCanCover / 100).toFixed(2)}`,
          remaining_cents: remaining,
          remaining_display: `$${(remaining / 100).toFixed(2)}`,
          payment_status: paymentStatus,
          spend_breakdown: spendBreakdown
        }
      })
    };

  } catch (error) {
    console.error('POS wallet quote error:', error);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: {
          code: 'QUOTE_ERROR',
          message: error.message || 'Failed to generate wallet quote'
        }
      })
    };
  }
};
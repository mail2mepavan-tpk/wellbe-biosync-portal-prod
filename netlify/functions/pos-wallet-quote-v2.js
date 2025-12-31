// pos-wallet-quote-v2.js - Get quote for POS wallet payment using card number + PIN
// Shows how much wallet can cover and remaining balance

const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper to validate request
function validateQuoteRequest(body) {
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
  
  return errors;
}

// Calculate wallet spend breakdown following specified order
function calculateSpendBreakdown(balances, amountNeeded) {
  const result = {
    promo_spent: 0,
    purchased_spent: 0,
    gift_card_spent: 0,
    money_spent: 0,  // NEW: Money credits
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
  
  // 3. Then gift card shadow
  if (remaining > 0 && balances.gift_card_shadow_cents > 0) {
    const giftCardSpend = Math.min(remaining, balances.gift_card_shadow_cents);
    result.gift_card_spent = giftCardSpend;
    remaining -= giftCardSpend;
  }
  
  // 4. Finally money credits (NEW)
  if (remaining > 0 && balances.money_cents > 0) {
    const moneySpend = Math.min(remaining, balances.money_cents);
    result.money_spent = moneySpend;
    remaining -= moneySpend;
  }
  
  result.total_spent = result.promo_spent + result.purchased_spent + result.gift_card_spent + result.money_spent;
  
  // Add display values
  result.promo_spent_display = `$${(result.promo_spent / 100).toFixed(2)}`;
  result.purchased_spent_display = `$${(result.purchased_spent / 100).toFixed(2)}`;
  result.gift_card_spent_display = `$${(result.gift_card_spent / 100).toFixed(2)}`;
  result.money_spent_display = `$${(result.money_spent / 100).toFixed(2)}`;  // NEW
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

    const { wallet_number, pin, patient_id, order_total_cents, context } = body;
    
    let walletPatientId = patient_id;
    let walletId = null;
    let patientName = '';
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
      patientName = authResult.patient_name || '';
      maskedWalletNumber = authResult.wallet_number;
    }

    // Get patient wallet summary - try RPC first, then fallback to direct query
    let walletSummary = null;
    let walletError = null;
    
    // Try patient_wallet_summary view first (this is what Master Patient Database uses)
    const { data: summaryData, error: summaryError } = await supabase
      .from('patient_wallet_summary')
      .select('*')
      .eq('patient_uuid', walletPatientId)
      .single();
    
    if (!summaryError && summaryData) {
      console.log('Found wallet data in patient_wallet_summary:', summaryData);
      
      // Use the cent values directly from patient_wallet_summary
      walletSummary = {
        wallet_id: summaryData.wallet_id || null,
        patient_id: walletPatientId,
        first_name: summaryData.first_name || '',
        last_name: summaryData.last_name || '',
        promo_cents: summaryData.promo_cents || 0,
        purchased_cents: summaryData.purchased_cents || 0,
        gift_card_shadow_cents: summaryData.gift_card_cents || 0,
        money_cents: 0 // Not in this view yet
      };
      
      console.log('Converted wallet summary:', walletSummary);
    } else {
      console.log('patient_wallet_summary not available, trying RPC');
      
      // First try RPC function
      const rpcResult = await supabase
        .rpc('get_wallet_summary', { 
          p_patient_id: walletPatientId 
        });
      
      if (rpcResult.error) {
        console.log('RPC get_wallet_summary not available, using direct query');
      
      // Fallback to direct query
      // Get wallet account
      const { data: walletAccount, error: accountError } = await supabase
        .from('wallet_accounts')
        .select('id, wallet_id')
        .eq('patient_id', walletPatientId)
        .eq('wallet_status', 'active')
        .single();
      
      if (!accountError && walletAccount) {
        // Get wallet balance
        const { data: balance, error: balanceError } = await supabase
          .from('wallet_balances')
          .select('*')
          .eq('wallet_id', walletAccount.id)
          .single();
        
        if (!balanceError && balance) {
          // Get patient info
          const { data: patient } = await supabase
            .from('master_patients')
            .select('first_name, last_name')
            .eq('id', walletPatientId)
            .single();
          
          // Check if balance might be stored in dollars instead of cents
          const promoCents = balance.promo_cents || (balance.promo * 100) || 0;
          const purchasedCents = balance.purchased_cents || (balance.purchased * 100) || 0;
          const giftCardCents = balance.gift_card_shadow_cents || (balance.gift_card_shadow * 100) || 0;
          const moneyCents = balance.money_cents || (balance.money * 100) || 0;
          
          console.log('Direct balance query:', {
            raw: balance,
            promo_cents: promoCents,
            purchased_cents: purchasedCents,
            gift_card_shadow_cents: giftCardCents,
            money_cents: moneyCents
          });
          
          walletSummary = {
            wallet_id: walletAccount.id,
            patient_id: walletPatientId,
            first_name: patient?.first_name || '',
            last_name: patient?.last_name || '',
            promo_cents: promoCents,
            purchased_cents: purchasedCents,
            gift_card_shadow_cents: giftCardCents,
            money_cents: moneyCents
          };
        } else {
          walletError = balanceError || new Error('No wallet balance found');
        }
      } else {
        walletError = accountError || new Error('No wallet account found');
      }
    } else {
      walletSummary = rpcResult.data;
      walletError = rpcResult.error;
    }
    }

    if (walletError || !walletSummary) {
      // No wallet found - return zero balances
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          data: {
            patient_id: walletPatientId,
            patient_name: patientName,
            masked_wallet_number: maskedWalletNumber,
            order_total_cents,
            order_total_display: `$${(order_total_cents / 100).toFixed(2)}`,
            current_balances: {
              promo_cents: 0,
              purchased_cents: 0,
              gift_card_shadow_cents: 0,
              money_cents: 0,
              total_cents: 0,
              promo_display: '$0.00',
              purchased_display: '$0.00',
              gift_card_display: '$0.00',
              money_display: '$0.00',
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
              money_spent: 0,
              total_spent: 0,
              promo_spent_display: '$0.00',
              purchased_spent_display: '$0.00',
              gift_card_spent_display: '$0.00',
              money_spent_display: '$0.00',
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
      money_cents: walletSummary.money_cents || 0
    };
    
    // Calculate total available (including money credits)
    const totalAvailable = balances.promo_cents + balances.purchased_cents + 
                          balances.gift_card_shadow_cents + balances.money_cents;
    balances.total_cents = totalAvailable;

    // Calculate how much wallet can cover
    const walletCanCover = Math.min(totalAvailable, order_total_cents);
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
          patient_id: walletPatientId,
          patient_name: patientName || `${walletSummary.first_name || ''} ${walletSummary.last_name || ''}`.trim(),
          masked_wallet_number: maskedWalletNumber,
          order_total_cents,
          order_total_display: `$${(order_total_cents / 100).toFixed(2)}`,
          current_balances: {
            promo_cents: balances.promo_cents,
            purchased_cents: balances.purchased_cents,
            gift_card_shadow_cents: balances.gift_card_shadow_cents,
            money_cents: balances.money_cents,
            total_cents: balances.total_cents,
            promo_display: `$${(balances.promo_cents / 100).toFixed(2)}`,
            purchased_display: `$${(balances.purchased_cents / 100).toFixed(2)}`,
            gift_card_display: `$${(balances.gift_card_shadow_cents / 100).toFixed(2)}`,
            money_display: `$${(balances.money_cents / 100).toFixed(2)}`,
            total_display: `$${(balances.total_cents / 100).toFixed(2)}`
          },
          wallet_can_cover_cents: walletCanCover,
          wallet_can_cover_display: `$${(walletCanCover / 100).toFixed(2)}`,
          remaining_cents: remaining,
          remaining_display: `$${(remaining / 100).toFixed(2)}`,
          payment_status: paymentStatus,
          spend_breakdown: spendBreakdown,
          context: context || 'pos'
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
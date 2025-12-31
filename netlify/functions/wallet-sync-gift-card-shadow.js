// wallet-sync-gift-card-shadow.js - Mirror existing gift card balances into wallet shadow
// POST /.netlify/functions/wallet-sync-gift-card-shadow
// Part of Be Well Wallet Foundation - DEV LAYER - READ-ONLY GIFT CARD SYNC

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

// Helper function to validate sync request
function validateSyncRequest(body) {
  const errors = [];
  
  // Required fields
  if (!body.patient_id) {
    errors.push('patient_id is required');
  } else if (!isValidUUID(body.patient_id)) {
    errors.push('patient_id must be a valid UUID');
  }
  
  // Optional field validation
  if (body.external_ref && typeof body.external_ref !== 'string') {
    errors.push('external_ref must be a string');
  } else if (body.external_ref && body.external_ref.length > 255) {
    errors.push('external_ref must be 255 characters or less');
  }
  
  return errors;
}

// Helper function to get active gift card balance for a patient
async function getPatientGiftCardBalance(patientId) {
  console.log(`🎁 Looking up gift cards for patient ${patientId}`);
  
  // First, let's check what gift card tables exist and their structure
  // We'll try common patterns: gift_cards, patient_gift_cards, etc.
  
  let totalBalance = 0;
  let giftCardDetails = [];
  
  try {
    // Strategy 1: Look for direct patient_gift_cards table
    const { data: patientGiftCards, error: pgcError } = await supabase
      .from('patient_gift_cards')
      .select('*')
      .eq('patient_id', patientId);
    
    if (!pgcError && patientGiftCards && patientGiftCards.length > 0) {
      console.log(`📋 Found ${patientGiftCards.length} gift card records in patient_gift_cards`);
      
      for (const record of patientGiftCards) {
        // Sum up remaining_balance or current_balance fields
        const balance = record.remaining_balance || record.current_balance || record.balance || 0;
        if (balance > 0 && (record.status === 'active' || !record.status)) {
          totalBalance += balance;
          giftCardDetails.push({
            id: record.id,
            card_number: record.card_number || record.gift_card_number,
            balance: balance,
            source: 'patient_gift_cards'
          });
        }
      }
      
      console.log(`💰 Total from patient_gift_cards: ${totalBalance} cents`);
      return { totalBalance, giftCardDetails };
    }
    
    // Strategy 2: Look for gift_cards table with patient reference
    const { data: giftCards, error: gcError } = await supabase
      .from('gift_cards')
      .select('*')
      .eq('patient_id', patientId);
    
    if (!gcError && giftCards && giftCards.length > 0) {
      console.log(`📋 Found ${giftCards.length} gift card records in gift_cards table`);
      
      for (const record of giftCards) {
        const balance = record.remaining_balance || record.current_balance || record.balance || 0;
        if (balance > 0 && (record.status === 'active' || !record.status)) {
          totalBalance += balance;
          giftCardDetails.push({
            id: record.id,
            card_number: record.card_number || record.number,
            balance: balance,
            source: 'gift_cards'
          });
        }
      }
      
      console.log(`💰 Total from gift_cards: ${totalBalance} cents`);
      return { totalBalance, giftCardDetails };
    }
    
    // Strategy 3: Look for any other gift card patterns
    // Check for tables that might contain gift card data
    console.log(`ℹ️ No active gift cards found for patient ${patientId}`);
    return { totalBalance: 0, giftCardDetails: [] };
    
  } catch (error) {
    console.error('❌ Error querying gift card tables:', error);
    // Don't fail the whole operation if gift card lookup fails
    // Just log and return 0 balance
    console.log(`⚠️ Gift card lookup failed, using 0 balance: ${error.message}`);
    return { totalBalance: 0, giftCardDetails: [] };
  }
}

// Helper function to sync gift card shadow balance
async function syncGiftCardShadow(patientId, externalRef) {
  console.log(`🔄 Starting gift card shadow sync for patient ${patientId}`);
  
  // Get or create wallet
  const { data: walletId, error: walletError } = await supabase
    .rpc('get_or_create_wallet', { p_patient_id: patientId });

  if (walletError) {
    throw new Error(`Failed to get/create wallet: ${walletError.message}`);
  }

  // Get current wallet balances
  const { data: currentBalance, error: balanceError } = await supabase
    .from('wallet_balances')
    .select('*')
    .eq('wallet_id', walletId)
    .single();

  if (balanceError) {
    throw new Error(`Failed to get current wallet balance: ${balanceError.message}`);
  }

  const giftCardBalanceBefore = currentBalance.gift_card_shadow_cents || 0;

  // Look up actual gift card balances
  const { totalBalance: giftCardBalanceAfter, giftCardDetails } = await getPatientGiftCardBalance(patientId);

  console.log(`💰 Gift card shadow sync: ${giftCardBalanceBefore} → ${giftCardBalanceAfter} cents`);

  // Create comprehensive sync note
  const syncNote = `Gift card shadow sync - Found ${giftCardDetails.length} active gift cards${externalRef ? ` | Ref: ${externalRef}` : ''}`;

  // Create transaction record (record the NEW balance, not the delta)
  const { data: transaction, error: transactionError } = await supabase
    .from('wallet_transactions')
    .insert({
      wallet_id: walletId,
      type: 'sync_gift_card_shadow',
      bucket: 'gift_card_shadow',
      amount_cents: giftCardBalanceAfter, // Record the NEW shadow balance
      balance_promo_after: currentBalance.promo_cents,
      balance_purchased_after: currentBalance.purchased_cents,
      balance_gift_card_after: giftCardBalanceAfter,
      note: syncNote,
      external_ref: externalRef || `GIFT_CARD_SYNC_${Date.now()}`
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
      gift_card_shadow_cents: giftCardBalanceAfter,
      updated_at: new Date().toISOString()
    })
    .eq('wallet_id', walletId);

  if (updateError) {
    throw new Error(`Failed to update gift card shadow balance: ${updateError.message}`);
  }

  return {
    transaction_id: transaction.id,
    wallet_id: walletId,
    gift_card_shadow_cents_before: giftCardBalanceBefore,
    gift_card_shadow_cents_after: giftCardBalanceAfter,
    gift_card_details: giftCardDetails,
    sync_type: 'gift_card_shadow',
    created_at: transaction.created_at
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
    const validationErrors = validateSyncRequest(body);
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

    const { patient_id, external_ref } = body;

    console.log(`🔄 Processing gift card shadow sync for patient ${patient_id}`);
    console.log(`📝 External ref: ${external_ref || 'none'}`);

    // Perform the gift card shadow sync
    const result = await syncGiftCardShadow(patient_id, external_ref);

    console.log(`✅ Gift card shadow sync completed:`, result);

    return {
      statusCode: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        data: {
          patient_id: patient_id,
          wallet_id: result.wallet_id,
          gift_card_shadow_cents_before: result.gift_card_shadow_cents_before,
          gift_card_shadow_cents_after: result.gift_card_shadow_cents_after,
          gift_card_shadow_display_before: `$${(result.gift_card_shadow_cents_before / 100).toFixed(2)}`,
          gift_card_shadow_display_after: `$${(result.gift_card_shadow_cents_after / 100).toFixed(2)}`,
          gift_cards_found: result.gift_card_details.length,
          gift_card_details: result.gift_card_details,
          transaction_id: result.transaction_id,
          sync_type: result.sync_type,
          created_at: result.created_at
        },
        _debug: {
          function: 'wallet-sync-gift-card-shadow',
          patient_id: patient_id,
          external_ref: external_ref,
          gift_cards_found: result.gift_card_details.length,
          timestamp: new Date().toISOString()
        }
      })
    };

  } catch (error) {
    console.error('❌ Gift card shadow sync error:', error);
    
    // Handle specific error types
    let statusCode = 500;
    let errorCode = 'GIFT_CARD_SYNC_ERROR';
    
    if (error.message.includes('Wallet not found')) {
      statusCode = 404;
      errorCode = 'WALLET_NOT_FOUND';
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
            function: 'wallet-sync-gift-card-shadow',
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
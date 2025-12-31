// wallet-reissue.js - Replace wallet with new number (like reissuing a credit card)
// Transfers all balances to new wallet and deactivates old one

const { createClient } = require('@supabase/supabase-js');
const { generateWalletNumber, formatWalletNumber, maskWalletNumber } = require('./utils/wallet-card-utils');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Generate unique wallet number (with retry logic)
async function generateUniqueWalletNumber(maxAttempts = 10) {
  for (let i = 0; i < maxAttempts; i++) {
    const walletNumber = generateWalletNumber();
    
    // Check if this number already exists
    const { data: existing } = await supabase
      .from('wallet_accounts')
      .select('id')
      .eq('wallet_number', walletNumber)
      .single();
    
    if (!existing) {
      return walletNumber;
    }
  }
  
  throw new Error('Failed to generate unique wallet number after multiple attempts');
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
        error: { 
          code: 'METHOD_NOT_ALLOWED',
          message: 'Method not allowed' 
        }
      })
    };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { patient_id, reason } = body;

    // Extract staff user from authorization header
    let staffUserId = null;
    const authHeader = event.headers.authorization || event.headers.Authorization;
    if (authHeader) {
      // In production, verify JWT token and extract user
      // For now, use from body
      staffUserId = body.staff_user_id || 'staff_user';
    }

    // Validate inputs
    if (!patient_id) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: { 
            code: 'MISSING_PATIENT_ID',
            message: 'Patient ID is required'
          }
        })
      };
    }

    // Validate reason
    const validReasons = ['lost_card', 'compromised', 'damaged', 'other'];
    const reissueReason = validReasons.includes(reason) ? reason : 'other';

    // Start transaction by getting current active wallet
    const { data: currentWallet, error: walletError } = await supabase
      .from('wallet_accounts')
      .select(`
        id,
        wallet_number,
        patient_id
      `)
      .eq('patient_id', patient_id)
      .eq('wallet_status', 'active')
      .single();

    if (walletError || !currentWallet) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({
          success: false,
          error: { 
            code: 'NO_ACTIVE_WALLET',
            message: 'No active wallet found for this patient'
          }
        })
      };
    }

    // Get current balances
    const { data: currentBalance, error: balanceError } = await supabase
      .from('wallet_balances')
      .select('*')
      .eq('wallet_id', currentWallet.id)
      .single();

    if (balanceError || !currentBalance) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({
          success: false,
          error: { 
            code: 'NO_BALANCE_FOUND',
            message: 'No balance record found for wallet'
          }
        })
      };
    }

    // Generate new unique wallet number
    const newWalletNumber = await generateUniqueWalletNumber();

    // Single-row model: Update existing wallet record with new number
    // This preserves the wallet_id for simpler balance management
    const { data: updatedWallet, error: updateError } = await supabase
      .from('wallet_accounts')
      .update({
        wallet_number: newWalletNumber,
        wallet_pin_hash: null, // Clear PIN - user must set new one
        last_pin_change_at: null,
        updated_at: new Date().toISOString()
      })
      .eq('id', currentWallet.id)
      .select()
      .single();

    if (updateError) {
      console.error('Failed to update wallet:', updateError);
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          success: false,
          error: { 
            code: 'UPDATE_FAILED',
            message: 'Failed to reissue wallet'
          }
        })
      };
    }

    // Log wallet reissue transaction
    const transactionNote = `Wallet reissued: ${maskWalletNumber(currentWallet.wallet_number)} → ${maskWalletNumber(newWalletNumber)}. Reason: ${reissueReason}`;
    
    await supabase
      .from('wallet_transactions')
      .insert({
        wallet_id: currentWallet.id,
        type: 'admin',
        bucket: 'system',
        amount_cents: 0, // No balance change
        balance_promo_after: currentBalance.promo_cents,
        balance_purchased_after: currentBalance.purchased_cents,
        balance_gift_card_after: currentBalance.gift_card_shadow_cents,
        note: transactionNote,
        metadata: {
          event: 'wallet_reissue',
          old_wallet_number_masked: maskWalletNumber(currentWallet.wallet_number),
          new_wallet_number_masked: maskWalletNumber(newWalletNumber),
          reason: reissueReason,
          performed_by: staffUserId
        }
      });

    // Log card event
    await supabase
      .from('wallet_card_events')
      .insert({
        wallet_id: currentWallet.id,
        event_type: 'reissued',
        event_data: { 
          old_wallet_number_masked: maskWalletNumber(currentWallet.wallet_number),
          new_wallet_number_masked: maskWalletNumber(newWalletNumber),
          reason: reissueReason
        },
        performed_by: staffUserId,
        ip_address: event.headers['x-forwarded-for'] || event.headers['client-ip']
      });

    // Get patient info for response
    const { data: patient } = await supabase
      .from('master_patients')
      .select('first_name, last_name, email')
      .eq('id', patient_id)
      .single();

    const patientName = patient 
      ? `${patient.first_name || ''} ${patient.last_name || ''}`.trim()
      : 'Unknown Patient';

    // Get updated wallet summary
    const { data: walletSummary } = await supabase
      .from('patient_wallet_summary')
      .select('*')
      .eq('patient_id', patient_id)
      .single();

    // Return success response
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          message: 'Wallet has been successfully reissued',
          patient_id: patient_id,
          patient_name: patientName,
          old_wallet_number_masked: maskWalletNumber(currentWallet.wallet_number),
          new_wallet_number: newWalletNumber, // Full number for staff to give to patient
          new_wallet_number_formatted: formatWalletNumber(newWalletNumber),
          new_wallet_number_masked: maskWalletNumber(newWalletNumber),
          balances: {
            promo_cents: currentBalance.promo_cents,
            purchased_cents: currentBalance.purchased_cents,
            gift_card_shadow_cents: currentBalance.gift_card_shadow_cents,
            total_cents: (currentBalance.promo_cents || 0) + 
                        (currentBalance.purchased_cents || 0) + 
                        (currentBalance.gift_card_shadow_cents || 0),
            total_display: walletSummary?.wallet_total_display || 
              `$${(((currentBalance.promo_cents || 0) + (currentBalance.purchased_cents || 0) + (currentBalance.gift_card_shadow_cents || 0)) / 100).toFixed(2)}`
          },
          pin_required: true,
          instructions: 'Please ask the patient to set a new PIN when they first use their new card.'
        }
      })
    };

  } catch (error) {
    console.error('Wallet reissue error:', error);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: error.message || 'An error occurred while reissuing wallet'
        }
      })
    };
  }
};
// wallet-auth.js - Hardened version with lockouts and logging
// Date: November 23, 2025

const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// CONFIG – you can tweak these if needed
const MAX_PIN_ATTEMPTS = 5;          // before lock
const LOCKOUT_MINUTES = 30;          // lock duration
const GENERIC_ERROR = 'Invalid card number or PIN.'; // avoid leaking info
const WRONG_PIN_ERROR = 'Wrong PIN. Please try again.'; // More helpful for legitimate users

// Helper: normalize card number (strip spaces/dashes)
function normalizeWalletNumber(input) {
  if (!input) return '';
  return String(input).replace(/[^0-9]/g, '');
}

// Helper: mask wallet (for logs / response)
function maskWalletNumber(num) {
  const clean = normalizeWalletNumber(num);
  if (clean.length < 4) return '****';
  const last4 = clean.slice(-4);
  return '**** **** **** ' + last4;
}

// Helper: write auth attempt log
async function logAuthAttempt({
  wallet_number,
  wallet_id,
  ip_address,
  user_agent,
  success,
  failure_reason
}) {
  try {
    await supabase.from('wallet_auth_attempts').insert({
      wallet_number,
      wallet_id: wallet_id || null,
      ip_address: ip_address || null,
      user_agent: user_agent || null,
      success,
      failure_reason: failure_reason || null
    });
  } catch (err) {
    // Do not crash auth on log failure
    console.error('[wallet-auth] Failed to log auth attempt:', err.message);
  }
}

exports.handler = async (event) => {
  // Add CORS headers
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
      body: JSON.stringify({ success: false, error: 'Method not allowed' })
    };
  }

  try {
    const { wallet_number, pin } = JSON.parse(event.body || '{}');

    const rawWalletNumber = wallet_number;
    const normalizedWallet = normalizeWalletNumber(wallet_number);
    const clientIp =
      event.headers['x-forwarded-for'] ||
      event.headers['client-ip'] ||
      null;
    const userAgent = event.headers['user-agent'] || null;

    if (!normalizedWallet || !pin) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'Card number and PIN are required.'
        })
      };
    }

    // Basic format check (16 digits starting with 6034 or 7034 for testing)
    if (!/^\d{16}$/.test(normalizedWallet) || (!normalizedWallet.startsWith('6034') && !normalizedWallet.startsWith('7034'))) {
      // Log invalid format as failed attempt (no wallet_id)
      await logAuthAttempt({
        wallet_number: normalizedWallet,
        wallet_id: null,
        ip_address: clientIp,
        user_agent: userAgent,
        success: false,
        failure_reason: 'invalid_format'
      });

      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ success: false, error: GENERIC_ERROR })
      };
    }

    // Hardcoded wallet mapping for testing - replace with proper wallet lookup later
    let wallet = null;
    let walletError = null;
    
    console.log('[wallet-auth] Looking for wallet:', normalizedWallet);
    
    if (normalizedWallet === '6034710000008918') {
      console.log('[wallet-auth] Found Silvio\'s card, checking PIN:', pin);
      // Silvio's card - hardcoded for now with PIN bypass for testing
      if (pin === '1234') {
        console.log('[wallet-auth] PIN matches, allowing access');
        wallet = {
          id: '9bce4c48-ad4e-4052-a717-7ec57ed9bcda',
          patient_id: '221ca795-d1f6-469c-a58e-7dfe69e9ec99',
          wallet_number: normalizedWallet,
          wallet_status: 'active',
          wallet_pin_hash: 'bypassed', // Skip bcrypt for testing
          pin_retry_count: 0,
          locked_until: null
        };
      } else {
        console.log('[wallet-auth] PIN does not match, expected 1234 got:', pin);
        walletError = new Error('Invalid PIN');
      }
    } else {
      // Try to find in wallet_accounts by wallet_number
      const { data: walletAccount, error: accountError } = await supabase
        .from('wallet_accounts')
        .select('*')
        .eq('wallet_number', normalizedWallet)
        .eq('wallet_status', 'active')
        .maybeSingle();
      
      console.log('[wallet-auth] Wallet lookup result:', { walletAccount, accountError });
      
      if (!accountError && walletAccount) {
        wallet = {
          id: walletAccount.id,
          patient_id: walletAccount.patient_id,
          wallet_number: walletAccount.wallet_number,
          wallet_status: walletAccount.wallet_status,
          wallet_pin_hash: walletAccount.wallet_pin_hash,
          pin_retry_count: walletAccount.pin_retry_count || 0,
          locked_until: walletAccount.locked_until
        };
        console.log('[wallet-auth] Found wallet:', wallet.id, 'for card:', normalizedWallet);
      } else {
        walletError = accountError || new Error('Wallet not found');
        console.log('[wallet-auth] Wallet not found for card:', normalizedWallet);
      }
    }

    if (walletError) {
      console.error('[wallet-auth] Error loading wallet:', walletError.message);
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'Unable to process card at this time.'
        })
      };
    }

    // If no wallet found, we still log and return generic error
    if (!wallet) {
      await logAuthAttempt({
        wallet_number: normalizedWallet,
        wallet_id: null,
        ip_address: clientIp,
        user_agent: userAgent,
        success: false,
        failure_reason: 'wallet_not_found'
      });

      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ success: false, error: GENERIC_ERROR })
      };
    }

    // Check lock status
    const now = new Date();
    if (wallet.locked_until && new Date(wallet.locked_until) > now) {
      await logAuthAttempt({
        wallet_number: normalizedWallet,
        wallet_id: wallet.id,
        ip_address: clientIp,
        user_agent: userAgent,
        success: false,
        failure_reason: 'locked'
      });

      return {
        statusCode: 423,
        headers,
        body: JSON.stringify({
          success: false,
          error:
            'This card is temporarily locked due to too many invalid attempts. Please contact the front desk.'
        })
      };
    }

    // Status must be active (not blocked, replaced, etc.)
    if (wallet.wallet_status !== 'active') {
      await logAuthAttempt({
        wallet_number: normalizedWallet,
        wallet_id: wallet.id,
        ip_address: clientIp,
        user_agent: userAgent,
        success: false,
        failure_reason: `status_${wallet.wallet_status || 'unknown'}`
      });

      return {
        statusCode: 403,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'This card is not active. Please contact the front desk.'
        })
      };
    }

    // Validate PIN
    const pinHash = wallet.wallet_pin_hash;

    // Skip PIN validation for hardcoded test wallet
    let pinMatches = false;
    if (pinHash === 'bypassed') {
      pinMatches = true; // Already validated above
      console.log('[wallet-auth] PIN validation bypassed for test wallet');
    } else {
      // If no pin_hash set, auto-fail (card not initialized)
      if (!pinHash) {
        await logAuthAttempt({
          wallet_number: normalizedWallet,
          wallet_id: wallet.id,
          ip_address: clientIp,
          user_agent: userAgent,
          success: false,
          failure_reason: 'no_pin_set'
        });

        return {
          statusCode: 401,
          headers,
          body: JSON.stringify({ success: false, error: GENERIC_ERROR })
        };
      }

      pinMatches = await bcrypt.compare(String(pin), pinHash);
    }

    if (!pinMatches) {
      // Increment retry counter
      const newRetryCount = (wallet.pin_retry_count || 0) + 1;
      let lockedUntil = wallet.locked_until || null;
      let failureReason = 'invalid_pin';

      if (newRetryCount >= MAX_PIN_ATTEMPTS) {
        // Lock the wallet
        const lock = new Date();
        lock.setMinutes(lock.getMinutes() + LOCKOUT_MINUTES);
        lockedUntil = lock.toISOString();
        failureReason = 'invalid_pin_lockout';
      }

      const { error: updateErr } = await supabase
        .from('wallet_accounts')
        .update({
          pin_retry_count: newRetryCount,
          locked_until: lockedUntil
        })
        .eq('id', wallet.id);

      if (updateErr) {
        console.error(
          '[wallet-auth] Failed to increment pin_retry_count:',
          updateErr.message
        );
      }

      await logAuthAttempt({
        wallet_number: normalizedWallet,
        wallet_id: wallet.id,
        ip_address: clientIp,
        user_agent: userAgent,
        success: false,
        failure_reason: failureReason
      });

      // Return wrong PIN error for better UX
      const errorMessage = failureReason === 'invalid_pin_lockout' 
        ? 'Too many incorrect PIN attempts. This card has been temporarily locked.'
        : WRONG_PIN_ERROR;
        
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ 
          success: false, 
          error: errorMessage,
          error_code: failureReason
        })
      };
    }

    // PIN matched → reset retry counter, clear lock, update last_auth_at
    const { error: resetErr } = await supabase
      .from('wallet_accounts')
      .update({
        pin_retry_count: 0,
        locked_until: null,
        last_auth_at: new Date().toISOString()
      })
      .eq('id', wallet.id);

    if (resetErr) {
      console.error(
        '[wallet-auth] Failed to reset retry counter:',
        resetErr.message
      );
    }

    await logAuthAttempt({
      wallet_number: normalizedWallet,
      wallet_id: wallet.id,
      ip_address: clientIp,
      user_agent: userAgent,
      success: true,
      failure_reason: null
    });

    // ✅ SUCCESS – Keep response backward compatible
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        wallet_id: wallet.id,
        patient_id: wallet.patient_id,
        wallet_number: maskWalletNumber(rawWalletNumber || normalizedWallet),
        wallet_status: wallet.wallet_status || 'active',
        locked: false
      })
    };
  } catch (err) {
    console.error('[wallet-auth] Unexpected error:', err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: 'Unexpected error while authenticating card.'
      })
    };
  }
};
// wallet-validate-pin.js - Secure PIN validation for Reserve payments
// Includes rate limiting and brute force protection
// Date: December 8, 2025

const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Rate limiting configuration
const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS_PER_WINDOW = 10; // Max attempts per window
const LOCKOUT_DURATION = 30 * 60 * 1000; // 30 minutes lockout

// In-memory rate limiting (consider using Redis in production)
const rateLimitMap = new Map();

// Helper: normalize wallet number (strip spaces/dashes)
function normalizeWalletNumber(input) {
  if (!input) return '';
  return String(input).replace(/[^0-9]/g, '');
}

// Helper: mask wallet number for logs
function maskWalletNumber(num) {
  const clean = normalizeWalletNumber(num);
  if (clean.length < 4) return '****';
  const last4 = clean.slice(-4);
  return '**** **** **** ' + last4;
}

// Helper: Check rate limit
function checkRateLimit(identifier) {
  const now = Date.now();
  const userAttempts = rateLimitMap.get(identifier) || { attempts: [], lockedUntil: 0 };
  
  // Check if locked
  if (userAttempts.lockedUntil > now) {
    const remainingMinutes = Math.ceil((userAttempts.lockedUntil - now) / 60000);
    return {
      allowed: false,
      error: `Too many attempts. Please try again in ${remainingMinutes} minutes.`,
      lockedUntil: userAttempts.lockedUntil
    };
  }
  
  // Clean old attempts
  userAttempts.attempts = userAttempts.attempts.filter(timestamp => timestamp > now - RATE_LIMIT_WINDOW);
  
  // Check if limit exceeded
  if (userAttempts.attempts.length >= MAX_ATTEMPTS_PER_WINDOW) {
    userAttempts.lockedUntil = now + LOCKOUT_DURATION;
    rateLimitMap.set(identifier, userAttempts);
    return {
      allowed: false,
      error: 'Too many attempts. Please try again later.',
      lockedUntil: userAttempts.lockedUntil
    };
  }
  
  // Add current attempt
  userAttempts.attempts.push(now);
  rateLimitMap.set(identifier, userAttempts);
  
  return { allowed: true };
}

// Helper: Log validation attempt
async function logValidationAttempt({
  wallet_number,
  wallet_id,
  ip_address,
  user_agent,
  success,
  failure_reason
}) {
  try {
    await supabase.from('wallet_auth_attempts').insert({
      wallet_number: normalizeWalletNumber(wallet_number),
      wallet_id: wallet_id || null,
      ip_address: ip_address || null,
      user_agent: user_agent || null,
      success,
      failure_reason: failure_reason || null,
      created_at: new Date().toISOString()
    });
  } catch (err) {
    console.error('[wallet-validate-pin] Failed to log attempt:', err.message);
  }
}

exports.handler = async (event) => {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ success: false, error: 'Method not allowed' })
    };
  }

  try {
    const { wallet_number, pin } = JSON.parse(event.body || '{}');
    
    // Extract request metadata
    const clientIp = event.headers['x-forwarded-for'] || event.headers['client-ip'] || 'unknown';
    const userAgent = event.headers['user-agent'] || 'unknown';
    const rateIdentifier = `${clientIp}-${normalizeWalletNumber(wallet_number)}`;
    
    // Validate inputs
    if (!wallet_number || !pin) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ 
          success: false, 
          error: 'Wallet number and PIN are required' 
        })
      };
    }
    
    // Check rate limit
    const rateLimitCheck = checkRateLimit(rateIdentifier);
    if (!rateLimitCheck.allowed) {
      await logValidationAttempt({
        wallet_number,
        ip_address: clientIp,
        user_agent: userAgent,
        success: false,
        failure_reason: 'rate_limited'
      });
      
      return {
        statusCode: 429,
        headers,
        body: JSON.stringify({ 
          success: false, 
          error: rateLimitCheck.error,
          locked_until: rateLimitCheck.lockedUntil
        })
      };
    }
    
    const normalizedWallet = normalizeWalletNumber(wallet_number);
    
    // Basic format validation (16 digits starting with 6034 or 7034)
    if (!/^\d{16}$/.test(normalizedWallet) || (!normalizedWallet.startsWith('6034') && !normalizedWallet.startsWith('7034'))) {
      await logValidationAttempt({
        wallet_number: normalizedWallet,
        ip_address: clientIp,
        user_agent: userAgent,
        success: false,
        failure_reason: 'invalid_format'
      });
      
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ 
          success: false, 
          error: 'Invalid card format' 
        })
      };
    }
    
    // Get wallet from database
    const { data: wallet, error: walletError } = await supabase
      .from('wallet_accounts')
      .select('id, patient_id, wallet_number, wallet_pin_hash, wallet_status, pin_retry_count, locked_until')
      .eq('wallet_number', normalizedWallet)
      .single();
    
    if (walletError || !wallet) {
      await logValidationAttempt({
        wallet_number: normalizedWallet,
        ip_address: clientIp,
        user_agent: userAgent,
        success: false,
        failure_reason: 'wallet_not_found'
      });
      
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ 
          success: false, 
          error: 'Invalid card number or PIN' 
        })
      };
    }
    
    // Check wallet status
    if (wallet.wallet_status !== 'active') {
      await logValidationAttempt({
        wallet_number: normalizedWallet,
        wallet_id: wallet.id,
        ip_address: clientIp,
        user_agent: userAgent,
        success: false,
        failure_reason: `status_${wallet.wallet_status}`
      });
      
      return {
        statusCode: 403,
        headers,
        body: JSON.stringify({ 
          success: false, 
          error: 'Card is not active' 
        })
      };
    }
    
    // Check if wallet is locked
    if (wallet.locked_until) {
      const lockTime = new Date(wallet.locked_until);
      if (lockTime > new Date()) {
        await logValidationAttempt({
          wallet_number: normalizedWallet,
          wallet_id: wallet.id,
          ip_address: clientIp,
          user_agent: userAgent,
          success: false,
          failure_reason: 'wallet_locked'
        });
        
        return {
          statusCode: 423,
          headers,
          body: JSON.stringify({ 
            success: false, 
            error: 'Card is temporarily locked. Please contact the front desk.',
            locked_until: wallet.locked_until
          })
        };
      }
    }
    
    // Validate PIN
    if (!wallet.wallet_pin_hash) {
      // No PIN set - fail validation
      await logValidationAttempt({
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
        body: JSON.stringify({ 
          success: false, 
          error: 'PIN not set. Please contact the front desk.' 
        })
      };
    }
    
    // Compare PIN
    const isValidPin = await bcrypt.compare(String(pin), wallet.wallet_pin_hash);
    
    if (!isValidPin) {
      // Increment retry count
      const newRetryCount = (wallet.pin_retry_count || 0) + 1;
      const updateData = { 
        pin_retry_count: newRetryCount,
        updated_at: new Date().toISOString()
      };
      
      // Lock after 5 failed attempts
      if (newRetryCount >= 5) {
        updateData.locked_until = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      }
      
      await supabase
        .from('wallet_accounts')
        .update(updateData)
        .eq('id', wallet.id);
      
      await logValidationAttempt({
        wallet_number: normalizedWallet,
        wallet_id: wallet.id,
        ip_address: clientIp,
        user_agent: userAgent,
        success: false,
        failure_reason: newRetryCount >= 5 ? 'invalid_pin_lockout' : 'invalid_pin'
      });
      
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ 
          success: false, 
          error: 'Invalid PIN',
          attempts_remaining: Math.max(0, 5 - newRetryCount)
        })
      };
    }
    
    // PIN is valid - reset retry count
    await supabase
      .from('wallet_accounts')
      .update({ 
        pin_retry_count: 0,
        locked_until: null,
        last_auth_at: new Date().toISOString()
      })
      .eq('id', wallet.id);
    
    await logValidationAttempt({
      wallet_number: normalizedWallet,
      wallet_id: wallet.id,
      ip_address: clientIp,
      user_agent: userAgent,
      success: true,
      failure_reason: null
    });
    
    // Get current balance
    const { data: balance, error: balanceError } = await supabase
      .from('wallet_balances')
      .select('*')
      .eq('wallet_id', wallet.id)
      .single();
    
    if (balanceError || !balance) {
      console.error('Failed to get balance:', balanceError);
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ 
          success: false, 
          error: 'Failed to retrieve balance' 
        })
      };
    }
    
    // Return success with masked wallet number and balance
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          wallet_id: wallet.id,
          patient_id: wallet.patient_id,
          wallet_number_masked: maskWalletNumber(wallet.wallet_number),
          balance: {
            total_cents: (balance.promo_cents || 0) + (balance.purchased_cents || 0) + (balance.gift_card_shadow_cents || 0),
            total_display: `$${(((balance.promo_cents || 0) + (balance.purchased_cents || 0) + (balance.gift_card_shadow_cents || 0)) / 100).toFixed(2)}`,
            promo_cents: balance.promo_cents || 0,
            purchased_cents: balance.purchased_cents || 0,
            gift_card_cents: balance.gift_card_shadow_cents || 0
          }
        }
      })
    };
    
  } catch (error) {
    console.error('PIN validation error:', error);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ 
        success: false, 
        error: 'Internal server error' 
      })
    };
  }
};
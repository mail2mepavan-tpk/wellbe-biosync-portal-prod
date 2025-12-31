// wallet-auth-v2.js - Simplified wallet authentication that works with wallet_accounts table
const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event) => {
  // Add CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  // Handle OPTIONS
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  // POST only
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ success: false, error: 'Method not allowed' })
    };
  }

  try {
    const { wallet_number, pin } = JSON.parse(event.body || '{}');
    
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

    // Clean wallet number
    const cleanWalletNumber = wallet_number.replace(/\s+/g, '');

    // Get wallet from database
    const { data: wallet, error: walletError } = await supabase
      .from('wallet_accounts')
      .select('*')
      .eq('wallet_number', cleanWalletNumber)
      .single();

    if (walletError || !wallet) {
      console.error('Wallet not found:', cleanWalletNumber, walletError);
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ 
          success: false, 
          error: 'Invalid card number or PIN' 
        })
      };
    }

    // Check if wallet is active
    if (wallet.wallet_status !== 'active') {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ 
          success: false, 
          error: 'Card is not active' 
        })
      };
    }

    // Check if locked
    if (wallet.locked_until) {
      const lockTime = new Date(wallet.locked_until);
      if (lockTime > new Date()) {
        return {
          statusCode: 401,
          headers,
          body: JSON.stringify({ 
            success: false, 
            error: 'Card is locked. Please try again later.',
            locked_until: wallet.locked_until
          })
        };
      }
    }

    // If no PIN hash set, accept any PIN (for development)
    if (!wallet.wallet_pin_hash) {
      console.log('No PIN set for wallet, allowing access');
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          data: {
            wallet: {
              id: wallet.id,
              wallet_number: wallet.wallet_number,
              patient_id: wallet.patient_id,
              wallet_status: wallet.wallet_status
            }
          }
        })
      };
    }

    // Verify PIN
    const isValidPin = await bcrypt.compare(pin, wallet.wallet_pin_hash);
    
    if (!isValidPin) {
      // Increment retry count
      const newRetryCount = (wallet.pin_retry_count || 0) + 1;
      const updateData = { pin_retry_count: newRetryCount };
      
      // Lock after 5 attempts
      if (newRetryCount >= 5) {
        updateData.locked_until = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 minutes
      }
      
      await supabase
        .from('wallet_accounts')
        .update(updateData)
        .eq('id', wallet.id);
      
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ 
          success: false, 
          error: 'Invalid PIN. Please try again.',
          retry_count: newRetryCount,
          locked: newRetryCount >= 5
        })
      };
    }

    // PIN is valid - reset retry count
    if (wallet.pin_retry_count > 0) {
      await supabase
        .from('wallet_accounts')
        .update({ 
          pin_retry_count: 0,
          last_auth_at: new Date().toISOString()
        })
        .eq('id', wallet.id);
    }

    // Return success
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          wallet: {
            id: wallet.id,
            wallet_number: wallet.wallet_number,
            patient_id: wallet.patient_id,
            wallet_status: wallet.wallet_status
          }
        }
      })
    };

  } catch (error) {
    console.error('Auth error:', error);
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
// wallet-set-pin.js - Set or change PIN for Be Well Reserve card
// Handles both initial PIN setup and PIN changes

const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');
const { isValidWalletNumber, isValidPIN, maskWalletNumber } = require('./utils/wallet-card-utils');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// PIN strength requirements
const PIN_MIN_LENGTH = 4;
const PIN_MAX_LENGTH = 6;
const BCRYPT_ROUNDS = 10;

// Helper to validate PIN strength
function validatePINStrength(pin) {
  // Basic validation - could be enhanced
  if (pin === '0000' || pin === '1111' || pin === '1234' || 
      pin === '123456' || pin === '111111' || pin === '000000') {
    return { valid: false, message: 'PIN is too simple. Please choose a more secure PIN.' };
  }
  
  // Check if all digits are the same
  if (/^(\d)\1+$/.test(pin)) {
    return { valid: false, message: 'PIN cannot be all the same digit.' };
  }
  
  // Check for sequential digits
  const isSequential = (str) => {
    for (let i = 1; i < str.length; i++) {
      if (parseInt(str[i]) !== parseInt(str[i-1]) + 1) {
        return false;
      }
    }
    return true;
  };
  
  if (isSequential(pin) || isSequential(pin.split('').reverse().join(''))) {
    return { valid: false, message: 'PIN cannot be sequential digits.' };
  }
  
  return { valid: true };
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
    const { wallet_number, old_pin, new_pin, staff_override } = body;

    // Extract staff user from authorization header if present
    let staffUserId = null;
    const authHeader = event.headers.authorization || event.headers.Authorization;
    if (authHeader && staff_override) {
      // In production, verify JWT token here
      staffUserId = body.staff_user_id || 'staff_user';
    }

    // Validate inputs
    if (!wallet_number || !new_pin) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: { 
            code: 'MISSING_FIELDS',
            message: 'Wallet number and new PIN are required'
          }
        })
      };
    }

    // Clean wallet number (remove spaces)
    const cleanWalletNumber = wallet_number.replace(/\s/g, '');

    // Validate wallet number format
    if (!isValidWalletNumber(cleanWalletNumber)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: { 
            code: 'INVALID_FORMAT',
            message: 'Invalid wallet number format'
          }
        })
      };
    }

    // Validate new PIN format
    if (!isValidPIN(new_pin)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: { 
            code: 'INVALID_FORMAT',
            message: `PIN must be ${PIN_MIN_LENGTH}-${PIN_MAX_LENGTH} digits`
          }
        })
      };
    }

    // Validate PIN strength
    const pinStrength = validatePINStrength(new_pin);
    if (!pinStrength.valid) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: { 
            code: 'WEAK_PIN',
            message: pinStrength.message
          }
        })
      };
    }

    // Look up wallet account
    const { data: walletAccount, error: walletError } = await supabase
      .from('wallet_accounts')
      .select(`
        id,
        patient_id,
        wallet_number,
        wallet_pin_hash,
        wallet_status
      `)
      .eq('wallet_number', cleanWalletNumber)
      .single();

    if (walletError || !walletAccount) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({
          success: false,
          error: { 
            code: 'WALLET_NOT_FOUND',
            message: 'Wallet not found'
          }
        })
      };
    }

    // Check wallet status
    if (walletAccount.wallet_status !== 'active') {
      return {
        statusCode: 403,
        headers,
        body: JSON.stringify({
          success: false,
          error: { 
            code: 'WALLET_INACTIVE',
            message: 'This wallet is not active'
          }
        })
      };
    }

    // Determine if this is initial setup or change
    const isInitialSetup = !walletAccount.wallet_pin_hash;

    // If changing PIN (not initial setup), verify old PIN
    if (!isInitialSetup && !staff_override) {
      if (!old_pin) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            success: false,
            error: { 
              code: 'OLD_PIN_REQUIRED',
              message: 'Current PIN is required to change PIN'
            }
          })
        };
      }

      // Verify old PIN
      const oldPinMatch = await bcrypt.compare(old_pin, walletAccount.wallet_pin_hash);
      if (!oldPinMatch) {
        // Log failed attempt (wrapped in try-catch as table might not exist)
        try {
          await supabase
            .from('wallet_card_events')
            .insert({
              wallet_id: walletAccount.id,
              event_type: 'pin_failed',
              event_data: { 
                context: 'pin_change',
                wallet_number_masked: maskWalletNumber(cleanWalletNumber)
              },
              performed_by: staffUserId,
              ip_address: event.headers['x-forwarded-for'] || event.headers['client-ip']
            });
        } catch (eventError) {
          console.warn('Could not log failed PIN attempt:', eventError);
        }

        return {
          statusCode: 401,
          headers,
          body: JSON.stringify({
            success: false,
            error: { 
              code: 'INVALID_PIN',
              message: 'Current PIN is incorrect'
            }
          })
        };
      }

      // Check that new PIN is different from old PIN
      if (old_pin === new_pin) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            success: false,
            error: { 
              code: 'PIN_UNCHANGED',
              message: 'New PIN must be different from current PIN'
            }
          })
        };
      }
    }

    // Hash the new PIN
    const hashedPIN = await bcrypt.hash(new_pin, BCRYPT_ROUNDS);

    // Update wallet with new PIN
    const updateData = {
      wallet_pin_hash: hashedPIN
    };
    
    // Only add optional fields if they exist in the table
    // For now, let's keep it minimal to avoid column errors
    const { error: updateError } = await supabase
      .from('wallet_accounts')
      .update(updateData)
      .eq('id', walletAccount.id);

    if (updateError) {
      console.error('Failed to update PIN:', updateError);
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          success: false,
          error: { 
            code: 'UPDATE_FAILED',
            message: 'Failed to update PIN'
          }
        })
      };
    }

    // Log PIN change event (commented out as table might not exist)
    // TODO: Re-enable when wallet_card_events table is created
    /*
    try {
      await supabase
        .from('wallet_card_events')
        .insert({
          wallet_id: walletAccount.id,
          event_type: 'pin_changed',
          event_data: { 
            is_initial_setup: isInitialSetup,
            staff_override: !!staff_override,
            wallet_number_masked: maskWalletNumber(cleanWalletNumber)
          },
          performed_by: staffUserId,
          ip_address: event.headers['x-forwarded-for'] || event.headers['client-ip']
        });
    } catch (eventError) {
      console.warn('Could not log PIN change event (table might not exist):', eventError);
    }
    */

    // Get patient info for response
    const { data: patient } = await supabase
      .from('master_patients')
      .select('first_name, last_name, email')
      .eq('id', walletAccount.patient_id)
      .single();

    const patientName = patient 
      ? `${patient.first_name || ''} ${patient.last_name || ''}`.trim()
      : 'Unknown Patient';

    // Return success response
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          message: isInitialSetup 
            ? 'PIN has been set successfully' 
            : 'PIN has been changed successfully',
          patient_name: patientName,
          masked_wallet_number: maskWalletNumber(cleanWalletNumber),
          is_initial_setup: isInitialSetup
        }
      })
    };

  } catch (error) {
    console.error('Set PIN error:', error);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An error occurred while setting PIN'
        }
      })
    };
  }
};
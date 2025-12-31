// wallet-ensure.js - Automatic Wallet Creation for Every Patient
// Ensures every patient has a wallet_accounts and wallet_balances record

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Generate unique 16-digit wallet number starting with 6034 (Reserve standard)
function generateWalletNumber() {
  // 6034 + 12 random digits (consistent Reserve prefix)
  const prefix = '6034';
  const randomDigits = Math.floor(Math.random() * 999999999999).toString().padStart(12, '0');
  return prefix + randomDigits;
}

// Ensure wallet exists for patient, create if missing
async function ensureWalletForPatient(patientId) {
  try {
    console.log('[ensureWallet] Checking wallet for patient:', patientId);
    
    // First check if wallet already exists
    const { data: existingWallet, error: checkError } = await supabase
      .from('wallet_accounts')
      .select(`
        *,
        wallet_balances (*)
      `)
      .eq('patient_id', patientId)
      .eq('wallet_status', 'active')
      .single();
    
    if (!checkError && existingWallet) {
      console.log('[ensureWallet] Found existing wallet:', existingWallet.wallet_number);
      return {
        success: true,
        wallet: existingWallet,
        balances: existingWallet.wallet_balances?.[0] || null,
        created: false
      };
    }
    
    console.log('[ensureWallet] No existing wallet found, creating new one');
    
    // Generate unique wallet number
    let walletNumber;
    let attempts = 0;
    const maxAttempts = 10;
    
    do {
      walletNumber = generateWalletNumber();
      attempts++;
      
      // Check if this number already exists
      const { data: existing } = await supabase
        .from('wallet_accounts')
        .select('wallet_number')
        .eq('wallet_number', walletNumber)
        .single();
      
      if (!existing) break; // Number is unique
      
      if (attempts >= maxAttempts) {
        throw new Error('Failed to generate unique wallet number after 10 attempts');
      }
    } while (true);
    
    console.log('[ensureWallet] Generated unique wallet number:', walletNumber);
    
    // Create wallet account
    const { data: newWallet, error: walletError } = await supabase
      .from('wallet_accounts')
      .insert({
        patient_id: patientId,
        wallet_number: walletNumber,
        wallet_status: 'active',
        wallet_pin_hash: null, // User will set PIN later
        pin_retry_count: 0,
        locked_until: null,
        last_pin_change_at: null,
        last_auth_at: null
      })
      .select()
      .single();
    
    if (walletError) {
      console.error('[ensureWallet] Error creating wallet:', walletError);
      throw new Error(`Failed to create wallet: ${walletError.message}`);
    }
    
    console.log('[ensureWallet] Created wallet account:', newWallet.id);
    
    // Create wallet balances (all zero initially)
    const { data: newBalances, error: balanceError } = await supabase
      .from('wallet_balances')
      .insert({
        wallet_id: newWallet.id,
        promo_cents: 0,
        purchased_cents: 0,
        gift_card_shadow_cents: 0,
        money_cents: 0
      })
      .select()
      .single();
    
    if (balanceError) {
      console.error('[ensureWallet] Error creating balances:', balanceError);
      // Try to clean up the wallet account
      await supabase
        .from('wallet_accounts')
        .delete()
        .eq('id', newWallet.id);
      
      throw new Error(`Failed to create wallet balances: ${balanceError.message}`);
    }
    
    console.log('[ensureWallet] Created wallet balances for wallet:', newWallet.id);
    
    // Log the creation
    await supabase
      .from('wallet_transactions')
      .insert({
        wallet_id: newWallet.id,
        type: 'system',
        bucket: 'system',
        amount_cents: 0,
        balance_promo_after: 0,
        balance_purchased_after: 0,
        balance_gift_card_after: 0,
        note: `Wallet created automatically for patient ${patientId}`,
        external_ref: `AUTO-CREATE-${Date.now()}`
      });
    
    return {
      success: true,
      wallet: newWallet,
      balances: newBalances,
      created: true
    };
    
  } catch (error) {
    console.error('[ensureWallet] Unexpected error:', error);
    return {
      success: false,
      error: error.message,
      wallet: null,
      balances: null,
      created: false
    };
  }
}

// Format wallet number for display (add spaces)
function formatWalletNumber(walletNumber) {
  if (!walletNumber || walletNumber.length !== 16) return walletNumber;
  return walletNumber.replace(/(\d{4})(\d{4})(\d{4})(\d{4})/, '$1 $2 $3 $4');
}

// Mask wallet number for security (show only last 4 digits)
function maskWalletNumber(walletNumber) {
  if (!walletNumber || walletNumber.length < 4) return '****';
  return '**** **** **** ' + walletNumber.slice(-4);
}

module.exports = {
  ensureWalletForPatient,
  generateWalletNumber,
  formatWalletNumber,
  maskWalletNumber
};
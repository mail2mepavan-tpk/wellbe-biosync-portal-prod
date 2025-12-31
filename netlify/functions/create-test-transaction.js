// create-test-transaction.js - Create a test wallet transaction for testing notifications
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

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
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const { patient_id } = JSON.parse(event.body);

    if (!patient_id) {
      throw new Error('Patient ID is required');
    }

    // First, get or create a wallet for this patient
    const { data: walletResult, error: walletError } = await supabase.rpc('get_or_create_wallet', {
      p_patient_id: patient_id
    });

    if (walletError) {
      console.error('Wallet error:', walletError);
      // Try manual creation
      const { data: existingWallet } = await supabase
        .from('wallet_accounts')
        .select('id')
        .eq('patient_id', patient_id)
        .single();

      if (existingWallet) {
        walletResult = existingWallet.id;
      } else {
        // Create new wallet account
        const { data: newWallet, error: createError } = await supabase
          .from('wallet_accounts')
          .insert({ patient_id: patient_id })
          .select('id')
          .single();

        if (createError) throw createError;
        
        // Create initial balance record
        const { error: balanceError } = await supabase
          .from('wallet_balances')
          .insert({
            wallet_id: newWallet.id,
            promo_cents: 0,
            purchased_cents: 0,
            gift_card_shadow_cents: 0
          });

        if (balanceError) throw balanceError;
        
        walletResult = newWallet.id;
      }
    }

    const walletId = typeof walletResult === 'string' ? walletResult : walletResult.wallet_id;

    // Get current balances
    const { data: currentBalance } = await supabase
      .from('wallet_balances')
      .select('*')
      .eq('wallet_id', walletId)
      .single();

    // Create a test transaction
    const testAmount = 2500; // $25.00 test transaction
    const newPurchasedBalance = (currentBalance?.purchased_cents || 0) + testAmount;
    const newTotalBalance = newPurchasedBalance + (currentBalance?.promo_cents || 0) + (currentBalance?.gift_card_shadow_cents || 0);

    // Update balances
    const { error: updateError } = await supabase
      .from('wallet_balances')
      .update({
        purchased_cents: newPurchasedBalance,
        updated_at: new Date().toISOString()
      })
      .eq('wallet_id', walletId);

    if (updateError) throw updateError;

    // Create transaction record
    const { data: transaction, error: txError } = await supabase
      .from('wallet_transactions')
      .insert({
        wallet_id: walletId,
        type: 'load',
        bucket: 'purchased',
        amount_cents: testAmount,
        balance_promo_after: currentBalance?.promo_cents || 0,
        balance_purchased_after: newPurchasedBalance,
        balance_gift_card_after: currentBalance?.gift_card_shadow_cents || 0,
        note: 'Test transaction for notification testing',
        external_ref: 'TEST-' + Date.now()
      })
      .select()
      .single();

    if (txError) throw txError;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        transaction: {
          id: transaction.id,
          amount_cents: testAmount,
          balance_after: newTotalBalance,
          created_at: transaction.created_at
        }
      })
    };

  } catch (error) {
    console.error('Create test transaction error:', error);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: error.message || 'Failed to create test transaction'
      })
    };
  }
};
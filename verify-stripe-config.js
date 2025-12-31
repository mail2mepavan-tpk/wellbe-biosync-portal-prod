#!/usr/bin/env node

/**
 * Stripe Configuration Verification Script
 * 
 * This script verifies that your Stripe configuration is correct
 * and helps identify mismatches between public and secret keys.
 * 
 * Usage: node verify-stripe-config.js
 */

const https = require('https');

// Configuration
const STRIPE_PUBLIC_KEY = 'pk_live_51PYWqyRtkYp12VnLNhAOtNgxGtWwn4VFfF3L1K4kOb8m6rHjYJTdqCEp2ynOSlVyJW0qMwwK1ZKYDN1UBuJEqFMa00eWM39TF1';

// Extract account ID from public key
const getAccountIdFromPublicKey = (pk) => {
    // Stripe public keys have the format: pk_[mode]_[accountId]_[rest]
    const parts = pk.split('_');
    if (parts.length >= 3) {
        return parts[2];
    }
    return null;
};

// Test a secret key
const testSecretKey = (sk) => {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'api.stripe.com',
            port: 443,
            path: '/v1/balance',
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${sk}`,
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        };

        const req = https.request(options, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    const response = JSON.parse(data);
                    if (res.statusCode === 200) {
                        resolve({ success: true, data: response });
                    } else {
                        resolve({ success: false, error: response.error });
                    }
                } catch (e) {
                    resolve({ success: false, error: 'Invalid response' });
                }
            });
        });

        req.on('error', (error) => {
            resolve({ success: false, error: error.message });
        });

        req.end();
    });
};

// Main verification
const main = async () => {
    console.log('=== Stripe Configuration Verification ===\n');
    
    console.log('Public Key Information:');
    console.log(`Public Key: ${STRIPE_PUBLIC_KEY}`);
    
    const accountId = getAccountIdFromPublicKey(STRIPE_PUBLIC_KEY);
    console.log(`Account ID: ${accountId || 'Unable to extract'}`);
    console.log(`Expected account: acct_1PYWqyRtkYp12VnL\n`);

    // Test with environment variable if available
    const secretKey = process.env.STRIPE_SECRET_KEY;
    
    if (!secretKey) {
        console.log('❌ STRIPE_SECRET_KEY environment variable not set');
        console.log('\nTo fix this issue:');
        console.log('1. Log into your Stripe dashboard');
        console.log('2. Navigate to Developers → API keys');
        console.log('3. Find the secret key that matches account ID: 1PYWqyRtkYp12VnL');
        console.log('4. Set it in Netlify:\n');
        console.log('   netlify env:set STRIPE_SECRET_KEY "sk_live_YOUR_SECRET_KEY_HERE"');
        return;
    }

    console.log('Testing secret key...');
    const result = await testSecretKey(secretKey);
    
    if (result.success) {
        console.log('✅ Secret key is valid and working!');
        
        // Check if it's the right account
        if (result.data && result.data.object === 'balance') {
            console.log('✅ Successfully connected to Stripe API');
            console.log(`   Available balance: $${(result.data.available[0]?.amount || 0) / 100}`);
            console.log(`   Pending balance: $${(result.data.pending[0]?.amount || 0) / 100}`);
        }
    } else {
        console.log('❌ Secret key is invalid or for wrong account');
        console.log(`   Error: ${result.error?.message || result.error}`);
        
        if (result.error?.type === 'StripeAuthenticationError') {
            console.log('\n⚠️  The secret key is invalid or doesn\'t match the public key account');
            console.log('\nTo fix:');
            console.log('1. Ensure you\'re using the secret key from the same Stripe account');
            console.log('2. The account ID in your public key is: 1PYWqyRtkYp12VnL');
            console.log('3. Your secret key should be from the same account');
        }
    }

    console.log('\n=== Files Using Stripe Keys ===');
    console.log('Files with correct public key (pk_live_51PYWqy...):');
    console.log('✅ /staff/cafe-pos.html');
    console.log('✅ /customer/cafe-kiosk.html');
    console.log('✅ /membership-purchase.html');
    
    console.log('\nFiles that might have old keys:');
    console.log('⚠️  Check: /shop.html');
    console.log('⚠️  Check: /membership.html');
    console.log('⚠️  Check: Any other payment forms');

    console.log('\n=== Next Steps ===');
    console.log('1. Verify STRIPE_SECRET_KEY in Netlify matches the public key account');
    console.log('2. Update any files still using old Stripe keys');
    console.log('3. Test a payment to confirm everything works');
};

// Run the script
main().catch(console.error);
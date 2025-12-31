/**
 * Test UWM Stripe Backend Integration
 * Validates UWM Stripe secret key functionality
 */

const stripe = require('stripe');

exports.handler = async (event, context) => {
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers };
    }

    try {
        // UWM Stripe Keys (from user)
        const UWM_SECRET_KEY = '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';
        const UWM_PUBLIC_KEY = 'pk_live_51SO2X22XpDqczf46rUbpG8ycMrIPKDKA5fALUJcyJAM1ovpM7LmZbYuj6rUS9I6tK8s3ruxxUqgMzOIPILFr86dE00Am4suFwu';
        
        // Initialize Stripe with UWM secret key
        const stripeUWM = stripe(UWM_SECRET_KEY);
        
        const testResults = {
            timestamp: new Date().toISOString(),
            tests: []
        };

        // Test 1: Account Retrieval
        try {
            const account = await stripeUWM.accounts.retrieve();
            testResults.tests.push({
                name: 'Account Access',
                status: 'success',
                details: {
                    id: account.id,
                    email: account.email,
                    country: account.country,
                    charges_enabled: account.charges_enabled,
                    payouts_enabled: account.payouts_enabled
                }
            });
        } catch (error) {
            testResults.tests.push({
                name: 'Account Access',
                status: 'error',
                error: error.message
            });
        }

        // Test 2: Payment Intent Creation (Small Test Amount)
        try {
            const paymentIntent = await stripeUWM.paymentIntents.create({
                amount: 100, // $1.00 test
                currency: 'usd',
                description: 'UWM Stripe Account Test - Be Well POS',
                metadata: {
                    location: 'UWM',
                    test_type: 'account_validation',
                    source: 'be_well_pos_integration'
                }
            });
            
            testResults.tests.push({
                name: 'Payment Intent Creation',
                status: 'success',
                details: {
                    id: paymentIntent.id,
                    amount: paymentIntent.amount,
                    currency: paymentIntent.currency,
                    status: paymentIntent.status,
                    client_secret: paymentIntent.client_secret?.substring(0, 20) + '...'
                }
            });
        } catch (error) {
            testResults.tests.push({
                name: 'Payment Intent Creation',
                status: 'error',
                error: error.message
            });
        }

        // Test 3: Key Format Validation
        const keyValidation = {
            public_key_format: UWM_PUBLIC_KEY.startsWith('pk_live_') && UWM_PUBLIC_KEY.length > 100,
            secret_key_format: UWM_SECRET_KEY.startsWith('sk_live_') && UWM_SECRET_KEY.length > 100,
            account_id_match: UWM_PUBLIC_KEY.split('_')[2] === UWM_SECRET_KEY.split('_')[2],
            environment: 'live'
        };

        testResults.tests.push({
            name: 'Key Format Validation',
            status: Object.values(keyValidation).every(v => v === true || v === 'live') ? 'success' : 'error',
            details: keyValidation
        });

        // Test 4: Compare with Current Cafe Account
        const currentCafeKey = 'pk_live_51NvOYc2ZhfpoiuSEel120wxNIa3LRcZKlrqK2O3cYti4EDukruYJNvV1b04Ik7dl5AaXWXidsaRy8LE5cS4xqr6U00VLwTUJO3';
        const currentAccountId = currentCafeKey.split('_')[2];
        const newAccountId = UWM_PUBLIC_KEY.split('_')[2];

        testResults.tests.push({
            name: 'Account Comparison',
            status: 'info',
            details: {
                current_cafe_account: currentAccountId,
                new_uwm_account: newAccountId,
                different_accounts: currentAccountId !== newAccountId,
                account_separation: currentAccountId !== newAccountId ? 'Proper separation - different Stripe accounts' : 'Warning: Same account'
            }
        });

        // Overall Assessment
        const successCount = testResults.tests.filter(t => t.status === 'success').length;
        const errorCount = testResults.tests.filter(t => t.status === 'error').length;
        
        testResults.summary = {
            total_tests: testResults.tests.length,
            successful: successCount,
            errors: errorCount,
            overall_status: errorCount === 0 ? 'READY_FOR_IMPLEMENTATION' : 'ISSUES_FOUND',
            recommendation: errorCount === 0 ? 
                'UWM Stripe account is fully functional and ready for POS integration' :
                'Issues found that need resolution before implementation'
        };

        return {
            statusCode: 200,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(testResults, null, 2)
        };

    } catch (error) {
        return {
            statusCode: 500,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                error: 'Backend test failed',
                message: error.message,
                timestamp: new Date().toISOString()
            })
        };
    }
};
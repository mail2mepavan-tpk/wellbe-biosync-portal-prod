const { createClient } = require('@supabase/supabase-js');
const ReserveEngine = require('../../js/reserve-engine.js');
const { ensureWalletForPatient } = require('./utils/wallet-ensure.js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event, context) => {
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Content-Type': 'application/json'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    // Only GET and POST allowed
    if (!['GET', 'POST'].includes(event.httpMethod)) {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({
                success: false,
                error: 'Method not allowed',
                code: 'METHOD_NOT_ALLOWED'
            })
        };
    }

    try {
        let walletId;
        let patientId;

        // GET: wallet_id from query params
        if (event.httpMethod === 'GET') {
            walletId = event.queryStringParameters?.wallet_id;
            patientId = event.queryStringParameters?.patient_id;
        } 
        // POST: wallet_id or patient_id from body
        else {
            const body = JSON.parse(event.body || '{}');
            walletId = body.wallet_id;
            patientId = body.patient_id;
        }

        // If patient_id provided, ensure wallet exists and get wallet_id
        if (patientId && !walletId) {
            console.log('[reserve-balance] Ensuring wallet for patient:', patientId);
            const walletResult = await ensureWalletForPatient(patientId);
            
            if (!walletResult.success) {
                return {
                    statusCode: 500,
                    headers,
                    body: JSON.stringify({
                        success: false,
                        error: `Failed to create wallet: ${walletResult.error}`,
                        code: 'WALLET_CREATION_FAILED'
                    })
                };
            }
            
            walletId = walletResult.wallet.id;
            console.log(`[reserve-balance] ${walletResult.created ? 'Created new' : 'Found existing'} wallet:`, walletId);
        }

        if (!walletId) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({
                    success: false,
                    error: 'Wallet ID or Patient ID is required',
                    code: 'INVALID_INPUT'
                })
            };
        }

        // Initialize Reserve Engine
        const reserveEngine = new ReserveEngine(supabase);

        // Get balance
        const result = await reserveEngine.getBalance(walletId);

        // Add formatted values for convenience
        if (result.success) {
            result.formatted = {
                total: reserveEngine.formatCurrency(result.total_cents),
                promo: reserveEngine.formatCurrency(result.buckets.promo_cents),
                purchased: reserveEngine.formatCurrency(result.buckets.purchased_cents),
                gift_card_shadow: reserveEngine.formatCurrency(result.buckets.gift_card_shadow_cents),
                money: reserveEngine.formatCurrency(result.buckets.money_cents)
            };
        }

        // Return appropriate status code
        const statusCode = result.success ? 200 : 
            result.code === 'WALLET_NOT_FOUND' ? 404 :
            result.code === 'WALLET_NOT_ACTIVE' ? 403 :
            result.code === 'WALLET_BLOCKED' ? 403 : 400;

        return {
            statusCode,
            headers,
            body: JSON.stringify(result)
        };

    } catch (error) {
        console.error('reserve-balance error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                error: 'Internal server error',
                code: 'SERVER_ERROR'
            })
        };
    }
};
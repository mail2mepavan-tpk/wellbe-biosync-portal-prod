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
        let walletId, patientId, options = {};

        // GET: parameters from query string
        if (event.httpMethod === 'GET') {
            const params = event.queryStringParameters || {};
            walletId = params.wallet_id;
            patientId = params.patient_id;
            options = {
                limit: params.limit ? parseInt(params.limit) : 50,
                offset: params.offset ? parseInt(params.offset) : 0,
                since: params.since,
                until: params.until
            };
        } 
        // POST: parameters from body
        else {
            const body = JSON.parse(event.body || '{}');
            walletId = body.wallet_id;
            patientId = body.patient_id;
            options = {
                limit: body.limit || 50,
                offset: body.offset || 0,
                since: body.since,
                until: body.until
            };
        }

        // If patient_id provided, ensure wallet exists and get wallet_id
        if (patientId && !walletId) {
            console.log('[reserve-history] Ensuring wallet for patient:', patientId);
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
            console.log(`[reserve-history] ${walletResult.created ? 'Created new' : 'Found existing'} wallet:`, walletId);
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

        // Get history
        const result = await reserveEngine.getHistory(walletId, options);

        // Add formatted values for convenience
        if (result.success && result.transactions) {
            result.transactions = result.transactions.map(tx => ({
                ...tx,
                formatted_amount: reserveEngine.formatCurrency(tx.amount_cents),
                formatted_date: new Date(tx.created_at).toLocaleString()
            }));
        }

        // Return appropriate status code
        const statusCode = result.success ? 200 : 400;

        return {
            statusCode,
            headers,
            body: JSON.stringify(result)
        };

    } catch (error) {
        console.error('reserve-history error:', error);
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
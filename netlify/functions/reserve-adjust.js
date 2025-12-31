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
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Content-Type': 'application/json'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    // Only POST allowed
    if (event.httpMethod !== 'POST') {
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
        // TODO: Add authentication check here to ensure only staff can adjust
        // For now, we'll assume authentication is handled upstream

        // Parse request body
        const body = JSON.parse(event.body || '{}');
        
        let walletId = body.wallet_id;
        const patientId = body.patient_id;
        
        // If patient_id provided, ensure wallet exists and get wallet_id
        if (patientId && !walletId) {
            console.log('[reserve-adjust] Ensuring wallet for patient:', patientId);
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
            console.log(`[reserve-adjust] ${walletResult.created ? 'Created new' : 'Found existing'} wallet:`, walletId);
        }
        
        // Validate required fields (wallet_id now handled above)
        const requiredFields = ['direction', 'amount_cents', 'bucket', 'reason'];
        for (const field of requiredFields) {
            if (!body[field]) {
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({
                        success: false,
                        error: `Missing required field: ${field}`,
                        code: 'INVALID_INPUT'
                    })
                };
            }
        }

        // Initialize Reserve Engine
        const reserveEngine = new ReserveEngine(supabase);

        // Validate amount
        if (!body.amount_cents || body.amount_cents <= 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({
                    success: false,
                    error: 'Amount must be greater than 0',
                    code: 'INVALID_AMOUNT'
                })
            };
        }

        // Log adjustment attempt
        console.log('[reserve-adjust] Adjustment request:', {
            patient_id: patientId,
            wallet_id: walletId,
            direction: body.direction,
            bucket: body.bucket,
            amount_cents: body.amount_cents,
            source: body.source || 'MPD'
        });

        // Execute adjustment
        const result = await reserveEngine.adjust({
            wallet_id: walletId,
            patient_id: patientId,
            direction: body.direction,
            amount_cents: body.amount_cents,
            bucket: body.bucket,
            reason: body.reason,
            source: body.source || 'MPD',
            type: body.type || 'adjustment',
            metadata: {
                ...body.metadata,
                adjusted_by: staffUser.staffId,
                adjusted_by_name: staffUser.staffName,
                adjusted_by_role: staffUser.staffRole,
                adjusted_at: new Date().toISOString(),
                ip_address: clientIp
            }
        });

        // Return appropriate status code
        const statusCode = result.success ? 200 : 
            result.code === 'INSUFFICIENT_FUNDS' ? 402 :
            result.code === 'WALLET_NOT_FOUND' ? 404 :
            result.code === 'INVALID_BUCKET' ? 400 : 400;

        return {
            statusCode,
            headers,
            body: JSON.stringify(result)
        };

    } catch (error) {
        console.error('reserve-adjust error:', error);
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
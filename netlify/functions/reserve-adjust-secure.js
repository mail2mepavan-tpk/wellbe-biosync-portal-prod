/**
 * Secure Reserve Adjustment Function
 * Uses enhanced authentication and transaction integrity
 */

const { createClient } = require('@supabase/supabase-js');
const ReserveEngineEnhanced = require('../../js/reserve-engine-enhanced.js');
const { ensureWalletForPatient } = require('./utils/wallet-ensure.js');
const AuthMiddleware = require('./utils/auth-middleware.js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event, context) => {
    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return AuthMiddleware.createResponse(200, '');
    }

    // Only POST allowed
    if (event.httpMethod !== 'POST') {
        return AuthMiddleware.createResponse(405, {
            success: false,
            error: 'Method not allowed',
            code: 'METHOD_NOT_ALLOWED'
        });
    }

    try {
        // Authenticate request - only management and admin can adjust
        const auth = await AuthMiddleware.verify(event, ['management', 'admin']);
        if (!auth.authorized) {
            return auth.response;
        }

        const user = auth.user;
        const clientIp = event.headers['x-forwarded-for'] || 
                        event.headers['x-real-ip'] || 
                        'unknown';

        // Parse request body
        const body = JSON.parse(event.body || '{}');
        
        // Log the adjustment attempt
        await AuthMiddleware.logActivity(user, {
            type: 'reserve_adjustment_attempt',
            description: `Attempting to ${body.direction} $${(body.amount_cents || 0)/100} ${body.bucket || 'unknown'} funds`
        }, {
            ip_address: clientIp,
            user_agent: event.headers['user-agent'],
            request_body: body
        });
        
        let walletId = body.wallet_id;
        const patientId = body.patient_id;
        
        // If patient_id provided, ensure wallet exists and get wallet_id
        if (patientId && !walletId) {
            console.log('[reserve-adjust] Ensuring wallet for patient:', patientId);
            const walletResult = await ensureWalletForPatient(patientId);
            
            if (!walletResult.success) {
                return AuthMiddleware.createResponse(500, {
                    success: false,
                    error: `Failed to create wallet: ${walletResult.error}`,
                    code: 'WALLET_CREATION_FAILED'
                });
            }
            
            walletId = walletResult.wallet.id;
            console.log(`[reserve-adjust] ${walletResult.created ? 'Created new' : 'Found existing'} wallet:`, walletId);
        }
        
        // Validate required fields
        const requiredFields = ['direction', 'amount_cents', 'bucket', 'reason'];
        for (const field of requiredFields) {
            if (!body[field]) {
                return AuthMiddleware.createResponse(400, {
                    success: false,
                    error: `Missing required field: ${field}`,
                    code: 'INVALID_INPUT',
                    field
                });
            }
        }

        // Additional validation
        const validDirections = ['add', 'deduct'];
        if (!validDirections.includes(body.direction)) {
            return AuthMiddleware.createResponse(400, {
                success: false,
                error: 'Invalid direction. Must be "add" or "deduct"',
                code: 'INVALID_DIRECTION'
            });
        }

        const validBuckets = ['promo', 'purchased', 'gift_card', 'money'];
        if (!validBuckets.includes(body.bucket)) {
            return AuthMiddleware.createResponse(400, {
                success: false,
                error: `Invalid bucket. Must be one of: ${validBuckets.join(', ')}`,
                code: 'INVALID_BUCKET'
            });
        }

        // Validate amount
        if (!body.amount_cents || body.amount_cents <= 0) {
            return AuthMiddleware.createResponse(400, {
                success: false,
                error: 'Amount must be greater than 0',
                code: 'INVALID_AMOUNT'
            });
        }

        // Maximum transaction limit
        const MAX_TRANSACTION = 500000; // $5000 in cents
        if (body.amount_cents > MAX_TRANSACTION) {
            return AuthMiddleware.createResponse(400, {
                success: false,
                error: `Amount exceeds maximum of $${MAX_TRANSACTION/100}`,
                code: 'AMOUNT_TOO_LARGE'
            });
        }

        // Validate reason
        if (!body.reason || body.reason.trim().length < 10) {
            return AuthMiddleware.createResponse(400, {
                success: false,
                error: 'Adjustment reason must be at least 10 characters',
                code: 'INVALID_REASON'
            });
        }

        // Initialize Enhanced Reserve Engine
        const reserveEngine = new ReserveEngineEnhanced(supabase);

        // Log adjustment request details
        console.log('[reserve-adjust] Processing adjustment:', {
            patient_id: patientId,
            wallet_id: walletId,
            direction: body.direction,
            bucket: body.bucket,
            amount_cents: body.amount_cents,
            source: body.source || 'MPD',
            staff: {
                id: user.id,
                name: user.name,
                role: user.role,
                email: user.email
            }
        });

        // Generate idempotency key if not provided
        const idempotencyKey = body.idempotency_key || 
            `adj_${walletId}_${body.direction}_${body.bucket}_${body.amount_cents}_${Date.now()}`;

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
            idempotency_key: idempotencyKey,
            metadata: {
                ...body.metadata,
                adjusted_by: user.id,
                adjusted_by_name: user.name,
                adjusted_by_role: user.role,
                adjusted_by_email: user.email,
                adjusted_at: new Date().toISOString(),
                ip_address: clientIp,
                user_agent: event.headers['user-agent']
            }
        });

        // Log the result
        await AuthMiddleware.logActivity(user, {
            type: result.success ? 'reserve_adjustment_success' : 'reserve_adjustment_failed',
            description: `${result.success ? 'Successfully' : 'Failed to'} ${body.direction} $${body.amount_cents/100} ${body.bucket} funds`
        }, {
            ip_address: clientIp,
            user_agent: event.headers['user-agent'],
            wallet_id: walletId,
            patient_id: patientId,
            result: result
        });

        // Return appropriate status code
        const statusCode = result.success ? 200 : 
            result.code === 'INSUFFICIENT_FUNDS' ? 402 :
            result.code === 'WALLET_NOT_FOUND' ? 404 :
            result.code === 'INVALID_BUCKET' ? 400 :
            result.code === 'DAILY_LIMIT_EXCEEDED' ? 429 : 400;

        return AuthMiddleware.createResponse(statusCode, result);

    } catch (error) {
        console.error('reserve-adjust error:', error);
        
        // Log the error
        if (auth && auth.user) {
            await AuthMiddleware.logActivity(auth.user, {
                type: 'reserve_adjustment_error',
                description: 'Unexpected error during reserve adjustment'
            }, {
                error: error.message,
                stack: error.stack
            });
        }
        
        return AuthMiddleware.createResponse(500, {
            success: false,
            error: 'Internal server error',
            code: 'SERVER_ERROR'
        });
    }
};
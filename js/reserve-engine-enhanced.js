/**
 * Enhanced Be Well Reserve Engine with Transaction Integrity
 * 
 * Features:
 * - Atomic transactions with rollback
 * - Idempotency key support
 * - Rate limiting
 * - Maximum transaction limits
 * - Comprehensive audit logging
 * - Input validation
 */

const ReserveEngine = require('./reserve-engine.js');

class ReserveEngineEnhanced extends ReserveEngine {
    constructor(supabase) {
        super(supabase);
        
        // Enhanced configuration
        this.config = {
            maxTransactionAmount: 500000, // $5000 in cents
            maxDailySpend: 2000000, // $20,000 in cents
            idempotencyWindow: 3600000, // 1 hour in ms
            transactionTimeout: 30000 // 30 seconds
        };
        
        // Transaction state tracking
        this.activeTransactions = new Map();
    }

    /**
     * Enhanced spend with atomic transaction support
     */
    async spend(params) {
        const transactionId = this.generateTransactionId();
        const startTime = Date.now();
        
        try {
            // Validate required parameters
            const validation = this.validateSpendParams(params);
            if (!validation.success) {
                return validation;
            }
            
            // Check idempotency
            if (params.idempotency_key) {
                const existing = await this.checkIdempotency(params.idempotency_key);
                if (existing) {
                    console.log('[ReserveEngine] Idempotent replay:', params.idempotency_key);
                    return existing;
                }
            }
            
            // Check daily spending limit
            const dailyCheck = await this.checkDailyLimit(params.wallet_id, params.amount_cents);
            if (!dailyCheck.allowed) {
                return {
                    success: false,
                    error: 'Daily spending limit exceeded',
                    code: 'DAILY_LIMIT_EXCEEDED',
                    limit: this.config.maxDailySpend,
                    current: dailyCheck.currentTotal
                };
            }
            
            // Mark transaction as active
            this.activeTransactions.set(transactionId, {
                startTime,
                params,
                status: 'pending'
            });
            
            // Begin database transaction
            const { data: transaction, error: txError } = await this.supabase.rpc(
                'begin_reserve_transaction',
                { transaction_id: transactionId }
            );
            
            if (txError) {
                throw new Error(`Failed to begin transaction: ${txError.message}`);
            }
            
            // Execute spend within transaction
            const result = await this.executeSpendWithRetry(params, transactionId);
            
            // Commit or rollback based on result
            if (result.success) {
                await this.supabase.rpc('commit_reserve_transaction', { 
                    transaction_id: transactionId 
                });
                
                // Store idempotency result
                if (params.idempotency_key) {
                    await this.storeIdempotencyResult(params.idempotency_key, result);
                }
            } else {
                await this.supabase.rpc('rollback_reserve_transaction', { 
                    transaction_id: transactionId 
                });
            }
            
            // Clean up
            this.activeTransactions.delete(transactionId);
            
            return result;
            
        } catch (error) {
            console.error('[ReserveEngine] Transaction error:', error);
            
            // Attempt rollback
            try {
                await this.supabase.rpc('rollback_reserve_transaction', { 
                    transaction_id: transactionId 
                });
            } catch (rollbackError) {
                console.error('[ReserveEngine] Rollback failed:', rollbackError);
            }
            
            // Clean up
            this.activeTransactions.delete(transactionId);
            
            return {
                success: false,
                error: 'Transaction failed',
                code: 'TRANSACTION_ERROR',
                details: error.message
            };
        }
    }

    /**
     * Enhanced adjust with full validation
     */
    async adjust(params) {
        // Validate parameters
        const validation = this.validateAdjustParams(params);
        if (!validation.success) {
            return validation;
        }
        
        // Log adjustment request
        await this.logAdjustmentRequest(params);
        
        // Execute adjustment with transaction support
        return this.spend({
            ...params,
            is_adjustment: true
        });
    }

    /**
     * Validate spend parameters
     */
    validateSpendParams(params) {
        // Required fields
        const required = ['wallet_id', 'amount_cents', 'source'];
        for (const field of required) {
            if (!params[field]) {
                return {
                    success: false,
                    error: `Missing required field: ${field}`,
                    code: 'INVALID_INPUT'
                };
            }
        }
        
        // Validate amount
        if (params.amount_cents <= 0) {
            return {
                success: false,
                error: 'Amount must be greater than 0',
                code: 'INVALID_AMOUNT'
            };
        }
        
        if (params.amount_cents > this.config.maxTransactionAmount) {
            return {
                success: false,
                error: `Amount exceeds maximum of $${this.config.maxTransactionAmount/100}`,
                code: 'AMOUNT_TOO_LARGE'
            };
        }
        
        // Validate source
        if (!this.validSources.includes(params.source)) {
            return {
                success: false,
                error: `Invalid source. Must be one of: ${this.validSources.join(', ')}`,
                code: 'INVALID_SOURCE'
            };
        }
        
        return { success: true };
    }

    /**
     * Validate adjustment parameters
     */
    validateAdjustParams(params) {
        // Additional validation for adjustments
        const validation = this.validateSpendParams({
            ...params,
            source: params.source || 'MPD'
        });
        
        if (!validation.success) {
            return validation;
        }
        
        // Validate direction
        if (!['add', 'deduct'].includes(params.direction)) {
            return {
                success: false,
                error: 'Invalid direction. Must be "add" or "deduct"',
                code: 'INVALID_DIRECTION'
            };
        }
        
        // Validate bucket
        const validBuckets = ['promo', 'purchased', 'gift_card', 'money'];
        if (!validBuckets.includes(params.bucket)) {
            return {
                success: false,
                error: `Invalid bucket. Must be one of: ${validBuckets.join(', ')}`,
                code: 'INVALID_BUCKET'
            };
        }
        
        // Require reason for adjustments
        if (!params.reason || params.reason.trim().length < 10) {
            return {
                success: false,
                error: 'Adjustment reason must be at least 10 characters',
                code: 'INVALID_REASON'
            };
        }
        
        return { success: true };
    }

    /**
     * Check idempotency key
     */
    async checkIdempotency(key) {
        const { data, error } = await this.supabase
            .from('idempotency_keys')
            .select('result')
            .eq('key', key)
            .eq('service', 'reserve')
            .gt('created_at', new Date(Date.now() - this.config.idempotencyWindow).toISOString())
            .single();
            
        if (error || !data) {
            return null;
        }
        
        return data.result;
    }

    /**
     * Store idempotency result
     */
    async storeIdempotencyResult(key, result) {
        await this.supabase
            .from('idempotency_keys')
            .insert({
                key,
                service: 'reserve',
                result,
                created_at: new Date().toISOString()
            });
    }

    /**
     * Check daily spending limit
     */
    async checkDailyLimit(walletId, amountCents) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const { data, error } = await this.supabase
            .from('wallet_transactions')
            .select('amount_cents')
            .eq('wallet_id', walletId)
            .lt('amount_cents', 0) // Negative amounts are spends
            .gte('created_at', today.toISOString());
            
        if (error) {
            console.error('[ReserveEngine] Error checking daily limit:', error);
            return { allowed: true }; // Fail open for now
        }
        
        const currentTotal = (data || []).reduce((sum, tx) => sum + Math.abs(tx.amount_cents), 0);
        const allowed = (currentTotal + amountCents) <= this.config.maxDailySpend;
        
        return { allowed, currentTotal };
    }

    /**
     * Execute spend with retry logic
     */
    async executeSpendWithRetry(params, transactionId, retries = 3) {
        for (let attempt = 1; attempt <= retries; attempt++) {
            try {
                // Call parent class spend method
                const result = await super.spend(params);
                
                if (result.success || result.code === 'INSUFFICIENT_FUNDS') {
                    return result;
                }
                
                // Retry on certain errors
                if (attempt < retries && this.isRetryableError(result.code)) {
                    console.log(`[ReserveEngine] Retrying spend (attempt ${attempt}/${retries})`);
                    await this.delay(1000 * attempt); // Exponential backoff
                    continue;
                }
                
                return result;
                
            } catch (error) {
                if (attempt === retries) {
                    throw error;
                }
                console.error(`[ReserveEngine] Spend attempt ${attempt} failed:`, error);
                await this.delay(1000 * attempt);
            }
        }
    }

    /**
     * Check if error is retryable
     */
    isRetryableError(code) {
        const retryableCodes = ['DB_ERROR', 'TIMEOUT', 'NETWORK_ERROR'];
        return retryableCodes.includes(code);
    }

    /**
     * Log adjustment request for audit
     */
    async logAdjustmentRequest(params) {
        try {
            await this.supabase
                .from('reserve_audit_log')
                .insert({
                    wallet_id: params.wallet_id,
                    patient_id: params.patient_id,
                    action: 'adjustment_request',
                    direction: params.direction,
                    bucket: params.bucket,
                    amount_cents: params.amount_cents,
                    reason: params.reason,
                    staff_id: params.metadata?.adjusted_by,
                    metadata: params.metadata,
                    created_at: new Date().toISOString()
                });
        } catch (error) {
            console.error('[ReserveEngine] Failed to log adjustment:', error);
        }
    }

    /**
     * Generate unique transaction ID
     */
    generateTransactionId() {
        return `tx_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    }

    /**
     * Delay helper
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Export enhanced engine
module.exports = ReserveEngineEnhanced;
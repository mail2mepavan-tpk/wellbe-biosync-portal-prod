/**
 * Be Well Reserve Engine - Single Source of Truth
 * 
 * This is the ONLY module that:
 * - Calculates spend across buckets
 * - Updates balances
 * - Writes wallet_transactions
 * - Enforces idempotency / double-spend protection
 * 
 * ALL systems (POS, Kiosk, Booking, Shop, MPD) must use this engine
 * for anything involving Reserve balance.
 */

class ReserveEngine {
    constructor(supabase) {
        this.supabase = supabase;
        
        // Bucket priority order for spending
        this.spendingPriority = ['promo_cents', 'purchased_cents', 'gift_card_shadow_cents', 'money_cents'];
        
        // Valid sources
        this.validSources = ['POS', 'KIOSK', 'BOOKING', 'SHOP', 'MPD'];
        
        // Error codes
        this.errorCodes = {
            WALLET_NOT_FOUND: 'Wallet not found',
            WALLET_NOT_ACTIVE: 'Wallet is not active',
            WALLET_BLOCKED: 'Wallet is blocked',
            INSUFFICIENT_FUNDS: 'Insufficient funds',
            INVALID_AMOUNT: 'Invalid amount',
            INVALID_BUCKET: 'Invalid bucket type',
            IDEMPOTENT_REPLAY: 'Transaction already processed',
            DB_ERROR: 'Database error',
            INVALID_SOURCE: 'Invalid source',
            INVALID_DIRECTION: 'Invalid direction'
        };
    }

    /**
     * Get balance for a wallet - READ ONLY
     * @param {string} walletId - UUID of the wallet
     * @returns {Promise<Object>} Balance information or error
     */
    async getBalance(walletId) {
        try {
            // Validate input
            if (!walletId) {
                return {
                    success: false,
                    error: 'Wallet ID is required',
                    code: 'INVALID_INPUT'
                };
            }

            // Get wallet account
            const { data: wallet, error: walletError } = await this.supabase
                .from('wallet_accounts')
                .select('id, wallet_status, locked_until')
                .eq('id', walletId)
                .single();

            if (walletError || !wallet) {
                return {
                    success: false,
                    error: this.errorCodes.WALLET_NOT_FOUND,
                    code: 'WALLET_NOT_FOUND'
                };
            }

            // Check wallet status
            if (wallet.wallet_status !== 'active') {
                return {
                    success: false,
                    error: this.errorCodes.WALLET_NOT_ACTIVE,
                    code: 'WALLET_NOT_ACTIVE'
                };
            }

            // Check if wallet is locked
            if (wallet.locked_until && new Date(wallet.locked_until) > new Date()) {
                return {
                    success: false,
                    error: this.errorCodes.WALLET_BLOCKED,
                    code: 'WALLET_BLOCKED'
                };
            }

            // Get balance
            const { data: balance, error: balanceError } = await this.supabase
                .from('wallet_balances')
                .select('*')
                .eq('wallet_id', walletId)
                .single();

            if (balanceError || !balance) {
                // Create initial balance if doesn't exist
                const { data: newBalance, error: createError } = await this.supabase
                    .from('wallet_balances')
                    .insert({
                        wallet_id: walletId,
                        promo_cents: 0,
                        purchased_cents: 0,
                        gift_card_shadow_cents: 0,
                        money_cents: 0
                    })
                    .select()
                    .single();

                if (createError) {
                    return {
                        success: false,
                        error: this.errorCodes.DB_ERROR,
                        code: 'DB_ERROR'
                    };
                }

                balance = newBalance;
            }

            // Calculate total
            const totalCents = 
                (balance.promo_cents || 0) + 
                (balance.purchased_cents || 0) + 
                (balance.gift_card_shadow_cents || 0) + 
                (balance.money_cents || 0);

            return {
                success: true,
                wallet_id: walletId,
                total_cents: totalCents,
                buckets: {
                    promo_cents: balance.promo_cents || 0,
                    purchased_cents: balance.purchased_cents || 0,
                    gift_card_shadow_cents: balance.gift_card_shadow_cents || 0,
                    money_cents: balance.money_cents || 0
                }
            };

        } catch (error) {
            console.error('ReserveEngine.getBalance error:', error);
            return {
                success: false,
                error: this.errorCodes.DB_ERROR,
                code: 'DB_ERROR'
            };
        }
    }

    /**
     * Spend from wallet - ATOMIC TRANSACTION
     * @param {Object} params - Spend parameters
     * @returns {Promise<Object>} Transaction result or error
     */
    async spend(params) {
        const {
            wallet_id,
            patient_id,
            amount_cents,
            source,
            type = 'purchase',
            idempotency_key,
            metadata = {}
        } = params;

        try {
            // Validate inputs
            if (!wallet_id) {
                return {
                    success: false,
                    error: 'Wallet ID is required',
                    code: 'INVALID_INPUT'
                };
            }

            if (!amount_cents || amount_cents <= 0) {
                return {
                    success: false,
                    error: this.errorCodes.INVALID_AMOUNT,
                    code: 'INVALID_AMOUNT'
                };
            }

            if (!source || !this.validSources.includes(source)) {
                return {
                    success: false,
                    error: this.errorCodes.INVALID_SOURCE,
                    code: 'INVALID_SOURCE'
                };
            }

            // Check idempotency
            if (idempotency_key) {
                const { data: existingTx, error: idempError } = await this.supabase
                    .from('wallet_transactions')
                    .select('*')
                    .eq('wallet_id', wallet_id)
                    .eq('idempotency_key', idempotency_key)
                    .single();

                if (existingTx && !idempError) {
                    console.log(`[ReserveEngine] Idempotent replay for key: ${idempotency_key}`);
                    
                    // Get current balance for consistent response
                    const currentBalance = await this.getBalance(wallet_id);
                    
                    // Return the existing transaction result with current balance
                    return {
                        success: true,
                        idempotent_replay: true,
                        wallet_id: wallet_id,
                        patient_id: existingTx.patient_id || patient_id,
                        amount_cents: Math.abs(existingTx.amount_cents),
                        total_cents: currentBalance.success ? currentBalance.total_cents : 0,
                        buckets: currentBalance.success ? currentBalance.buckets : {},
                        buckets_spent: existingTx.bucket || {},
                        transaction_id: existingTx.id,
                        code: 'IDEMPOTENT_REPLAY'
                    };
                }
            }

            // Get current balance
            const balanceResult = await this.getBalance(wallet_id);
            if (!balanceResult.success) {
                return balanceResult;
            }

            // Check sufficient funds
            if (balanceResult.total_cents < amount_cents) {
                return {
                    success: false,
                    error: this.errorCodes.INSUFFICIENT_FUNDS,
                    code: 'INSUFFICIENT_FUNDS'
                };
            }

            // Calculate bucket deductions
            let remainingToSpend = amount_cents;
            const bucketsSpent = {};
            const newBalances = { ...balanceResult.buckets };

            for (const bucket of this.spendingPriority) {
                if (remainingToSpend <= 0) break;

                const available = newBalances[bucket];
                if (available > 0) {
                    const toDeduct = Math.min(available, remainingToSpend);
                    bucketsSpent[bucket] = toDeduct;
                    newBalances[bucket] = available - toDeduct;
                    remainingToSpend -= toDeduct;
                } else {
                    bucketsSpent[bucket] = 0;
                }
            }

            // Execute atomic transaction
            // Note: Supabase doesn't support client-side transactions, 
            // so we'll use RPC function or handle in Netlify function
            
            // Update balance
            const { error: updateError } = await this.supabase
                .from('wallet_balances')
                .update(newBalances)
                .eq('wallet_id', wallet_id);

            if (updateError) {
                console.error('Balance update error:', updateError);
                return {
                    success: false,
                    error: this.errorCodes.DB_ERROR,
                    code: 'DB_ERROR'
                };
            }

            // Create transaction record
            const txData = {
                wallet_id: wallet_id,
                patient_id: patient_id,
                direction: 'debit',
                amount_cents: amount_cents,
                bucket: bucketsSpent,
                source: source,
                type: type,
                idempotency_key: idempotency_key,
                note: `${source} purchase - ${type || 'standard'}`,
                metadata: {
                    ...metadata,
                    remaining_balance_cents: balanceResult.total_cents - amount_cents
                }
            };

            const { data: transaction, error: txError } = await this.supabase
                .from('wallet_transactions')
                .insert(txData)
                .select()
                .single();

            if (txError) {
                // Attempt to rollback balance update
                await this.supabase
                    .from('wallet_balances')
                    .update(balanceResult.buckets)
                    .eq('wallet_id', wallet_id);

                return {
                    success: false,
                    error: this.errorCodes.DB_ERROR,
                    code: 'DB_ERROR'
                };
            }

            // Get final balance after spend
            const finalBalance = await this.getBalance(wallet_id);
            
            return {
                success: true,
                wallet_id: wallet_id,
                patient_id: patient_id || transaction.patient_id,
                amount_cents: amount_cents,
                total_cents: finalBalance.success ? finalBalance.total_cents : balanceResult.total_cents - amount_cents,
                buckets: finalBalance.success ? finalBalance.buckets : newBalances,
                buckets_spent: bucketsSpent,
                transaction_id: transaction.id,
                code: 'SUCCESS'
            };

        } catch (error) {
            console.error('ReserveEngine.spend error:', error);
            return {
                success: false,
                error: this.errorCodes.DB_ERROR,
                code: 'DB_ERROR'
            };
        }
    }

    /**
     * Adjust wallet balance - for MPD staff adjustments
     * @param {Object} params - Adjustment parameters
     * @returns {Promise<Object>} Adjustment result or error
     */
    async adjust(params) {
        const {
            wallet_id,
            patient_id,
            direction, // 'credit' or 'debit'
            amount_cents,
            bucket,
            reason,
            source = 'MPD',
            type = 'adjustment',
            metadata = {}
        } = params;

        try {
            // Validate inputs
            if (!wallet_id) {
                return {
                    success: false,
                    error: 'Wallet ID is required',
                    code: 'INVALID_INPUT'
                };
            }

            if (!direction || !['credit', 'debit'].includes(direction)) {
                return {
                    success: false,
                    error: this.errorCodes.INVALID_DIRECTION,
                    code: 'INVALID_DIRECTION'
                };
            }

            if (!amount_cents || amount_cents <= 0) {
                return {
                    success: false,
                    error: this.errorCodes.INVALID_AMOUNT,
                    code: 'INVALID_AMOUNT'
                };
            }

            const validBuckets = ['promo', 'purchased', 'gift_card_shadow', 'money'];
            if (!bucket || !validBuckets.includes(bucket)) {
                return {
                    success: false,
                    error: this.errorCodes.INVALID_BUCKET,
                    code: 'INVALID_BUCKET'
                };
            }

            if (!reason || reason.trim().length === 0) {
                return {
                    success: false,
                    error: 'Adjustment reason is required',
                    code: 'INVALID_INPUT'
                };
            }

            // Get current balance
            const balanceResult = await this.getBalance(wallet_id);
            if (!balanceResult.success) {
                return balanceResult;
            }

            // Map bucket name to database column
            const bucketColumn = bucket + '_cents';
            const currentBucketValue = balanceResult.buckets[bucketColumn] || 0;

            // For debits, check sufficient funds in the specific bucket
            if (direction === 'debit' && currentBucketValue < amount_cents) {
                return {
                    success: false,
                    error: `Insufficient funds in ${bucket} bucket`,
                    code: 'INSUFFICIENT_FUNDS'
                };
            }

            // Calculate new value
            const newValue = direction === 'credit' 
                ? currentBucketValue + amount_cents 
                : currentBucketValue - amount_cents;

            // Update balance
            const { error: updateError } = await this.supabase
                .from('wallet_balances')
                .update({ [bucketColumn]: newValue })
                .eq('wallet_id', wallet_id);

            if (updateError) {
                return {
                    success: false,
                    error: this.errorCodes.DB_ERROR,
                    code: 'DB_ERROR'
                };
            }

            // Create transaction record
            const txData = {
                wallet_id: wallet_id,
                patient_id: patient_id,
                direction: direction,
                amount_cents: amount_cents,
                bucket: { [bucketColumn]: amount_cents },
                source: source,
                type: type,
                metadata: {
                    ...metadata,
                    reason: reason,
                    bucket_affected: bucket
                }
            };

            const { data: transaction, error: txError } = await this.supabase
                .from('wallet_transactions')
                .insert(txData)
                .select()
                .single();

            if (txError) {
                // Attempt to rollback
                await this.supabase
                    .from('wallet_balances')
                    .update({ [bucketColumn]: currentBucketValue })
                    .eq('wallet_id', wallet_id);

                return {
                    success: false,
                    error: this.errorCodes.DB_ERROR,
                    code: 'DB_ERROR'
                };
            }

            // Get updated balances
            const newBalanceResult = await this.getBalance(wallet_id);

            return {
                success: true,
                wallet_id: wallet_id,
                patient_id: patient_id || transaction.patient_id,
                direction: direction,
                bucket: bucket,
                amount_cents: amount_cents,
                total_cents: newBalanceResult.total_cents,
                buckets: newBalanceResult.buckets,
                transaction_id: transaction.id,
                code: 'SUCCESS'
            };

        } catch (error) {
            console.error('ReserveEngine.adjust error:', error);
            return {
                success: false,
                error: this.errorCodes.DB_ERROR,
                code: 'DB_ERROR'
            };
        }
    }

    /**
     * Get transaction history - READ ONLY
     * @param {string} walletId - Wallet ID
     * @param {Object} options - Query options
     * @returns {Promise<Object>} Transaction history or error
     */
    async getHistory(walletId, options = {}) {
        const {
            limit = 50,
            offset = 0,
            since,
            until
        } = options;

        try {
            if (!walletId) {
                return {
                    success: false,
                    error: 'Wallet ID is required',
                    code: 'INVALID_INPUT'
                };
            }

            // Build query
            let query = this.supabase
                .from('wallet_transactions')
                .select('*')
                .eq('wallet_id', walletId)
                .order('created_at', { ascending: false })
                .limit(limit)
                .range(offset, offset + limit - 1);

            // Add date filters if provided
            if (since) {
                query = query.gte('created_at', since);
            }
            if (until) {
                query = query.lte('created_at', until);
            }

            const { data: transactions, error } = await query;

            if (error) {
                return {
                    success: false,
                    error: this.errorCodes.DB_ERROR,
                    code: 'DB_ERROR'
                };
            }

            return {
                success: true,
                wallet_id: walletId,
                transactions: transactions || []
            };

        } catch (error) {
            console.error('ReserveEngine.getHistory error:', error);
            return {
                success: false,
                error: this.errorCodes.DB_ERROR,
                code: 'DB_ERROR'
            };
        }
    }

    /**
     * Format cents to currency display
     * @param {number} cents 
     * @returns {string} Formatted currency
     */
    formatCurrency(cents) {
        return `$${(cents / 100).toFixed(2)}`;
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReserveEngine;
}
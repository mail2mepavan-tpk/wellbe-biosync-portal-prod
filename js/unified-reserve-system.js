/**
 * Unified Reserve System
 * Combines Gift Cards, Wallet, and all payment types into one simple system
 * 
 * PRINCIPLES:
 * 1. One balance for patients to understand
 * 2. Automatic fund selection (no user choice needed)
 * 3. Complete audit trail maintained
 * 4. Backward compatible with existing systems
 */

class UnifiedReserveSystem {
    constructor(supabase) {
        this.supabase = supabase;
        this.spendingPriority = ['promo', 'gift_card', 'purchased'];
    }

    /**
     * Get unified Reserve balance for a patient
     * Combines ALL payment sources into one simple view
     */
    async getUnifiedBalance(patientId) {
        try {
            // First, get the wallet account for this patient
            const { data: walletAccount, error: accountError } = await this.supabase
                .from('wallet_accounts')
                .select('id')
                .eq('patient_id', patientId)
                .eq('wallet_status', 'active')
                .single();

            if (accountError || !walletAccount) {
                console.log('No active wallet found for patient:', patientId);
                // Return empty balance if no wallet exists
                return { success: true, balance: this.getEmptyBalance() };
            }

            // Get wallet balances using the wallet_id
            const { data: walletData, error: walletError } = await this.supabase
                .from('wallet_balances')
                .select('*')
                .eq('wallet_id', walletAccount.id)
                .single();

            // Get gift card balances - gift_cards use customer_email for matching
            // First get patient email
            const { data: patientInfo } = await this.supabase
                .from('master_patients')
                .select('email')
                .eq('id', patientId)
                .single();
                
            let giftCards = [];
            let giftError = null;
            
            if (patientInfo?.email) {
                const result = await this.supabase
                    .from('gift_cards')
                    .select('balance')
                    .eq('customer_email', patientInfo.email)
                    .eq('status', 'active');
                    
                giftCards = result.data;
                giftError = result.error;
            }

            // Calculate totals
            const walletBalance = walletData ? {
                promo: walletData.promo_cents || 0,
                purchased: walletData.purchased_cents || 0,
                money: walletData.money_cents || 0,
                gift_card_shadow: walletData.gift_card_shadow_cents || 0
            } : { promo: 0, purchased: 0, money: 0, gift_card_shadow: 0 };

            const giftCardTotal = giftCards ? 
                giftCards.reduce((sum, card) => sum + (card.balance || 0), 0) : 0;

            // Create unified view including all buckets
            const totalCents = walletBalance.promo + walletBalance.purchased + 
                             walletBalance.money + walletBalance.gift_card_shadow + giftCardTotal;
            
            const unifiedBalance = {
                total_cents: totalCents,
                breakdown: {
                    promo_cents: walletBalance.promo,
                    gift_card_cents: giftCardTotal,
                    purchased_cents: walletBalance.purchased,
                    money_cents: walletBalance.money,
                    gift_card_shadow_cents: walletBalance.gift_card_shadow
                },
                formatted: {
                    total: this.formatCurrency(totalCents),
                    promo: this.formatCurrency(walletBalance.promo),
                    gift_card: this.formatCurrency(giftCardTotal + walletBalance.gift_card_shadow),
                    purchased: this.formatCurrency(walletBalance.purchased),
                    money: this.formatCurrency(walletBalance.money)
                }
            };

            return { success: true, balance: unifiedBalance };

        } catch (error) {
            console.error('Error getting unified balance:', error);
            return { 
                success: false, 
                error: error.message,
                balance: this.getEmptyBalance() 
            };
        }
    }

    /**
     * Add funds to Reserve (unified interface for all fund types)
     */
    async addFunds(patientId, amountCents, fundType, description, staffId) {
        try {
            // Validate fund type
            const validTypes = ['promo', 'gift_card', 'purchased'];
            if (!validTypes.includes(fundType)) {
                throw new Error(`Invalid fund type: ${fundType}`);
            }

            // Ensure wallet exists
            await this.ensureWalletExists(patientId);

            // For gift cards, create a new gift card
            if (fundType === 'gift_card') {
                const cardNumber = this.generateGiftCardNumber();
                const { data: giftCard, error } = await this.supabase
                    .from('gift_cards')
                    .insert({
                        card_number: cardNumber,
                        original_amount: amountCents,
                        balance: amountCents,
                        patient_id: patientId,
                        status: 'active',
                        created_by: staffId,
                        notes: description || 'Added via Reserve system'
                    })
                    .select()
                    .single();

                if (error) throw error;

                // Log transaction
                await this.logTransaction(patientId, amountCents, 'add', fundType, description, {
                    card_number: cardNumber,
                    staff_id: staffId
                });

                return { success: true, message: `Added $${amountCents/100} as gift card` };
            }

            // For wallet funds, update the appropriate bucket
            const updateField = `${fundType}_cents`;
            
            // Get wallet account first
            const { data: walletAccount } = await this.supabase
                .from('wallet_accounts')
                .select('id')
                .eq('patient_id', patientId)
                .single();

            if (!walletAccount) {
                throw new Error('No wallet found for patient');
            }

            // Get current balance
            const { data: current } = await this.supabase
                .from('wallet_balances')
                .select(updateField)
                .eq('wallet_id', walletAccount.id)
                .single();

            const currentAmount = current ? current[updateField] || 0 : 0;
            const newAmount = currentAmount + amountCents;

            // Update balance
            const { error: updateError } = await this.supabase
                .from('wallet_balances')
                .update({ [updateField]: newAmount })
                .eq('wallet_id', walletAccount.id);

            if (updateError) throw updateError;

            // Log transaction
            await this.logTransaction(patientId, amountCents, 'add', fundType, description, {
                staff_id: staffId,
                previous_balance: currentAmount,
                new_balance: newAmount
            });

            return { 
                success: true, 
                message: `Added $${amountCents/100} to ${fundType} balance` 
            };

        } catch (error) {
            console.error('Error adding funds:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Deduct funds from Reserve (automatic fund selection)
     */
    async deductFunds(patientId, amountCents, description, metadata = {}) {
        try {
            // Get current unified balance
            const { balance } = await this.getUnifiedBalance(patientId);
            
            if (balance.total_cents < amountCents) {
                return { 
                    success: false, 
                    error: 'Insufficient funds',
                    available: balance.total_cents,
                    required: amountCents
                };
            }

            // Track deductions for audit
            const deductions = [];
            let remainingAmount = amountCents;

            // Process deductions in priority order
            for (const fundType of this.spendingPriority) {
                if (remainingAmount <= 0) break;

                const available = balance.breakdown[`${fundType}_cents`];
                if (available > 0) {
                    const deductAmount = Math.min(available, remainingAmount);
                    
                    // Perform deduction based on type
                    const result = await this.deductFromFundType(
                        patientId, fundType, deductAmount, description
                    );
                    
                    if (result.success) {
                        deductions.push({
                            type: fundType,
                            amount: deductAmount
                        });
                        remainingAmount -= deductAmount;
                    }
                }
            }

            // Log unified transaction
            await this.logTransaction(patientId, amountCents, 'deduct', 'unified', description, {
                deductions,
                ...metadata
            });

            return {
                success: true,
                message: `Deducted $${amountCents/100} from Reserve`,
                deductions,
                remaining_balance: balance.total_cents - amountCents
            };

        } catch (error) {
            console.error('Error deducting funds:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Process payment using Reserve funds
     */
    async processPayment(patientId, amountCents, description, metadata = {}) {
        // This is the main function called by POS, Kiosk, Booking, etc.
        return await this.deductFunds(patientId, amountCents, description, {
            ...metadata,
            payment_method: 'reserve'
        });
    }

    // Helper functions
    
    async deductFromFundType(patientId, fundType, amountCents, description) {
        try {
            // All fund types now use the same wallet balance logic
            // Map gift_card to the actual bucket name
            if (fundType === 'gift_card') {
                fundType = 'gift_card_shadow';
            }
            
            {
                // Handle wallet deductions
                const updateField = `${fundType}_cents`;
                
                // Get wallet account first
                const { data: walletAccount } = await this.supabase
                    .from('wallet_accounts')
                    .select('id')
                    .eq('patient_id', patientId)
                    .single();

                if (!walletAccount) {
                    return { success: false, error: 'No wallet found' };
                }

                const { data: current } = await this.supabase
                    .from('wallet_balances')
                    .select(updateField)
                    .eq('wallet_id', walletAccount.id)
                    .single();

                const currentAmount = current[updateField] || 0;
                const newAmount = Math.max(0, currentAmount - amountCents);

                await this.supabase
                    .from('wallet_balances')
                    .update({ [updateField]: newAmount })
                    .eq('wallet_id', walletAccount.id);

                return { success: true };
            }
        } catch (error) {
            console.error(`Error deducting from ${fundType}:`, error);
            return { success: false, error: error.message };
        }
    }

    async ensureWalletExists(patientId) {
        // Check if wallet exists
        const { data: exists } = await this.supabase
            .from('wallet_accounts')
            .select('id')
            .eq('patient_id', patientId)
            .single();

        if (!exists) {
            // Create wallet
            const walletNumber = this.generateWalletNumber();
            await this.supabase
                .from('wallet_accounts')
                .insert({
                    patient_id: patientId,
                    wallet_number: walletNumber,
                    is_active: true
                });

            // Get the newly created wallet id
            const { data: newWallet } = await this.supabase
                .from('wallet_accounts')
                .select('id')
                .eq('patient_id', patientId)
                .single();
            
            if (newWallet) {
                // Create balance record with the wallet_id
                await this.supabase
                    .from('wallet_balances')
                    .insert({
                        wallet_id: newWallet.id,
                        promo_cents: 0,
                        purchased_cents: 0,
                        gift_card_shadow_cents: 0
                    });
            }
        }
    }

    async logTransaction(patientId, amount, type, fundType, description, metadata) {
        try {
            // Get wallet_id first
            const { data: walletAccount } = await this.supabase
                .from('wallet_accounts')
                .select('id')
                .eq('patient_id', patientId)
                .single();

            if (walletAccount) {
                // Get current balances for the after snapshot
                const { data: currentBalance } = await this.supabase
                    .from('wallet_balances')
                    .select('promo_cents, purchased_cents, gift_card_shadow_cents')
                    .eq('wallet_id', walletAccount.id)
                    .single();

                await this.supabase
                    .from('wallet_transactions')
                    .insert({
                        wallet_id: walletAccount.id,
                        type: `${type}_${fundType}`,
                        bucket: fundType === 'gift_card' ? 'gift_card' : fundType,
                        amount_cents: type === 'add' ? amount : -amount,
                        balance_promo_after: currentBalance?.promo_cents || 0,
                        balance_purchased_after: currentBalance?.purchased_cents || 0,
                        balance_gift_card_after: currentBalance?.gift_card_shadow_cents || 0,
                        note: description || `${type} ${fundType} funds`,
                        external_ref: metadata?.external_ref || null
                    });
            }
        } catch (error) {
            console.error('Error logging transaction:', error);
        }
    }

    generateGiftCardNumber() {
        const timestamp = Date.now().toString(36).toUpperCase();
        const random = Math.random().toString(36).substring(2, 6).toUpperCase();
        return `BWG${timestamp}${random}`.padEnd(16, '0').substring(0, 16);
    }

    generateWalletNumber() {
        // Consistent prefix for Reserve wallets
        const prefix = '6034';
        let number = prefix;
        for (let i = 0; i < 12; i++) {
            number += Math.floor(Math.random() * 10);
        }
        return number;
    }

    formatCurrency(cents) {
        return `$${(cents / 100).toFixed(2)}`;
    }

    getEmptyBalance() {
        return {
            total_cents: 0,
            breakdown: {
                promo_cents: 0,
                gift_card_cents: 0,
                purchased_cents: 0
            },
            formatted: {
                total: '$0.00',
                promo: '$0.00',
                gift_card: '$0.00',
                purchased: '$0.00'
            }
        };
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UnifiedReserveSystem;
}
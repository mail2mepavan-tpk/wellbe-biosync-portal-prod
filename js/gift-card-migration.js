/**
 * Gift Card to Reserve Migration System
 * Migrates existing gift card balances into the Be Well Reserve system
 * Gift cards will be absorbed into the Reserve card system
 */

class GiftCardMigration {
    constructor(supabase) {
        this.supabase = supabase;
        this.migrationLog = [];
    }

    /**
     * Migrate all active gift cards for a patient into their Reserve account
     */
    async migratePatientGiftCards(patientId) {
        try {
            this.log(`Starting gift card migration for patient ${patientId}`);
            
            // Get all active gift cards for this patient
            const { data: giftCards, error: gcError } = await this.supabase
                .from('gift_cards')
                .select('*')
                .eq('patient_id', patientId)
                .eq('is_active', true)
                .gt('balance', 0);

            if (gcError) throw gcError;

            if (!giftCards || giftCards.length === 0) {
                this.log('No active gift cards found for migration');
                return { success: true, migrated: 0, totalAmount: 0 };
            }

            // Ensure patient has a wallet account
            await this.ensureWalletAccount(patientId);

            let totalMigrated = 0;
            let migratedCount = 0;

            // Migrate each gift card
            for (const giftCard of giftCards) {
                const result = await this.migrateSingleGiftCard(giftCard, patientId);
                if (result.success) {
                    totalMigrated += result.amount;
                    migratedCount++;
                }
            }

            this.log(`Migration complete: ${migratedCount} cards, total $${(totalMigrated/100).toFixed(2)}`);

            return {
                success: true,
                migrated: migratedCount,
                totalAmount: totalMigrated,
                log: this.migrationLog
            };

        } catch (error) {
            this.log(`Migration error: ${error.message}`, 'error');
            return {
                success: false,
                error: error.message,
                log: this.migrationLog
            };
        }
    }

    /**
     * Migrate a single gift card into Reserve
     */
    async migrateSingleGiftCard(giftCard, patientId) {
        try {
            const balanceCents = Math.round(giftCard.balance * 100);
            
            this.log(`Migrating gift card ${giftCard.card_number} with balance $${giftCard.balance}`);

            // Start transaction
            const { error: txError } = await this.supabase.rpc('begin_transaction');
            if (txError) throw txError;

            try {
                // 1. Add balance to wallet_balances (gift_card_shadow becomes real balance)
                const { data: currentBalance, error: balError } = await this.supabase
                    .from('wallet_balances')
                    .select('purchased_cents')
                    .eq('wallet_account_id', patientId)
                    .single();

                if (balError) throw balError;

                const newPurchasedBalance = (currentBalance?.purchased_cents || 0) + balanceCents;

                // Update wallet balance - moving gift card balance to purchased credits
                const { error: updateError } = await this.supabase
                    .from('wallet_balances')
                    .update({
                        purchased_cents: newPurchasedBalance,
                        updated_at: new Date().toISOString()
                    })
                    .eq('wallet_account_id', patientId);

                if (updateError) throw updateError;

                // 2. Create wallet transaction for audit trail
                const { error: walletTxError } = await this.supabase
                    .from('wallet_transactions')
                    .insert({
                        wallet_account_id: patientId,
                        amount_cents: balanceCents,
                        transaction_type: 'gift_card_migration',
                        description: `Migrated gift card ${giftCard.card_number} to Reserve`,
                        metadata: {
                            gift_card_id: giftCard.id,
                            gift_card_number: giftCard.card_number,
                            original_balance: giftCard.balance,
                            migration_date: new Date().toISOString()
                        }
                    });

                if (walletTxError) throw walletTxError;

                // 3. Zero out the gift card balance
                const { error: gcUpdateError } = await this.supabase
                    .from('gift_cards')
                    .update({
                        balance: 0,
                        is_active: false,
                        last_used: new Date().toISOString(),
                        notes: `Migrated to Reserve on ${new Date().toLocaleDateString()}`
                    })
                    .eq('id', giftCard.id);

                if (gcUpdateError) throw gcUpdateError;

                // 4. Create gift card transaction for audit
                const { error: gcTxError } = await this.supabase
                    .from('gift_card_transactions')
                    .insert({
                        gift_card_id: giftCard.id,
                        transaction_type: 'migration',
                        amount: -giftCard.balance,
                        balance_after: 0,
                        notes: 'Migrated to Be Well Reserve system'
                    });

                if (gcTxError) throw gcTxError;

                // Commit transaction
                const { error: commitError } = await this.supabase.rpc('commit_transaction');
                if (commitError) throw commitError;

                this.log(`Successfully migrated $${giftCard.balance} from card ${giftCard.card_number}`);

                return { success: true, amount: balanceCents };

            } catch (innerError) {
                // Rollback on error
                await this.supabase.rpc('rollback_transaction');
                throw innerError;
            }

        } catch (error) {
            this.log(`Error migrating gift card ${giftCard.card_number}: ${error.message}`, 'error');
            return { success: false, error: error.message };
        }
    }

    /**
     * Ensure patient has a wallet account
     */
    async ensureWalletAccount(patientId) {
        // Check if wallet exists
        const { data: wallet, error: checkError } = await this.supabase
            .from('wallet_accounts')
            .select('id')
            .eq('patient_id', patientId)
            .single();

        if (checkError && checkError.code === 'PGRST116') {
            // No wallet found, create one
            const walletNumber = this.generateWalletNumber();
            
            const { error: createError } = await this.supabase
                .from('wallet_accounts')
                .insert({
                    patient_id: patientId,
                    wallet_number: walletNumber,
                    is_active: true
                });

            if (createError) throw createError;

            // Create balance record
            const { error: balanceError } = await this.supabase
                .from('wallet_balances')
                .insert({
                    wallet_account_id: patientId,
                    promo_cents: 0,
                    purchased_cents: 0,
                    gift_card_shadow_cents: 0,
                    money_cents: 0
                });

            if (balanceError) throw balanceError;

            this.log(`Created new wallet account with number ${walletNumber}`);
        }
    }

    /**
     * Generate Reserve card number
     */
    generateWalletNumber() {
        const prefix = '6034';
        let number = prefix;
        for (let i = 0; i < 12; i++) {
            number += Math.floor(Math.random() * 10);
        }
        return number;
    }

    /**
     * Log migration activity
     */
    log(message, type = 'info') {
        const entry = {
            timestamp: new Date().toISOString(),
            type,
            message
        };
        this.migrationLog.push(entry);
        console.log(`[GiftCard Migration ${type}] ${message}`);
    }

    /**
     * Get migration status for all patients
     */
    async getMigrationStatus() {
        try {
            // Get counts
            const { data: activeGiftCards, error: gcError } = await this.supabase
                .from('gift_cards')
                .select('id, balance, patient_id')
                .eq('is_active', true)
                .gt('balance', 0);

            if (gcError) throw gcError;

            const totalCards = activeGiftCards?.length || 0;
            const totalBalance = activeGiftCards?.reduce((sum, card) => sum + card.balance, 0) || 0;
            const uniquePatients = [...new Set(activeGiftCards?.map(gc => gc.patient_id) || [])];

            return {
                success: true,
                status: {
                    activeGiftCards: totalCards,
                    totalBalance: totalBalance,
                    affectedPatients: uniquePatients.length,
                    patients: uniquePatients
                }
            };

        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Migrate all gift cards system-wide
     */
    async migrateAllGiftCards() {
        try {
            const status = await this.getMigrationStatus();
            if (!status.success) throw new Error(status.error);

            const { patients } = status.status;
            
            this.log(`Starting system-wide migration for ${patients.length} patients`);

            const results = {
                success: 0,
                failed: 0,
                totalAmount: 0,
                errors: []
            };

            for (const patientId of patients) {
                const result = await this.migratePatientGiftCards(patientId);
                if (result.success) {
                    results.success++;
                    results.totalAmount += result.totalAmount;
                } else {
                    results.failed++;
                    results.errors.push({ patientId, error: result.error });
                }
            }

            this.log(`System-wide migration complete: ${results.success} succeeded, ${results.failed} failed`);

            return results;

        } catch (error) {
            this.log(`System-wide migration error: ${error.message}`, 'error');
            return {
                success: false,
                error: error.message
            };
        }
    }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GiftCardMigration;
}
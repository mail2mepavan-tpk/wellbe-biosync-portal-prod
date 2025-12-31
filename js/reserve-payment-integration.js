// Be Well Reserve Payment Integration
// This module handles Reserve card payments across all systems

class ReservePaymentSystem {
    constructor(supabase) {
        this.supabase = supabase;
        this.currentBalance = 0;
        this.cardNumber = null;
        this.patientId = null;
    }

    // Format card number for display
    formatCardNumber(number) {
        if (!number) return '';
        return number.replace(/(\d{4})(\d{4})(\d{4})(\d{4})/, '$1 $2 $3 $4');
    }

    // Mask card number for security
    maskCardNumber(number) {
        if (!number || number.length < 16) return '****';
        return number.slice(0, 4) + ' **** **** ' + number.slice(-4);
    }

    // Check balance by card number
    async checkBalance(cardNumber) {
        try {
            // First try to find the wallet account
            const { data: wallet, error } = await this.supabase
                .from('wallet_accounts')
                .select('*, wallet_buckets(*)')
                .eq('wallet_number', cardNumber)
                .single();

            if (error || !wallet) {
                return { success: false, message: 'Card not found' };
            }

            // Calculate total balance from buckets
            let totalBalance = 0;
            if (wallet.wallet_buckets) {
                wallet.wallet_buckets.forEach(bucket => {
                    totalBalance += parseFloat(bucket.balance) || 0;
                });
            }

            this.currentBalance = totalBalance;
            this.cardNumber = cardNumber;
            this.patientId = wallet.patient_id;

            return {
                success: true,
                balance: totalBalance,
                cardNumber: this.maskCardNumber(cardNumber),
                patientName: wallet.patient_name || 'Guest',
                isActive: wallet.wallet_status === 'active'
            };
        } catch (error) {
            console.error('Error checking balance:', error);
            return { success: false, message: 'Error checking balance' };
        }
    }

    // Process payment
    async processPayment(amount, description, location = 'unknown') {
        if (!this.cardNumber) {
            return { success: false, message: 'No card loaded' };
        }

        if (amount > this.currentBalance) {
            return { success: false, message: 'Insufficient funds' };
        }

        try {
            // Start transaction
            const { data: wallet, error: walletError } = await this.supabase
                .from('wallet_accounts')
                .select('id, patient_id')
                .eq('wallet_number', this.cardNumber)
                .single();

            if (walletError || !wallet) {
                return { success: false, message: 'Card not found' };
            }

            // Get current buckets
            const { data: buckets, error: bucketsError } = await this.supabase
                .from('wallet_buckets')
                .select('*')
                .eq('wallet_id', wallet.id)
                .order('bucket_type');

            if (bucketsError) {
                return { success: false, message: 'Error accessing wallet' };
            }

            // Deduct from buckets in order: promo, gift_card, purchased
            let remainingAmount = amount;
            const bucketUpdates = [];
            const transactionDetails = [];

            for (const bucket of buckets) {
                if (remainingAmount <= 0) break;

                const bucketBalance = parseFloat(bucket.balance) || 0;
                if (bucketBalance > 0) {
                    const deductAmount = Math.min(bucketBalance, remainingAmount);
                    const newBalance = bucketBalance - deductAmount;

                    bucketUpdates.push({
                        id: bucket.id,
                        balance: newBalance
                    });

                    transactionDetails.push({
                        bucket_type: bucket.bucket_type,
                        amount: deductAmount
                    });

                    remainingAmount -= deductAmount;
                }
            }

            if (remainingAmount > 0) {
                return { success: false, message: 'Insufficient funds after calculation' };
            }

            // Update bucket balances
            for (const update of bucketUpdates) {
                await this.supabase
                    .from('wallet_buckets')
                    .update({ balance: update.balance })
                    .eq('id', update.id);
            }

            // Record transaction
            const { error: txError } = await this.supabase
                .from('wallet_transactions')
                .insert({
                    wallet_id: wallet.id,
                    transaction_type: 'purchase',
                    amount: -amount,
                    description: description,
                    location: location,
                    metadata: {
                        bucket_breakdown: transactionDetails,
                        processed_by: 'reserve_payment_system'
                    }
                });

            if (txError) {
                console.error('Transaction recording error:', txError);
            }

            // Update balance
            this.currentBalance -= amount;

            return {
                success: true,
                newBalance: this.currentBalance,
                transactionId: Date.now(),
                message: 'Payment successful'
            };

        } catch (error) {
            console.error('Payment error:', error);
            return { success: false, message: 'Payment processing error' };
        }
    }

    // Quick balance check by patient email
    async getPatientBalance(email) {
        try {
            const { data: patient, error: patientError } = await this.supabase
                .from('patients')
                .select('id')
                .eq('email', email)
                .single();

            if (patientError || !patient) {
                return { success: false, message: 'Patient not found' };
            }

            const { data: wallet, error: walletError } = await this.supabase
                .from('wallet_accounts')
                .select('*, wallet_buckets(*)')
                .eq('patient_id', patient.id)
                .eq('wallet_status', 'active')
                .single();

            if (walletError || !wallet) {
                return { success: false, message: 'No active wallet found' };
            }

            let totalBalance = 0;
            if (wallet.wallet_buckets) {
                wallet.wallet_buckets.forEach(bucket => {
                    totalBalance += parseFloat(bucket.balance) || 0;
                });
            }

            return {
                success: true,
                balance: totalBalance,
                cardNumber: this.maskCardNumber(wallet.wallet_number),
                walletId: wallet.id
            };

        } catch (error) {
            console.error('Error getting patient balance:', error);
            return { success: false, message: 'Error checking balance' };
        }
    }

    // Add funds (for staff use)
    async addFunds(cardNumber, amount, bucketType = 'purchased', description = 'Manual reload') {
        try {
            const { data: wallet, error: walletError } = await this.supabase
                .from('wallet_accounts')
                .select('id')
                .eq('wallet_number', cardNumber)
                .single();

            if (walletError || !wallet) {
                return { success: false, message: 'Card not found' };
            }

            // Get or create bucket
            const { data: bucket, error: bucketError } = await this.supabase
                .from('wallet_buckets')
                .select('*')
                .eq('wallet_id', wallet.id)
                .eq('bucket_type', bucketType)
                .single();

            if (bucketError) {
                // Create bucket if doesn't exist
                await this.supabase
                    .from('wallet_buckets')
                    .insert({
                        wallet_id: wallet.id,
                        bucket_type: bucketType,
                        balance: amount
                    });
            } else {
                // Update existing bucket
                const newBalance = (parseFloat(bucket.balance) || 0) + amount;
                await this.supabase
                    .from('wallet_buckets')
                    .update({ balance: newBalance })
                    .eq('id', bucket.id);
            }

            // Record transaction
            await this.supabase
                .from('wallet_transactions')
                .insert({
                    wallet_id: wallet.id,
                    transaction_type: 'reload',
                    amount: amount,
                    description: description,
                    metadata: {
                        bucket_type: bucketType,
                        added_by: localStorage.getItem('staffUser') || 'system'
                    }
                });

            return { success: true, message: 'Funds added successfully' };

        } catch (error) {
            console.error('Error adding funds:', error);
            return { success: false, message: 'Error adding funds' };
        }
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReservePaymentSystem;
}
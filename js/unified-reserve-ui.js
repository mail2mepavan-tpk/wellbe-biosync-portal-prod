/**
 * Unified Reserve UI for Master Patient Database
 * Replaces the complex gift card/wallet/shadow system with one simple interface
 */

class UnifiedReserveUI {
    constructor() {
        this.reserveSystem = null;
        this.currentPatientId = null;
    }

    async init() {
        // Initialize the unified reserve system
        if (typeof UnifiedReserveSystem !== 'undefined' && window.supabase) {
            this.reserveSystem = new UnifiedReserveSystem(window.supabase);
        }
    }

    /**
     * Enhanced Reserve Card Info - replaces the existing loadReserveCardInfo function
     */
    async loadEnhancedReserveInfo(patientId) {
        this.currentPatientId = patientId;
        const container = document.getElementById(`reserve-card-info-${patientId}`);
        if (!container) return;

        try {
            // Get unified balance
            const balanceResult = await this.reserveSystem.getUnifiedBalance(patientId);
            
            if (!balanceResult.success) {
                container.innerHTML = `
                    <div style="text-align: center; color: #dc2626; padding: 1rem;">
                        <i class="fas fa-exclamation-circle"></i> Error loading Reserve information
                    </div>
                `;
                return;
            }

            const balance = balanceResult.balance;

            // Update the main balance displays
            document.getElementById(`reserve-balance-${patientId}`).textContent = balance.formatted.total;
            document.getElementById(`purchased-balance-${patientId}`).textContent = balance.formatted.purchased;
            document.getElementById(`promo-balance-${patientId}`).textContent = balance.formatted.promo;
            document.getElementById(`gift-card-shadow-${patientId}`).textContent = balance.formatted.gift_card;

            // Create unified management interface
            container.innerHTML = `
                <!-- Unified Balance Display -->
                <div style="background: white; border: 2px solid #3E5B3D; border-radius: 12px; padding: 1.5rem; margin-bottom: 1rem;">
                    <div style="text-align: center; margin-bottom: 1.5rem;">
                        <div style="font-size: 2.5rem; font-weight: 700; color: #3E5B3D;">
                            ${balance.formatted.total}
                        </div>
                        <div style="font-size: 1rem; color: #666; margin-top: 0.5rem;">
                            Total Be Well Reserve™ Balance
                        </div>
                    </div>
                    
                    <!-- Balance Breakdown -->
                    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; padding-top: 1rem; border-top: 1px solid #e5e7eb;">
                        <div style="text-align: center; padding: 0.75rem; background: #f0fdf4; border-radius: 8px;">
                            <div style="font-size: 0.875rem; color: #166534; margin-bottom: 0.25rem;">Gift Credits</div>
                            <div style="font-size: 1.25rem; font-weight: 600; color: #166534;">${balance.formatted.gift_card}</div>
                        </div>
                        <div style="text-align: center; padding: 0.75rem; background: #eff6ff; border-radius: 8px;">
                            <div style="font-size: 0.875rem; color: #1e40af; margin-bottom: 0.25rem;">Purchased</div>
                            <div style="font-size: 1.25rem; font-weight: 600; color: #1e40af;">${balance.formatted.purchased}</div>
                        </div>
                        <div style="text-align: center; padding: 0.75rem; background: #fef3c7; border-radius: 8px;">
                            <div style="font-size: 0.875rem; color: #92400e; margin-bottom: 0.25rem;">Promotional</div>
                            <div style="font-size: 1.25rem; font-weight: 600; color: #92400e;">${balance.formatted.promo}</div>
                        </div>
                        <div style="text-align: center; padding: 0.75rem; background: #f3f4f6; border-radius: 8px;">
                            <div style="font-size: 0.875rem; color: #4b5563; margin-bottom: 0.25rem;">Cash/Money</div>
                            <div style="font-size: 1.25rem; font-weight: 600; color: #4b5563;">${balance.formatted.money}</div>
                        </div>
                    </div>
                </div>

                <!-- Quick Actions -->
                <div style="margin-bottom: 1.5rem;">
                    <h4 style="margin-bottom: 1rem; color: #3E5B3D;">
                        <i class="fas fa-bolt"></i> Quick Actions
                    </h4>
                    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem;">
                        <button onclick="unifiedReserveUI.quickAdd('${patientId}', 25, 'promo')" 
                                class="btn btn-sm" 
                                style="background: #fbbf24; color: #000; padding: 0.75rem; font-size: 0.875rem;">
                            +$25 Promo
                        </button>
                        <button onclick="unifiedReserveUI.quickAdd('${patientId}', 50, 'gift_card')" 
                                class="btn btn-sm" 
                                style="background: #10b981; color: white; padding: 0.75rem; font-size: 0.875rem;">
                            +$50 Gift
                        </button>
                        <button onclick="unifiedReserveUI.quickAdd('${patientId}', 100, 'purchased')" 
                                class="btn btn-sm" 
                                style="background: #3b82f6; color: white; padding: 0.75rem; font-size: 0.875rem;">
                            +$100 Purchase
                        </button>
                    </div>
                </div>

                <!-- Add/Deduct Funds Section -->
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
                    <!-- Add Funds -->
                    <div style="background: #f0fdf4; padding: 1rem; border-radius: 8px; border: 1px solid #bbf7d0;">
                        <h5 style="margin-bottom: 0.75rem; color: #166534;">
                            <i class="fas fa-plus-circle"></i> Add Funds
                        </h5>
                        <input type="number" 
                               id="add-amount-${patientId}" 
                               placeholder="Amount" 
                               step="0.01" 
                               min="0"
                               style="width: 100%; padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 4px; margin-bottom: 0.5rem;">
                        <select id="add-type-${patientId}" 
                                style="width: 100%; padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 4px; margin-bottom: 0.5rem;">
                            <option value="promo">Promotional Credit</option>
                            <option value="gift_card">Gift Card</option>
                            <option value="purchased">Purchased Credit</option>
                            <option value="money">Cash/Money</option>
                        </select>
                        <input type="text" 
                               id="add-description-${patientId}" 
                               placeholder="Description/Reason" 
                               style="width: 100%; padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 4px; margin-bottom: 0.5rem;">
                        <button onclick="unifiedReserveUI.addFunds('${patientId}')" 
                                class="btn btn-success btn-sm" 
                                style="width: 100%; padding: 0.75rem;">
                            <i class="fas fa-plus"></i> Add Funds
                        </button>
                    </div>

                    <!-- Deduct Funds -->
                    <div style="background: #fef2f2; padding: 1rem; border-radius: 8px; border: 1px solid #fecaca;">
                        <h5 style="margin-bottom: 0.75rem; color: #991b1b;">
                            <i class="fas fa-minus-circle"></i> Deduct Funds
                        </h5>
                        <input type="number" 
                               id="deduct-amount-${patientId}" 
                               placeholder="Amount" 
                               step="0.01" 
                               min="0"
                               style="width: 100%; padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 4px; margin-bottom: 0.5rem;">
                        <input type="text" 
                               id="deduct-description-${patientId}" 
                               placeholder="Description/Reason" 
                               style="width: 100%; padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 4px; margin-bottom: 0.5rem;">
                        <button onclick="unifiedReserveUI.deductFunds('${patientId}')" 
                                class="btn btn-danger btn-sm" 
                                style="width: 100%; padding: 0.75rem;">
                            <i class="fas fa-minus"></i> Deduct Funds
                        </button>
                        <div style="margin-top: 0.5rem; font-size: 0.75rem; color: #6b7280;">
                            <i class="fas fa-info-circle"></i> 
                            Auto-deducts: Promo → Gift → Purchased → Cash
                        </div>
                    </div>
                </div>

                <!-- Recent Transactions -->
                <div id="reserve-transactions-${patientId}" style="margin-top: 1.5rem;">
                    <h4 style="margin-bottom: 1rem; color: #3E5B3D;">
                        <i class="fas fa-history"></i> Recent Transactions
                    </h4>
                    <div style="text-align: center; color: #6b7280;">
                        <i class="fas fa-spinner fa-spin"></i> Loading transactions...
                    </div>
                </div>
            `;

            // Load recent transactions
            await this.loadRecentTransactions(patientId);

        } catch (error) {
            console.error('Error loading enhanced Reserve info:', error);
            container.innerHTML = `
                <div style="text-align: center; color: #dc2626; padding: 1rem;">
                    <i class="fas fa-exclamation-circle"></i> Error: ${error.message}
                </div>
            `;
        }
    }

    async loadRecentTransactions(patientId) {
        const container = document.getElementById(`reserve-transactions-${patientId}`);
        if (!container) return;

        try {
            // Get recent transactions
            const { data: transactions, error } = await supabase
                .from('wallet_transactions')
                .select('*')
                .eq('wallet_account_id', patientId)
                .order('created_at', { ascending: false })
                .limit(5);

            if (error) throw error;

            if (!transactions || transactions.length === 0) {
                container.innerHTML = `
                    <h4 style="margin-bottom: 1rem; color: #3E5B3D;">
                        <i class="fas fa-history"></i> Recent Transactions
                    </h4>
                    <p style="text-align: center; color: #6b7280;">No transactions yet</p>
                `;
                return;
            }

            // Format transactions
            const transactionHtml = transactions.map(tx => {
                const isCredit = tx.amount_cents > 0;
                const amount = Math.abs(tx.amount_cents) / 100;
                const date = new Date(tx.created_at).toLocaleDateString();
                const time = new Date(tx.created_at).toLocaleTimeString();

                return `
                    <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem; border-bottom: 1px solid #e5e7eb;">
                        <div>
                            <div style="font-weight: 500;">${tx.description || tx.transaction_type}</div>
                            <div style="font-size: 0.875rem; color: #6b7280;">${date} at ${time}</div>
                        </div>
                        <div style="font-weight: 600; color: ${isCredit ? '#10b981' : '#dc2626'};">
                            ${isCredit ? '+' : '-'}$${amount.toFixed(2)}
                        </div>
                    </div>
                `;
            }).join('');

            container.innerHTML = `
                <h4 style="margin-bottom: 1rem; color: #3E5B3D;">
                    <i class="fas fa-history"></i> Recent Transactions
                </h4>
                <div style="background: white; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
                    ${transactionHtml}
                </div>
                <div style="text-align: center; margin-top: 1rem;">
                    <a href="/admin/reserve-dashboard.html?patient_id=${patientId}" 
                       target="_blank" 
                       style="color: #3E5B3D; text-decoration: none; font-size: 0.875rem;">
                        View all transactions →
                    </a>
                </div>
            `;

        } catch (error) {
            console.error('Error loading transactions:', error);
        }
    }

    async quickAdd(patientId, amount, type) {
        const amountCents = amount * 100;
        const descriptions = {
            'promo': `Quick add $${amount} promotional credit`,
            'gift_card': `Quick add $${amount} gift card`,
            'purchased': `Quick add $${amount} purchased credit`
        };

        const result = await this.reserveSystem.addFunds(
            patientId,
            amountCents,
            type,
            descriptions[type],
            localStorage.getItem('userEmail') || 'staff'
        );

        if (result.success) {
            showToast(result.message, 'success');
            await this.loadEnhancedReserveInfo(patientId);
        } else {
            showToast(`Error: ${result.error}`, 'error');
        }
    }

    async addFunds(patientId) {
        const amount = parseFloat(document.getElementById(`add-amount-${patientId}`).value);
        const type = document.getElementById(`add-type-${patientId}`).value;
        const description = document.getElementById(`add-description-${patientId}`).value;

        if (!amount || amount <= 0) {
            showToast('Please enter a valid amount', 'error');
            return;
        }

        const amountCents = Math.round(amount * 100);
        const result = await this.reserveSystem.addFunds(
            patientId,
            amountCents,
            type,
            description || `Add ${type} funds`,
            localStorage.getItem('userEmail') || 'staff'
        );

        if (result.success) {
            showToast(result.message, 'success');
            // Clear form
            document.getElementById(`add-amount-${patientId}`).value = '';
            document.getElementById(`add-description-${patientId}`).value = '';
            // Reload
            await this.loadEnhancedReserveInfo(patientId);
        } else {
            showToast(`Error: ${result.error}`, 'error');
        }
    }

    async deductFunds(patientId) {
        const amount = parseFloat(document.getElementById(`deduct-amount-${patientId}`).value);
        const description = document.getElementById(`deduct-description-${patientId}`).value;

        if (!amount || amount <= 0) {
            showToast('Please enter a valid amount', 'error');
            return;
        }

        if (!description) {
            showToast('Please enter a description for the deduction', 'error');
            return;
        }

        const amountCents = Math.round(amount * 100);
        const result = await this.reserveSystem.deductFunds(
            patientId,
            amountCents,
            description,
            { staff: localStorage.getItem('userEmail') || 'staff' }
        );

        if (result.success) {
            // Show breakdown
            let message = result.message;
            if (result.deductions && result.deductions.length > 0) {
                const breakdown = result.deductions.map(d => 
                    `${d.type}: $${(d.amount/100).toFixed(2)}`
                ).join(', ');
                message += ` (${breakdown})`;
            }
            showToast(message, 'success');
            
            // Clear form
            document.getElementById(`deduct-amount-${patientId}`).value = '';
            document.getElementById(`deduct-description-${patientId}`).value = '';
            // Reload
            await this.loadEnhancedReserveInfo(patientId);
        } else {
            showToast(`Error: ${result.error}`, 'error');
        }
    }
}

// Create global instance
window.unifiedReserveUI = new UnifiedReserveUI();

// Override the existing loadReserveCardInfo function
window.loadReserveCardInfo = async function(patientId) {
    // Initialize if needed
    if (!window.unifiedReserveUI.reserveSystem) {
        await window.unifiedReserveUI.init();
    }
    
    // Load the enhanced UI
    await window.unifiedReserveUI.loadEnhancedReserveInfo(patientId);
};
/**
 * Be Well Credits Widget
 * A standalone widget for displaying and managing Be Well Credits
 */

(function(window) {
    'use strict';

    // Widget styles
    const styles = `
        .bw-credits-widget {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: white;
            border-radius: 12px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            padding: 20px;
            margin: 16px 0;
        }

        .bw-credits-widget.compact {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 16px 20px;
        }

        .bw-credits-widget h3 {
            margin: 0 0 16px 0;
            font-size: 18px;
            color: #1a1a1a;
        }

        .bw-credits-balance {
            display: flex;
            align-items: baseline;
            gap: 8px;
        }

        .bw-credits-balance-label {
            font-size: 14px;
            color: #666;
        }

        .bw-credits-balance-value {
            font-size: 28px;
            font-weight: 600;
            color: #4CAF50;
        }

        .bw-credits-balance-promo {
            font-size: 14px;
            color: #7b1fa2;
        }

        .bw-credits-widget.compact .bw-credits-balance-value {
            font-size: 20px;
        }

        .bw-credits-transactions {
            margin-top: 20px;
            border-top: 1px solid #eee;
            padding-top: 20px;
        }

        .bw-credits-transactions h4 {
            margin: 0 0 12px 0;
            font-size: 16px;
            color: #333;
        }

        .bw-credits-transaction {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 12px 0;
            border-bottom: 1px solid #f5f5f5;
        }

        .bw-credits-transaction:last-child {
            border-bottom: none;
        }

        .bw-credits-transaction-info {
            flex: 1;
        }

        .bw-credits-transaction-type {
            font-size: 12px;
            color: #666;
            text-transform: uppercase;
        }

        .bw-credits-transaction-desc {
            font-size: 14px;
            color: #333;
            margin-top: 2px;
        }

        .bw-credits-transaction-amount {
            font-weight: 500;
            font-size: 16px;
        }

        .bw-credits-transaction-amount.positive {
            color: #4CAF50;
        }

        .bw-credits-transaction-amount.negative {
            color: #f44336;
        }

        .bw-credits-purchase {
            margin-top: 20px;
            text-align: center;
        }

        .bw-credits-purchase-btn {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            font-size: 16px;
            font-weight: 500;
            cursor: pointer;
            transition: transform 0.2s;
        }

        .bw-credits-purchase-btn:hover {
            transform: translateY(-1px);
        }

        .bw-credits-loading {
            text-align: center;
            padding: 20px;
            color: #666;
        }

        .bw-credits-error {
            background: #ffebee;
            color: #c62828;
            padding: 12px;
            border-radius: 8px;
            font-size: 14px;
        }

        .bw-credits-purchase-modal {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
        }

        .bw-credits-purchase-content {
            background: white;
            padding: 32px;
            border-radius: 12px;
            max-width: 400px;
            width: 90%;
        }

        .bw-credits-purchase-content h3 {
            margin: 0 0 24px 0;
            font-size: 24px;
            color: #1a1a1a;
        }

        .bw-credits-amount-options {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
            margin-bottom: 20px;
        }

        .bw-credits-amount-option {
            background: #f5f5f5;
            border: 2px solid transparent;
            padding: 16px;
            border-radius: 8px;
            cursor: pointer;
            text-align: center;
            transition: all 0.2s;
        }

        .bw-credits-amount-option:hover {
            background: #eee;
        }

        .bw-credits-amount-option.selected {
            border-color: #4CAF50;
            background: #e8f5e9;
        }

        .bw-credits-amount-option-value {
            font-size: 20px;
            font-weight: 600;
            color: #333;
        }

        .bw-credits-amount-option-bonus {
            font-size: 12px;
            color: #4CAF50;
            margin-top: 4px;
        }

        .bw-credits-custom-amount {
            margin-bottom: 20px;
        }

        .bw-credits-custom-amount input {
            width: 100%;
            padding: 12px;
            border: 1px solid #ddd;
            border-radius: 8px;
            font-size: 16px;
        }

        .bw-credits-purchase-actions {
            display: flex;
            gap: 12px;
        }

        .bw-credits-purchase-actions button {
            flex: 1;
            padding: 12px 20px;
            border: none;
            border-radius: 8px;
            font-size: 16px;
            font-weight: 500;
            cursor: pointer;
        }

        .bw-credits-purchase-actions .cancel {
            background: #f5f5f5;
            color: #666;
        }

        .bw-credits-purchase-actions .confirm {
            background: #4CAF50;
            color: white;
        }
    `;

    // Main widget class
    class BeWellCredits {
        constructor() {
            this.supabase = null;
            this.stripe = null;
            this.user = null;
            this.widgets = [];
            this.config = {};
        }

        init(config) {
            this.config = config;

            // Add styles
            if (!document.getElementById('bw-credits-styles')) {
                const styleTag = document.createElement('style');
                styleTag.id = 'bw-credits-styles';
                styleTag.textContent = styles;
                document.head.appendChild(styleTag);
            }

            // Load Supabase
            if (!window.supabase) {
                const script = document.createElement('script');
                script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
                script.onload = () => this.initSupabase();
                document.head.appendChild(script);
            } else {
                this.initSupabase();
            }

            // Load Stripe if purchase is enabled
            if (config.stripePublishableKey && !window.Stripe) {
                const script = document.createElement('script');
                script.src = 'https://js.stripe.com/v3/';
                script.onload = () => {
                    this.stripe = window.Stripe(config.stripePublishableKey);
                };
                document.head.appendChild(script);
            } else if (config.stripePublishableKey) {
                this.stripe = window.Stripe(config.stripePublishableKey);
            }
        }

        initSupabase() {
            const { createClient } = window.supabase;
            this.supabase = createClient(this.config.supabaseUrl, this.config.supabaseAnonKey);
            this.checkAuth();
        }

        async checkAuth() {
            const { data: { session } } = await this.supabase.auth.getSession();
            if (session) {
                this.user = session.user;
                this.refreshWidgets();
            }

            // Listen for auth changes
            this.supabase.auth.onAuthStateChange((event, session) => {
                this.user = session?.user || null;
                this.refreshWidgets();
            });
        }

        createWidget(elementId, options = {}) {
            const element = document.getElementById(elementId);
            if (!element) return;

            const widget = {
                element,
                options,
                elementId
            };

            this.widgets.push(widget);
            this.renderWidget(widget);
        }

        createPurchaseWidget(elementId) {
            const element = document.getElementById(elementId);
            if (!element) return;

            element.innerHTML = `
                <div class="bw-credits-purchase">
                    <button class="bw-credits-purchase-btn" onclick="BeWellCredits.showPurchaseModal()">
                        Purchase Credits
                    </button>
                </div>
            `;
        }

        async renderWidget(widget) {
            const { element, options } = widget;

            if (!this.user) {
                element.innerHTML = `
                    <div class="bw-credits-widget ${options.style || ''}">
                        <div class="bw-credits-error">Please login to view your credits</div>
                    </div>
                `;
                return;
            }

            // Show loading
            element.innerHTML = `
                <div class="bw-credits-widget ${options.style || ''}">
                    <div class="bw-credits-loading">Loading credits...</div>
                </div>
            `;

            try {
                // Fetch credit balance
                const response = await fetch(`/.netlify/functions/credits-get`, {
                    headers: {
                        'Authorization': `Bearer ${this.user.access_token}`
                    }
                });

                if (!response.ok) throw new Error('Failed to load credits');

                const data = await response.json();

                // Render based on style
                if (options.style === 'compact') {
                    element.innerHTML = this.renderCompactWidget(data);
                } else {
                    element.innerHTML = this.renderFullWidget(data, options);
                }
            } catch (error) {
                element.innerHTML = `
                    <div class="bw-credits-widget ${options.style || ''}">
                        <div class="bw-credits-error">Failed to load credits</div>
                    </div>
                `;
            }
        }

        renderCompactWidget(data) {
            const totalBalance = data.balance_cents + data.balance_promo_cents;
            return `
                <div class="bw-credits-widget compact">
                    <div class="bw-credits-balance">
                        <span class="bw-credits-balance-label">Credits:</span>
                        <span class="bw-credits-balance-value">$${(totalBalance / 100).toFixed(2)}</span>
                        ${data.balance_promo_cents > 0 ? `
                            <span class="bw-credits-balance-promo">(+$${(data.balance_promo_cents / 100).toFixed(2)} promo)</span>
                        ` : ''}
                    </div>
                </div>
            `;
        }

        renderFullWidget(data, options) {
            const totalBalance = data.balance_cents + data.balance_promo_cents;
            let html = `
                <div class="bw-credits-widget">
                    <h3>Your Be Well Credits</h3>
                    <div class="bw-credits-balance">
                        <span class="bw-credits-balance-label">Available Balance:</span>
                        <span class="bw-credits-balance-value">$${(totalBalance / 100).toFixed(2)}</span>
                    </div>
            `;

            if (data.balance_promo_cents > 0) {
                html += `
                    <div style="margin-top: 8px; font-size: 14px; color: #666;">
                        Purchased: $${(data.balance_cents / 100).toFixed(2)} | 
                        Promotional: $${(data.balance_promo_cents / 100).toFixed(2)}
                    </div>
                `;
            }

            if (options.showTransactions && data.recent_transactions) {
                html += this.renderTransactions(data.recent_transactions);
            }

            if (options.showPurchase && this.stripe) {
                html += `
                    <div class="bw-credits-purchase">
                        <button class="bw-credits-purchase-btn" onclick="BeWellCredits.showPurchaseModal()">
                            Purchase More Credits
                        </button>
                    </div>
                `;
            }

            html += '</div>';
            return html;
        }

        renderTransactions(transactions) {
            if (!transactions || transactions.length === 0) return '';

            let html = `
                <div class="bw-credits-transactions">
                    <h4>Recent Activity</h4>
            `;

            transactions.slice(0, 5).forEach(tx => {
                const isPositive = tx.amount_cents > 0;
                const typeLabel = tx.type.replace(/_/g, ' ').toUpperCase();
                
                html += `
                    <div class="bw-credits-transaction">
                        <div class="bw-credits-transaction-info">
                            <div class="bw-credits-transaction-type">${typeLabel}</div>
                            <div class="bw-credits-transaction-desc">${tx.description || '-'}</div>
                        </div>
                        <div class="bw-credits-transaction-amount ${isPositive ? 'positive' : 'negative'}">
                            ${isPositive ? '+' : ''}$${Math.abs(tx.amount_cents / 100).toFixed(2)}
                        </div>
                    </div>
                `;
            });

            html += '</div>';
            return html;
        }

        showPurchaseModal() {
            if (!this.user) {
                alert('Please login to purchase credits');
                return;
            }

            const modal = document.createElement('div');
            modal.className = 'bw-credits-purchase-modal';
            modal.innerHTML = `
                <div class="bw-credits-purchase-content">
                    <h3>Purchase Credits</h3>
                    <div class="bw-credits-amount-options">
                        <div class="bw-credits-amount-option" data-amount="50">
                            <div class="bw-credits-amount-option-value">$50</div>
                        </div>
                        <div class="bw-credits-amount-option" data-amount="100">
                            <div class="bw-credits-amount-option-value">$100</div>
                            <div class="bw-credits-amount-option-bonus">+10% bonus</div>
                        </div>
                        <div class="bw-credits-amount-option" data-amount="250">
                            <div class="bw-credits-amount-option-value">$250</div>
                            <div class="bw-credits-amount-option-bonus">+15% bonus</div>
                        </div>
                        <div class="bw-credits-amount-option" data-amount="500">
                            <div class="bw-credits-amount-option-value">$500</div>
                            <div class="bw-credits-amount-option-bonus">+20% bonus</div>
                        </div>
                    </div>
                    <div class="bw-credits-custom-amount">
                        <input type="number" id="customAmount" placeholder="Custom amount ($50 minimum)" min="50" step="10">
                    </div>
                    <div class="bw-credits-purchase-actions">
                        <button class="cancel" onclick="BeWellCredits.closePurchaseModal()">Cancel</button>
                        <button class="confirm" onclick="BeWellCredits.processPurchase()" disabled>Continue</button>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            // Add event listeners
            let selectedAmount = 0;
            const confirmBtn = modal.querySelector('.confirm');
            const customInput = modal.querySelector('#customAmount');

            modal.querySelectorAll('.bw-credits-amount-option').forEach(option => {
                option.addEventListener('click', () => {
                    modal.querySelectorAll('.bw-credits-amount-option').forEach(o => o.classList.remove('selected'));
                    option.classList.add('selected');
                    selectedAmount = parseInt(option.dataset.amount);
                    customInput.value = '';
                    confirmBtn.disabled = false;
                });
            });

            customInput.addEventListener('input', (e) => {
                const value = parseInt(e.target.value);
                if (value >= 50) {
                    modal.querySelectorAll('.bw-credits-amount-option').forEach(o => o.classList.remove('selected'));
                    selectedAmount = value;
                    confirmBtn.disabled = false;
                } else {
                    confirmBtn.disabled = true;
                }
            });

            // Store selected amount
            modal.dataset.selectedAmount = selectedAmount;
        }

        closePurchaseModal() {
            const modal = document.querySelector('.bw-credits-purchase-modal');
            if (modal) modal.remove();
        }

        async processPurchase() {
            const modal = document.querySelector('.bw-credits-purchase-modal');
            const customAmount = modal.querySelector('#customAmount').value;
            const selectedOption = modal.querySelector('.bw-credits-amount-option.selected');
            
            let amount = 0;
            if (customAmount && parseInt(customAmount) >= 50) {
                amount = parseInt(customAmount);
            } else if (selectedOption) {
                amount = parseInt(selectedOption.dataset.amount);
            }

            if (!amount || amount < 50) {
                alert('Please select an amount of $50 or more');
                return;
            }

            try {
                // Create payment intent
                const response = await fetch('/.netlify/functions/credits-purchase-intent', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${this.user.access_token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        amount_cents: amount * 100
                    })
                });

                if (!response.ok) throw new Error('Failed to create purchase');

                const { client_secret, description } = await response.json();

                // Close modal
                this.closePurchaseModal();

                // Redirect to Stripe checkout or handle payment
                alert(`Purchase initiated: ${description}\nStripe integration would process payment here.`);
                
                // In production, you would use Stripe Elements or redirect to checkout:
                // const { error } = await this.stripe.confirmPayment({
                //     clientSecret: client_secret,
                //     confirmParams: {
                //         return_url: window.location.href
                //     }
                // });

            } catch (error) {
                alert(`Purchase failed: ${error.message}`);
            }
        }

        refreshWidgets() {
            this.widgets.forEach(widget => this.renderWidget(widget));
        }
    }

    // Create global instance
    window.BeWellCredits = new BeWellCredits();

})(window);
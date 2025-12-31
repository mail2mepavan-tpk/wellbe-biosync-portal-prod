/**
 * Be Well Unified Wallet Widget
 * Displays aggregated balance from orchestrator
 */

(function(window) {
    'use strict';

    const styles = `
        .bw-wallet-widget {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: white;
            border-radius: 12px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            padding: 20px;
            margin: 16px 0;
            position: relative;
        }

        .bw-wallet-widget.compact {
            padding: 12px 16px;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        .bw-wallet-widget.loading {
            opacity: 0.7;
        }

        .bw-wallet-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 16px;
        }

        .bw-wallet-widget.compact .bw-wallet-header {
            margin-bottom: 0;
        }

        .bw-wallet-title {
            font-size: 18px;
            font-weight: 600;
            color: #1a1a1a;
            margin: 0;
        }

        .bw-wallet-widget.compact .bw-wallet-title {
            font-size: 14px;
        }

        .bw-wallet-refresh {
            background: none;
            border: none;
            color: #666;
            cursor: pointer;
            padding: 4px;
        }

        .bw-wallet-refresh:hover {
            color: #333;
        }

        .bw-wallet-balance {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }

        .bw-wallet-widget.compact .bw-wallet-balance {
            flex-direction: row;
            align-items: center;
            gap: 16px;
        }

        .bw-wallet-total {
            font-size: 32px;
            font-weight: 600;
            color: #4CAF50;
            margin: 0;
        }

        .bw-wallet-widget.compact .bw-wallet-total {
            font-size: 24px;
        }

        .bw-wallet-breakdown {
            display: grid;
            gap: 8px;
        }

        .bw-wallet-widget.compact .bw-wallet-breakdown {
            display: none;
        }

        .bw-wallet-item {
            display: flex;
            justify-content: space-between;
            padding: 8px 12px;
            background: #f9f9f9;
            border-radius: 6px;
            font-size: 14px;
        }

        .bw-wallet-item-label {
            color: #666;
        }

        .bw-wallet-item-value {
            font-weight: 500;
            color: #333;
        }

        .bw-wallet-error {
            background: #fee;
            color: #c33;
            padding: 12px;
            border-radius: 8px;
            font-size: 14px;
        }

        .bw-wallet-disabled {
            background: #f5f5f5;
            color: #999;
            padding: 12px;
            border-radius: 8px;
            font-size: 14px;
            text-align: center;
        }

        .bw-wallet-actions {
            margin-top: 16px;
            display: flex;
            gap: 12px;
        }

        .bw-wallet-btn {
            background: #4CAF50;
            color: white;
            border: none;
            padding: 10px 16px;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: background-color 0.3s;
        }

        .bw-wallet-btn:hover {
            background: #45a049;
        }

        .bw-wallet-btn.secondary {
            background: #e0e0e0;
            color: #333;
        }

        .bw-wallet-btn.secondary:hover {
            background: #d0d0d0;
        }

        @keyframes bw-spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }

        .bw-wallet-spinner {
            display: inline-block;
            width: 16px;
            height: 16px;
            border: 2px solid #f3f3f3;
            border-top: 2px solid #4CAF50;
            border-radius: 50%;
            animation: bw-spin 1s linear infinite;
        }
    `;

    class BeWellWallet {
        constructor() {
            this.widgets = [];
            this.config = {
                apiUrl: '/.netlify/functions/wallet-balance',
                refreshInterval: 60000, // 1 minute
                supabase: null,
                user: null
            };
            this.cache = null;
            this.cacheExpiry = null;
        }

        init(config) {
            this.config = { ...this.config, ...config };

            // Add styles
            if (!document.getElementById('bw-wallet-styles')) {
                const styleTag = document.createElement('style');
                styleTag.id = 'bw-wallet-styles';
                styleTag.textContent = styles;
                document.head.appendChild(styleTag);
            }

            // Initialize Supabase if provided
            if (config.supabase) {
                this.config.supabase = config.supabase;
                this.checkAuth();
            }
        }

        async checkAuth() {
            if (!this.config.supabase) return;

            const { data: { session } } = await this.config.supabase.auth.getSession();
            if (session) {
                this.config.user = session.user;
                this.refreshAllWidgets();
            }

            // Listen for auth changes
            this.config.supabase.auth.onAuthStateChange((event, session) => {
                this.config.user = session?.user || null;
                this.refreshAllWidgets();
            });
        }

        createWidget(elementId, options = {}) {
            const element = document.getElementById(elementId);
            if (!element) {
                console.error(`Element with id '${elementId}' not found`);
                return;
            }

            const widget = {
                element,
                options: {
                    style: 'full', // 'full' or 'compact'
                    showBreakdown: true,
                    showActions: false,
                    autoRefresh: true,
                    ...options
                },
                intervalId: null
            };

            this.widgets.push(widget);
            this.renderWidget(widget);

            // Set up auto refresh
            if (widget.options.autoRefresh && this.config.refreshInterval > 0) {
                widget.intervalId = setInterval(() => {
                    this.renderWidget(widget);
                }, this.config.refreshInterval);
            }

            return widget;
        }

        async fetchBalance(forceRefresh = false) {
            // Check cache
            if (!forceRefresh && this.cache && this.cacheExpiry && new Date() < this.cacheExpiry) {
                return this.cache;
            }

            if (!this.config.user) {
                throw new Error('User not authenticated');
            }

            try {
                const response = await fetch(this.config.apiUrl, {
                    headers: {
                        'Authorization': `Bearer ${this.config.user.access_token}`
                    }
                });

                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.error || 'Failed to fetch balance');
                }

                const data = await response.json();
                
                // Cache for 1 minute
                this.cache = data;
                this.cacheExpiry = new Date(Date.now() + 60000);

                return data;
            } catch (error) {
                console.error('Error fetching wallet balance:', error);
                throw error;
            }
        }

        async renderWidget(widget) {
            const { element, options } = widget;
            const isCompact = options.style === 'compact';

            element.className = `bw-wallet-widget ${isCompact ? 'compact' : ''} loading`;

            if (!this.config.user) {
                element.innerHTML = `
                    <div class="bw-wallet-disabled">
                        Wallet not available - Please login
                    </div>
                `;
                element.className = 'bw-wallet-widget';
                return;
            }

            try {
                const balance = await this.fetchBalance();

                if (balance.enabled === false) {
                    element.innerHTML = `
                        <div class="bw-wallet-disabled">
                            Unified wallet not enabled
                        </div>
                    `;
                    element.className = 'bw-wallet-widget';
                    return;
                }

                const totalCents = balance.total || 0;
                const totalDollars = (totalCents / 100).toFixed(2);

                let html = `
                    <div class="bw-wallet-header">
                        <h3 class="bw-wallet-title">
                            ${isCompact ? 'Wallet' : 'Be Well Wallet'}
                        </h3>
                        <button class="bw-wallet-refresh" onclick="BeWellWallet.refreshWidget('${element.id}')">
                            ↻
                        </button>
                    </div>
                    <div class="bw-wallet-balance">
                        <div class="bw-wallet-total">$${totalDollars}</div>
                `;

                if (options.showBreakdown && !isCompact) {
                    html += `
                        <div class="bw-wallet-breakdown">
                            ${this.renderBalanceItem('Gift Card', balance.gift_card)}
                            ${this.renderBalanceItem('Purchased Credits', balance.credits_purchased)}
                            ${this.renderBalanceItem('Bonus Credits', balance.credits_promo)}
                            ${this.renderBalanceItem('Rewards', balance.affiliate_rewards)}
                        </div>
                    `;
                }

                html += '</div>';

                if (options.showActions && !isCompact) {
                    html += `
                        <div class="bw-wallet-actions">
                            <button class="bw-wallet-btn" onclick="BeWellWallet.showQR()">
                                Show QR
                            </button>
                            <button class="bw-wallet-btn secondary" onclick="BeWellWallet.viewTransactions()">
                                History
                            </button>
                        </div>
                    `;
                }

                element.innerHTML = html;
                element.className = `bw-wallet-widget ${isCompact ? 'compact' : ''}`;

            } catch (error) {
                element.innerHTML = `
                    <div class="bw-wallet-error">
                        ${error.message}
                    </div>
                `;
                element.className = 'bw-wallet-widget';
            }
        }

        renderBalanceItem(label, cents) {
            const dollars = ((cents || 0) / 100).toFixed(2);
            return `
                <div class="bw-wallet-item">
                    <span class="bw-wallet-item-label">${label}</span>
                    <span class="bw-wallet-item-value">$${dollars}</span>
                </div>
            `;
        }

        refreshWidget(elementId) {
            const widget = this.widgets.find(w => w.element.id === elementId);
            if (widget) {
                this.fetchBalance(true).then(() => {
                    this.renderWidget(widget);
                });
            }
        }

        refreshAllWidgets() {
            this.widgets.forEach(widget => this.renderWidget(widget));
        }

        showQR() {
            alert('QR code generation coming soon');
        }

        viewTransactions() {
            alert('Transaction history coming soon');
        }

        destroy(elementId) {
            const index = this.widgets.findIndex(w => w.element.id === elementId);
            if (index !== -1) {
                const widget = this.widgets[index];
                if (widget.intervalId) {
                    clearInterval(widget.intervalId);
                }
                widget.element.innerHTML = '';
                this.widgets.splice(index, 1);
            }
        }
    }

    // Create global instance
    window.BeWellWallet = new BeWellWallet();

})(window);
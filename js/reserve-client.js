/**
 * Secure Reserve Client
 * Client-side wrapper for Reserve API operations
 * Uses API endpoints instead of direct database access
 */

class ReserveClient {
    constructor() {
        this.config = window.SecureConfig;
        this.authSystem = window.authSystem;
        this.endpoints = this.config.apiEndpoints.reserve;
        
        // Request queue for rate limiting
        this.requestQueue = [];
        this.requestsInFlight = 0;
        this.maxConcurrentRequests = 3;
    }
    
    /**
     * Get current authentication token
     */
    async getAuthToken() {
        if (!this.authSystem || !this.authSystem.isAuthenticated()) {
            throw new Error('User not authenticated');
        }
        
        // Get Supabase session token
        const session = await this.authSystem.getSession();
        if (!session || !session.access_token) {
            throw new Error('No valid session token');
        }
        
        return session.access_token;
    }
    
    /**
     * Make authenticated API request
     */
    async makeRequest(endpoint, method = 'GET', body = null) {
        try {
            // Get auth token
            const token = await this.getAuthToken();
            
            // Build request options
            const options = {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    ...this.config.getApiHeaders()
                }
            };
            
            if (body && method !== 'GET') {
                options.body = JSON.stringify(body);
            }
            
            // Make request
            const response = await fetch(endpoint, options);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || `Request failed with status ${response.status}`);
            }
            
            return data;
            
        } catch (error) {
            console.error('Reserve API request failed:', error);
            throw error;
        }
    }
    
    /**
     * Get Reserve balance for a patient
     */
    async getBalance(patientId) {
        if (!patientId) {
            throw new Error('Patient ID is required');
        }
        
        return this.makeRequest(
            `${this.endpoints.balance}?patient_id=${patientId}`
        );
    }
    
    /**
     * Get Reserve balance by wallet ID
     */
    async getBalanceByWallet(walletId) {
        if (!walletId) {
            throw new Error('Wallet ID is required');
        }
        
        return this.makeRequest(
            `${this.endpoints.balance}?wallet_id=${walletId}`
        );
    }
    
    /**
     * Add funds to Reserve (staff only)
     */
    async addFunds(patientId, amountCents, bucket, reason, metadata = {}) {
        // Validate permissions
        if (!this.config.hasPermission('add', 'reserve')) {
            throw new Error('Insufficient permissions to add Reserve funds');
        }
        
        // Validate inputs
        const validation = this.config.validateAmount(amountCents);
        if (!validation.valid) {
            throw new Error(validation.error);
        }
        
        if (!reason || reason.trim().length < 10) {
            throw new Error('Reason must be at least 10 characters');
        }
        
        const validBuckets = ['promo', 'purchased', 'gift_card'];
        if (!validBuckets.includes(bucket)) {
            throw new Error(`Invalid bucket. Must be one of: ${validBuckets.join(', ')}`);
        }
        
        // Generate idempotency key
        const idempotencyKey = this.config.generateIdempotencyKey({
            patient_id: patientId,
            amount_cents: amountCents,
            bucket,
            direction: 'add'
        });
        
        return this.makeRequest(this.endpoints.adjust, 'POST', {
            patient_id: patientId,
            direction: 'add',
            amount_cents: amountCents,
            bucket,
            reason,
            source: 'MPD',
            idempotency_key: idempotencyKey,
            metadata
        });
    }
    
    /**
     * Deduct funds from Reserve (staff only)
     */
    async deductFunds(patientId, amountCents, reason, metadata = {}) {
        // Validate permissions
        if (!this.config.hasPermission('deduct', 'reserve')) {
            throw new Error('Insufficient permissions to deduct Reserve funds');
        }
        
        // Validate inputs
        const validation = this.config.validateAmount(amountCents);
        if (!validation.valid) {
            throw new Error(validation.error);
        }
        
        if (!reason || reason.trim().length < 10) {
            throw new Error('Reason must be at least 10 characters');
        }
        
        // For deductions, we don't specify bucket - system handles priority
        return this.makeRequest(this.endpoints.spend, 'POST', {
            patient_id: patientId,
            amount_cents: amountCents,
            source: 'MPD',
            description: reason,
            metadata
        });
    }
    
    /**
     * Process payment using Reserve
     */
    async processPayment(patientId, amountCents, description, metadata = {}) {
        // Validate inputs
        const validation = this.config.validateAmount(amountCents);
        if (!validation.valid) {
            throw new Error(validation.error);
        }
        
        return this.makeRequest(this.endpoints.spend, 'POST', {
            patient_id: patientId,
            amount_cents: amountCents,
            source: metadata.source || 'POS',
            description,
            metadata
        });
    }
    
    /**
     * Get transaction history
     */
    async getHistory(patientId, options = {}) {
        const params = new URLSearchParams({
            patient_id: patientId,
            ...options
        });
        
        return this.makeRequest(
            `${this.endpoints.history}?${params.toString()}`
        );
    }
    
    /**
     * Format currency for display
     */
    formatCurrency(cents) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(cents / 100);
    }
    
    /**
     * Format balance object for display
     */
    formatBalance(balance) {
        if (!balance || !balance.buckets) {
            return {
                total: '$0.00',
                promo: '$0.00',
                purchased: '$0.00',
                giftCard: '$0.00'
            };
        }
        
        return {
            total: this.formatCurrency(balance.total_cents || 0),
            promo: this.formatCurrency(balance.buckets.promo_cents || 0),
            purchased: this.formatCurrency(balance.buckets.purchased_cents || 0),
            giftCard: this.formatCurrency(balance.buckets.gift_card_shadow_cents || 0)
        };
    }
    
    /**
     * Check if patient has sufficient funds
     */
    hasSufficientFunds(balance, amountCents) {
        return balance && balance.total_cents >= amountCents;
    }
}

// Export as singleton
window.ReserveClient = new ReserveClient();

// Also export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReserveClient;
}
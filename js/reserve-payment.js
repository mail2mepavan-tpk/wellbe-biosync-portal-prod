/**
 * Be Well Reserve™ Payment Module
 * Reusable payment component for Reserve card integration
 * 
 * Usage:
 * 1. Include this script in your HTML
 * 2. Add a container div with id="reserve-payment-container"
 * 3. Call initializeReservePayment(options) with your configuration
 */

// Initialize Supabase for Reserve lookups
function initializeSupabaseForReserve() {
    if (!window.supabaseClient) {
        window.supabaseClient = window.supabase.createClient(
            'https://atkfcwdmmwayzyixlpum.supabase.co',
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
        );
    }
    return window.supabaseClient;
}

// Reserve Payment Configuration
const ReservePayment = {
    container: null,
    options: {
        onSuccess: null,
        onError: null,
        showBalance: true,
        allowNameLookup: true,
        theme: 'light'
    },
    
    // Initialize the Reserve payment component
    async initialize(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        this.options = { ...this.options, ...options };
        
        if (!this.container) {
            console.error('Reserve payment container not found');
            return;
        }
        
        // Load Supabase if not already loaded
        if (typeof window.supabase === 'undefined') {
            await this.loadSupabase();
        } else {
            initializeSupabaseForReserve();
        }
        
        // Render the payment interface
        this.render();
    },
    
    // Load Supabase library
    async loadSupabase() {
        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
            script.onload = () => {
                initializeSupabaseForReserve();
                resolve();
            };
            document.head.appendChild(script);
        });
    },
    
    // Render the payment interface
    render() {
        const html = `
            <div class="reserve-payment-widget ${this.options.theme}">
                <div class="reserve-header">
                    <i class="fas fa-id-card"></i>
                    <h3>Be Well Reserve™ Payment</h3>
                </div>
                
                ${this.options.allowNameLookup ? `
                <div class="lookup-toggle">
                    <button class="lookup-btn active" data-method="card" onclick="ReservePayment.switchLookupMethod('card')">
                        <i class="fas fa-credit-card"></i> Card Number
                    </button>
                    <button class="lookup-btn" data-method="name" onclick="ReservePayment.switchLookupMethod('name')">
                        <i class="fas fa-user"></i> Name Lookup
                    </button>
                </div>
                ` : ''}
                
                <!-- Card Number Input -->
                <div class="lookup-section" id="cardLookupSection">
                    <label>Reserve Card Number</label>
                    <input type="text" 
                           id="reserveCardNumber" 
                           placeholder="Enter 16-digit card number" 
                           maxlength="19"
                           autocomplete="off">
                </div>
                
                <!-- Name Lookup Section -->
                ${this.options.allowNameLookup ? `
                <div class="lookup-section" id="nameLookupSection" style="display: none;">
                    <label>Search by Name</label>
                    <input type="text" 
                           id="nameSearchInput" 
                           placeholder="Enter first or last name" 
                           autocomplete="off">
                    <button class="search-btn" onclick="ReservePayment.searchPatientsByName()">
                        <i class="fas fa-search"></i> Search
                    </button>
                    <div id="searchResults"></div>
                </div>
                ` : ''}
                
                <!-- PIN Input -->
                <div class="pin-section">
                    <label>PIN</label>
                    <input type="password" 
                           id="reservePin" 
                           placeholder="Enter your PIN" 
                           maxlength="6"
                           autocomplete="off">
                </div>
                
                ${this.options.showBalance ? `
                <div id="reserveBalanceInfo" class="balance-info" style="display: none;">
                    <div class="balance-label">Available Balance:</div>
                    <div id="reserveBalance" class="balance-amount">$0.00</div>
                </div>
                ` : ''}
                
                <div class="reserve-actions">
                    <button class="verify-btn" onclick="ReservePayment.verifyCard()">
                        Verify Card
                    </button>
                </div>
                
                <div id="reserveError" class="error-message" style="display: none;"></div>
            </div>
            
            <style>
                .reserve-payment-widget {
                    background: #f8f9fa;
                    border-radius: 12px;
                    padding: 2rem;
                    border: 2px solid #667eea;
                    max-width: 500px;
                    margin: 0 auto;
                }
                
                .reserve-payment-widget.dark {
                    background: #1a1a1a;
                    color: #fff;
                    border-color: #4a5568;
                }
                
                .reserve-header {
                    text-align: center;
                    margin-bottom: 1.5rem;
                }
                
                .reserve-header i {
                    font-size: 3rem;
                    color: #667eea;
                    margin-bottom: 0.5rem;
                }
                
                .reserve-header h3 {
                    color: #333;
                    margin: 0.5rem 0;
                }
                
                .reserve-payment-widget.dark .reserve-header h3 {
                    color: #fff;
                }
                
                .lookup-toggle {
                    display: flex;
                    gap: 10px;
                    margin-bottom: 1.5rem;
                    justify-content: center;
                }
                
                .lookup-btn {
                    flex: 1;
                    padding: 0.75rem;
                    border: 2px solid #667eea;
                    background: white;
                    color: #667eea;
                    border-radius: 8px;
                    cursor: pointer;
                    font-weight: 600;
                    transition: all 0.3s;
                }
                
                .lookup-btn:hover {
                    background: #f0f0f0;
                }
                
                .lookup-btn.active {
                    background: #667eea;
                    color: white;
                }
                
                .lookup-section {
                    margin-bottom: 1.5rem;
                }
                
                .lookup-section label,
                .pin-section label {
                    display: block;
                    margin-bottom: 0.5rem;
                    color: #333;
                    font-weight: 600;
                }
                
                .reserve-payment-widget.dark label {
                    color: #e0e0e0;
                }
                
                .lookup-section input,
                .pin-section input {
                    width: 100%;
                    padding: 0.75rem;
                    font-size: 1.1rem;
                    border: 2px solid #e0e0e0;
                    border-radius: 8px;
                    text-align: center;
                    transition: border-color 0.3s;
                }
                
                .lookup-section input:focus,
                .pin-section input:focus {
                    outline: none;
                    border-color: #667eea;
                }
                
                .search-btn,
                .verify-btn {
                    width: 100%;
                    padding: 0.75rem;
                    background: #667eea;
                    color: white;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    font-weight: 600;
                    margin-top: 0.5rem;
                    transition: background 0.3s;
                }
                
                .search-btn:hover,
                .verify-btn:hover {
                    background: #5a4ec7;
                }
                
                .search-btn:disabled,
                .verify-btn:disabled {
                    background: #ccc;
                    cursor: not-allowed;
                }
                
                #searchResults {
                    margin-top: 1rem;
                    max-height: 200px;
                    overflow-y: auto;
                }
                
                .patient-result {
                    padding: 0.75rem;
                    background: white;
                    border: 1px solid #e0e0e0;
                    border-radius: 8px;
                    margin-bottom: 0.5rem;
                    cursor: pointer;
                    transition: background 0.3s;
                }
                
                .patient-result:hover {
                    background: #f0f0f0;
                }
                
                .balance-info {
                    background: #e8f4f8;
                    border-radius: 8px;
                    padding: 1rem;
                    margin: 1rem 0;
                    text-align: center;
                }
                
                .balance-label {
                    font-size: 0.9rem;
                    color: #666;
                    margin-bottom: 0.25rem;
                }
                
                .balance-amount {
                    font-size: 1.5rem;
                    font-weight: bold;
                    color: #2196F3;
                }
                
                .error-message {
                    background: #fee;
                    border: 1px solid #fcc;
                    border-radius: 8px;
                    padding: 0.75rem;
                    margin-top: 1rem;
                    color: #c00;
                    text-align: center;
                }
                
                .pin-section {
                    margin-bottom: 1.5rem;
                }
            </style>
        `;
        
        this.container.innerHTML = html;
        this.attachEventListeners();
    },
    
    // Attach event listeners
    attachEventListeners() {
        // Card number formatting
        const cardInput = document.getElementById('reserveCardNumber');
        if (cardInput) {
            cardInput.addEventListener('input', (e) => {
                let value = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
                let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
                e.target.value = formattedValue;
            });
        }
        
        // Enter key handlers
        const nameInput = document.getElementById('nameSearchInput');
        if (nameInput) {
            nameInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.searchPatientsByName();
                }
            });
        }
        
        const pinInput = document.getElementById('reservePin');
        if (pinInput) {
            pinInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.verifyCard();
                }
            });
        }
    },
    
    // Switch between card and name lookup
    switchLookupMethod(method) {
        document.querySelectorAll('.lookup-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.method === method);
        });
        
        document.getElementById('cardLookupSection').style.display = method === 'card' ? 'block' : 'none';
        document.getElementById('nameLookupSection').style.display = method === 'name' ? 'block' : 'none';
        
        // Clear error
        this.hideError();
    },
    
    // Search patients by name
    async searchPatientsByName() {
        const searchTerm = document.getElementById('nameSearchInput').value.trim();
        const resultsDiv = document.getElementById('searchResults');
        
        if (!searchTerm) {
            resultsDiv.innerHTML = '<p style="text-align: center; color: #666;">Please enter a name to search</p>';
            return;
        }
        
        resultsDiv.innerHTML = '<p style="text-align: center; color: #666;">Searching...</p>';
        
        try {
            const supabase = window.supabaseClient || initializeSupabaseForReserve();
            
            const { data: patients, error } = await supabase
                .from('patients')
                .select('id, first_name, last_name')
                .or(`first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%`)
                .limit(10);
            
            if (error) throw error;
            
            if (!patients || patients.length === 0) {
                resultsDiv.innerHTML = '<p style="text-align: center; color: #666;">No patients found</p>';
                return;
            }
            
            resultsDiv.innerHTML = patients.map(patient => `
                <div class="patient-result" onclick="ReservePayment.selectPatientForReserve('${patient.id}', '${patient.first_name}', '${patient.last_name}')">
                    <strong>${patient.first_name} ${patient.last_name}</strong>
                </div>
            `).join('');
            
        } catch (error) {
            console.error('Error searching patients:', error);
            resultsDiv.innerHTML = '<p style="color: #dc2626; text-align: center;">Error searching patients</p>';
        }
    },
    
    // Select patient from search results
    async selectPatientForReserve(patientId, firstName, lastName) {
        const resultsDiv = document.getElementById('searchResults');
        resultsDiv.innerHTML = '<p style="text-align: center; color: #666;">Looking up Reserve card...</p>';
        
        try {
            const supabase = window.supabaseClient || initializeSupabaseForReserve();
            
            const { data: wallet, error } = await supabase
                .from('wallets')
                .select('number')
                .eq('patient_id', patientId)
                .eq('is_active', true)
                .single();
            
            if (error || !wallet) {
                resultsDiv.innerHTML = `<p style="color: #dc2626; text-align: center;">No active Reserve card found for ${firstName} ${lastName}</p>`;
                return;
            }
            
            // Switch to card view and populate the number
            this.switchLookupMethod('card');
            document.getElementById('reserveCardNumber').value = wallet.number.match(/.{1,4}/g)?.join(' ') || wallet.number;
            resultsDiv.innerHTML = '';
            
            // Focus on PIN field
            document.getElementById('reservePin').focus();
            
        } catch (error) {
            console.error('Error looking up Reserve card:', error);
            resultsDiv.innerHTML = '<p style="color: #dc2626; text-align: center;">Error looking up Reserve card</p>';
        }
    },
    
    // Verify Reserve card
    async verifyCard() {
        const cardNumber = document.getElementById('reserveCardNumber').value.replace(/\s+/g, '');
        const pin = document.getElementById('reservePin').value;
        const verifyBtn = document.querySelector('.verify-btn');
        
        if (!cardNumber || cardNumber.length !== 16) {
            this.showError('Please enter a valid 16-digit card number');
            return;
        }
        
        if (!pin || pin.length < 4) {
            this.showError('Please enter your PIN');
            return;
        }
        
        verifyBtn.disabled = true;
        verifyBtn.textContent = 'Verifying...';
        this.hideError();
        
        try {
            // Get the total amount from the page context
            const totalAmount = this.options.getTotalAmount ? this.options.getTotalAmount() : 0;
            
            // Call the quote API
            const response = await fetch('/.netlify/functions/pos-wallet-quote-v2', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    wallet_number: cardNumber,
                    pin: pin,
                    order_total_cents: totalAmount,
                    context: 'checkout'
                })
            });
            
            if (!response.ok) {
                throw new Error('Failed to verify Reserve card');
            }
            
            const result = await response.json();
            
            if (!result.success) {
                throw new Error(result.error?.message || result.message || 'Invalid Reserve card or PIN');
            }
            
            // Store card details for payment
            this.cardDetails = {
                number: cardNumber,
                pin: pin,
                balance: result.data?.current_balances?.total_cents || 0
            };
            
            // Show balance if enabled
            if (this.options.showBalance) {
                const balanceInfo = document.getElementById('reserveBalanceInfo');
                const balanceAmount = document.getElementById('reserveBalance');
                if (balanceInfo && balanceAmount) {
                    balanceInfo.style.display = 'block';
                    balanceAmount.textContent = `$${(this.cardDetails.balance / 100).toFixed(2)}`;
                }
            }
            
            // Check if balance is sufficient
            if (totalAmount > this.cardDetails.balance) {
                throw new Error(`Insufficient Reserve balance. Available: $${(this.cardDetails.balance/100).toFixed(2)}, Required: $${(totalAmount/100).toFixed(2)}`);
            }
            
            verifyBtn.textContent = 'Card Verified ✓';
            verifyBtn.style.background = '#4caf50';
            
            // Call success callback if provided
            if (this.options.onVerified) {
                this.options.onVerified(this.cardDetails);
            }
            
        } catch (error) {
            console.error('Error verifying Reserve card:', error);
            this.showError(error.message);
            verifyBtn.disabled = false;
            verifyBtn.textContent = 'Verify Card';
        }
    },
    
    // Process Reserve payment
    async processPayment(orderDetails) {
        if (!this.cardDetails) {
            throw new Error('Please verify your Reserve card first');
        }
        
        try {
            const response = await fetch('/.netlify/functions/pos-wallet-pay-v2', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    wallet_number: this.cardDetails.number,
                    pin: this.cardDetails.pin,
                    order_total_cents: orderDetails.amount,
                    external_ref: orderDetails.reference,
                    context: 'checkout'
                })
            });
            
            if (!response.ok) {
                throw new Error('Payment failed');
            }
            
            const result = await response.json();
            
            if (!result.success) {
                throw new Error(result.error?.message || result.message || 'Payment failed');
            }
            
            // Call success callback
            if (this.options.onSuccess) {
                this.options.onSuccess(result);
            }
            
            return result;
            
        } catch (error) {
            console.error('Reserve payment error:', error);
            this.showError(error.message);
            
            // Call error callback
            if (this.options.onError) {
                this.options.onError(error);
            }
            
            throw error;
        }
    },
    
    // Show error message
    showError(message) {
        const errorDiv = document.getElementById('reserveError');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
        }
    },
    
    // Hide error message
    hideError() {
        const errorDiv = document.getElementById('reserveError');
        if (errorDiv) {
            errorDiv.style.display = 'none';
        }
    },
    
    // Get verified card details
    getCardDetails() {
        return this.cardDetails;
    },
    
    // Check if card is verified
    isVerified() {
        return !!this.cardDetails;
    }
};

// Export for use in other scripts
window.ReservePayment = ReservePayment;
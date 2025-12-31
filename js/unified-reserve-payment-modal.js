/**
 * Unified Reserve Payment Modal
 * Simplified payment interface using the unified Reserve system
 */

// Global payment callback
let unifiedReservePaymentCallback = null;
let unifiedReserveSystem = null;

function createUnifiedReservePaymentModal() {
    // Check if modal already exists
    if (document.getElementById('unifiedReservePaymentModal')) return;

    const modalHTML = `
        <div id="unifiedReservePaymentModal" class="unified-reserve-modal" style="display: none;">
            <div class="unified-reserve-modal-content">
                <div class="unified-reserve-modal-header">
                    <h2>Pay with Be Well Reserve™</h2>
                    <button class="unified-reserve-close-btn" onclick="closeUnifiedReserveModal()">&times;</button>
                </div>
                
                <div class="unified-reserve-modal-body">
                    <!-- Amount Display -->
                    <div class="unified-reserve-amount-section">
                        <div class="unified-reserve-amount-label">Amount Due:</div>
                        <div class="unified-reserve-amount-value" id="unifiedReserveAmountDue">$0.00</div>
                        <div class="unified-reserve-description" id="unifiedReserveDescription"></div>
                    </div>
                    
                    <!-- Patient Lookup -->
                    <div class="unified-reserve-lookup-section">
                        <label>Customer Lookup:</label>
                        <div class="unified-reserve-lookup-input">
                            <input type="text" 
                                   id="unifiedReserveLookup" 
                                   placeholder="Phone number, email, or name..." 
                                   autocomplete="off">
                            <button class="unified-reserve-lookup-btn" onclick="lookupUnifiedReserveCustomer()">
                                <i class="fas fa-search"></i> Find Customer
                            </button>
                        </div>
                    </div>
                    
                    <!-- Balance Display -->
                    <div class="unified-reserve-balance-section" id="unifiedReserveBalanceSection" style="display: none;">
                        <div class="unified-reserve-customer-info">
                            <div class="unified-reserve-customer-name" id="unifiedReserveCustomerName"></div>
                            <div class="unified-reserve-customer-contact" id="unifiedReserveCustomerContact"></div>
                        </div>
                        
                        <div class="unified-reserve-balance-display">
                            <div class="unified-reserve-total-balance">
                                <div class="balance-label">Total Reserve Balance</div>
                                <div class="balance-amount" id="unifiedReserveTotalBalance">$0.00</div>
                            </div>
                            
                            <div class="unified-reserve-balance-breakdown" id="unifiedReserveBreakdown">
                                <!-- Breakdown will be inserted here -->
                            </div>
                        </div>
                        
                        <div class="unified-reserve-payment-action">
                            <button class="unified-reserve-pay-btn" id="unifiedReservePayButton" onclick="processUnifiedReservePayment()">
                                <i class="fas fa-check-circle"></i> Complete Payment
                            </button>
                            <div class="unified-reserve-insufficient" id="unifiedReserveInsufficientMsg" style="display: none;">
                                <i class="fas fa-exclamation-triangle"></i> 
                                <span id="insufficientText">Insufficient funds</span>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Loading -->
                    <div class="unified-reserve-loading" id="unifiedReserveLoading" style="display: none;">
                        <div class="unified-reserve-spinner"></div>
                        <div id="unifiedReserveLoadingText">Processing...</div>
                    </div>
                    
                    <!-- Messages -->
                    <div class="unified-reserve-message" id="unifiedReserveMessage"></div>
                </div>
                
                <div class="unified-reserve-modal-footer">
                    <button class="unified-reserve-cancel-btn" onclick="closeUnifiedReserveModal()">Cancel</button>
                </div>
            </div>
        </div>
    `;

    // Add enhanced CSS
    const styleHTML = `
        <style>
        .unified-reserve-modal {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
        }
        
        .unified-reserve-modal-content {
            background: white;
            width: 90%;
            max-width: 550px;
            border-radius: 12px;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
            overflow: hidden;
            animation: slideIn 0.3s ease;
        }
        
        @keyframes slideIn {
            from {
                transform: translateY(-20px);
                opacity: 0;
            }
            to {
                transform: translateY(0);
                opacity: 1;
            }
        }
        
        .unified-reserve-modal-header {
            background: #3E5B3D;
            color: white;
            padding: 1.5rem;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        
        .unified-reserve-modal-header h2 {
            margin: 0;
            font-size: 1.5rem;
            font-weight: 600;
        }
        
        .unified-reserve-close-btn {
            background: none;
            border: none;
            color: white;
            font-size: 2rem;
            cursor: pointer;
            padding: 0;
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
            transition: background 0.2s;
        }
        
        .unified-reserve-close-btn:hover {
            background: rgba(255, 255, 255, 0.1);
        }
        
        .unified-reserve-modal-body {
            padding: 2rem;
        }
        
        .unified-reserve-amount-section {
            background: #f3f4f6;
            padding: 1.5rem;
            border-radius: 8px;
            text-align: center;
            margin-bottom: 1.5rem;
        }
        
        .unified-reserve-amount-label {
            font-size: 0.875rem;
            color: #6b7280;
            margin-bottom: 0.5rem;
        }
        
        .unified-reserve-amount-value {
            font-size: 2.5rem;
            font-weight: 700;
            color: #1f2937;
        }
        
        .unified-reserve-description {
            font-size: 1rem;
            color: #4b5563;
            margin-top: 0.5rem;
        }
        
        .unified-reserve-lookup-section {
            margin-bottom: 1.5rem;
        }
        
        .unified-reserve-lookup-section label {
            display: block;
            font-weight: 600;
            margin-bottom: 0.5rem;
            color: #374151;
        }
        
        .unified-reserve-lookup-input {
            display: flex;
            gap: 0.5rem;
        }
        
        .unified-reserve-lookup-input input {
            flex: 1;
            padding: 0.75rem 1rem;
            border: 2px solid #e5e7eb;
            border-radius: 6px;
            font-size: 1rem;
        }
        
        .unified-reserve-lookup-input input:focus {
            outline: none;
            border-color: #3E5B3D;
        }
        
        .unified-reserve-lookup-btn {
            padding: 0.75rem 1.5rem;
            background: #3E5B3D;
            color: white;
            border: none;
            border-radius: 6px;
            font-size: 1rem;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 0.5rem;
            transition: background 0.2s;
        }
        
        .unified-reserve-lookup-btn:hover {
            background: #2c4a2c;
        }
        
        .unified-reserve-balance-section {
            animation: fadeIn 0.3s ease;
        }
        
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        
        .unified-reserve-customer-info {
            background: #f9fafb;
            padding: 1rem;
            border-radius: 8px;
            margin-bottom: 1rem;
        }
        
        .unified-reserve-customer-name {
            font-weight: 600;
            font-size: 1.125rem;
            color: #1f2937;
        }
        
        .unified-reserve-customer-contact {
            font-size: 0.875rem;
            color: #6b7280;
            margin-top: 0.25rem;
        }
        
        .unified-reserve-balance-display {
            background: linear-gradient(135deg, rgba(62, 91, 61, 0.05) 0%, rgba(62, 91, 61, 0.1) 100%);
            border: 1px solid #3E5B3D;
            border-radius: 8px;
            padding: 1.5rem;
            margin-bottom: 1.5rem;
        }
        
        .unified-reserve-total-balance {
            text-align: center;
            margin-bottom: 1rem;
        }
        
        .unified-reserve-total-balance .balance-label {
            font-size: 0.875rem;
            color: #4b5563;
            margin-bottom: 0.25rem;
        }
        
        .unified-reserve-total-balance .balance-amount {
            font-size: 2rem;
            font-weight: 700;
            color: #3E5B3D;
        }
        
        .unified-reserve-balance-breakdown {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 0.75rem;
            padding-top: 1rem;
            border-top: 1px solid rgba(62, 91, 61, 0.2);
        }
        
        .balance-item {
            text-align: center;
            padding: 0.5rem;
            background: white;
            border-radius: 6px;
        }
        
        .balance-item-label {
            font-size: 0.75rem;
            color: #6b7280;
        }
        
        .balance-item-value {
            font-size: 1rem;
            font-weight: 600;
            margin-top: 0.25rem;
        }
        
        .unified-reserve-pay-btn {
            width: 100%;
            padding: 1rem;
            background: #10b981;
            color: white;
            border: none;
            border-radius: 8px;
            font-size: 1.125rem;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            transition: background 0.2s;
        }
        
        .unified-reserve-pay-btn:hover {
            background: #059669;
        }
        
        .unified-reserve-pay-btn:disabled {
            background: #9ca3af;
            cursor: not-allowed;
        }
        
        .unified-reserve-insufficient {
            background: #fee2e2;
            color: #dc2626;
            padding: 1rem;
            border-radius: 8px;
            text-align: center;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
        }
        
        .unified-reserve-loading {
            text-align: center;
            padding: 2rem;
        }
        
        .unified-reserve-spinner {
            border: 3px solid #f3f4f6;
            border-top: 3px solid #3E5B3D;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            animation: spin 1s linear infinite;
            margin: 0 auto 1rem;
        }
        
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        
        .unified-reserve-message {
            margin-top: 1rem;
            padding: 1rem;
            border-radius: 8px;
            display: none;
        }
        
        .unified-reserve-message.success {
            background: #d1fae5;
            color: #065f46;
            border: 1px solid #10b981;
            display: block;
        }
        
        .unified-reserve-message.error {
            background: #fee2e2;
            color: #991b1b;
            border: 1px solid #ef4444;
            display: block;
        }
        
        .unified-reserve-modal-footer {
            background: #f9fafb;
            padding: 1rem 1.5rem;
            border-top: 1px solid #e5e7eb;
            text-align: right;
        }
        
        .unified-reserve-cancel-btn {
            padding: 0.75rem 1.5rem;
            background: #6b7280;
            color: white;
            border: none;
            border-radius: 6px;
            font-size: 1rem;
            cursor: pointer;
            transition: background 0.2s;
        }
        
        .unified-reserve-cancel-btn:hover {
            background: #4b5563;
        }
        </style>
    `;

    // Add to DOM
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    document.head.insertAdjacentHTML('beforeend', styleHTML);
}

// Initialize unified Reserve system
async function initializeUnifiedReserveSystem() {
    if (!unifiedReserveSystem && typeof UnifiedReserveSystem !== 'undefined' && window.supabase) {
        unifiedReserveSystem = new UnifiedReserveSystem(window.supabase);
    }
    return unifiedReserveSystem;
}

// Open the unified payment modal
async function openUnifiedReservePayment(amount, description, callback) {
    // Create modal if it doesn't exist
    createUnifiedReservePaymentModal();
    
    // Initialize system
    await initializeUnifiedReserveSystem();
    
    // Store callback
    unifiedReservePaymentCallback = callback;
    
    // Set amount and description
    document.getElementById('unifiedReserveAmountDue').textContent = `$${(amount / 100).toFixed(2)}`;
    document.getElementById('unifiedReserveDescription').textContent = description || '';
    
    // Reset form
    document.getElementById('unifiedReserveLookup').value = '';
    document.getElementById('unifiedReserveBalanceSection').style.display = 'none';
    document.getElementById('unifiedReserveMessage').style.display = 'none';
    
    // Show modal
    document.getElementById('unifiedReservePaymentModal').style.display = 'flex';
    
    // Focus input
    setTimeout(() => {
        document.getElementById('unifiedReserveLookup').focus();
    }, 100);
}

// Customer lookup
let currentPatientData = null;

async function lookupUnifiedReserveCustomer() {
    const lookup = document.getElementById('unifiedReserveLookup').value.trim();
    if (!lookup) {
        showUnifiedReserveMessage('Please enter a phone number, email, or name', 'error');
        return;
    }
    
    // Show loading
    document.getElementById('unifiedReserveLoading').style.display = 'block';
    document.getElementById('unifiedReserveLoadingText').textContent = 'Searching for customer...';
    
    try {
        // Clean phone number if provided
        const cleanPhone = lookup.replace(/\D/g, '');
        
        // Search for patient
        const { data: patients, error } = await supabase
            .from('patients')
            .select('id, first_name, last_name, email, phone')
            .or(`phone.ilike.%${cleanPhone}%,email.ilike.%${lookup}%,first_name.ilike.%${lookup}%,last_name.ilike.%${lookup}%`)
            .limit(1);
        
        if (error) throw error;
        
        if (!patients || patients.length === 0) {
            document.getElementById('unifiedReserveLoading').style.display = 'none';
            showUnifiedReserveMessage('Customer not found. Please check the information and try again.', 'error');
            return;
        }
        
        const patient = patients[0];
        currentPatientData = patient;
        
        // Get unified balance
        const balanceResult = await unifiedReserveSystem.getUnifiedBalance(patient.id);
        
        document.getElementById('unifiedReserveLoading').style.display = 'none';
        
        if (!balanceResult.success) {
            showUnifiedReserveMessage('Error loading balance. Please try again.', 'error');
            return;
        }
        
        // Display customer info
        document.getElementById('unifiedReserveCustomerName').textContent = 
            `${patient.first_name} ${patient.last_name}`;
        document.getElementById('unifiedReserveCustomerContact').textContent = 
            `${patient.email} • ${formatPhone(patient.phone)}`;
        
        // Display balance
        const balance = balanceResult.balance;
        document.getElementById('unifiedReserveTotalBalance').textContent = balance.formatted.total;
        
        // Display breakdown
        const breakdownHTML = `
            <div class="balance-item">
                <div class="balance-item-label">Gift Credits</div>
                <div class="balance-item-value" style="color: #10b981;">${balance.formatted.gift_card}</div>
            </div>
            <div class="balance-item">
                <div class="balance-item-label">Purchased</div>
                <div class="balance-item-value" style="color: #3b82f6;">${balance.formatted.purchased}</div>
            </div>
            <div class="balance-item">
                <div class="balance-item-label">Promotional</div>
                <div class="balance-item-value" style="color: #f59e0b;">${balance.formatted.promo}</div>
            </div>
            <div class="balance-item">
                <div class="balance-item-label">Cash/Money</div>
                <div class="balance-item-value" style="color: #6b7280;">${balance.formatted.money}</div>
            </div>
        `;
        document.getElementById('unifiedReserveBreakdown').innerHTML = breakdownHTML;
        
        // Check if sufficient funds
        const amountDue = parseFloat(document.getElementById('unifiedReserveAmountDue').textContent.replace('$', '')) * 100;
        
        if (balance.total_cents >= amountDue) {
            document.getElementById('unifiedReservePayButton').style.display = 'block';
            document.getElementById('unifiedReserveInsufficientMsg').style.display = 'none';
        } else {
            document.getElementById('unifiedReservePayButton').style.display = 'none';
            document.getElementById('unifiedReserveInsufficientMsg').style.display = 'block';
            document.getElementById('insufficientText').textContent = 
                `Insufficient funds. Need $${(amountDue/100).toFixed(2)}, have ${balance.formatted.total}`;
        }
        
        // Show balance section
        document.getElementById('unifiedReserveBalanceSection').style.display = 'block';
        
    } catch (error) {
        console.error('Error looking up customer:', error);
        document.getElementById('unifiedReserveLoading').style.display = 'none';
        showUnifiedReserveMessage('Error searching for customer. Please try again.', 'error');
    }
}

// Process payment
async function processUnifiedReservePayment() {
    if (!currentPatientData) {
        showUnifiedReserveMessage('Please search for a customer first', 'error');
        return;
    }
    
    const amountDue = parseFloat(document.getElementById('unifiedReserveAmountDue').textContent.replace('$', '')) * 100;
    const description = document.getElementById('unifiedReserveDescription').textContent || 'Reserve payment';
    
    // Disable button
    const payButton = document.getElementById('unifiedReservePayButton');
    payButton.disabled = true;
    
    // Show loading
    document.getElementById('unifiedReserveLoading').style.display = 'block';
    document.getElementById('unifiedReserveLoadingText').textContent = 'Processing payment...';
    
    try {
        // Process payment
        const result = await unifiedReserveSystem.processPayment(
            currentPatientData.id,
            amountDue,
            description,
            {
                payment_method: 'reserve',
                customer_name: `${currentPatientData.first_name} ${currentPatientData.last_name}`,
                customer_email: currentPatientData.email
            }
        );
        
        document.getElementById('unifiedReserveLoading').style.display = 'none';
        
        if (result.success) {
            // Show success
            showUnifiedReserveMessage('Payment successful!', 'success');
            
            // Show deduction breakdown if available
            if (result.deductions && result.deductions.length > 0) {
                const breakdown = result.deductions.map(d => 
                    `${d.type}: $${(d.amount/100).toFixed(2)}`
                ).join(', ');
                showUnifiedReserveMessage(`Payment successful! Used: ${breakdown}`, 'success');
            }
            
            // Call callback if provided
            if (unifiedReservePaymentCallback) {
                unifiedReservePaymentCallback({
                    success: true,
                    patientId: currentPatientData.id,
                    amount: amountDue,
                    deductions: result.deductions,
                    transactionId: `RESERVE_${Date.now()}`
                });
            }
            
            // Close modal after delay
            setTimeout(() => {
                closeUnifiedReserveModal();
            }, 2000);
            
        } else {
            payButton.disabled = false;
            showUnifiedReserveMessage(result.error || 'Payment failed. Please try again.', 'error');
        }
        
    } catch (error) {
        console.error('Error processing payment:', error);
        document.getElementById('unifiedReserveLoading').style.display = 'none';
        payButton.disabled = false;
        showUnifiedReserveMessage('Error processing payment. Please try again.', 'error');
    }
}

// Helper functions
function closeUnifiedReserveModal() {
    document.getElementById('unifiedReservePaymentModal').style.display = 'none';
    
    // Call callback with cancel if no payment was made
    if (unifiedReservePaymentCallback) {
        unifiedReservePaymentCallback({ success: false, cancelled: true });
    }
}

function showUnifiedReserveMessage(message, type) {
    const messageEl = document.getElementById('unifiedReserveMessage');
    messageEl.textContent = message;
    messageEl.className = `unified-reserve-message ${type}`;
    messageEl.style.display = 'block';
}

function formatPhone(phone) {
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
        return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }
    return phone;
}

// Export function for global use
window.openUnifiedReservePayment = openUnifiedReservePayment;

// Override the old Reserve payment function to use the new unified system
if (typeof openReservePayment !== 'undefined') {
    window.openReservePayment = openUnifiedReservePayment;
}
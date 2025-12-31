// Reserve Payment Modal Component
// Drop-in payment modal for any system

function createReservePaymentModal() {
    // Check if modal already exists
    if (document.getElementById('reservePaymentModal')) return;

    const modalHTML = `
        <div id="reservePaymentModal" class="reserve-modal" style="display: none;">
            <div class="reserve-modal-content">
                <div class="reserve-modal-header">
                    <h2>Pay with Be Well Reserve</h2>
                    <button class="reserve-close-btn" onclick="closeReserveModal()">&times;</button>
                </div>
                
                <div class="reserve-modal-body">
                    <!-- Amount Display -->
                    <div class="reserve-amount-section">
                        <div class="reserve-amount-label">Amount Due:</div>
                        <div class="reserve-amount-value" id="reserveAmountDue">$0.00</div>
                    </div>
                    
                    <!-- Card Input -->
                    <div class="reserve-card-section">
                        <label for="reserveCardNumber">Reserve Card Number:</label>
                        <input type="text" 
                               id="reserveCardNumber" 
                               placeholder="6034 XXXX XXXX XXXX" 
                               maxlength="19"
                               autocomplete="off">
                        <button class="reserve-check-btn" onclick="checkReserveBalance()">
                            <i class="fas fa-search"></i> Check Balance
                        </button>
                    </div>
                    
                    <!-- Balance Display -->
                    <div class="reserve-balance-section" id="reserveBalanceSection" style="display: none;">
                        <div class="reserve-balance-info">
                            <div class="reserve-card-display">
                                <i class="fas fa-credit-card"></i>
                                <span id="reserveCardDisplay"></span>
                            </div>
                            <div class="reserve-balance">
                                <div class="reserve-balance-label">Available Balance:</div>
                                <div class="reserve-balance-value" id="reserveBalanceValue">$0.00</div>
                            </div>
                        </div>
                        
                        <div class="reserve-payment-action">
                            <button class="reserve-pay-btn" id="reservePayButton" onclick="processReservePayment()">
                                <i class="fas fa-check-circle"></i> Complete Payment
                            </button>
                            <div class="reserve-insufficient" id="reserveInsufficientMsg" style="display: none;">
                                <i class="fas fa-exclamation-triangle"></i> Insufficient funds
                            </div>
                        </div>
                    </div>
                    
                    <!-- Loading -->
                    <div class="reserve-loading" id="reserveLoading" style="display: none;">
                        <div class="reserve-spinner"></div>
                        <div>Processing...</div>
                    </div>
                    
                    <!-- Messages -->
                    <div class="reserve-message" id="reserveMessage"></div>
                </div>
                
                <div class="reserve-modal-footer">
                    <button class="reserve-cancel-btn" onclick="closeReserveModal()">Cancel</button>
                </div>
            </div>
        </div>
    `;

    // Add CSS
    const styleHTML = `
        <style>
        .reserve-modal {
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
        
        .reserve-modal-content {
            background: white;
            width: 90%;
            max-width: 500px;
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
        
        .reserve-modal-header {
            background: #3E5B3D;
            color: white;
            padding: 1.5rem;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        
        .reserve-modal-header h2 {
            margin: 0;
            font-size: 1.5rem;
        }
        
        .reserve-close-btn {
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
            transition: background 0.3s;
        }
        
        .reserve-close-btn:hover {
            background: rgba(255, 255, 255, 0.1);
        }
        
        .reserve-modal-body {
            padding: 2rem;
        }
        
        .reserve-amount-section {
            text-align: center;
            margin-bottom: 2rem;
            padding: 1.5rem;
            background: #f8f9fa;
            border-radius: 8px;
        }
        
        .reserve-amount-label {
            font-size: 1rem;
            color: #666;
            margin-bottom: 0.5rem;
        }
        
        .reserve-amount-value {
            font-size: 2.5rem;
            font-weight: 700;
            color: #3E5B3D;
        }
        
        .reserve-card-section {
            margin-bottom: 1.5rem;
        }
        
        .reserve-card-section label {
            display: block;
            margin-bottom: 0.5rem;
            font-weight: 600;
            color: #333;
        }
        
        .reserve-card-section input {
            width: 100%;
            padding: 0.75rem;
            border: 2px solid #e0e0e0;
            border-radius: 6px;
            font-size: 1.1rem;
            font-family: monospace;
            margin-bottom: 1rem;
        }
        
        .reserve-card-section input:focus {
            outline: none;
            border-color: #3E5B3D;
        }
        
        .reserve-check-btn {
            width: 100%;
            padding: 0.75rem;
            background: #3E5B3D;
            color: white;
            border: none;
            border-radius: 6px;
            font-size: 1rem;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            transition: all 0.3s;
        }
        
        .reserve-check-btn:hover {
            background: #2c4a2c;
            transform: translateY(-1px);
        }
        
        .reserve-balance-section {
            background: #f8f9fa;
            padding: 1.5rem;
            border-radius: 8px;
            margin-bottom: 1rem;
        }
        
        .reserve-balance-info {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 1.5rem;
        }
        
        .reserve-card-display {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            color: #666;
            font-family: monospace;
        }
        
        .reserve-balance {
            text-align: right;
        }
        
        .reserve-balance-label {
            font-size: 0.875rem;
            color: #666;
            margin-bottom: 0.25rem;
        }
        
        .reserve-balance-value {
            font-size: 1.75rem;
            font-weight: 700;
            color: #3E5B3D;
        }
        
        .reserve-pay-btn {
            width: 100%;
            padding: 1rem;
            background: #27ae60;
            color: white;
            border: none;
            border-radius: 6px;
            font-size: 1.1rem;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            transition: all 0.3s;
        }
        
        .reserve-pay-btn:hover {
            background: #229954;
            transform: translateY(-1px);
        }
        
        .reserve-pay-btn:disabled {
            background: #ccc;
            cursor: not-allowed;
            transform: none;
        }
        
        .reserve-insufficient {
            text-align: center;
            color: #e74c3c;
            padding: 1rem;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
        }
        
        .reserve-loading {
            text-align: center;
            padding: 2rem;
        }
        
        .reserve-spinner {
            width: 40px;
            height: 40px;
            border: 3px solid #f3f3f3;
            border-top: 3px solid #3E5B3D;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin: 0 auto 1rem;
        }
        
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        
        .reserve-message {
            text-align: center;
            padding: 1rem;
            border-radius: 6px;
            margin-top: 1rem;
        }
        
        .reserve-message.success {
            background: #d4edda;
            color: #155724;
            border: 1px solid #c3e6cb;
        }
        
        .reserve-message.error {
            background: #f8d7da;
            color: #721c24;
            border: 1px solid #f5c6cb;
        }
        
        .reserve-modal-footer {
            padding: 1rem 2rem;
            border-top: 1px solid #e0e0e0;
            text-align: right;
        }
        
        .reserve-cancel-btn {
            padding: 0.75rem 1.5rem;
            background: #6c757d;
            color: white;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-weight: 600;
            transition: all 0.3s;
        }
        
        .reserve-cancel-btn:hover {
            background: #5a6268;
        }
        </style>
    `;

    // Add to page
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    document.head.insertAdjacentHTML('beforeend', styleHTML);

    // Format card number as user types
    document.getElementById('reserveCardNumber').addEventListener('input', function(e) {
        let value = e.target.value.replace(/\s+/g, '');
        let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
        e.target.value = formattedValue;
    });
}

// Global variables for payment handling
let reservePaymentSystem = null;
let currentPaymentCallback = null;
let currentPaymentAmount = 0;
let currentPaymentDescription = '';

// Initialize Reserve payment
function initializeReservePayment(supabase) {
    if (!window.ReservePaymentSystem) {
        console.error('ReservePaymentSystem not loaded');
        return;
    }
    reservePaymentSystem = new ReservePaymentSystem(supabase);
    createReservePaymentModal();
}

// Open Reserve payment modal
function openReservePayment(amount, description, callback) {
    currentPaymentAmount = amount;
    currentPaymentDescription = description;
    currentPaymentCallback = callback;
    
    // Reset modal
    document.getElementById('reserveAmountDue').textContent = `$${amount.toFixed(2)}`;
    document.getElementById('reserveCardNumber').value = '';
    document.getElementById('reserveBalanceSection').style.display = 'none';
    document.getElementById('reserveMessage').innerHTML = '';
    document.getElementById('reserveMessage').className = 'reserve-message';
    
    // Show modal
    document.getElementById('reservePaymentModal').style.display = 'flex';
}

// Close modal
function closeReserveModal() {
    document.getElementById('reservePaymentModal').style.display = 'none';
    if (currentPaymentCallback) {
        currentPaymentCallback({ success: false, cancelled: true });
    }
}

// Check balance
async function checkReserveBalance() {
    const cardNumber = document.getElementById('reserveCardNumber').value.replace(/\s+/g, '');
    
    if (!cardNumber || cardNumber.length < 16) {
        showReserveMessage('Please enter a valid card number', 'error');
        return;
    }
    
    document.getElementById('reserveLoading').style.display = 'block';
    document.getElementById('reserveBalanceSection').style.display = 'none';
    
    const result = await reservePaymentSystem.checkBalance(cardNumber);
    
    document.getElementById('reserveLoading').style.display = 'none';
    
    if (result.success) {
        document.getElementById('reserveCardDisplay').textContent = result.cardNumber;
        document.getElementById('reserveBalanceValue').textContent = `$${result.balance.toFixed(2)}`;
        document.getElementById('reserveBalanceSection').style.display = 'block';
        
        // Check if sufficient funds
        if (result.balance >= currentPaymentAmount) {
            document.getElementById('reservePayButton').style.display = 'flex';
            document.getElementById('reserveInsufficientMsg').style.display = 'none';
            document.getElementById('reservePayButton').disabled = false;
        } else {
            document.getElementById('reservePayButton').style.display = 'none';
            document.getElementById('reserveInsufficientMsg').style.display = 'flex';
        }
    } else {
        showReserveMessage(result.message || 'Card not found', 'error');
    }
}

// Process payment
async function processReservePayment() {
    document.getElementById('reservePayButton').disabled = true;
    document.getElementById('reserveLoading').style.display = 'block';
    
    const location = window.location.pathname.includes('pos') ? 'POS' : 
                     window.location.pathname.includes('kiosk') ? 'Kiosk' :
                     window.location.pathname.includes('shop') ? 'Online Shop' : 'Service';
    
    const result = await reservePaymentSystem.processPayment(
        currentPaymentAmount,
        currentPaymentDescription,
        location
    );
    
    document.getElementById('reserveLoading').style.display = 'none';
    
    if (result.success) {
        showReserveMessage('Payment successful!', 'success');
        document.getElementById('reserveBalanceValue').textContent = `$${result.newBalance.toFixed(2)}`;
        
        // Call callback with success
        if (currentPaymentCallback) {
            setTimeout(() => {
                closeReserveModal();
                currentPaymentCallback({
                    success: true,
                    transactionId: result.transactionId,
                    newBalance: result.newBalance
                });
            }, 1500);
        }
    } else {
        showReserveMessage(result.message || 'Payment failed', 'error');
        document.getElementById('reservePayButton').disabled = false;
    }
}

// Show message
function showReserveMessage(message, type) {
    const messageEl = document.getElementById('reserveMessage');
    messageEl.textContent = message;
    messageEl.className = `reserve-message ${type}`;
    messageEl.style.display = 'block';
}

// Handle modal close on background click
document.addEventListener('click', function(e) {
    if (e.target.id === 'reservePaymentModal') {
        closeReserveModal();
    }
});

// Handle escape key
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && document.getElementById('reservePaymentModal')?.style.display === 'flex') {
        closeReserveModal();
    }
});
/**
 * Be Well Reserve™ Wallet Balance Checker
 * Read-only utility to check wallet balances
 * 
 * 100% safe - only reads data, never modifies anything
 */

/**
 * Check wallet balance for a patient
 * @param {string} patientId - Patient UUID
 * @returns {Promise<Object>} Balance object with promo, purchased, gift_card amounts
 */
async function checkWalletBalance(patientId) {
    try {
        // Input validation
        if (!patientId) {
            throw new Error('Patient ID is required');
        }
        
        // Call the wallet-get API
        const response = await fetch(`/.netlify/functions/wallet-get?patient_id=${patientId}`);
        
        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data.success) {
            throw new Error(data.error?.message || 'Failed to get wallet balance');
        }
        
        // Extract balance data
        const balances = data.data?.balances || data.data || {};
        
        // Convert cents to dollars and ensure defaults
        return {
            promo: (balances.promo_cents || 0) / 100,
            purchased: (balances.purchased_cents || 0) / 100,
            gift_card: (balances.gift_card_shadow_cents || 0) / 100,
            total: ((balances.promo_cents || 0) + 
                   (balances.purchased_cents || 0) + 
                   (balances.gift_card_shadow_cents || 0)) / 100,
            raw: balances // Include raw data for debugging
        };
        
    } catch (error) {
        console.error('Error checking wallet balance:', error);
        // Return safe defaults on error
        return {
            promo: 0,
            purchased: 0,
            gift_card: 0,
            total: 0,
            error: error.message
        };
    }
}

/**
 * Format balance for display
 * @param {number} amount - Dollar amount
 * @returns {string} Formatted as "$X.XX"
 */
function formatBalance(amount) {
    return '$' + (amount || 0).toFixed(2);
}

/**
 * Check if wallet has sufficient balance
 * @param {string} patientId - Patient UUID
 * @param {number} requiredAmount - Amount needed in dollars
 * @returns {Promise<Object>} {sufficient: boolean, balance: number, shortfall: number}
 */
async function checkSufficientBalance(patientId, requiredAmount) {
    try {
        const balance = await checkWalletBalance(patientId);
        const sufficient = balance.total >= requiredAmount;
        
        return {
            sufficient: sufficient,
            balance: balance.total,
            required: requiredAmount,
            shortfall: sufficient ? 0 : requiredAmount - balance.total,
            breakdown: balance
        };
        
    } catch (error) {
        console.error('Error checking sufficient balance:', error);
        return {
            sufficient: false,
            balance: 0,
            required: requiredAmount,
            shortfall: requiredAmount,
            error: error.message
        };
    }
}

/**
 * Display balance in a DOM element
 * @param {string} elementId - ID of element to update
 * @param {string} patientId - Patient UUID
 */
async function displayWalletBalance(elementId, patientId) {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    // Show loading state
    element.innerHTML = '<span style="color: #666;">Loading...</span>';
    
    try {
        const balance = await checkWalletBalance(patientId);
        
        if (balance.error) {
            element.innerHTML = '<span style="color: #dc3545;">Error loading balance</span>';
            return;
        }
        
        // Display formatted balance
        element.innerHTML = `
            <div style="font-size: 1.2em; color: #28a745;">
                ${formatBalance(balance.total)}
            </div>
            <div style="font-size: 0.9em; color: #666; margin-top: 5px;">
                Promo: ${formatBalance(balance.promo)} | 
                Purchased: ${formatBalance(balance.purchased)} | 
                Gift: ${formatBalance(balance.gift_card)}
            </div>
        `;
        
    } catch (error) {
        element.innerHTML = '<span style="color: #dc3545;">Failed to load</span>';
    }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        checkWalletBalance,
        formatBalance,
        checkSufficientBalance,
        displayWalletBalance
    };
}

// Make available globally in browser
if (typeof window !== 'undefined') {
    window.WalletBalanceChecker = {
        check: checkWalletBalance,
        format: formatBalance,
        checkSufficient: checkSufficientBalance,
        display: displayWalletBalance
    };
}
/**
 * Be Well Reserve™ Wallet Error Message Handler
 * Provides user-friendly error messages for wallet operations
 */

const WalletErrorMessages = {
    // Common error codes and their user-friendly messages
    errorMap: {
        // Insufficient funds errors
        'INSUFFICIENT_FUNDS': 'Insufficient balance in wallet. Please add funds to complete this transaction.',
        'INSUFFICIENT_PROMO': 'Insufficient promotional balance for this transaction.',
        'INSUFFICIENT_PURCHASED': 'Insufficient purchased balance for this transaction.',
        'INSUFFICIENT_GIFT': 'Insufficient gift card balance for this transaction.',
        
        // PIN errors
        'INVALID_PIN': 'Incorrect PIN. Please try again.',
        'PIN_LOCKED': 'Card locked due to multiple failed PIN attempts. Please contact staff.',
        'WEAK_PIN': 'PIN must be 4-6 digits and cannot be simple patterns like 1234.',
        'PIN_REQUIRED': 'PIN is required for this transaction.',
        'NO_PIN_SET': 'No PIN has been set for this card. Please set a PIN first.',
        
        // Card status errors
        'CARD_INACTIVE': 'This Reserve card is currently inactive. Please contact staff to reactivate.',
        'CARD_EXPIRED': 'This Reserve card has expired. Please request a new card.',
        'CARD_NOT_FOUND': 'Reserve card not found. Please verify the card number.',
        'INVALID_CARD_NUMBER': 'Invalid card number format. Please check and try again.',
        
        // Transaction errors
        'TRANSACTION_FAILED': 'Transaction could not be processed. Please try again.',
        'DUPLICATE_TRANSACTION': 'This transaction appears to be a duplicate. Please wait and try again.',
        'INVALID_AMOUNT': 'Invalid transaction amount. Amount must be greater than $0.',
        'EXCEEDS_LIMIT': 'Transaction exceeds daily limit. Please contact staff.',
        
        // Network errors
        'NETWORK_ERROR': 'Network connection error. Please check your internet and try again.',
        'SERVER_ERROR': 'Server error occurred. Please try again later.',
        'TIMEOUT': 'Request timed out. Please try again.',
        
        // Authentication errors
        'AUTH_REQUIRED': 'Authentication required. Please log in to continue.',
        'INVALID_TOKEN': 'Session expired. Please log in again.',
        
        // General errors
        'UNKNOWN_ERROR': 'An unexpected error occurred. Please try again or contact support.',
        'MAINTENANCE': 'System is under maintenance. Please try again later.'
    },
    
    /**
     * Get user-friendly error message
     * @param {string|object} error - Error code or error object
     * @returns {string} User-friendly error message
     */
    getMessage(error) {
        // Handle error objects
        if (typeof error === 'object' && error !== null) {
            // Check for error code in object
            if (error.code && this.errorMap[error.code]) {
                return this.errorMap[error.code];
            }
            
            // Check for error message
            if (error.message) {
                return this.formatMessage(error.message);
            }
            
            // Check for error property
            if (error.error) {
                if (typeof error.error === 'string') {
                    return this.formatMessage(error.error);
                } else if (error.error.message) {
                    return this.formatMessage(error.error.message);
                }
            }
        }
        
        // Handle string error codes
        if (typeof error === 'string' && this.errorMap[error]) {
            return this.errorMap[error];
        }
        
        // Default fallback
        return this.errorMap['UNKNOWN_ERROR'];
    },
    
    /**
     * Format raw error messages to be more user-friendly
     * @param {string} message - Raw error message
     * @returns {string} Formatted message
     */
    formatMessage(message) {
        // Convert technical messages to user-friendly ones
        const replacements = {
            'balance_cents': 'balance',
            'wallet_accounts': 'wallet',
            'patient_id': 'patient',
            'null': 'empty',
            'undefined': 'not set',
            'constraint': 'rule',
            'violates': 'breaks',
            'fk_': '',
            'idx_': '',
            'unique': 'already exists',
            'not found': 'not found. Please verify and try again',
            'does not exist': 'not available'
        };
        
        let formatted = message.toLowerCase();
        
        // Apply replacements
        Object.entries(replacements).forEach(([key, value]) => {
            formatted = formatted.replace(new RegExp(key, 'g'), value);
        });
        
        // Capitalize first letter
        formatted = formatted.charAt(0).toUpperCase() + formatted.slice(1);
        
        // Ensure it ends with a period
        if (!formatted.match(/[.!?]$/)) {
            formatted += '.';
        }
        
        return formatted;
    },
    
    /**
     * Show error toast with appropriate styling
     * @param {string|object} error - Error to display
     * @param {function} showToastFn - Toast function to use (optional)
     */
    showError(error, showToastFn) {
        const message = this.getMessage(error);
        
        if (showToastFn && typeof showToastFn === 'function') {
            showToastFn(message, 'error');
        } else if (typeof window.showToast === 'function') {
            window.showToast(message, 'error');
        } else {
            console.error('Wallet Error:', message);
            alert(message);
        }
    },
    
    /**
     * Get error type for styling purposes
     * @param {string} errorCode - Error code
     * @returns {string} Error type (warning, error, info)
     */
    getErrorType(errorCode) {
        const warningErrors = ['INSUFFICIENT_FUNDS', 'WEAK_PIN', 'EXCEEDS_LIMIT'];
        const infoErrors = ['MAINTENANCE', 'AUTH_REQUIRED'];
        
        if (warningErrors.includes(errorCode)) return 'warning';
        if (infoErrors.includes(errorCode)) return 'info';
        return 'error';
    }
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WalletErrorMessages;
}

// Make available globally in browser
if (typeof window !== 'undefined') {
    window.WalletErrorMessages = WalletErrorMessages;
}
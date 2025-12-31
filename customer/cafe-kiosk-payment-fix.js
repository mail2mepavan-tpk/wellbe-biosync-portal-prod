// Café Kiosk Payment Fix
// This script ensures proper payment method handling for the kiosk

// Function to initialize payment based on method
function initializePaymentMethod(method, stripe) {
    console.log('Initializing payment method:', method);
    
    // Ensure we're using the right flow for each payment method
    switch(method) {
        case 'terminal':
            // For Terminal hardware readers
            return {
                useTerminal: true,
                useElements: false,
                requiresReader: true
            };
            
        case 'manual':
            // For manual card entry via web
            return {
                useTerminal: false,
                useElements: true,
                requiresReader: false
            };
            
        case 'saved':
            // For saved cards (future feature)
            return {
                useTerminal: false,
                useElements: false,
                requiresReader: false
            };
            
        default:
            console.warn('Unknown payment method:', method);
            return {
                useTerminal: false,
                useElements: true,
                requiresReader: false
            };
    }
}

// Function to validate payment intent for the selected method
function validatePaymentIntent(paymentIntent, method) {
    console.log('Validating payment intent for method:', method);
    
    // Check if payment intent is valid
    if (!paymentIntent || !paymentIntent.client_secret) {
        console.error('Invalid payment intent');
        return false;
    }
    
    // For manual entry, ensure we can use Elements
    if (method === 'manual') {
        // The payment intent should be usable with Elements
        return true;
    }
    
    // For terminal, ensure terminal is connected
    if (method === 'terminal') {
        // Check if terminal is initialized
        return window.terminal && window.reader;
    }
    
    return true;
}

// Export functions for use in main script
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initializePaymentMethod,
        validatePaymentIntent
    };
}
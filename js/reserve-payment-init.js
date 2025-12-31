// Reserve Payment System Initialization for POS
// This file provides safe initialization of the Reserve payment system

// Global variable to track initialization state
let reservePaymentInitialized = false;
let reserveModalCreated = false;

// Initialize Reserve payment system
function initializeReservePayment(supabase) {
    if (reservePaymentInitialized) {
        console.log('Reserve payment system already initialized');
        return;
    }

    try {
        console.log('Initializing Reserve payment system...');
        
        // Check dependencies
        if (!supabase) {
            console.error('Supabase not available for Reserve initialization');
            return;
        }

        // Initialize the reserve card system if available
        if (typeof initializeReserveCardSystem === 'function') {
            initializeReserveCardSystem();
        }

        // Initialize the reserve payment system if available
        if (typeof ReservePaymentSystem !== 'undefined') {
            window.reservePaymentSystem = new ReservePaymentSystem(supabase);
            console.log('Reserve payment system initialized successfully');
        }

        reservePaymentInitialized = true;
    } catch (error) {
        console.error('Error initializing Reserve payment system:', error);
        // Don't throw - just log the error to prevent breaking other functionality
    }
}

// Create Reserve modal on demand instead of on page load
function ensureReserveModalExists() {
    if (reserveModalCreated) {
        return;
    }

    try {
        // Only create modal if the function exists
        if (typeof createReserveCardPaymentModal === 'function') {
            createReserveCardPaymentModal();
            reserveModalCreated = true;
        }
    } catch (error) {
        console.error('Error creating Reserve modal:', error);
    }
}

// Override the reserve payment functions to ensure modal exists
console.log('Reserve payment init - checking for openReserveCardPayment:', typeof openReserveCardPayment);
console.log('Reserve payment init - window.openReserveCardPayment:', typeof window.openReserveCardPayment);

if (typeof openReserveCardPayment !== 'undefined') {
    const originalOpenReserveCardPayment = openReserveCardPayment;
    window.openReserveCardPayment = function(...args) {
        ensureReserveModalExists();
        return originalOpenReserveCardPayment.apply(this, args);
    };
    console.log('Reserve payment init - Wrapped openReserveCardPayment function');
} else if (typeof window.openReserveCardPayment !== 'undefined') {
    const originalOpenReserveCardPayment = window.openReserveCardPayment;
    window.openReserveCardPayment = function(...args) {
        ensureReserveModalExists();
        return originalOpenReserveCardPayment.apply(this, args);
    };
    console.log('Reserve payment init - Wrapped window.openReserveCardPayment function');
} else {
    console.log('Reserve payment init - openReserveCardPayment not found, will be defined later');
}

// Export for use in other files
window.initializeReservePayment = initializeReservePayment;
window.ensureReserveModalExists = ensureReserveModalExists;
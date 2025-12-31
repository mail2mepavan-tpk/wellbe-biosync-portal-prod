// Café Kiosk Configuration
// This file manages environment-specific configurations for the café kiosk

const KIOSK_CONFIG = {
    // Environment detection
    isProduction: window.location.hostname === 'bewelllifestylecenters.com',
    isDevelopment: window.location.hostname.includes('localhost') || window.location.hostname.includes('127.0.0.1'),
    
    // Stripe configuration
    stripe: {
        // Default key (Birmingham) for backwards compatibility
        publicKey: 'pk_live_51JFk2OLeFHoi9neBTLR6uDHCFKQhj8izByCvifayl1SJuTkrnpMOvukln7e1ZVP36EPBwAq2FVUxuEJuLbod9JMM00EOkZEkO5',
        
        // Location-specific Stripe accounts
        locationKeys: {
            birmingham: 'pk_live_51JFk2OLeFHoi9neBTLR6uDHCFKQhj8izByCvifayl1SJuTkrnpMOvukln7e1ZVP36EPBwAq2FVUxuEJuLbod9JMM00EOkZEkO5',
            berkley: 'pk_live_51NvOYc2ZhfpoiuSEm6r35d857cQiLKDFt7GfSmjfKdgS3dZR4vcdOOV39X7IvvGqyEXTdRHJv9nxu68KUdoOr1mY00VdTKnLrO',
            uwm: 'pk_live_51SO2X22XpDqczf46rUbpG8ycMS7EGfzS8cjhQqUUHy9NkOPtYvNMIJg6U4CnfhLO5HaP3zCBrQTn5m8JaNPJjIij00PXNXzDy0'
        },
        
        // For terminal hardware (requires test keys in simulator)
        terminal: {
            // Use test keys for terminal simulator, live keys for actual hardware
            publicKey: window.location.search.includes('terminal_test=true') 
                ? 'pk_test_51JFk2OLeFHoi9neBmAE0lUJoEaKgMdrDDcfIZdVq1cKJDGeSLpe7MRpW0cKGFk8wcIsG7Vr6eh1zArjBUfqJJqtH00ItrBqALy'  // Main shop test key
                : 'pk_live_51JFk2OLeFHoi9neBTLR6uDHCFKQhj8izByCvifayl1SJuTkrnpMOvukln7e1ZVP36EPBwAq2FVUxuEJuLbod9JMM00EOkZEkO5' // Main shop live key
        }
    },
    
    // Terminal configuration
    terminal: {
        // Set to true to use terminal simulator with test keys
        useSimulator: window.location.search.includes('terminal_test=true'),
        
        // Terminal location mapping - proper location IDs
        locationIds: {
            Birmingham: 'tml_Ec1ew5JmBCOox5',  // Be Well LifeStyle Centers - 750 South Old Woodward Ave
            Berkley: 'tml_Ec1ew5JmBCOox5',     // Using Birmingham location (update when Berkley gets own location)
            UWM: 'tml_GQyQdQAFhMZZ0y'          // UWM-Cafe - 700 S Blvd E, Pontiac
        }
    },
    
    // Payment methods available
    paymentMethods: {
        terminal: true,      // Hardware terminal
        manual: true,        // Manual card entry
        cash: false,         // Cash payments (future)
        applePay: true,      // Apple Pay via payment element
        googlePay: true      // Google Pay via payment element
    },
    
    // Kiosk settings
    settings: {
        autoRedirectDelay: 10000,  // 10 seconds after order success
        sessionTimeout: 120000,     // 2 minutes of inactivity
        showPrices: true,
        allowSpecialInstructions: true,
        requireCustomerName: false
    }
};

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = KIOSK_CONFIG;
}
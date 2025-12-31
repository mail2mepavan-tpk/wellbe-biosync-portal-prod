/**
 * Minimal Stripe Configuration
 * Uses a single environment variable to store all location configurations
 * This prevents exceeding AWS Lambda's 4KB limit
 */

// Parse the JSON configuration from a single environment variable
function getStripeConfig() {
    // For now, use hardcoded fallback until we can update the env var
    const defaultConfig = {
        default: process.env.STRIPE_SECRET_KEY,
        locations: {
            birmingham: process.env.STRIPE_SECRET_KEY_CAFE || process.env.STRIPE_SECRET_KEY,
            berkley: process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY,
            uwm: process.env.STRIPE_SECRET_KEY_UWM || process.env.STRIPE_SECRET_KEY
        }
    };
    
    return defaultConfig;
}

// Get Stripe instance for a specific location
function getStripeForLocation(location) {
    const config = getStripeConfig();
    const locationLower = location ? location.toLowerCase() : 'birmingham';
    
    // Get the appropriate secret key
    const secretKey = config.locations[locationLower] || config.default;
    
    if (!secretKey) {
        throw new Error('No Stripe secret key configured');
    }
    
    console.log(`Using Stripe account for ${locationLower} location`);
    
    // Return configured Stripe instance
    return require('stripe')(secretKey);
}

// Export the same interface as before
module.exports = {
    getStripeForLocation,
    // Keep the other functions for compatibility
    getPublicKeyForLocation: require('./stripe-location-config').getPublicKeyForLocation,
    getTerminalLocationId: require('./stripe-location-config').getTerminalLocationId,
    parseLocation: require('./stripe-location-config').parseLocation
};
/**
 * Location-based Stripe Account Configuration
 * Maps each café location to its specific Stripe account
 */

// Get Stripe instance for a specific location
function getStripeForLocation(location) {
    const locationLower = location ? location.toLowerCase() : 'birmingham';
    
    // Map locations to their respective Stripe secret keys
    // TEMPORARY: Simplified due to AWS Lambda 4KB limit
    const stripeSecretKeys = {
        birmingham: process.env.STRIPE_SECRET_KEY,     // Birmingham uses main account
        berkley: process.env.STRIPE_SECRET_KEY_CAFE || process.env.STRIPE_SECRET_KEY,  // Berkley uses CAFE account
        uwm: process.env.STRIPE_SECRET_KEY       // UWM uses main account temporarily
    };
    
    // Get the appropriate secret key
    const secretKey = stripeSecretKeys[locationLower] || stripeSecretKeys.birmingham;
    
    if (!secretKey) {
        throw new Error('No Stripe secret key configured');
    }
    
    console.log(`Using Stripe account for ${locationLower} location`);
    
    // Return configured Stripe instance
    return require('stripe')(secretKey);
}

// Get public key for a specific location (for frontend reference)
function getPublicKeyForLocation(location) {
    const locationLower = location ? location.toLowerCase() : 'birmingham';
    
    // Map locations to their respective public keys
    const publicKeys = {
        birmingham: 'pk_live_51JFk2OLeFHoi9neBTLR6uDHCFKQhj8izByCvifayl1SJuTkrnpMOvukln7e1ZVP36EPBwAq2FVUxuEJuLbod9JMM00EOkZEkO5',
        berkley: 'pk_live_51NvOYc2ZhfpoiuSEm6r35d857cQiLKDFt7GfSmjfKdgS3dZR4vcdOOV39X7IvvGqyEXTdRHJv9nxu68KUdoOr1mY00VdTKnLrO',
        uwm: 'pk_live_51SO2X22XpDqczf46rUbpG8ycMS7EGfzS8cjhQqUUHy9NkOPtYvNMIJg6U4CnfhLO5HaP3zCBrQTn5m8JaNPJjIij00PXNXzDy0'
    };
    
    return publicKeys[locationLower] || publicKeys.birmingham;
}

// Get terminal location IDs
function getTerminalLocationId(location) {
    const locationLower = location ? location.toLowerCase() : 'birmingham';
    
    const terminalLocations = {
        birmingham: 'tml_Ec1ew5JmBCOox5',
        berkley: 'tml_Ec1ew5JmBCOox5',
        uwm: 'tml_GQyQdQAFhMZZ0y'  // UWM-Cafe location
    };
    
    return terminalLocations[locationLower] || terminalLocations.birmingham;
}

// Parse location from various sources
function parseLocation(body, headers) {
    // Try to get location from body
    if (body && body.location) {
        return body.location;
    }
    
    // Try to get from headers (custom header)
    if (headers && headers['x-cafe-location']) {
        return headers['x-cafe-location'];
    }
    
    // Try to get from metadata
    if (body && body.metadata && body.metadata.location) {
        return body.metadata.location;
    }
    
    // Default to Birmingham
    return 'birmingham';
}

module.exports = {
    getStripeForLocation,
    getPublicKeyForLocation,
    getTerminalLocationId,
    parseLocation
};
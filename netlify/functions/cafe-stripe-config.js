// Utility to get the correct Stripe configuration for café operations
const getCafeStripeConfig = () => {
    // Use café-specific secret key if available, otherwise fall back to main
    const secretKey = process.env.STRIPE_SECRET_KEY_CAFE || process.env.STRIPE_SECRET_KEY;
    
    if (!secretKey) {
        throw new Error('No Stripe secret key configured for café operations');
    }
    
    return {
        secretKey,
        // You might need a separate webhook secret for the café account
        webhookSecret: process.env.STRIPE_WEBHOOK_SECRET_CAFE || process.env.STRIPE_WEBHOOK_SECRET
    };
};

module.exports = { getCafeStripeConfig };
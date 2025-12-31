/**
 * Centralized environment configuration
 * Consolidates duplicate environment variables to stay under AWS Lambda 4KB limit
 */

module.exports = {
    // Supabase - use single set of keys
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    
    // Remove SUPABASE_SERVICE_KEY as it's duplicate of SUPABASE_SERVICE_ROLE_KEY
    get SUPABASE_SERVICE_KEY() {
        return this.SUPABASE_SERVICE_ROLE_KEY;
    },
    
    // Email configuration
    EMAIL_USER: process.env.EMAIL_USER,
    EMAIL_PASS: process.env.EMAIL_PASS,
    
    // Stripe configuration - remove duplicates
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    STRIPE_SECRET_KEY_CAFE: process.env.STRIPE_SECRET_KEY_CAFE,
    STRIPE_SECRET_KEY_SHOP: process.env.STRIPE_SECRET_KEY_SHOP || process.env.SHOP_STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY,
    STRIPE_SECRET_KEY_UWM: process.env.STRIPE_SECRET_KEY_UWM || process.env.STRIPE_SECRET_KEY,
    
    // Remove SHOP_STRIPE_SECRET_KEY as duplicate
    get SHOP_STRIPE_SECRET_KEY() {
        return this.STRIPE_SECRET_KEY_SHOP;
    }
};
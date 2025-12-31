/**
 * Secure Configuration Module for Be Well Reserve System
 * Centralizes all configuration and removes hardcoded credentials
 * 
 * IMPORTANT: This module should ONLY be used in secure contexts
 * Never expose service keys in client-side code
 */

class SecureConfig {
    constructor() {
        // Environment detection
        this.isProduction = window.location.hostname === 'bewelllifestylecenters.com';
        this.isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        
        // API endpoints
        this.apiEndpoints = {
            reserve: {
                balance: '/.netlify/functions/reserve-balance',
                spend: '/.netlify/functions/reserve-spend',
                adjust: '/.netlify/functions/reserve-adjust',
                history: '/.netlify/functions/reserve-history'
            }
        };
        
        // Security settings
        this.security = {
            maxTransactionAmount: 500000, // $5000 in cents
            rateLimit: {
                windowMs: 60000, // 1 minute
                maxRequests: 20 // 20 requests per minute
            },
            sessionTimeout: 8 * 60 * 60 * 1000 // 8 hours
        };
        
        // Wallet configuration
        this.wallet = {
            prefixes: {
                reserve: '6034', // Standard Reserve prefix
                gift: '6035'     // Gift card prefix
            },
            numberLength: 16
        };
    }
    
    /**
     * Get Supabase configuration
     * NEVER expose service role key in client code
     */
    getSupabaseConfig() {
        return {
            url: 'https://atkfcwdmmwayzyixlpum.supabase.co',
            anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
        };
    }
    
    /**
     * Get current user from auth system
     */
    getCurrentUser() {
        if (window.authSystem && window.authSystem.currentUser) {
            return window.authSystem.currentUser;
        }
        return null;
    }
    
    /**
     * Check if user has required permission
     */
    hasPermission(action, resource = 'reserve') {
        const user = this.getCurrentUser();
        if (!user) return false;
        
        // Management has all permissions
        if (user.role === 'management') return true;
        
        // Check specific permissions
        const permissions = {
            admin: {
                reserve: ['view', 'add', 'deduct', 'adjust'],
                reports: ['view', 'export'],
                settings: ['view']
            },
            staff: {
                reserve: ['view', 'add'],
                reports: ['view']
            }
        };
        
        const rolePermissions = permissions[user.role];
        if (!rolePermissions || !rolePermissions[resource]) return false;
        
        return rolePermissions[resource].includes(action);
    }
    
    /**
     * Validate transaction amount
     */
    validateAmount(amountCents) {
        if (!amountCents || typeof amountCents !== 'number') {
            return { valid: false, error: 'Invalid amount format' };
        }
        
        if (amountCents <= 0) {
            return { valid: false, error: 'Amount must be greater than 0' };
        }
        
        if (amountCents > this.security.maxTransactionAmount) {
            return { 
                valid: false, 
                error: `Amount exceeds maximum of $${this.security.maxTransactionAmount / 100}` 
            };
        }
        
        return { valid: true };
    }
    
    /**
     * Generate idempotency key
     */
    generateIdempotencyKey(data) {
        const str = JSON.stringify({
            ...data,
            timestamp: Math.floor(Date.now() / 1000) // Round to seconds
        });
        return btoa(str).replace(/[^a-zA-Z0-9]/g, '').substring(0, 32);
    }
    
    /**
     * Get API headers with authentication
     */
    getApiHeaders() {
        const user = this.getCurrentUser();
        return {
            'Content-Type': 'application/json',
            'X-Staff-Id': user?.id || 'unknown',
            'X-Staff-Role': user?.role || 'unknown',
            'X-Request-Time': new Date().toISOString()
        };
    }
}

// Export as singleton
window.SecureConfig = new SecureConfig();

// Also export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SecureConfig;
}
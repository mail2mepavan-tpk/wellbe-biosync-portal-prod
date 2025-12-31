/**
 * Environment Configuration for Be Well Website
 * Handles environment detection and configuration for staging/production
 * 
 * @version 1.0.0
 * @date 2025-11-07
 */

window.ENV_CONFIG = {
    // Environment detection based on hostname
    getEnvironment: function() {
        const hostname = window.location.hostname;
        
        // Staging environments
        if (hostname.includes('staging') || 
            hostname.includes('test') ||
            hostname.includes('bewell-staging')) {
            return 'staging';
        }
        
        // Local development
        if (hostname === 'localhost' || 
            hostname === '127.0.0.1' ||
            hostname.startsWith('192.168.')) {
            return 'development';
        }
        
        // Production (default)
        return 'production';
    },
    
    // Get current environment display name
    getEnvironmentName: function() {
        const env = this.getEnvironment();
        return env.charAt(0).toUpperCase() + env.slice(1);
    },
    
    // Check if in test/staging mode
    isTestMode: function() {
        return this.getEnvironment() !== 'production';
    },
    
    // Stripe Configuration
    stripe: {
        getPublicKey: function() {
            const env = ENV_CONFIG.getEnvironment();
            
            // Test keys for staging/development
            if (env === 'staging' || env === 'development') {
                // TODO: Replace with your actual Stripe test key
                return 'pk_test_YOUR_STRIPE_TEST_KEY_HERE';
            }
            
            // Production key
            return window.CAFE_STRIPE_PUBLIC_KEY || 
                   'pk_live_51NvOYc2ZhfpoiuSEel120wxNIa3LRcZKlrqK2O3cYti4EDukruYJNvV1b04Ik7dl5AaXWXidsaRy8LE5cS4xqr6U00VLwTUJO3';
        },
        
        // Check if using test mode
        isTestMode: function() {
            const key = this.getPublicKey();
            return key.startsWith('pk_test_');
        }
    },
    
    // API Configuration
    api: {
        // Get base URL for API calls
        getBaseUrl: function() {
            const env = ENV_CONFIG.getEnvironment();
            
            if (env === 'staging') {
                // Staging Netlify site URL
                return 'https://bewell-staging.netlify.app';
            }
            
            if (env === 'development') {
                // Local Netlify dev server
                return 'http://localhost:8888';
            }
            
            // Production
            return '';
        },
        
        // Get full endpoint URL
        getEndpoint: function(functionName) {
            const baseUrl = this.getBaseUrl();
            return `${baseUrl}/.netlify/functions/${functionName}`;
        }
    },
    
    // Database Configuration
    database: {
        // Get table name with optional staging prefix
        getTableName: function(tableName) {
            const env = ENV_CONFIG.getEnvironment();
            
            // Add prefix for staging if using shared database
            if (env === 'staging' && window.USE_STAGING_TABLE_PREFIX) {
                return `staging_${tableName}`;
            }
            
            return tableName;
        },
        
        // Check if using staging database
        isStaging: function() {
            return ENV_CONFIG.getEnvironment() === 'staging';
        }
    },
    
    // Feature Flags
    features: {
        // Enable/disable features based on environment
        isEnabled: function(feature) {
            const env = ENV_CONFIG.getEnvironment();
            const testFeatures = [
                'enhanced_checkin',
                'realtime_sync',
                'debug_mode',
                'test_payments'
            ];
            
            // Enable test features only in non-production
            if (testFeatures.includes(feature)) {
                return env !== 'production';
            }
            
            // Default: enable all features
            return true;
        }
    },
    
    // UI Indicators
    ui: {
        // Show environment indicator banner
        showEnvironmentBanner: function() {
            const env = ENV_CONFIG.getEnvironment();
            
            if (env !== 'production') {
                const banner = document.createElement('div');
                banner.id = 'environment-banner';
                banner.style.cssText = `
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    background: ${env === 'staging' ? '#ff9800' : '#2196F3'};
                    color: white;
                    padding: 5px;
                    text-align: center;
                    z-index: 99999;
                    font-family: system-ui, -apple-system, sans-serif;
                    font-size: 12px;
                    font-weight: 500;
                `;
                banner.innerHTML = `
                    <span style="margin-right: 10px;">⚠️ ${ENV_CONFIG.getEnvironmentName()} Environment</span>
                    ${env === 'staging' ? '<span>| Using TEST Stripe Keys</span>' : ''}
                `;
                
                document.body.insertBefore(banner, document.body.firstChild);
                
                // Adjust body padding to account for banner
                document.body.style.paddingTop = '30px';
            }
        },
        
        // Log environment info to console
        logEnvironmentInfo: function() {
            const env = ENV_CONFIG.getEnvironment();
            const styles = {
                production: 'color: green; font-weight: bold;',
                staging: 'color: orange; font-weight: bold;',
                development: 'color: blue; font-weight: bold;'
            };
            
            console.log(`%c🚀 Be Well Environment: ${ENV_CONFIG.getEnvironmentName()}`, styles[env]);
            console.log(`%c💳 Stripe Mode: ${ENV_CONFIG.stripe.isTestMode() ? 'TEST' : 'LIVE'}`, 
                       ENV_CONFIG.stripe.isTestMode() ? 'color: orange;' : 'color: green;');
            console.log(`%c🔗 API Base: ${ENV_CONFIG.api.getBaseUrl() || 'Production'}`, 'color: gray;');
        }
    },
    
    // Initialize environment configuration
    init: function() {
        // Show environment banner in non-production
        if (this.isTestMode()) {
            // Wait for DOM to be ready
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => {
                    this.ui.showEnvironmentBanner();
                });
            } else {
                this.ui.showEnvironmentBanner();
            }
        }
        
        // Always log environment info
        this.ui.logEnvironmentInfo();
        
        // Set global test mode flag
        window.IS_TEST_MODE = this.isTestMode();
        
        // Override Stripe key if needed
        if (window.Stripe && this.stripe.isTestMode()) {
            console.warn('⚠️ Stripe will use TEST keys in this environment');
        }
    }
};

// Auto-initialize when script loads
ENV_CONFIG.init();

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ENV_CONFIG;
}
/**
 * Stripe Test Mode Configuration
 * Allows switching between test and live Stripe environments
 * without needing separate deployments
 */

(function() {
    // Check if we're in test mode via URL parameter or localStorage
    const urlParams = new URLSearchParams(window.location.search);
    const testModeParam = urlParams.get('testMode');
    const isTestMode = testModeParam === 'true' || localStorage.getItem('stripeTestMode') === 'true';
    
    // Persist test mode preference
    if (testModeParam !== null) {
        localStorage.setItem('stripeTestMode', testModeParam);
    }
    
    // Stripe Configuration with location-specific accounts
    const STRIPE_CONFIG = {
        live: {
            // Default key (Birmingham) for backwards compatibility
            publishableKey: 'pk_live_51JFk2OLeFHoi9neBTLR6uDHCFKQhj8izByCvifayl1SJuTkrnpMOvukln7e1ZVP36EPBwAq2FVUxuEJuLbod9JMM00EOkZEkO5',
            
            // Location-specific Stripe publishable keys
            // TEMPORARY: Simplified due to env var limit
            locationKeys: {
                birmingham: 'pk_live_51JFk2OLeFHoi9neBTLR6uDHCFKQhj8izByCvifayl1SJuTkrnpMOvukln7e1ZVP36EPBwAq2FVUxuEJuLbod9JMM00EOkZEkO5', // Main account
                berkley: 'pk_live_51JFk2OLeFHoi9neBTLR6uDHCFKQhj8izByCvifayl1SJuTkrnpMOvukln7e1ZVP36EPBwAq2FVUxuEJuLbod9JMM00EOkZEkO5', // COLLECT account  
                uwm: 'pk_live_51JFk2OLeFHoi9neBTLR6uDHCFKQhj8izByCvifayl1SJuTkrnpMOvukln7e1ZVP36EPBwAq2FVUxuEJuLbod9JMM00EOkZEkO5' // Main account temporarily
            },
            
            terminalConfig: {
                birmingham: {
                    location: 'tml_Ec1ew5JmBCOox5',
                    reader: 'tmr_FT7JBqE5jJCb5U' // S700 reader
                },
                berkley: {
                    location: 'tml_NYuqIejojArJJA',
                    reader: 'tmr_FT7J9dQZl3MUoq' // S700 reader
                },
                uwm: {
                    location: 'tml_GQyQdQAFhMZZ0y', // UWM-Cafe location where reader is registered
                    reader: 'tmr_GTU8A9NV4eMUvN' // New UWM S700 reader
                }
            }
        },
        test: {
            // Default test key (Birmingham) for backwards compatibility
            publishableKey: 'pk_test_51JFk2OLeFHoi9neBmAE0lUJoEaKgMdrDDcfIZdVq1cKJDGeSLpe7MRpW0cKGFk8wcIsG7Vr6eh1zArjBUfqJJqtH00ItrBqALy', // Birmingham test key
            
            // Location-specific test keys (if available)
            locationKeys: {
                birmingham: 'pk_test_51JFk2OLeFHoi9neBmAE0lUJoEaKgMdrDDcfIZdVq1cKJDGeSLpe7MRpW0cKGFk8wcIsG7Vr6eh1zArjBUfqJJqtH00ItrBqALy',
                berkley: 'pk_test_51JFk2OLeFHoi9neBmAE0lUJoEaKgMdrDDcfIZdVq1cKJDGeSLpe7MRpW0cKGFk8wcIsG7Vr6eh1zArjBUfqJJqtH00ItrBqALy', // Using Birmingham test key as fallback
                uwm: 'pk_test_51JFk2OLeFHoi9neBmAE0lUJoEaKgMdrDDcfIZdVq1cKJDGeSLpe7MRpW0cKGFk8wcIsG7Vr6eh1zArjBUfqJJqtH00ItrBqALy' // Using Birmingham test key as fallback
            },
            
            terminalConfig: {
                birmingham: {
                    location: 'tml_test_Birmingham',
                    reader: 'simulated' // Use simulated reader for testing
                },
                berkley: {
                    location: 'tml_test_Berkley',
                    reader: 'simulated' // Use simulated reader for testing
                },
                uwm: {
                    location: 'tml_test_UWM',
                    reader: 'simulated' // Use simulated reader for testing
                }
            }
        }
    };
    
    // Get current configuration
    const currentConfig = isTestMode ? STRIPE_CONFIG.test : STRIPE_CONFIG.live;
    
    // Export configuration globally
    window.STRIPE_TEST_MODE = {
        isTestMode: isTestMode,
        config: currentConfig,
        
        // Helper to get location config
        getLocationConfig: function(locationName) {
            const location = locationName.toLowerCase();
            return currentConfig.terminalConfig[location] || currentConfig.terminalConfig.birmingham;
        },
        
        // Get location-specific Stripe publishable key
        getLocationPublishableKey: function(locationName) {
            const location = locationName ? locationName.toLowerCase() : 'birmingham';
            const locationKeys = currentConfig.locationKeys;
            
            // If locationKeys exists and has the requested location, use it
            if (locationKeys && locationKeys[location]) {
                console.log(`Using ${location} Stripe account`);
                return locationKeys[location];
            }
            
            // Fallback to default key (Birmingham)
            console.log(`Location '${location}' not found, defaulting to Birmingham Stripe account`);
            return currentConfig.publishableKey;
        },
        
        // Get current location from various sources
        detectCurrentLocation: function() {
            // Check URL parameter first
            const urlParams = new URLSearchParams(window.location.search);
            const urlLocation = urlParams.get('location');
            if (urlLocation) {
                return urlLocation.toLowerCase();
            }
            
            // Check localStorage
            const storedLocation = localStorage.getItem('currentLocation');
            if (storedLocation) {
                return storedLocation.toLowerCase();
            }
            
            // Check if currentLocation is defined globally (from POS/Kiosk)
            if (typeof currentLocation !== 'undefined' && currentLocation) {
                return currentLocation.toLowerCase();
            }
            
            // Default to Birmingham
            return 'birmingham';
        },
        
        // Toggle test mode
        toggle: function() {
            const newMode = !isTestMode;
            localStorage.setItem('stripeTestMode', newMode.toString());
            window.location.reload();
        },
        
        // Clear test mode
        disable: function() {
            localStorage.removeItem('stripeTestMode');
            window.location.reload();
        }
    };
    
    // Add visual indicator for test mode
    if (isTestMode) {
        // Create test mode banner
        const banner = document.createElement('div');
        banner.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            background: #ff9800;
            color: white;
            text-align: center;
            padding: 10px;
            font-weight: bold;
            z-index: 9999;
            font-size: 14px;
        `;
        banner.innerHTML = `
            ⚠️ STRIPE TEST MODE ACTIVE ⚠️ 
            <button onclick="STRIPE_TEST_MODE.disable()" style="
                background: white;
                color: #ff9800;
                border: none;
                padding: 4px 12px;
                margin-left: 20px;
                border-radius: 4px;
                cursor: pointer;
                font-size: 12px;
            ">Exit Test Mode</button>
        `;
        
        // Add banner when DOM is ready
        if (document.body) {
            document.body.appendChild(banner);
            // Adjust body padding to account for banner
            document.body.style.paddingTop = '50px';
        } else {
            document.addEventListener('DOMContentLoaded', function() {
                document.body.appendChild(banner);
                document.body.style.paddingTop = '50px';
            });
        }
        
        // Console warning
        console.log('%c⚠️ STRIPE TEST MODE ACTIVE ⚠️', 'background: #ff9800; color: white; font-size: 16px; padding: 10px;');
        console.log('Using test Stripe keys and simulated readers');
        console.log('To exit test mode, run: STRIPE_TEST_MODE.disable()');
    }
    
    // Log configuration
    console.log('Stripe Configuration:', {
        mode: isTestMode ? 'TEST' : 'LIVE',
        defaultKey: currentConfig.publishableKey.substring(0, 20) + '...',
        locations: Object.keys(currentConfig.terminalConfig),
        locationSpecificKeys: currentConfig.locationKeys ? Object.keys(currentConfig.locationKeys) : ['birmingham only']
    });
})();
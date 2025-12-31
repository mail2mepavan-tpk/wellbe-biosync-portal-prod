/**
 * Front Desk No Timeout Fix
 * Prevents ALL automatic logouts for front desk staff
 * Version 3.0.0 - October 14, 2025
 */

(function() {
    console.log('🚫 Front Desk No Timeout Fix v3.0.0 Loading...');
    
    // Override ALL timeout and session validation functions
    const NoTimeoutFix = {
        init() {
            console.log('Disabling ALL automatic logouts...');
            
            // Method 1: Override auth system methods
            this.overrideAuthMethods();
            
            // Method 2: Intercept and cancel all timers
            this.interceptTimers();
            
            // Method 3: Keep session fresh
            this.keepSessionFresh();
            
            // Method 4: Override validation functions
            this.overrideValidation();
            
            console.log('✅ No Timeout Fix initialized - automatic logouts disabled');
        },
        
        overrideAuthMethods() {
            // Wait for auth system to load
            const override = () => {
                // Override destroySession to prevent logout
                if (window.authSystem) {
                    const originalDestroy = window.authSystem.destroySession;
                    window.authSystem.destroySession = function() {
                        console.log('🛡️ Blocked automatic logout attempt');
                        // Don't actually destroy the session
                        return;
                    };
                    
                    // Override handleInactivity
                    window.authSystem.handleInactivity = function() {
                        console.log('🛡️ Blocked inactivity logout');
                        // Reset the timer instead of logging out
                        this.resetInactivityTimer();
                    };
                    
                    // Override validateCurrentSession to always return true
                    window.authSystem.validateCurrentSession = async function() {
                        console.log('✓ Session validation bypassed');
                        return true;
                    };
                    
                    // Set extremely long timeouts
                    window.authSystem.sessionTimeout = 365 * 24 * 60 * 60 * 1000; // 1 year
                    window.authSystem.inactivityTimeout = 365 * 24 * 60 * 60 * 1000; // 1 year
                }
                
                // Override AuthSystem prototype
                if (window.AuthSystem && window.AuthSystem.prototype) {
                    window.AuthSystem.prototype.destroySession = function() {
                        console.log('🛡️ Blocked prototype logout attempt');
                    };
                    
                    window.AuthSystem.prototype.handleInactivity = function() {
                        console.log('🛡️ Blocked prototype inactivity logout');
                        this.resetInactivityTimer();
                    };
                    
                    window.AuthSystem.prototype.validateCurrentSession = async function() {
                        return true;
                    };
                    
                    window.AuthSystem.prototype.setupSessionValidation = function() {
                        console.log('🛡️ Disabled session validation timer');
                        // Don't set up the validation timer
                    };
                }
            };
            
            // Try immediately and after delays
            override();
            setTimeout(override, 1000);
            setTimeout(override, 3000);
            setTimeout(override, 5000);
        },
        
        interceptTimers() {
            // Store original timer functions
            const originalSetTimeout = window.setTimeout;
            const originalSetInterval = window.setInterval;
            
            // List of functions that might log out users
            const dangerousFunctions = [
                'destroySession',
                'handleInactivity',
                'validateCurrentSession',
                'checkSession',
                'logout',
                'signOut',
                'expire',
                'timeout'
            ];
            
            // Override setTimeout to intercept logout timers
            window.setTimeout = function(callback, delay, ...args) {
                // Check if this might be a logout timer
                const callbackStr = callback.toString();
                const isDangerous = dangerousFunctions.some(fn => callbackStr.includes(fn));
                
                if (isDangerous || (delay && delay <= 5 * 60 * 1000)) { // 5 minutes or less
                    console.log('🛡️ Blocked potential logout timer with delay:', delay);
                    return -1; // Return fake timer ID
                }
                
                return originalSetTimeout.call(this, callback, delay, ...args);
            };
            
            // Override setInterval for session validation
            window.setInterval = function(callback, delay, ...args) {
                const callbackStr = callback.toString();
                const isDangerous = dangerousFunctions.some(fn => callbackStr.includes(fn));
                
                if (isDangerous || (delay && delay <= 5 * 60 * 1000)) { // 5 minutes or less
                    console.log('🛡️ Blocked potential validation interval with delay:', delay);
                    return -1; // Return fake timer ID
                }
                
                return originalSetInterval.call(this, callback, delay, ...args);
            };
        },
        
        keepSessionFresh() {
            // Update session data every minute to keep it fresh
            setInterval(() => {
                const sessionKey = 'bewell_staff_session';
                const session = localStorage.getItem(sessionKey);
                
                if (session) {
                    try {
                        // Update last activity
                        localStorage.setItem('lastActivity', new Date().toISOString());
                        
                        // If session is JSON, update its timestamp
                        const sessionData = JSON.parse(session);
                        sessionData.lastActivity = new Date().toISOString();
                        sessionData.expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).getTime(); // 1 year
                        localStorage.setItem(sessionKey, JSON.stringify(sessionData));
                    } catch (e) {
                        // If not JSON, just update activity
                        localStorage.setItem('lastActivity', new Date().toISOString());
                    }
                }
                
                console.log('🔄 Session refreshed at', new Date().toLocaleTimeString());
            }, 60 * 1000); // Every minute
        },
        
        overrideValidation() {
            // Override any validation functions on window
            const validationFunctions = [
                'validateSession',
                'checkAuth',
                'isSessionValid',
                'isAuthenticated',
                'checkSession'
            ];
            
            validationFunctions.forEach(fnName => {
                if (window[fnName]) {
                    window[fnName] = function() {
                        return true; // Always valid
                    };
                }
            });
            
            // Also check common auth objects
            const authObjects = ['auth', 'Auth', 'authentication', 'session'];
            authObjects.forEach(obj => {
                if (window[obj]) {
                    validationFunctions.forEach(fnName => {
                        if (window[obj][fnName]) {
                            window[obj][fnName] = function() {
                                return true;
                            };
                        }
                    });
                }
            });
        }
    };
    
    // Initialize immediately
    NoTimeoutFix.init();
    
    // Also initialize after DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => NoTimeoutFix.init());
    }
    
    // And after a delay to catch late-loading scripts
    setTimeout(() => NoTimeoutFix.init(), 3000);
    
    // Re-run periodically to catch any new scripts
    setInterval(() => NoTimeoutFix.init(), 30000); // Every 30 seconds
    
    console.log('🚫 No automatic logouts will occur on this page');
})();
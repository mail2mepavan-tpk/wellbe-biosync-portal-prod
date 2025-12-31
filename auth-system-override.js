/**
 * Auth System Override for Front Desk
 * Prevents logout on window blur/focus changes
 * Version 1.0.0
 */

(function() {
    console.log('🔐 Auth System Override Loading...');
    
    // Override visibility change behavior
    const overrideVisibilityHandlers = () => {
        // Note: getEventListeners is only available in Chrome DevTools, not in regular JavaScript
        // Instead, we'll just add our own handler that takes precedence
        console.log('🔧 Setting up visibility change override');
        
        // Add our own that doesn't logout
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                console.log('📱 Tab hidden - maintaining session');
                // Save current timestamp to prevent timeout
                localStorage.setItem('lastActivity', new Date().toISOString());
            } else {
                console.log('👀 Tab visible - session active');
                // Update activity timestamp
                localStorage.setItem('lastActivity', new Date().toISOString());
            }
        });
    };
    
    // Override window blur/focus handlers
    const overrideWindowHandlers = () => {
        // Store original handlers
        const originalBlur = window.onblur;
        const originalFocus = window.onfocus;
        
        // Override with session-preserving versions
        window.onblur = function() {
            console.log('🔄 Window blur - preserving session');
            localStorage.setItem('windowBlurTime', new Date().toISOString());
            // Don't call logout or session clear
        };
        
        window.onfocus = function() {
            console.log('✨ Window focus - restoring session');
            const blurTime = localStorage.getItem('windowBlurTime');
            if (blurTime) {
                const blurDuration = (new Date() - new Date(blurTime)) / 1000;
                console.log(`⏱️ Was blurred for ${blurDuration} seconds`);
            }
            
            // Ensure session is still valid
            const session = localStorage.getItem('bewell_staff_session');
            const user = localStorage.getItem('currentUser');
            
            if (!session || !user) {
                // Try to restore from backup
                const backup = sessionStorage.getItem('session_backup');
                if (backup) {
                    const data = JSON.parse(backup);
                    localStorage.setItem('bewell_staff_session', data.session);
                    localStorage.setItem('currentUser', data.user);
                    console.log('🔄 Session restored from backup');
                }
            }
            
            // Update activity
            localStorage.setItem('lastActivity', new Date().toISOString());
        };
    };
    
    // Override the auth system's logout method
    const overrideLogout = () => {
        if (window.authSystem && window.authSystem.logout) {
            const originalLogout = window.authSystem.logout;
            window.authSystem.logout = function(reason) {
                // Only allow manual logouts
                if (reason === 'manual' || reason === 'expired') {
                    console.log('🚪 Allowing logout:', reason);
                    return originalLogout.call(this, reason);
                } else {
                    console.log('🛡️ Preventing automatic logout:', reason);
                    // Update activity instead
                    localStorage.setItem('lastActivity', new Date().toISOString());
                    return false;
                }
            };
        }
    };
    
    // Main initialization
    const init = () => {
        // Only apply to front desk pages
        if (!window.location.pathname.includes('front-desk')) {
            return;
        }
        
        console.log('🚀 Applying auth system overrides for front desk...');
        
        // Apply overrides
        overrideVisibilityHandlers();
        overrideWindowHandlers();
        
        // Wait for auth system and override it
        const checkInterval = setInterval(() => {
            if (window.authSystem) {
                overrideLogout();
                
                // Extend timeouts
                window.authSystem.sessionTimeout = 24 * 60 * 60 * 1000; // 24 hours
                window.authSystem.inactivityTimeout = 12 * 60 * 60 * 1000; // 12 hours
                
                // Disable automatic logout triggers
                if (window.authSystem.resetInactivityTimer) {
                    window.authSystem.resetInactivityTimer = function() {
                        // Just update timestamp, don't logout
                        localStorage.setItem('lastActivity', new Date().toISOString());
                    };
                }
                
                clearInterval(checkInterval);
                console.log('✅ Auth system overrides complete');
            }
        }, 100);
        
        // Periodic session refresh
        setInterval(() => {
            localStorage.setItem('lastActivity', new Date().toISOString());
            console.log('💓 Session heartbeat');
        }, 5 * 60 * 1000); // Every 5 minutes
    };
    
    // Start initialization
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    
    // Export for debugging
    window.AuthSystemOverride = {
        checkSession: () => {
            const session = localStorage.getItem('bewell_staff_session');
            const user = localStorage.getItem('currentUser');
            const lastActivity = localStorage.getItem('lastActivity');
            console.log('Session status:', {
                hasSession: !!session,
                hasUser: !!user,
                lastActivity: lastActivity,
                timeSinceActivity: lastActivity ? 
                    Math.floor((new Date() - new Date(lastActivity)) / 1000) + ' seconds' : 
                    'unknown'
            });
        }
    };
})();
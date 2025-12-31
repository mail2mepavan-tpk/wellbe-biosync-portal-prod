/**
 * Front Desk Extended Session Manager
 * Prevents automatic logout and extends session timeouts
 * Version 2.0.0 - October 14, 2025
 */

(function() {
    console.log('🔐 Front Desk Extended Session Manager v2.0.0 Loading...');
    
    const ExtendedSession = {
        // Session keys
        sessionKey: 'bewell_staff_session',
        userKey: 'currentUser',
        lastActivityKey: 'lastActivity',
        
        // Extended timeouts for front desk staff
        SESSION_TIMEOUT: 24 * 60 * 60 * 1000,     // 24 hours (was 8 hours)
        INACTIVITY_TIMEOUT: 8 * 60 * 60 * 1000,  // 8 hours (was 2 hours)
        WARNING_BEFORE: 10 * 60 * 1000,          // Show warning 10 minutes before timeout
        
        init() {
            console.log('Initializing extended session manager...');
            
            // Override auth system timeouts immediately
            this.overrideTimeouts();
            
            // Keep session alive
            this.startSessionKeeper();
            
            // Update activity timestamp
            this.updateActivity();
            
            // Setup activity listeners
            this.setupActivityListeners();
            
            // Setup warning system
            this.setupTimeoutWarning();
            
            console.log('✅ Extended Session Manager initialized with:');
            console.log('- Session timeout: 24 hours');
            console.log('- Inactivity timeout: 8 hours');
            console.log('- Warning: 10 minutes before timeout');
        },
        
        overrideTimeouts() {
            // Override global auth system if it exists
            if (window.authSystem) {
                window.authSystem.sessionTimeout = this.SESSION_TIMEOUT;
                window.authSystem.inactivityTimeout = this.INACTIVITY_TIMEOUT;
                console.log('✅ Overrode authSystem timeouts');
            }
            
            // Override AuthSystem class prototype
            if (window.AuthSystem && window.AuthSystem.prototype) {
                window.AuthSystem.prototype.sessionTimeout = this.SESSION_TIMEOUT;
                window.AuthSystem.prototype.inactivityTimeout = this.INACTIVITY_TIMEOUT;
                console.log('✅ Overrode AuthSystem prototype timeouts');
            }
            
            // Override any instances
            setTimeout(() => {
                if (window.authSystem) {
                    window.authSystem.sessionTimeout = this.SESSION_TIMEOUT;
                    window.authSystem.inactivityTimeout = this.INACTIVITY_TIMEOUT;
                    
                    // Reset any existing timers
                    if (window.authSystem.inactivityTimer) {
                        clearTimeout(window.authSystem.inactivityTimer);
                        window.authSystem.setupInactivityMonitoring();
                    }
                }
            }, 1000);
        },
        
        updateActivity() {
            const now = new Date().toISOString();
            localStorage.setItem(this.lastActivityKey, now);
            
            // Also update session timestamp
            const session = localStorage.getItem(this.sessionKey);
            if (session) {
                try {
                    const sessionData = JSON.parse(session);
                    sessionData.lastActivity = now;
                    localStorage.setItem(this.sessionKey, JSON.stringify(sessionData));
                } catch (e) {
                    // If not JSON, just update the activity key
                }
            }
        },
        
        setupActivityListeners() {
            // Listen for any user activity
            const events = ['click', 'keypress', 'mousemove', 'touchstart', 'scroll'];
            let lastUpdate = Date.now();
            
            events.forEach(event => {
                document.addEventListener(event, () => {
                    const now = Date.now();
                    // Update activity every minute at most to avoid excessive writes
                    if (now - lastUpdate > 60000) {
                        this.updateActivity();
                        lastUpdate = now;
                        this.resetTimeoutWarning();
                    }
                }, { passive: true });
            });
        },
        
        startSessionKeeper() {
            // Update activity every 5 minutes to keep session alive
            setInterval(() => {
                this.updateActivity();
                console.log('🔄 Session kept alive at', new Date().toLocaleTimeString());
                
                // Re-override timeouts in case they were reset
                this.overrideTimeouts();
            }, 5 * 60 * 1000);
        },
        
        setupTimeoutWarning() {
            this.warningShown = false;
            this.checkTimeout();
            
            // Check every minute
            setInterval(() => {
                this.checkTimeout();
            }, 60 * 1000);
        },
        
        checkTimeout() {
            const lastActivity = localStorage.getItem(this.lastActivityKey);
            if (!lastActivity) return;
            
            const lastActivityTime = new Date(lastActivity).getTime();
            const now = Date.now();
            const timeSinceActivity = now - lastActivityTime;
            const timeUntilTimeout = this.INACTIVITY_TIMEOUT - timeSinceActivity;
            
            // Show warning 10 minutes before timeout
            if (timeUntilTimeout <= this.WARNING_BEFORE && timeUntilTimeout > 0 && !this.warningShown) {
                this.showTimeoutWarning(Math.floor(timeUntilTimeout / 60000));
                this.warningShown = true;
            } else if (timeUntilTimeout > this.WARNING_BEFORE) {
                this.warningShown = false;
            }
        },
        
        showTimeoutWarning(minutesLeft) {
            // Remove any existing warning
            const existingWarning = document.getElementById('timeout-warning');
            if (existingWarning) {
                existingWarning.remove();
            }
            
            // Create warning banner
            const warning = document.createElement('div');
            warning.id = 'timeout-warning';
            warning.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background: #f0ad4e;
                color: white;
                padding: 20px;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.2);
                z-index: 999999;
                font-size: 16px;
                font-weight: 600;
                max-width: 400px;
                animation: slideIn 0.3s ease-out;
            `;
            
            warning.innerHTML = `
                <div style="margin-bottom: 10px;">
                    ⚠️ Your session will expire in ${minutesLeft} minutes due to inactivity.
                </div>
                <button onclick="ExtendedSession.extendSession()" style="
                    background: white;
                    color: #f0ad4e;
                    border: none;
                    padding: 8px 20px;
                    border-radius: 4px;
                    font-weight: 600;
                    cursor: pointer;
                    margin-right: 10px;
                ">Keep Working</button>
                <button onclick="ExtendedSession.dismissWarning()" style="
                    background: transparent;
                    color: white;
                    border: 1px solid white;
                    padding: 8px 20px;
                    border-radius: 4px;
                    cursor: pointer;
                ">Dismiss</button>
            `;
            
            document.body.appendChild(warning);
            
            // Add animation
            const style = document.createElement('style');
            style.textContent = `
                @keyframes slideIn {
                    from { transform: translateX(100%); }
                    to { transform: translateX(0); }
                }
            `;
            document.head.appendChild(style);
        },
        
        extendSession() {
            this.updateActivity();
            this.dismissWarning();
            
            // Show confirmation
            const toast = document.createElement('div');
            toast.style.cssText = `
                position: fixed;
                bottom: 20px;
                right: 20px;
                background: #5cb85c;
                color: white;
                padding: 15px 25px;
                border-radius: 6px;
                font-weight: 600;
                z-index: 999999;
                animation: fadeIn 0.3s ease-out;
            `;
            toast.textContent = '✓ Session extended for another 8 hours';
            document.body.appendChild(toast);
            
            setTimeout(() => toast.remove(), 3000);
        },
        
        dismissWarning() {
            const warning = document.getElementById('timeout-warning');
            if (warning) {
                warning.remove();
            }
            this.warningShown = false;
        },
        
        resetTimeoutWarning() {
            this.warningShown = false;
            this.dismissWarning();
        }
    };
    
    // Make it globally accessible for button clicks
    window.ExtendedSession = ExtendedSession;
    
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => ExtendedSession.init());
    } else {
        ExtendedSession.init();
    }
    
    // Also initialize after a short delay to ensure auth system is loaded
    setTimeout(() => ExtendedSession.init(), 2000);
})();
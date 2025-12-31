/**
 * Front Desk Persistent Session Manager
 * Prevents automatic logout when switching applications
 * Version 1.0.0
 */

(function() {
    console.log('🔒 Front Desk Persistent Session Manager Loading...');
    
    const PersistentSession = {
        sessionKey: 'bewell_staff_session',
        userKey: 'currentUser',
        lastActivityKey: 'lastActivity',
        sessionBackupKey: 'session_backup',
        
        // Extended timeouts for front desk
        SESSION_TIMEOUT: 24 * 60 * 60 * 1000, // 24 hours
        INACTIVITY_TIMEOUT: 12 * 60 * 60 * 1000, // 12 hours
        
        init() {
            // Backup session data immediately on load
            this.backupSession();
            
            // Override auth system settings
            this.overrideAuthSystem();
            
            // Set up event handlers
            this.setupEventHandlers();
            
            // Start session keeper
            this.startSessionKeeper();
            
            console.log('✅ Persistent Session Manager initialized');
        },
        
        backupSession() {
            // Get current session data
            const session = localStorage.getItem(this.sessionKey);
            const user = localStorage.getItem(this.userKey);
            const lastActivity = localStorage.getItem(this.lastActivityKey);
            
            if (session && user) {
                const backup = {
                    session: session,
                    user: user,
                    lastActivity: lastActivity || new Date().toISOString(),
                    timestamp: new Date().toISOString()
                };
                
                // Store in multiple places
                sessionStorage.setItem(this.sessionBackupKey, JSON.stringify(backup));
                
                // Also store in a hidden field if available
                const hiddenField = document.getElementById('sessionBackup') || this.createHiddenField();
                if (hiddenField) {
                    hiddenField.value = JSON.stringify(backup);
                }
                
                console.log('💾 Session backed up');
            }
        },
        
        restoreSession() {
            try {
                // Try sessionStorage first
                const backup = sessionStorage.getItem(this.sessionBackupKey);
                if (backup) {
                    const data = JSON.parse(backup);
                    
                    // Check if backup is recent (within 24 hours)
                    const age = (new Date() - new Date(data.timestamp)) / (1000 * 60 * 60);
                    if (age < 24) {
                        localStorage.setItem(this.sessionKey, data.session);
                        localStorage.setItem(this.userKey, data.user);
                        localStorage.setItem(this.lastActivityKey, new Date().toISOString());
                        
                        console.log('🔄 Session restored from backup');
                        return true;
                    }
                }
                
                // Try hidden field
                const hiddenField = document.getElementById('sessionBackup');
                if (hiddenField && hiddenField.value) {
                    const data = JSON.parse(hiddenField.value);
                    const age = (new Date() - new Date(data.timestamp)) / (1000 * 60 * 60);
                    if (age < 24) {
                        localStorage.setItem(this.sessionKey, data.session);
                        localStorage.setItem(this.userKey, data.user);
                        localStorage.setItem(this.lastActivityKey, new Date().toISOString());
                        
                        console.log('🔄 Session restored from hidden field');
                        return true;
                    }
                }
            } catch (error) {
                console.error('Error restoring session:', error);
            }
            
            return false;
        },
        
        createHiddenField() {
            const field = document.createElement('input');
            field.type = 'hidden';
            field.id = 'sessionBackup';
            document.body.appendChild(field);
            return field;
        },
        
        overrideAuthSystem() {
            // Wait for auth system to be available
            const checkAuthSystem = setInterval(() => {
                if (window.authSystem) {
                    // Override session timeout
                    window.authSystem.sessionTimeout = this.SESSION_TIMEOUT;
                    window.authSystem.inactivityTimeout = this.INACTIVITY_TIMEOUT;
                    
                    // Override the checkSession method
                    const originalCheckSession = window.authSystem.checkSession;
                    window.authSystem.checkSession = function() {
                        // First try to restore if needed
                        const currentSession = localStorage.getItem(PersistentSession.sessionKey);
                        if (!currentSession) {
                            if (PersistentSession.restoreSession()) {
                                console.log('🔐 Session restored before check');
                            }
                        }
                        
                        // Update last activity
                        localStorage.setItem(PersistentSession.lastActivityKey, new Date().toISOString());
                        
                        // Call original with extended timeout
                        return originalCheckSession.call(this);
                    };
                    
                    // Disable logout on page hide
                    if (window.authSystem.handlePageHide) {
                        window.authSystem.handlePageHide = function() {
                            console.log('🛡️ Page hide - session maintained');
                            PersistentSession.backupSession();
                        };
                    }
                    
                    clearInterval(checkAuthSystem);
                    console.log('✅ Auth system overrides applied');
                }
            }, 100);
        },
        
        setupEventHandlers() {
            // Backup on various events
            window.addEventListener('beforeunload', () => {
                this.backupSession();
            });
            
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    // Page is hidden - backup session
                    this.backupSession();
                } else {
                    // Page is visible - check and restore if needed
                    const currentSession = localStorage.getItem(this.sessionKey);
                    if (!currentSession) {
                        this.restoreSession();
                        
                        // Reload page if session was restored
                        if (localStorage.getItem(this.sessionKey)) {
                            console.log('🔄 Reloading page after session restore');
                            window.location.reload();
                        }
                    }
                }
            });
            
            window.addEventListener('focus', () => {
                // Window gained focus - ensure session is active
                const currentSession = localStorage.getItem(this.sessionKey);
                if (!currentSession) {
                    this.restoreSession();
                }
                
                // Update activity
                localStorage.setItem(this.lastActivityKey, new Date().toISOString());
            });
            
            window.addEventListener('blur', () => {
                // Window lost focus - backup session
                this.backupSession();
            });
            
            // Backup on any user interaction
            ['click', 'keypress', 'scroll', 'touchstart'].forEach(event => {
                document.addEventListener(event, () => {
                    localStorage.setItem(this.lastActivityKey, new Date().toISOString());
                }, { passive: true });
            });
        },
        
        startSessionKeeper() {
            // Keep session alive every 5 minutes
            setInterval(() => {
                const session = localStorage.getItem(this.sessionKey);
                if (session) {
                    // Update last activity
                    localStorage.setItem(this.lastActivityKey, new Date().toISOString());
                    
                    // Backup session
                    this.backupSession();
                    
                    console.log('💓 Session heartbeat');
                } else {
                    // Try to restore
                    if (this.restoreSession()) {
                        console.log('🔄 Session auto-restored');
                    }
                }
            }, 5 * 60 * 1000); // Every 5 minutes
        }
    };
    
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => PersistentSession.init());
    } else {
        PersistentSession.init();
    }
    
    // Export for debugging
    window.FrontDeskPersistentSession = PersistentSession;
})();
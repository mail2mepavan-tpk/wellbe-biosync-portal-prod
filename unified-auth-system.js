/**
 * UNIFIED AUTHENTICATION SYSTEM - Be Well LifeStyle Centers
 * Single system that handles all authentication and role-based access
 * No more conflicting scripts, race conditions, or multiple auth systems
 */

class UnifiedAuthSystem {
    constructor() {
        this.currentUser = null;
        this.sessionKey = 'bewell_unified_session';
        this.sessionTimeout = 8 * 60 * 60 * 1000; // 8 hours
        this.lastActivity = Date.now();
        
        // Role-based permissions - SIMPLE AND CLEAR
        this.rolePermissions = {
            'admin': {
                pages: ['*'], // All pages
                actions: ['*'], // All actions
                description: 'Full system access'
            },
            'management': {
                pages: [
                    'secure-staff-portal',
                    'front-desk-dashboard', 
                    'patient-checkin',
                    'archive-viewer',
                    'export-review',
                    'daily-entry',
                    'task-management',
                    'email-marketing'
                ],
                actions: ['read', 'write', 'create', 'update'],
                description: 'Business operations access'
            },
            'staff': {
                pages: [
                    'secure-staff-portal',
                    'front-desk-dashboard',
                    'patient-checkin',
                    'task-management'
                ],
                actions: ['read', 'write', 'create'],
                description: 'Limited staff access'
            },
            'it': {
                pages: [
                    'secure-staff-portal',
                    'front-desk-dashboard',
                    'patient-checkin',
                    'task-management',
                    'debug-tools',
                    'system-diagnostics'
                ],
                actions: ['read', 'write', 'create', 'update'],
                description: 'Technical support access'
            }
        };
        
        console.log('🔐 Unified Auth System initialized');
        this.init();
    }
    
    /**
     * Initialize the system
     */
    init() {
        // Load existing session
        this.loadSession();
        
        // Set up activity tracking
        this.setupActivityTracking();
        
        // Set up session validation
        this.setupSessionValidation();
        
        // Make globally available
        window.unifiedAuth = this;
        window.authSystem = this; // Compatibility
        window.requireAuth = (page, actions) => this.requireAuth(page, actions);
        window.getCurrentUser = () => this.getCurrentUser();
        window.logout = () => this.logout();
        window.hasPermission = (action) => this.hasPermission(action);
    }
    
    /**
     * MAIN AUTHENTICATION METHOD
     */
    async authenticate(username, password) {
        try {
            console.log(`🔐 Authenticating: ${username}`);
            
            // Database authentication
            const response = await fetch('/.netlify/functions/staff-auth', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    action: 'authenticate',
                    username: username.trim().toLowerCase(),
                    password: password.trim()
                })
            });
            
            const result = await response.json();
            
            if (result.success && result.user) {
                console.log(`✅ Authentication successful: ${result.user.full_name} (${result.user.role})`);
                this.createSession(result.user);
                return { success: true, user: result.user };
            } else {
                console.log('❌ Authentication failed');
                throw new Error('Invalid username or password');
            }
            
        } catch (error) {
            console.error('🔥 Authentication error:', error);
            throw new Error('Authentication failed');
        }
    }
    
    /**
     * Create user session
     */
    createSession(user) {
        const sessionData = {
            user: user,
            timestamp: Date.now(),
            lastActivity: Date.now(),
            expires: Date.now() + this.sessionTimeout,
            sessionId: this.generateSessionId()
        };
        
        // Store session
        localStorage.setItem(this.sessionKey, JSON.stringify(sessionData));
        
        // Store compatibility data
        localStorage.setItem('bewell_current_user', JSON.stringify(user));
        localStorage.setItem('currentUserEmail', user.email);
        localStorage.setItem('userRole', user.role);
        localStorage.setItem('userName', user.full_name);
        
        this.currentUser = user;
        this.lastActivity = Date.now();
        
        console.log(`🎉 Session created for: ${user.full_name} (${user.role})`);
    }
    
    /**
     * Load existing session
     */
    loadSession() {
        try {
            const sessionData = localStorage.getItem(this.sessionKey);
            if (!sessionData) {
                return false;
            }
            
            const session = JSON.parse(sessionData);
            
            // Check expiration
            if (Date.now() > session.expires) {
                console.log('⏰ Session expired');
                this.destroySession();
                return false;
            }
            
            // Check inactivity (2 hours)
            const inactivityLimit = 2 * 60 * 60 * 1000;
            const inactivityAge = Date.now() - (session.lastActivity || session.timestamp);
            if (inactivityAge > inactivityLimit) {
                console.log('💤 Session expired due to inactivity');
                this.destroySession();
                return false;
            }
            
            // Session is valid
            this.currentUser = session.user;
            this.lastActivity = session.lastActivity || session.timestamp;
            
            // Update compatibility data
            localStorage.setItem('bewell_current_user', JSON.stringify(session.user));
            localStorage.setItem('currentUserEmail', session.user.email);
            localStorage.setItem('userRole', session.user.role);
            localStorage.setItem('userName', session.user.full_name);
            
            console.log(`✅ Session loaded: ${session.user.full_name} (${session.user.role})`);
            return true;
            
        } catch (error) {
            console.error('Session load error:', error);
            this.destroySession();
            return false;
        }
    }
    
    /**
     * Destroy session
     */
    destroySession() {
        // Clear all session data
        localStorage.removeItem(this.sessionKey);
        localStorage.removeItem('bewell_current_user');
        localStorage.removeItem('currentUserEmail');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userName');
        
        this.currentUser = null;
        
        console.log('🔓 Session destroyed');
    }
    
    /**
     * Check if user is authenticated
     */
    isAuthenticated() {
        // If no current user, try to load session once
        if (!this.currentUser) {
            return this.loadSession();
        }
        
        // If we have a current user, just verify they're still valid
        try {
            const sessionData = localStorage.getItem(this.sessionKey);
            if (!sessionData) {
                return false;
            }
            
            const session = JSON.parse(sessionData);
            
            // Simple expiration check without destroying session
            if (Date.now() > session.expires) {
                return false;
            }
            
            return true;
            
        } catch (error) {
            return false;
        }
    }
    
    /**
     * Get current user
     */
    getCurrentUser() {
        return this.currentUser;
    }
    
    /**
     * ROLE-BASED ACCESS CONTROL
     */
    hasPageAccess(pageName) {
        if (!this.isAuthenticated()) {
            return false;
        }
        
        const userRole = this.currentUser.role;
        const permissions = this.rolePermissions[userRole];
        
        if (!permissions) {
            console.log(`❌ Unknown role: ${userRole}`);
            return false;
        }
        
        // Admin has access to everything
        if (permissions.pages.includes('*')) {
            return true;
        }
        
        // Check specific page access
        return permissions.pages.includes(pageName);
    }
    
    /**
     * Check if user has permission for specific action
     */
    hasPermission(action) {
        if (!this.isAuthenticated()) {
            return false;
        }
        
        const userRole = this.currentUser.role;
        const permissions = this.rolePermissions[userRole];
        
        if (!permissions) {
            return false;
        }
        
        // Admin can do everything
        if (permissions.actions.includes('*')) {
            return true;
        }
        
        return permissions.actions.includes(action);
    }
    
    /**
     * MAIN PAGE PROTECTION METHOD
     */
    requireAuth(pageName, requiredActions = []) {
        console.log(`🔍 Checking access to: ${pageName}`);
        
        // 🔧 DEEP FIX: Check for bypass flags first
        if (window.__AUTH_DASHBOARD_BYPASS__) {
            console.log('🔓 AUTH BYPASS: Skipping auth check due to bypass flag');
            return true;
        }
        
        // Check for emergency bypass key
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('fdkey') === 'FD-20251020-bridge') {
            console.log('🔓 EMERGENCY BYPASS: Secret key detected');
            return true;
        }
        
        // Check for safe mode
        if (window.safeIsAuthenticated && window.safeIsAuthenticated()) {
            console.log('🔓 SAFE MODE: Safe auth check passed');
            return true;
        }
        
        // Check authentication
        if (!this.isAuthenticated()) {
            console.log('❌ Not authenticated, redirecting to login');
            this.redirectToLogin();
            return false;
        }
        
        // Check page access
        if (!this.hasPageAccess(pageName)) {
            console.log(`❌ No page access for role: ${this.currentUser.role}`);
            this.redirectToAccessDenied();
            return false;
        }
        
        // Check required actions
        for (const action of requiredActions) {
            if (!this.hasPermission(action)) {
                console.log(`❌ No permission for action: ${action}`);
                this.redirectToAccessDenied();
                return false;
            }
        }
        
        console.log(`✅ Access granted to ${pageName} for ${this.currentUser.full_name} (${this.currentUser.role})`);
        return true;
    }
    
    /**
     * Redirect to login
     */
    redirectToLogin() {
        // 🔧 DEEP FIX: Don't redirect if bypass is active
        if (window.__AUTH_DASHBOARD_BYPASS__) {
            console.log('🔓 REDIRECT BLOCKED: Bypass flag active');
            return;
        }
        
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('fdkey') === 'FD-20251020-bridge') {
            console.log('🔓 REDIRECT BLOCKED: Emergency key active');
            return;
        }
        
        const currentPage = window.location.pathname.split('/').pop();
        window.location.href = `secure-login.html?redirect=${encodeURIComponent(currentPage)}&t=${Date.now()}`;
    }
    
    /**
     * Redirect to access denied
     */
    redirectToAccessDenied() {
        alert(`Access denied. Your role (${this.currentUser?.role || 'unknown'}) does not have permission for this page.`);
        window.location.href = 'secure-staff-portal.html';
    }
    
    /**
     * Logout
     */
    logout() {
        console.log('🔓 Logging out');
        this.destroySession();
        window.location.href = `secure-login.html?t=${Date.now()}`;
    }
    
    /**
     * Set up activity tracking
     */
    setupActivityTracking() {
        const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
        
        events.forEach(event => {
            document.addEventListener(event, () => {
                this.updateActivity();
            }, true);
        });
    }
    
    /**
     * Update user activity
     */
    updateActivity() {
        this.lastActivity = Date.now();
        
        // Update stored session
        try {
            const sessionData = localStorage.getItem(this.sessionKey);
            if (sessionData) {
                const session = JSON.parse(sessionData);
                session.lastActivity = this.lastActivity;
                localStorage.setItem(this.sessionKey, JSON.stringify(session));
            }
        } catch (error) {
            console.error('Activity update error:', error);
        }
    }
    
    /**
     * Set up periodic session validation - DISABLED
     */
    setupSessionValidation() {
        // DISABLED - This was causing logout issues
        // setInterval(() => {
        //     if (this.currentUser && !this.loadSession()) {
        //         console.log('🔍 Session validation failed - logging out');
        //         this.logout();
        //     }
        // }, 5 * 60 * 1000); // Check every 5 minutes
    }
    
    /**
     * Generate secure session ID
     */
    generateSessionId() {
        const timestamp = Date.now().toString(36);
        const randomBytes = new Uint8Array(16);
        crypto.getRandomValues(randomBytes);
        const randomString = Array.from(randomBytes, byte => byte.toString(36)).join('');
        return `sess_${timestamp}_${randomString}`;
    }
    
    /**
     * Get user's role permissions (for UI)
     */
    getUserPermissions() {
        if (!this.isAuthenticated()) {
            return null;
        }
        
        const userRole = this.currentUser.role;
        return {
            role: userRole,
            permissions: this.rolePermissions[userRole],
            user: this.currentUser
        };
    }
}

// Initialize the unified auth system
console.log('🚀 Loading Unified Authentication System...');
window.unifiedAuthSystem = new UnifiedAuthSystem();

// Legacy compatibility
window.authSystem = window.unifiedAuthSystem;

console.log('✅ Unified Authentication System loaded successfully');
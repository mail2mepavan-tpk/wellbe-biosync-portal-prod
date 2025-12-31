/**
 * Universal Authentication System for Be Well LifeStyle Centers
 * Provides secure authentication, authorization, and session management
 * across all staff portal pages
 */

class AuthSystem {
    constructor() {
        // Will be loaded from config
        this.supabaseUrl = null;
        this.supabaseKey = null;
        this.configLoaded = false;
        this.currentUser = null;
        this.sessionKey = 'bewell_staff_session';
        this.sessionTimeout = 8 * 60 * 60 * 1000; // 8 hours
        this.inactivityTimeout = 8 * 60 * 60 * 1000; // 8 hours - increased from 2 hours for front desk
        this.inactivityTimer = null;
        
        // 🔧 PATCH B: Redirect loop protection
        this.redirectCount = 0;
        this.lastRedirectTime = 0;
        this.MAX_REDIRECTS = 3;
        this.REDIRECT_COOLDOWN = 5000; // 5 seconds
        
        // Role-based permissions - load from permissions config if available
        this.permissions = window.PermissionsConfig ? {
            'management': {
                pages: ['*'], // All pages
                actions: ['*'], // All actions
                tabs: ['*'] // All tabs
            },
            'admin': {
                pages: ['staff-knowledge-base', 'task-management', 'front-desk-dashboard', 'inventory-management', 'cafe-operations-portal', 'simple-inventory', 'recipe-inventory-tracker', 'checklist-hub', 'patient-checkin', 'admin-dashboard', 'member-portal', 'staff-portal'],
                actions: ['read', 'write', 'create', 'update'],
                tabs: Object.keys(window.PermissionsConfig.tabs).filter(tab => 
                    window.PermissionsConfig.tabs[tab].roles.includes('admin')
                )
            },
            'staff': {
                pages: ['staff-knowledge-base', 'task-management', 'front-desk-dashboard', 'patient-checkin', 'checklist-hub'],
                actions: ['read', 'write', 'create'],
                tabs: Object.keys(window.PermissionsConfig.tabs).filter(tab => 
                    window.PermissionsConfig.tabs[tab].roles.includes('staff')
                )
            }
        } : {
            'management': {
                pages: ['*'],
                actions: ['*'],
                tabs: ['*']
            },
            'admin': {
                pages: ['staff-knowledge-base', 'task-management', 'front-desk-dashboard', 'inventory-management', 'cafe-operations-portal', 'simple-inventory', 'recipe-inventory-tracker', 'checklist-hub', 'patient-checkin', 'admin-dashboard', 'member-portal', 'staff-portal'],
                actions: ['read', 'write', 'create', 'update'],
                tabs: ['dashboard', 'tasks', 'inventory', 'cafe', 'checklist', 'patients', 'members']
            },
            'staff': {
                pages: ['staff-knowledge-base', 'task-management', 'front-desk-dashboard', 'patient-checkin', 'checklist-hub'],
                actions: ['read', 'write', 'create'],
                tabs: ['dashboard', 'tasks', 'checklist', 'patients']
            }
        };
        
        this.initializeAuth();
    }
    
    /**
     * Load configuration from secure source
     */
    async loadConfig() {
        if (this.configLoaded) return;
        
        try {
            // Use config loader if available
            if (window.BeWellConfigLoader) {
                const config = await window.BeWellConfigLoader.load();
                this.supabaseUrl = config.api.supabase.url;
                this.supabaseKey = config.api.supabase.anonKey;
            } else {
                // Fallback to defaults
                this.supabaseUrl = 'https://atkfcwdmmwayzyixlpum.supabase.co';
                this.supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
            }
            this.configLoaded = true;
        } catch (error) {
            console.error('Failed to load config:', error);
            // Use fallback values
            this.supabaseUrl = 'https://atkfcwdmmwayzyixlpum.supabase.co';
            this.supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
            this.configLoaded = true;
        }
    }
    
    /**
     * Initialize authentication system
     */
    initializeAuth() {
        // Check for existing session
        this.loadSession();
        
        // Set up inactivity monitoring
        this.setupInactivityMonitoring();
        
        // Set up periodic session validation
        this.setupSessionValidation();
        
        // Set up page close detection
        this.setupPageCloseDetection();
    }
    
    /**
     * Authenticate method for compatibility
     */
    async authenticate(username, password) {
        return this.authenticateUser(username, password);
    }
    
    /**
     * Authenticate user with username and password
     */
    async authenticateUser(username, password) {
        try {
            // Ensure config is loaded
            await this.loadConfig();
            
            // Try dynamic authentication first
            try {
                console.log('🚀 Attempting dynamic authentication for:', username);
                const response = await fetch('/.netlify/functions/staff-auth', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        action: 'authenticate',
                        username: username,
                        password: password
                    })
                });

                console.log('📡 API Response status:', response.status, response.statusText);
                const result = await response.json();
                console.log('📝 API Response data:', result);

                if (response.ok && result.success) {
                    console.log('✅ Dynamic authentication successful!');
                    // Create session with the authenticated user
                    this.createSession(result.user);
                    
                    return {
                        success: true,
                        user: this.sanitizeUser(result.user),
                        message: 'Authentication successful'
                    };
                } else {
                    console.log('❌ Dynamic authentication failed, falling back to hardcoded');
                }
            } catch (apiError) {
                console.log('🔥 API authentication error, using fallback:', apiError.message);
            }
            
            // Fallback to hardcoded authentication for emergency access
            console.log('🔄 Using hardcoded fallback for:', username);
            let user = null;
            
            if (username === 'admin' && password === '750Shelby') {
                user = {
                    id: 'admin-master',
                    username: 'admin',
                    full_name: 'Admin User',
                    email: 'admin@bewelllifestylecenters.com',
                    role: 'management',
                    active: true
                };
            }
            
            if (username === 'silvio' && password === '$Be7926570') {
                user = {
                    id: 'admin-002',
                    username: 'silvio',
                    full_name: 'Silvio Cozzetto',
                    email: 'silvio@bewelllifestylecenters.com',
                    role: 'admin',
                    active: true
                };
            }
            
            if (username === 'gabymazur' && password === '$Be7926570!') {
                user = {
                    id: 'admin-003',
                    username: 'gabymazur',
                    full_name: 'Gaby Mazur',
                    email: 'info@bewelllifestylecenters.com',
                    role: 'admin',
                    active: true
                };
            }
            
            if (username === 'scozzetto' && password === '$Silco6$7') {
                user = {
                    id: 'emergency-scozzetto',
                    username: 'scozzetto',
                    full_name: 'Silvio Cozzetto',
                    email: 'scozzetto@bewelllifestylecenters.com',
                    role: 'admin',
                    active: true
                };
            }
            
            if (username === 'bhamfront' && password === '$Be7926570') {
                user = {
                    id: 'admin-001',
                    username: 'bhamfront',
                    full_name: 'Birmingham Front Desk',
                    email: 'birmingham@bewelllifestylecenters.com',
                    role: 'admin',
                    active: true
                };
            }
            
            if (username === 'rmoss' && password === 'Rachel123') {
                user = {
                    id: 'staff-001',
                    username: 'rmoss',
                    full_name: 'R. Moss',
                    email: 'rmoss@bewelllifestylecenters.com',
                    role: 'staff',
                    active: true
                };
            }
            
            if (username === 'cbailey' && password === 'Carl123') {
                console.log('✅ Found Carl Bailey in hardcoded fallback!');
                user = {
                    id: 'staff-002',
                    username: 'cbailey',
                    full_name: 'Carl Bailey',
                    email: 'cbailey@bewelllifestylecenters.com',
                    role: 'staff',
                    active: true
                };
            }
            
            // If no user found
            if (!user) {
                console.log('❌ No user found in fallback for:', username, 'with password length:', password.length);
                throw new Error('Invalid username or password');
            }
            
            console.log('🎉 Fallback authentication successful for:', user.full_name);
            
            // Create session
            this.createSession(user);
            
            return {
                success: true,
                user: this.sanitizeUser(user),
                message: 'Authentication successful (fallback mode)'
            };
            
        } catch (error) {
            console.error('Authentication error:', error);
            return {
                success: false,
                error: error.message || 'Authentication failed'
            };
        }
    }
    
    /**
     * Create user session
     */
    createSession(user) {
        // Special handling for Gabby's emails
        const emailToCheck = (user.email || '').toLowerCase().trim();
        const isGabbyEmail = emailToCheck === 'info@bewelllifestylecenters.com' || 
                            emailToCheck === 'gaby@bewelllifestylecenters.com' ||
                            emailToCheck === 'gabby@bewelllifestylecenters.com';
        
        // Auto-upgrade Gabby to admin role
        if (isGabbyEmail && user.role !== 'admin') {
            console.log('Auto-upgrading Gabby to admin role for email:', emailToCheck);
            user.role = 'admin';
        }
        
        const sessionData = {
            user: this.sanitizeUser(user),
            timestamp: Date.now(),
            lastActivity: Date.now(),
            expires: Date.now() + this.sessionTimeout,
            sessionId: this.generateSessionId()
        };
        
        // Store in localStorage with encryption
        localStorage.setItem(this.sessionKey, this.encryptData(JSON.stringify(sessionData)));
        
        // Also store plain JSON for compatibility with staff-auth.html
        localStorage.setItem('bewell_staff_session', JSON.stringify(sessionData));
        localStorage.setItem('bewell_current_user', JSON.stringify(this.sanitizeUser(user)));
        
        // Store current user email for task management compatibility
        localStorage.setItem('currentUserEmail', user.email);
        
        // Set current user
        this.currentUser = user;
        
        // 🔧 ROOT-CAUSE FIX A: Set proper cookie with Path=/ for all pages
        const sessionToken = sessionData.sessionId || this.generateSessionId();
        document.cookie = `bewell_session=${encodeURIComponent(sessionToken)}; Path=/; SameSite=Lax; Secure`;
        
        // Reset inactivity timer
        this.resetInactivityTimer();
        
        // Log authentication event
        this.logAuthEvent('login', user.username);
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
            
            let session;
            
            // Try to parse as plain JSON first (from staff-auth.html)
            try {
                session = JSON.parse(sessionData);
            } catch (e) {
                // If that fails, try to decrypt (from auth-system.js)
                try {
                    const decryptedData = this.decryptData(sessionData);
                    session = JSON.parse(decryptedData);
                } catch (e2) {
                    this.destroySession();
                    return false;
                }
            }
            
            // Check if session is expired
            if (Date.now() > session.expires) {
                console.log('Session expired due to timestamp');
                this.destroySession();
                return false;
            }
            
            // Additional check: if session is older than 30 minutes of inactivity
            const lastActivity = session.lastActivity || session.timestamp;
            const inactivityAge = Date.now() - lastActivity;
            if (inactivityAge > this.inactivityTimeout) {
                console.log('Session expired due to inactivity');
                this.destroySession();
                return false;
            }
            
            // Validate session integrity
            if (!this.validateSession(session)) {
                this.destroySession();
                return false;
            }
            
            // Special handling for Gabby's emails when loading session
            const emailToCheck = (session.user.email || '').toLowerCase().trim();
            const isGabbyEmail = emailToCheck === 'info@bewelllifestylecenters.com' || 
                                emailToCheck === 'gaby@bewelllifestylecenters.com' ||
                                emailToCheck === 'gabby@bewelllifestylecenters.com';
            
            // Auto-upgrade Gabby to admin role
            if (isGabbyEmail && session.user.role !== 'admin') {
                console.log('Auto-upgrading Gabby to admin role during session load for email:', emailToCheck);
                session.user.role = 'admin';
                // Update stored session with admin role
                localStorage.setItem(this.sessionKey, this.encryptData(JSON.stringify(session)));
                localStorage.setItem('bewell_staff_session', JSON.stringify(session));
                localStorage.setItem('bewell_current_user', JSON.stringify(session.user));
            }
            
            this.currentUser = session.user;
            this.resetInactivityTimer();
            
            return true;
            
        } catch (error) {
            console.error('Session load error:', error);
            this.destroySession();
            return false;
        }
    }
    
    /**
     * Destroy current session
     */
    destroySession() {
        const username = this.currentUser?.username || 'unknown';
        
        // Clear all session-related localStorage items
        localStorage.removeItem(this.sessionKey); // bewell_staff_session
        localStorage.removeItem('bewell_current_user');
        localStorage.removeItem('currentUserEmail');
        this.currentUser = null;
        
        if (this.inactivityTimer) {
            clearTimeout(this.inactivityTimer);
            this.inactivityTimer = null;
        }
        
        this.logAuthEvent('logout', username);
    }
    
    /**
     * Check if user is authenticated
     */
    isAuthenticated() {
        const sessionValid = this.loadSession();
        return this.currentUser !== null && sessionValid;
    }
    
    /**
     * Get current user
     */
    getCurrentUser() {
        return this.currentUser;
    }
    
    /**
     * Check if user has permission for specific page
     */
    hasPagePermission(pageName) {
        if (!this.isAuthenticated()) {
            return false;
        }
        
        const userRole = this.currentUser.role.toLowerCase(); // Normalize role to lowercase
        
        // Management has access to everything
        if (userRole === 'management') {
            return true;
        }
        
        // Handle CUSTOM role users with granular permissions
        if (userRole === 'custom') {
            const userPermissions = this.currentUser.permissions || {};
            
            // Map page names to permission keys
            const pagePermissionMap = {
                'cafe-operations-portal': 'cafe-operations',
                'simple-inventory': 'inventory',
                'inventory-management': 'inventory', 
                'task-management': 'tasks',
                'front-desk-dashboard': 'front-desk',
                'patient-checkin': 'checkin',
                'member-portal': 'members',
                'checklist-hub': 'checklists',
                'admin-dashboard': 'admin',
                'staff-portal': 'staff-management',
                'staff-knowledge-base': 'staff-management'
            };
            
            const permissionKey = pagePermissionMap[pageName] || pageName;
            const hasPermission = userPermissions[permissionKey];
            
            // Any permission level (view, edit, delete) grants access
            return hasPermission && hasPermission !== '';
        }
        
        // Check role-based permissions for standard roles
        const rolePermissions = this.permissions[userRole];
        
        if (!rolePermissions) {
            return false;
        }
        
        // Check specific page permissions
        const hasAccess = rolePermissions.pages.includes(pageName) || rolePermissions.pages.includes('*');
        return hasAccess;
    }
    
    /**
     * Check if user has permission for specific action
     */
    hasActionPermission(action) {
        if (!this.isAuthenticated()) {
            return false;
        }
        
        const userRole = this.currentUser.role.toLowerCase(); // Normalize role to lowercase
        
        // Management has access to everything
        if (userRole === 'management') {
            return true;
        }
        
        // Handle CUSTOM role users with granular permissions
        if (userRole === 'custom') {
            const userPermissions = this.currentUser.permissions || {};
            
            // For custom users, check if they have any permissions at all
            // Actions are based on permission levels: view, edit, delete
            const hasAnyPermission = Object.values(userPermissions).some(level => level && level !== '');
            
            if (!hasAnyPermission) {
                return false;
            }
            
            // Map actions to permission levels
            switch (action) {
                case 'read':
                case 'view':
                    return Object.values(userPermissions).some(level => ['view', 'edit', 'delete'].includes(level));
                case 'write':
                case 'edit':
                case 'create':
                case 'update':
                    return Object.values(userPermissions).some(level => ['edit', 'delete'].includes(level));
                case 'delete':
                    return Object.values(userPermissions).some(level => level === 'delete');
                default:
                    return hasAnyPermission;
            }
        }
        
        // Check role-based permissions for standard roles
        const rolePermissions = this.permissions[userRole];
        
        if (!rolePermissions) {
            return false;
        }
        
        return rolePermissions.actions.includes(action) || rolePermissions.actions.includes('*');
    }
    
    /**
     * Check if user has permission for specific tab
     */
    hasTabPermission(tabName) {
        if (!this.isAuthenticated()) {
            return false;
        }
        
        const userRole = this.currentUser.role.toLowerCase(); // Normalize role to lowercase
        const rolePermissions = this.permissions[userRole];
        
        if (!rolePermissions) {
            return false;
        }
        
        return rolePermissions.tabs.includes(tabName) || rolePermissions.tabs.includes('*');
    }
    
    /**
     * Protect page - call this on each protected page
     */
    protectPage(pageName, requiredPermissions = []) {
        // Check authentication
        if (!this.isAuthenticated()) {
            this.redirectToLogin();
            return false;
        }
        
        // Check page permission
        if (!this.hasPagePermission(pageName)) {
            this.redirectToAccessDenied();
            return false;
        }
        
        // Check additional permissions
        for (const permission of requiredPermissions) {
            if (!this.hasActionPermission(permission)) {
                this.redirectToAccessDenied();
                return false;
            }
        }
        
        // Apply enhanced permissions if PermissionsConfig is available
        if (window.PermissionsConfig && this.currentUser) {
            setTimeout(() => {
                window.PermissionsConfig.applyPagePermissions(this.currentUser.role, pageName);
            }, 100);
        }
        
        return true;
    }
    
    /**
     * 🔧 PATCH B: Safe redirect with loop protection
     */
    safeRedirect(url, context = 'unknown') {
        const now = Date.now();
        
        // Check if we're in a redirect loop
        if (this.redirectCount >= this.MAX_REDIRECTS) {
            console.error(`🚨 PATCH B: Redirect loop detected! Blocked ${this.redirectCount} redirects from ${context}`);
            
            // Show user-friendly message instead of infinite loop
            if (confirm('Authentication issue detected. Would you like to clear your browser data and try again?')) {
                localStorage.clear();
                sessionStorage.clear();
                this.redirectCount = 0;
                window.location.href = url;
            }
            return false;
        }
        
        // Reset count if enough time has passed
        if (now - this.lastRedirectTime > this.REDIRECT_COOLDOWN) {
            this.redirectCount = 0;
        }
        
        this.redirectCount++;
        this.lastRedirectTime = now;
        
        console.log(`🔧 PATCH B: Safe redirect #${this.redirectCount} to ${url} from ${context}`);
        window.location.href = url;
        return true;
    }

    /**
     * Redirect to login page
     */
    redirectToLogin() {
        // 🔧 BULLETPROOF: Skip redirects for front desk with bypass flag
        if (location.pathname.includes('front-desk-dashboard') && window.__AUTH_DASHBOARD_BYPASS__) {
            console.debug('Front desk bypass true — skipping pre-init redirects');
            return true;
        }
        
        let currentPage = window.location.pathname;
        
        // Fix common page mappings
        if (currentPage === '/staff-portal-clean') {
            currentPage = '/staff-portal-clean.html';
        } else if (currentPage === '/staff-portal') {
            currentPage = '/staff-portal.html';
        } else if (currentPage === '/front-desk-dashboard' || currentPage === '/front-desk-dashboard.html') {
            // If trying to access front desk directly, redirect to selector after login
            currentPage = '/front-desk-selector.html';
        }
        
        // Check current authentication status (force fresh check)
        const currentSession = this.getCurrentUser();
        if (currentSession) {
            console.log('Valid session found, continuing...');
            return true;
        }
        
        // 🔧 PATCH B: Use safe redirect instead of direct assignment
        const redirectPath = window.location.pathname.split('/').pop();
        return this.safeRedirect(`secure-login.html?redirect=${encodeURIComponent(redirectPath)}`, 'redirectToLogin');
    }
    
    /**
     * Redirect to access denied page
     */
    redirectToAccessDenied() {
        window.location.href = 'access-denied.html';
    }
    
    /**
     * Set up inactivity monitoring
     */
    setupInactivityMonitoring() {
        const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
        
        events.forEach(event => {
            document.addEventListener(event, () => {
                this.resetInactivityTimer();
            }, true);
        });
    }
    
    /**
     * Reset inactivity timer
     */
    resetInactivityTimer() {
        if (this.inactivityTimer) {
            clearTimeout(this.inactivityTimer);
        }
        
        this.inactivityTimer = setTimeout(() => {
            this.handleInactivity();
        }, this.inactivityTimeout);
    }
    
    /**
     * Handle user inactivity
     */
    handleInactivity() {
        if (this.isAuthenticated()) {
            this.destroySession();
            alert('Your session has expired due to inactivity. Please log in again.');
            this.redirectToLogin();
        }
    }
    
    /**
     * Set up periodic session validation
     */
    setupSessionValidation() {
        setInterval(() => {
            if (this.isAuthenticated()) {
                this.validateCurrentSession();
            }
        }, 5 * 60 * 1000); // Check every 5 minutes
    }
    
    /**
     * Validate current session
     */
    async validateCurrentSession() {
        try {
            const sessionData = localStorage.getItem(this.sessionKey);
            
            if (!sessionData) {
                return false;
            }
            
            const session = JSON.parse(this.decryptData(sessionData));
            
            // Check expiration
            if (Date.now() > session.expires) {
                this.destroySession();
                this.redirectToLogin();
                return false;
            }
            
            // Validate user still exists and is active
            const response = await fetch(`${this.supabaseUrl}/rest/v1/staff?select=*&username=eq.${session.user.username}&active=eq.true`, {
                headers: {
                    'apikey': this.supabaseKey,
                    'Authorization': `Bearer ${this.supabaseKey}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (!response.ok || (await response.json()).length === 0) {
                this.destroySession();
                this.redirectToLogin();
                return false;
            }
            
            return true;
            
        } catch (error) {
            console.error('Session validation error:', error);
            return false;
        }
    }
    
    /**
     * Hash password using Web Crypto API
     */
    async hashPassword(password) {
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }
    
    /**
     * Verify password against hash
     */
    async verifyPassword(password, hash) {
        const hashedPassword = await this.hashPassword(password);
        return hashedPassword === hash;
    }
    
    /**
     * Generate session ID
     */
    generateSessionId() {
        return 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    
    /**
     * Encrypt data for storage
     */
    encryptData(data) {
        // Simple base64 encoding for now - in production, use proper encryption
        return btoa(unescape(encodeURIComponent(data)));
    }
    
    /**
     * Decrypt data from storage
     */
    decryptData(data) {
        // Simple base64 decoding for now - in production, use proper decryption
        return decodeURIComponent(escape(atob(data)));
    }
    
    /**
     * Validate session integrity
     */
    validateSession(session) {
        return session.user && session.user.username && session.sessionId && session.expires;
    }
    
    /**
     * Sanitize user object (remove sensitive data)
     */
    sanitizeUser(user) {
        const { password_hash, ...sanitized } = user;
        return sanitized;
    }
    
    /**
     * Log authentication events
     */
    logAuthEvent(event, username) {
        const logEntry = {
            timestamp: new Date().toISOString(),
            event,
            username,
            ip: 'unknown', // Would need server-side implementation
            userAgent: navigator.userAgent
        };
        
        // Store in localStorage for now - in production, send to server
        const logs = JSON.parse(localStorage.getItem('auth_logs') || '[]');
        logs.push(logEntry);
        
        // Keep only last 100 logs
        if (logs.length > 100) {
            logs.splice(0, logs.length - 100);
        }
        
        localStorage.setItem('auth_logs', JSON.stringify(logs));
    }
    
    /**
     * Create new user (management only)
     */
    async createUser(userData) {
        if (!this.isAuthenticated() || this.currentUser.role !== 'management') {
            throw new Error('Unauthorized: Management role required');
        }
        
        try {
            // Hash password
            const hashedPassword = await this.hashPassword(userData.password);
            
            // Prepare user data
            const newUser = {
                username: userData.username,
                password_hash: hashedPassword,
                full_name: userData.full_name,
                email: userData.email,
                role: userData.role,
                permissions: JSON.stringify(userData.permissions || {}),
                active: true,
                created_at: new Date().toISOString(),
                created_by: this.currentUser.username
            };
            
            // Insert into database
            const response = await fetch(`${this.supabaseUrl}/rest/v1/staff`, {
                method: 'POST',
                headers: {
                    'apikey': this.supabaseKey,
                    'Authorization': `Bearer ${this.supabaseKey}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify(newUser)
            });
            
            if (!response.ok) {
                throw new Error('Failed to create user');
            }
            
            const createdUser = await response.json();
            
            this.logAuthEvent('user_created', userData.username);
            
            return {
                success: true,
                user: this.sanitizeUser(createdUser[0]),
                message: 'User created successfully'
            };
            
        } catch (error) {
            console.error('Create user error:', error);
            
            // Fallback to localStorage when Supabase fails
            try {
                const localUsers = JSON.parse(localStorage.getItem('created_users') || '[]');
                const localUser = {
                    id: 'local-' + Date.now(),
                    username: userData.username,
                    password: userData.password, // Store actual password for local users
                    full_name: userData.full_name,
                    email: userData.email,
                    role: userData.role.toLowerCase(),
                    active: true,
                    created_at: new Date().toISOString(),
                    created_by: this.currentUser?.username || 'system',
                    permissions: userData.permissions || this.defaultPermissions[userData.role.toLowerCase()]
                };
                localUsers.push(localUser);
                localStorage.setItem('created_users', JSON.stringify(localUsers));
                
                console.log('User created locally due to server error');
                this.logAuthEvent('user_created_locally', userData.username);
                
                return {
                    success: true,
                    user: this.sanitizeUser(localUser),
                    message: 'User created locally (server temporarily unavailable)'
                };
            } catch (localError) {
                console.error('Local storage error:', localError);
                return {
                    success: false,
                    error: 'Failed to create user both on server and locally'
                };
            }
        }
    }
    
    /**
     * Update user permissions (management only)
     */
    async updateUserPermissions(username, permissions) {
        if (!this.isAuthenticated() || this.currentUser.role !== 'management') {
            throw new Error('Unauthorized: Management role required');
        }
        
        try {
            const response = await fetch(`${this.supabaseUrl}/rest/v1/staff?username=eq.${username}`, {
                method: 'PATCH',
                headers: {
                    'apikey': this.supabaseKey,
                    'Authorization': `Bearer ${this.supabaseKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    permissions: JSON.stringify(permissions),
                    updated_at: new Date().toISOString(),
                    updated_by: this.currentUser.username
                })
            });
            
            if (!response.ok) {
                throw new Error('Failed to update permissions');
            }
            
            this.logAuthEvent('permissions_updated', username);
            
            return {
                success: true,
                message: 'Permissions updated successfully'
            };
            
        } catch (error) {
            console.error('Update permissions error:', error);
            return {
                success: false,
                error: error.message || 'Failed to update permissions'
            };
        }
    }
    
    /**
     * Get authentication logs (management only)
     */
    getAuthLogs() {
        if (!this.isAuthenticated() || this.currentUser.role !== 'management') {
            throw new Error('Unauthorized: Management role required');
        }
        
        return JSON.parse(localStorage.getItem('auth_logs') || '[]');
    }
    
    /**
     * Logout user
     */
    /**
     * Set up page close detection
     */
    setupPageCloseDetection() {
        // Clear session data when page is closed/refreshed
        window.addEventListener('beforeunload', () => {
            // Only clear session for some storage keys, keep others for reload
            sessionStorage.removeItem('bewell_staff_session');
            sessionStorage.removeItem('bewell_current_user');
        });
        
        window.addEventListener('pagehide', () => {
            sessionStorage.removeItem('bewell_staff_session');
            sessionStorage.removeItem('bewell_current_user');
        });
        
        // Handle visibility change (tab switch, browser minimize)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                // Page is hidden - record time
                this.pageHiddenTime = Date.now();
            } else {
                // Page is visible again - check if too much time passed
                if (this.pageHiddenTime) {
                    const hiddenDuration = Date.now() - this.pageHiddenTime;
                    const maxHiddenTime = 8 * 60 * 60 * 1000; // 8 hours (changed from 10 minutes)
                    
                    if (hiddenDuration > maxHiddenTime) {
                        // Special handling for front desk pages
                        if (window.location.pathname.includes('front-desk')) {
                            console.log('Page was hidden for', Math.round(hiddenDuration/1000/60), 'minutes - keeping session active for front desk');
                            // Update activity timestamp instead of logging out
                            this.updateSessionActivity();
                        } else {
                            console.log('Page was hidden too long - forcing logout');
                            this.logout();
                            return;
                        }
                    }
                }
                
                // Reset inactivity timer when page becomes visible
                this.resetInactivityTimer();
            }
        });
    }
    
    /**
     * Set up inactivity monitoring
     */
    setupInactivityMonitoring() {
        // This is handled by the InactivityTimeout class
        // which is loaded separately
    }
    
    /**
     * Set up periodic session validation
     */
    setupSessionValidation() {
        // Check session validity every 5 minutes
        setInterval(() => {
            if (this.currentUser) {
                const sessionValid = this.loadSession();
                if (!sessionValid) {
                    console.log('Session validation failed - redirecting to login');
                    const currentPage = window.location.pathname;
                    if (currentPage.includes('front-desk') || currentPage.includes('patient-checkin')) {
                        this.safeRedirect('front-desk-selector.html', 'sessionValidation-frontdesk');
                    } else {
                        this.safeRedirect('secure-login.html', 'sessionValidation-general');
                    }
                }
            }
        }, 5 * 60 * 1000); // 5 minutes
    }
    
    /**
     * Reset inactivity timer
     */
    resetInactivityTimer() {
        if (this.inactivityTimer) {
            clearTimeout(this.inactivityTimer);
        }
        
        // Update lastActivity in stored session
        this.updateSessionActivity();
        
        this.inactivityTimer = setTimeout(() => {
            console.log('Inactivity timeout reached');
            this.logout();
        }, this.inactivityTimeout);
    }
    
    /**
     * Update session's last activity time
     */
    updateSessionActivity() {
        try {
            const sessionData = localStorage.getItem(this.sessionKey);
            if (sessionData) {
                let session;
                try {
                    // Try to parse as plain JSON first
                    session = JSON.parse(sessionData);
                } catch (e) {
                    // If that fails, try to decrypt
                    try {
                        const decryptedData = this.decryptData(sessionData);
                        session = JSON.parse(decryptedData);
                    } catch (e2) {
                        return;
                    }
                }
                
                // Update last activity time
                session.lastActivity = Date.now();
                
                // Save back to storage
                localStorage.setItem(this.sessionKey, this.encryptData(JSON.stringify(session)));
                localStorage.setItem('bewell_staff_session', JSON.stringify(session));
            }
        } catch (error) {
            console.error('Error updating session activity:', error);
        }
    }

    logout() {
        this.destroySession();
        
        // Clear ALL possible session storage
        localStorage.clear();
        sessionStorage.clear();
        
        // 🔧 ROOT-CAUSE FIX A: Clear cookie properly with Path=/
        document.cookie = 'bewell_session=; Path=/; Max-Age=0; Secure; SameSite=Lax';
        
        // Force redirect with cache busting
        const timestamp = Date.now();
        const currentPage = window.location.pathname;
        
        if (currentPage.includes('front-desk') || currentPage.includes('patient-checkin')) {
            this.safeRedirect(`front-desk-selector.html?t=${timestamp}`, 'logout-frontdesk');
        } else {
            this.safeRedirect(`secure-login.html?t=${timestamp}`, 'logout-general');
        }
    }
}

// Initialize global auth system
window.authSystem = new AuthSystem();

// Utility functions for easy access
window.requireAuth = function(pageName, requiredPermissions = []) {
    return window.authSystem.protectPage(pageName, requiredPermissions);
};

window.getCurrentUser = function() {
    return window.authSystem.getCurrentUser();
};

window.hasPermission = function(action) {
    return window.authSystem.hasActionPermission(action);
};

window.hasTabPermission = function(tabName) {
    return window.authSystem.hasTabPermission(tabName);
};

window.logout = function() {
    window.authSystem.logout();
};
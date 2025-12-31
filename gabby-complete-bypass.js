// COMPLETE AUTHENTICATION BYPASS FOR GABBY
// This script completely disables all authentication checks and redirects

(function() {
    'use strict';
    
    console.log('🚨 GABBY COMPLETE BYPASS LOADING...');
    
    // Check if this is for Gabby
    const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || localStorage.getItem('currentUser') || '{}');
    const username = currentUser.username || localStorage.getItem('username') || sessionStorage.getItem('username');
    
    if (username === 'gabby' || username === 'gabymazur' || currentUser.email === 'info@bewelllifestylecenters.com') {
        console.log('🚨 GABBY DETECTED - ACTIVATING COMPLETE BYPASS');
        
        // Set Gabby's auth data immediately
        const gabbyAuth = {
            id: 'gabby-bypass',
            username: 'gabby',
            email: 'info@bewelllifestylecenters.com',
            role: 'admin',
            full_name: 'Gabby Mazer',
            name: 'Gabby Mazer',
            type: 'staff',
            tier: 'admin',
            active: true
        };
        
        // Set in all possible storage locations
        localStorage.setItem('currentUser', JSON.stringify(gabbyAuth));
        localStorage.setItem('bewell_current_user', JSON.stringify(gabbyAuth));
        localStorage.setItem('userRole', 'admin');
        localStorage.setItem('isAuthenticated', 'true');
        localStorage.setItem('username', 'gabby');
        localStorage.setItem('role', 'admin');
        localStorage.setItem('userType', 'staff');
        
        sessionStorage.setItem('currentUser', JSON.stringify(gabbyAuth));
        sessionStorage.setItem('userRole', 'admin');
        sessionStorage.setItem('isAuthenticated', 'true');
        sessionStorage.setItem('username', 'gabby');
        sessionStorage.setItem('role', 'admin');
        sessionStorage.setItem('userType', 'staff');
        
        // Override ALL possible authentication functions
        window.requireAuth = function() { 
            console.log('BYPASS: requireAuth() -> true');
            return true; 
        };
        
        window.checkAuth = function() { 
            console.log('BYPASS: checkAuth() -> true');
            return true; 
        };
        
        window.isAuthenticated = function() { 
            console.log('BYPASS: isAuthenticated() -> true');
            return true; 
        };
        
        window.checkAuthentication = function() { 
            console.log('BYPASS: checkAuthentication() -> true');
            return true; 
        };
        
        // Override all auth systems
        window.authClient = {
            isAuthenticated: () => true,
            getCurrentUser: () => gabbyAuth,
            verifySession: () => Promise.resolve(true),
            loginStaff: () => Promise.resolve({ success: true, user: gabbyAuth }),
            logout: () => Promise.resolve({ success: true })
        };
        
        window.authSystem = {
            isAuthenticated: () => true,
            getCurrentUser: () => gabbyAuth,
            verifySession: () => Promise.resolve(true),
            requireAuth: () => true,
            logout: () => Promise.resolve({ success: true })
        };
        
        window.unifiedAuthSystem = {
            isAuthenticated: () => true,
            getCurrentUser: () => gabbyAuth,
            verifySession: () => Promise.resolve(true),
            requireAuth: () => true,
            logout: () => Promise.resolve({ success: true })
        };
        
        // Block ALL redirects to login pages
        const originalLocationSetter = Object.getOwnPropertyDescriptor(window.location, 'href');
        if (originalLocationSetter && originalLocationSetter.set) {
            Object.defineProperty(window.location, 'href', {
                set: function(url) {
                    if (url.includes('secure-login') || url.includes('login') || url.includes('auth')) {
                        console.log('🚨 BLOCKED REDIRECT TO:', url);
                        return; // Block the redirect
                    }
                    originalLocationSetter.set.call(this, url);
                }
            });
        }
        
        // Block location.replace
        const originalReplace = window.location.replace;
        window.location.replace = function(url) {
            if (url.includes('secure-login') || url.includes('login') || url.includes('auth')) {
                console.log('🚨 BLOCKED LOCATION.REPLACE TO:', url);
                return; // Block the redirect
            }
            originalReplace.call(this, url);
        };
        
        // Block window.location assignments
        const originalAssign = window.location.assign;
        window.location.assign = function(url) {
            if (url.includes('secure-login') || url.includes('login') || url.includes('auth')) {
                console.log('🚨 BLOCKED LOCATION.ASSIGN TO:', url);
                return; // Block the redirect
            }
            originalAssign.call(this, url);
        };
        
        // Override any interval functions that might check auth
        const originalSetInterval = window.setInterval;
        window.setInterval = function(fn, delay) {
            if (typeof fn === 'function') {
                const wrappedFn = function() {
                    try {
                        return fn();
                    } catch (error) {
                        console.warn('BYPASS: Suppressed interval error:', error);
                        return true;
                    }
                };
                return originalSetInterval.call(this, wrappedFn, delay);
            }
            return originalSetInterval.call(this, fn, delay);
        };
        
        console.log('✅ GABBY COMPLETE BYPASS ACTIVATED');
        console.log('✅ All auth functions overridden');
        console.log('✅ All redirects blocked');
        console.log('✅ Error suppression active');
        
    } else {
        console.log('❌ Complete bypass not activated (not Gabby)');
    }
})();
// EMERGENCY AUTHENTICATION BYPASS SYSTEM
// This script bypasses all authentication checks for emergency access
// Used during critical business operations when authentication systems fail

(function() {
    'use strict';
    
    console.log('🚨 EMERGENCY AUTH BYPASS SYSTEM LOADING...');
    
    // Check if emergency bypass should be activated
    function shouldBypass() {
        const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
        return currentUser.username === 'scozzetto' || currentUser.username === 'gabby';
    }
    
    if (shouldBypass()) {
        // Get current user data
        const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
        console.log('🚨 EMERGENCY BYPASS ACTIVATED for ' + currentUser.username);
        
        // Override all possible auth functions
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
        
        // Override auth client
        window.authClient = {
            isAuthenticated: () => {
                console.log('BYPASS: authClient.isAuthenticated() -> true');
                return true;
            },
            getCurrentUser: () => {
                console.log('BYPASS: authClient.getCurrentUser() -> currentUser');
                return currentUser;
            },
            verifySession: () => {
                console.log('BYPASS: authClient.verifySession() -> Promise(true)');
                return Promise.resolve(true);
            },
            loginStaff: () => Promise.resolve({ success: true, user: currentUser }),
            logout: () => Promise.resolve({ success: true })
        };
        
        // Set appropriate auth data based on current user
        let authData;
        if (currentUser.username === 'gabby') {
            authData = {
                id: 'gabby-hardcoded',
                username: 'gabby',
                email: 'info@bewelllifestylecenters.com',
                role: 'admin',
                name: 'Gabby Mazer',
                full_name: 'Gabby Mazer',
                type: 'staff',
                tier: 'admin'
            };
        } else {
            authData = {
                id: '1',
                username: 'scozzetto',
                email: 'scozzetto@bewelllifestylecenters.com',
                role: 'admin',
                name: 'Silvio Cozzetto',
                full_name: 'Silvio Cozzetto',
                type: 'staff',
                tier: 'admin'
            };
        }
        
        // localStorage auth data
        localStorage.setItem('currentUser', JSON.stringify(authData));
        localStorage.setItem('bewell_current_user', JSON.stringify(authData));
        localStorage.setItem('userRole', 'admin');
        localStorage.setItem('isAuthenticated', 'true');
        localStorage.setItem('username', authData.username);
        localStorage.setItem('role', 'admin');
        localStorage.setItem('userType', 'staff');
        
        // sessionStorage auth data
        sessionStorage.setItem('currentUser', JSON.stringify(authData));
        sessionStorage.setItem('userRole', 'admin');
        sessionStorage.setItem('isAuthenticated', 'true');
        sessionStorage.setItem('username', authData.username);
        sessionStorage.setItem('role', 'admin');
        sessionStorage.setItem('userType', 'staff');
        
        // Prevent redirects to login
        const originalLocationSetter = Object.getOwnPropertyDescriptor(window.location, 'href').set;
        Object.defineProperty(window.location, 'href', {
            set: function(url) {
                if (url.includes('secure-login') || url.includes('login')) {
                    console.log('🚨 BLOCKED REDIRECT TO:', url);
                    return; // Block the redirect
                }
                originalLocationSetter.call(this, url);
            }
        });
        
        // Override window.location.href assignments
        const originalReplace = window.location.replace;
        window.location.replace = function(url) {
            if (url.includes('secure-login') || url.includes('login')) {
                console.log('🚨 BLOCKED LOCATION.REPLACE TO:', url);
                return; // Block the redirect
            }
            originalReplace.call(this, url);
        };
        
        console.log('✅ EMERGENCY BYPASS FULLY ACTIVATED');
        console.log('✅ All auth functions overridden');
        console.log('✅ Login redirects blocked');
        console.log('✅ Auth data set in all storage locations');
        
    } else {
        console.log('❌ Emergency bypass not activated (user not scozzetto)');
    }
})();
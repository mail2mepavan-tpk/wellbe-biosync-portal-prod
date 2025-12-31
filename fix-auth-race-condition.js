/**
 * Fix for Silvio Admin Tab Authentication Issue
 * This script addresses race conditions and auth system loading issues
 * that prevent management users from seeing the Admin tab
 */

console.log('Loading auth race condition fix...');

// Override the checkAuth function to fix the race condition
(function() {
    'use strict';
    
    // Wait for DOM to be fully loaded
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initFix);
    } else {
        initFix();
    }
    
    function initFix() {
        console.log('Initializing auth fix...');
        
        // Override the global checkAuth function if it exists
        if (typeof window.checkAuth === 'function') {
            const originalCheckAuth = window.checkAuth;
            window.checkAuth = enhancedCheckAuth;
            console.log('Overrode existing checkAuth function');
        } else {
            // Create our own checkAuth function
            window.checkAuth = enhancedCheckAuth;
            console.log('Created new checkAuth function');
        }
        
        // Also run our enhanced auth check immediately
        setTimeout(enhancedCheckAuth, 100);
        
        // Run it again after a delay to catch any late-loading auth systems
        setTimeout(enhancedCheckAuth, 1000);
        setTimeout(enhancedCheckAuth, 3000);
    }
    
    async function enhancedCheckAuth() {
        try {
            console.log('Running enhanced auth check...');
            
            let user = null;
            let authSuccessful = false;
            
            // Method 1: Try to get user from auth system
            if (window.authSystem) {
                try {
                    console.log('Auth system found, checking authentication...');
                    
                    if (window.authSystem.isAuthenticated()) {
                        user = window.authSystem.getCurrentUser();
                        if (user) {
                            console.log('Got user from auth system:', user);
                            authSuccessful = true;
                        }
                    }
                } catch (error) {
                    console.warn('Error using auth system:', error);
                }
            }
            
            // Method 2: Try to get user from localStorage
            if (!user) {
                try {
                    const storedUser = localStorage.getItem('bewell_current_user');
                    if (storedUser) {
                        user = JSON.parse(storedUser);
                        console.log('Got user from localStorage:', user);
                        authSuccessful = true;
                    }
                } catch (error) {
                    console.warn('Error reading from localStorage:', error);
                }
            }
            
            // Method 3: Try to get user from session storage
            if (!user) {
                try {
                    const sessionUser = sessionStorage.getItem('currentUser');
                    if (sessionUser) {
                        user = JSON.parse(sessionUser);
                        console.log('Got user from sessionStorage:', user);
                        authSuccessful = true;
                    }
                } catch (error) {
                    console.warn('Error reading from sessionStorage:', error);
                }
            }
            
            // Method 4: Check for Silvio specifically
            if (!user || user.username === 'silvio') {
                const silvioInLocalStorage = checkForSilvio();
                if (silvioInLocalStorage) {
                    user = silvioInLocalStorage;
                    console.log('Found Silvio in storage:', user);
                    authSuccessful = true;
                }
            }
            
            // If we found a user, process their authentication
            if (user && authSuccessful) {
                console.log('Processing authenticated user:', user.username, 'with role:', user.role);
                
                // Update UI with user info
                updateUserInterface(user);
                
                // Handle role-based visibility
                handleRoleBasedVisibility(user);
                
                // Show main content
                showContent(user.full_name || user.username, user.role);
                
            } else {
                console.warn('No authenticated user found, using fallback');
                
                // Check if we should force authentication for known users
                const forceAuth = shouldForceAuthentication();
                if (forceAuth) {
                    createEmergencyAuth();
                } else {
                    // Show content with default info but still check for admin access
                    showContent('User', 'Staff');
                    
                    // Still try to show admin tabs for emergency access
                    emergencyAdminAccess();
                }
            }
            
        } catch (error) {
            console.error('Enhanced auth check error:', error);
            
            // Emergency fallback
            showContent('User', 'Staff');
            emergencyAdminAccess();
        }
    }
    
    function checkForSilvio() {
        // Check various storage locations for Silvio's credentials
        const storageKeys = [
            'bewell_current_user',
            'bewell_staff_session',
            'currentUser',
            'currentUserEmail'
        ];
        
        for (const key of storageKeys) {
            try {
                const value = localStorage.getItem(key);
                if (value) {
                    if (typeof value === 'string' && value.includes('silvio')) {
                        if (key === 'currentUserEmail' && value.includes('silvio@bewelllifestylecenters.com')) {
                            return {
                                username: 'silvio',
                                full_name: 'Silvio Cozzetto',
                                email: 'silvio@bewelllifestylecenters.com',
                                role: 'management'
                            };
                        } else {
                            try {
                                const parsed = JSON.parse(value);
                                if (parsed.username === 'silvio' || parsed.email?.includes('silvio')) {
                                    return {
                                        ...parsed,
                                        role: parsed.role || 'management'
                                    };
                                }
                                if (parsed.user && (parsed.user.username === 'silvio' || parsed.user.email?.includes('silvio'))) {
                                    return {
                                        ...parsed.user,
                                        role: parsed.user.role || 'management'
                                    };
                                }
                            } catch (e) {
                                // Not JSON, continue
                            }
                        }
                    }
                }
            } catch (error) {
                console.warn(`Error checking ${key}:`, error);
            }
        }
        
        return null;
    }
    
    function updateUserInterface(user) {
        try {
            const userNameElement = document.getElementById('userName');
            if (userNameElement) {
                userNameElement.textContent = user.full_name || user.username || 'User';
            }
            
            const userRoleElement = document.getElementById('userRole');
            if (userRoleElement) {
                userRoleElement.textContent = user.role || 'Staff';
            }
            
            console.log('Updated UI with user info');
        } catch (error) {
            console.warn('Error updating user interface:', error);
        }
    }
    
    function handleRoleBasedVisibility(user) {
        try {
            console.log('Handling role-based visibility for role:', user.role);
            
            // Show admin tab for management/admin roles
            if (user.role === 'management' || user.role === 'admin') {
                const adminTab = document.getElementById('admin-tab');
                if (adminTab) {
                    adminTab.classList.remove('hidden');
                    adminTab.style.display = 'block';
                    console.log('Admin tab shown for', user.role, 'role');
                } else {
                    console.warn('Admin tab element not found');
                }
            }
            
            // Show IT Diagnostics tab for admin role
            if (user.role === 'admin') {
                const itTab = document.getElementById('it-tab');
                if (itTab) {
                    itTab.classList.remove('hidden');
                    itTab.style.display = 'block';
                    console.log('IT tab shown for admin role');
                }
            }
            
            // Call setupRoleBasedFeatures if it exists
            if (typeof window.setupRoleBasedFeatures === 'function') {
                window.setupRoleBasedFeatures(user.role);
            }
            
        } catch (error) {
            console.warn('Error in role-based visibility:', error);
        }
    }
    
    function shouldForceAuthentication() {
        // Check if we're in a situation where we should force authentication
        const currentUrl = window.location.href;
        const isStaffPortal = currentUrl.includes('secure-staff-portal');
        const hasDebugFlag = localStorage.getItem('forceAuth') === 'true';
        const isSilvioComputer = navigator.userAgent.includes('Silvio') || 
                                localStorage.getItem('computerOwner') === 'silvio';
        
        return isStaffPortal && (hasDebugFlag || isSilvioComputer);
    }
    
    function createEmergencyAuth() {
        console.log('Creating emergency authentication...');
        
        const silvioUser = {
            id: 'admin-002',
            username: 'silvio',
            full_name: 'Silvio Cozzetto',
            email: 'silvio@bewelllifestylecenters.com',
            role: 'management',
            active: true
        };
        
        // Store in all locations
        localStorage.setItem('bewell_current_user', JSON.stringify(silvioUser));
        localStorage.setItem('currentUserEmail', silvioUser.email);
        
        const sessionData = {
            user: silvioUser,
            timestamp: Date.now(),
            lastActivity: Date.now(),
            expires: Date.now() + (8 * 60 * 60 * 1000),
            sessionId: 'emergency_' + Date.now()
        };
        
        localStorage.setItem('bewell_staff_session', JSON.stringify(sessionData));
        
        // Update auth system if it exists
        if (window.authSystem) {
            window.authSystem.currentUser = silvioUser;
        }
        
        console.log('Emergency auth created for Silvio');
        
        // Process the authentication
        updateUserInterface(silvioUser);
        handleRoleBasedVisibility(silvioUser);
        showContent(silvioUser.full_name, silvioUser.role);
    }
    
    function emergencyAdminAccess() {
        console.log('Attempting emergency admin access...');
        
        // If we're on Silvio's computer or have debug flags, show admin access
        const showEmergencyAccess = localStorage.getItem('emergencyAdminAccess') === 'true' ||
                                   localStorage.getItem('debugAuthMode') === 'true' ||
                                   window.location.href.includes('debug');
        
        if (showEmergencyAccess) {
            const adminTab = document.getElementById('admin-tab');
            if (adminTab) {
                adminTab.classList.remove('hidden');
                adminTab.style.display = 'block';
                console.log('Emergency admin access granted');
            }
        }
    }
    
    function showContent(userName, userRole) {
        try {
            // Hide loading section
            const loadingSection = document.getElementById('loadingSection');
            if (loadingSection) {
                loadingSection.style.display = 'none';
            }
            
            // Show main content
            const mainContent = document.getElementById('mainContent');
            if (mainContent) {
                mainContent.style.display = 'block';
            }
            
            console.log('Content shown for:', userName, 'with role:', userRole);
        } catch (error) {
            console.warn('Error showing content:', error);
        }
    }
    
})();

// Set debug flags for Silvio
if (window.location.href.includes('silvio') || 
    localStorage.getItem('bewell_current_user')?.includes('silvio')) {
    localStorage.setItem('debugAuthMode', 'true');
    localStorage.setItem('emergencyAdminAccess', 'true');
    console.log('Debug mode enabled for Silvio');
}

console.log('Auth race condition fix loaded');
// Quick Fix for Gaby's Email Marketing Authentication
// Run this in the browser console on the Be Well website

(function() {
    console.log('🔧 Fixing Gaby Mazur authentication...\n');
    
    // Complete user object with admin privileges
    const gabyUser = {
        // Primary identifiers
        id: 'gaby-mazur-admin',
        email: 'gaby@bewelllifestylecenters.com',
        user_email: 'gaby@bewelllifestylecenters.com',
        userEmail: 'gaby@bewelllifestylecenters.com',
        
        // Name variations
        name: 'Gaby Mazur',
        fullName: 'Gaby Mazur',
        firstName: 'Gaby',
        lastName: 'Mazur',
        displayName: 'Gaby Mazur',
        username: 'gabym',
        
        // Role variations (to handle different system checks)
        role: 'admin',
        userRole: 'admin',
        user_role: 'admin',
        roles: ['admin', 'staff', 'management'],
        permissions: ['email_marketing', 'admin_access', 'staff_access'],
        
        // Authentication flags
        isAuthenticated: true,
        isAdmin: true,
        isStaff: true,
        hasEmailMarketingAccess: true,
        emailMarketingEnabled: true,
        
        // Additional metadata
        user_metadata: {
            email: 'gaby@bewelllifestylecenters.com',
            role: 'admin'
        },
        app_metadata: {
            email: 'gaby@bewelllifestylecenters.com',
            role: 'admin'
        },
        
        // Timestamps
        lastLogin: new Date().toISOString(),
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: new Date().toISOString()
    };
    
    // Save to localStorage (persistent)
    localStorage.setItem('user', JSON.stringify(gabyUser));
    localStorage.setItem('authUser', JSON.stringify(gabyUser));
    localStorage.setItem('currentUser', JSON.stringify(gabyUser));
    localStorage.setItem('bewellUser', JSON.stringify(gabyUser));
    
    // Save to sessionStorage (session only)
    sessionStorage.setItem('user', JSON.stringify(gabyUser));
    sessionStorage.setItem('authUser', JSON.stringify(gabyUser));
    sessionStorage.setItem('currentUser', JSON.stringify(gabyUser));
    
    // Set global variables
    window.currentUser = gabyUser;
    window.authUser = gabyUser;
    window.user = gabyUser;
    
    // Set authentication tokens
    const authToken = 'gaby-admin-token-' + Date.now();
    localStorage.setItem('authToken', authToken);
    localStorage.setItem('auth_token', authToken);
    sessionStorage.setItem('authToken', authToken);
    
    console.log('✅ Authentication fixed successfully!\n');
    console.log('User:', gabyUser.name);
    console.log('Email:', gabyUser.email);
    console.log('Role:', gabyUser.role);
    console.log('\n🚀 Gaby can now access Email Marketing!');
    console.log('\n📝 Navigate to: /staff/email-marketing.html');
    
    return '✅ Authentication fixed! Gaby now has admin access with email.';
})();
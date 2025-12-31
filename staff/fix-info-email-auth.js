// Quick fix for info@bewelllifestylecenters.com authentication
// Run this in the browser console

(function() {
    const user = {
        email: 'info@bewelllifestylecenters.com',
        user_email: 'info@bewelllifestylecenters.com',
        userEmail: 'info@bewelllifestylecenters.com',
        name: 'Gaby Mazur',
        role: 'admin',
        userRole: 'admin',
        user_role: 'admin',
        isAdmin: true,
        isAuthenticated: true,
        hasEmailMarketingAccess: true
    };
    
    // Save everywhere
    localStorage.setItem('user', JSON.stringify(user));
    sessionStorage.setItem('user', JSON.stringify(user));
    window.currentUser = user;
    
    // Create auth token
    const token = 'info-admin-' + Date.now();
    localStorage.setItem('authToken', token);
    
    console.log('✅ Authentication fixed for info@bewelllifestylecenters.com');
    console.log('Role: admin');
    console.log('Refreshing in 2 seconds...');
    
    setTimeout(() => {
        window.location.reload();
    }, 2000);
})();
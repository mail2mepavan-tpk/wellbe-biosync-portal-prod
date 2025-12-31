// Quick Console Command to Upgrade Silvio to Admin Role
// Copy and paste this entire block into the browser console on the Staff Portal

console.log('🚀 Upgrading Silvio to Admin Role...');

// Create admin user data
const adminSilvio = {
    id: 'admin-001',
    username: 'silvio',
    full_name: 'Silvio Cozzetto',
    email: 'silvio@bewelllifestylecenters.com',
    role: 'admin',
    user_id: '1',
    active: true,
    authenticated: true,
    permissions: [
        'admin_access',
        'it_diagnostics', 
        'system_settings',
        'user_management',
        'database_admin',
        'marketing_admin',
        'billing_admin'
    ]
};

// Update all storage locations
localStorage.setItem('bewell_user', JSON.stringify(adminSilvio));
localStorage.setItem('bewell_current_user', JSON.stringify(adminSilvio));
localStorage.setItem('bewell_authenticated', 'true');

// Set session data
const sessionData = {
    user: adminSilvio,
    authenticated: true,
    loginTime: new Date().toISOString()
};
localStorage.setItem('bewell_staff_session', JSON.stringify(sessionData));

// Update role display in header
const userRole = document.getElementById('userRole');
if (userRole) {
    userRole.textContent = 'admin';
    console.log('✅ Header role updated to admin');
}

// Show admin tab
const adminTab = document.getElementById('admin-tab');
if (adminTab) {
    adminTab.classList.remove('hidden');
    adminTab.style.display = 'block';
    console.log('✅ Admin tab made visible');
}

// Show IT Diagnostics tab (admin only)
const itTab = document.getElementById('it-tab');
if (itTab) {
    itTab.classList.remove('hidden');
    itTab.style.display = 'block';
    console.log('✅ IT Diagnostics tab made visible');
}

// Show all admin-only elements
document.querySelectorAll('.admin-only').forEach(element => {
    element.style.display = 'block';
});

console.log('🎉 Silvio successfully upgraded to Admin role!');
console.log('📊 New role permissions:', adminSilvio.permissions);
console.log('🔄 Reload the page to see all changes take effect.');

// Optional: Auto-reload
if (confirm('✅ Upgrade complete! Reload page to see all admin features?')) {
    location.reload();
}
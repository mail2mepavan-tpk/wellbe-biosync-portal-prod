// Quick Admin Access Fix Script for Be Well Staff Portal
// Run this in browser console on the secure-staff-portal.html page

console.log('🔧 Be Well Admin Access Fix Script');
console.log('===================================');

// Function to force show admin tab
function forceShowAdminTab() {
    const adminTab = document.getElementById('admin-tab');
    if (adminTab) {
        adminTab.classList.remove('hidden');
        adminTab.style.display = 'block';
        console.log('✅ Admin tab forced visible');
        return true;
    } else {
        console.log('❌ Admin tab element not found');
        return false;
    }
}

// Function to check and fix authentication
function fixAuthentication() {
    console.log('🔍 Checking current authentication...');
    
    try {
        const currentUser = JSON.parse(localStorage.getItem('bewell_user') || '{}');
        console.log('Current user data:', currentUser);
        
        // Set correct user data for Silvio with management role
        const userData = {
            username: 'silvio',
            full_name: 'Silvio Cozzetto', 
            email: 'sjc543@gmail.com',
            role: 'management',
            user_id: '1',
            authenticated: true
        };
        
        localStorage.setItem('bewell_user', JSON.stringify(userData));
        localStorage.setItem('bewell_authenticated', 'true');
        
        console.log('✅ Authentication data updated:', userData);
        
        // Update display
        const userName = document.getElementById('userName');
        const userRole = document.getElementById('userRole');
        
        if (userName) userName.textContent = userData.full_name;
        if (userRole) userRole.textContent = userData.role;
        
        return true;
    } catch (error) {
        console.error('❌ Error fixing authentication:', error);
        return false;
    }
}

// Function to apply role-based features
function applyRoleFeatures() {
    console.log('🔧 Applying role-based features...');
    
    const user = JSON.parse(localStorage.getItem('bewell_user') || '{}');
    
    // Show admin tab for management/admin roles
    if (user.role === 'management' || user.role === 'admin') {
        const adminTab = document.getElementById('admin-tab');
        if (adminTab) {
            adminTab.classList.remove('hidden');
            console.log('✅ Admin tab shown for role:', user.role);
        }
    }
    
    // Show IT tab for admin role
    if (user.role === 'admin') {
        const itTab = document.getElementById('it-tab');
        if (itTab) {
            itTab.classList.remove('hidden');
            console.log('✅ IT tab shown for admin role');
        }
    }
}

// Main fix function
function runAdminFix() {
    console.log('🚀 Running complete admin access fix...');
    
    // Step 1: Fix authentication
    const authFixed = fixAuthentication();
    if (!authFixed) {
        console.log('❌ Authentication fix failed');
        return false;
    }
    
    // Step 2: Apply role features
    applyRoleFeatures();
    
    // Step 3: Force show admin tab
    const tabShown = forceShowAdminTab();
    
    // Step 4: Check if admin section exists
    const adminSection = document.getElementById('admin');
    if (adminSection) {
        console.log('✅ Admin section found in DOM');
    } else {
        console.log('❌ Admin section not found in DOM');
    }
    
    console.log('🎉 Admin fix complete!');
    console.log('The Admin tab should now be visible in the navigation.');
    
    return true;
}

// Check if we're on the right page
if (window.location.href.includes('secure-staff-portal.html')) {
    console.log('📍 On staff portal page - running fix...');
    runAdminFix();
} else {
    console.log('⚠️  Not on staff portal page. Navigate to secure-staff-portal.html first.');
}

// Export functions for manual use
window.beWellAdminFix = {
    runFix: runAdminFix,
    forceShowTab: forceShowAdminTab,
    fixAuth: fixAuthentication,
    applyRoles: applyRoleFeatures
};

console.log('💡 Available manual functions:');
console.log('- beWellAdminFix.runFix() - Run complete fix');
console.log('- beWellAdminFix.forceShowTab() - Just show the tab');
console.log('- beWellAdminFix.fixAuth() - Fix authentication');
console.log('- beWellAdminFix.applyRoles() - Apply role permissions');
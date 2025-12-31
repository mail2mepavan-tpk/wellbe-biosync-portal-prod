// Marketing R&D System - Authentication & Permissions
// Version: 1.0.0

// Permission definitions
const PERMISSIONS = {
    staff: {
        events: {
            view: true,
            create: true,
            edit: 'own',
            delete: false,
            export: false
        },
        ideas: {
            view: true,
            create: true,
            edit: 'own',
            delete: false,
            vote: true,
            changeStatus: false
        },
        sops: {
            view: true,
            create: false,
            edit: false,
            delete: false,
            download: true
        },
        analytics: {
            view: true,
            create: false,
            edit: false,
            delete: false,
            export: false
        },
        notes: {
            view: 'public',
            create: true,
            edit: 'own',
            delete: 'own'
        }
    },
    management: {
        events: {
            view: true,
            create: true,
            edit: true,
            delete: true,
            export: true
        },
        ideas: {
            view: true,
            create: true,
            edit: true,
            delete: true,
            vote: true,
            changeStatus: true
        },
        sops: {
            view: true,
            create: true,
            edit: true,
            delete: true,
            download: true,
            approve: true
        },
        analytics: {
            view: true,
            create: true,
            edit: true,
            delete: true,
            export: true
        },
        notes: {
            view: true,
            create: true,
            edit: true,
            delete: true
        }
    },
    admin: {
        all: true
    }
};

// Get current user
function getCurrentUser() {
    try {
        const userStr = localStorage.getItem('bewell_current_user');
        if (!userStr) return null;
        return JSON.parse(userStr);
    } catch (e) {
        console.error('Error getting current user:', e);
        return null;
    }
}

// Check if user has permission
function hasPermission(module, action, itemOwnerId = null) {
    const user = getCurrentUser();
    if (!user) return false;
    
    // Admin has all permissions
    if (user.role === 'admin') return true;
    
    // Check role permissions
    const rolePerms = PERMISSIONS[user.role];
    if (!rolePerms) return false;
    
    // Check module permissions
    const modulePerms = rolePerms[module];
    if (!modulePerms) return false;
    
    // Check specific action
    const permission = modulePerms[action];
    
    // Handle 'own' permission type
    if (permission === 'own') {
        return itemOwnerId === user.email;
    }
    
    return permission === true;
}

// Check if user has role
function hasRole(roles) {
    const user = getCurrentUser();
    if (!user) return false;
    
    if (Array.isArray(roles)) {
        return roles.includes(user.role);
    }
    return user.role === roles;
}

// Apply UI permissions
function applyUIPermissions() {
    const user = getCurrentUser();
    if (!user) {
        // Redirect to login if no user
        if (!window.location.pathname.includes('preview')) {
            window.location.href = '/secure-login.html?redirect=' + encodeURIComponent(window.location.pathname);
        }
        return;
    }
    
    // Hide/show elements based on permissions
    document.querySelectorAll('[data-permission]').forEach(element => {
        const [module, action] = element.dataset.permission.split(':');
        if (!hasPermission(module, action)) {
            element.style.display = 'none';
        }
    });
    
    // Disable elements based on permissions
    document.querySelectorAll('[data-permission-disable]').forEach(element => {
        const [module, action] = element.dataset.permissionDisable.split(':');
        if (!hasPermission(module, action)) {
            element.disabled = true;
            element.classList.add('disabled');
            element.title = 'You do not have permission for this action';
        }
    });
    
    // Show role-specific elements
    document.querySelectorAll('[data-role]').forEach(element => {
        const roles = element.dataset.role.split(',');
        if (!hasRole(roles)) {
            element.style.display = 'none';
        }
    });
    
    // Update user info display
    updateUserDisplay();
}

// Update user display in UI
function updateUserDisplay() {
    const user = getCurrentUser();
    if (!user) return;
    
    // Update username displays
    document.querySelectorAll('.username-display').forEach(element => {
        element.textContent = user.name || user.username;
    });
    
    // Update role badge
    document.querySelectorAll('.role-badge').forEach(element => {
        element.textContent = user.role.toUpperCase();
        element.className = 'role-badge role-' + user.role;
    });
    
    // Update location display
    document.querySelectorAll('.location-display').forEach(element => {
        const location = MARKETING_CONFIG.LOCATIONS.find(l => l.value === user.location);
        element.textContent = location ? location.label : 'All Locations';
    });
}

// Sandbox role switcher
function switchSandboxRole(role) {
    if (!MARKETING_CONFIG.SANDBOX_MODE) return;
    
    const user = SANDBOX_USERS[role];
    if (!user) return;
    
    localStorage.setItem('bewell_current_user', JSON.stringify(user));
    location.reload();
}

// Initialize auth UI
function initializeAuthUI() {
    // Add sandbox controls if in sandbox mode
    if (MARKETING_CONFIG.SANDBOX_MODE && MARKETING_CONFIG.SHOW_ROLE_SWITCHER) {
        addSandboxRoleSwitcher();
    }
    
    // Apply permissions
    applyUIPermissions();
    
    // Add logout handler
    document.querySelectorAll('.logout-btn').forEach(btn => {
        btn.addEventListener('click', handleLogout);
    });
}

// Add sandbox role switcher
function addSandboxRoleSwitcher() {
    const headerControls = document.querySelector('.header-buttons') || document.querySelector('.header-controls');
    if (!headerControls) return;
    
    const switcher = document.createElement('select');
    switcher.className = 'sandbox-role-switcher';
    switcher.innerHTML = `
        <option value="">Switch Role (Sandbox)</option>
        <option value="staff">Staff View</option>
        <option value="manager">Manager View</option>
        <option value="admin">Admin View</option>
    `;
    
    switcher.addEventListener('change', (e) => {
        if (e.target.value) {
            switchSandboxRole(e.target.value);
        }
    });
    
    headerControls.insertBefore(switcher, headerControls.firstChild);
}

// Handle logout
function handleLogout() {
    if (MARKETING_CONFIG.SANDBOX_MODE) {
        alert('Logout disabled in sandbox mode. Use role switcher instead.');
        return;
    }
    
    localStorage.removeItem('bewell_current_user');
    window.location.href = '/secure-login.html';
}

// Export functions for use in other modules
window.MarketingAuth = {
    getCurrentUser,
    hasPermission,
    hasRole,
    applyUIPermissions,
    switchSandboxRole
};

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', initializeAuthUI);
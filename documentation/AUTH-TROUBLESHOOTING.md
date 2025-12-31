# Authentication Troubleshooting Guide

## IT Technical Guide Access Issues

### Problem
Users with admin or IT support roles cannot access the IT Technical Guide viewer at `/documentation/it-technical-guide-viewer.html`

### Symptoms
- Page shows "Loading documentation..." indefinitely
- Console errors: "SecureAuthClient not found after script load"
- Access denied even when logged in as admin

### Root Cause
The IT Technical Guide viewer was using a different, more complex authentication system than the rest of the application, causing timing and loading issues.

### Solution
Simplify authentication to match the IT dashboard approach using localStorage checks.

### Technical Details

#### What Was Wrong
1. The viewer tried to dynamically load `secure-auth-client.js`
2. It expected `window.SecureAuthClient` class to be available
3. The script only created `window.authClient` instance, not the class
4. Complex promise chains and timeouts made debugging difficult

#### The Fix
Replace complex authentication with simple localStorage check:

```javascript
async function checkAuth() {
    try {
        const userData = localStorage.getItem('bewell_current_user');
        if (!userData) {
            showAccessDenied();
            return false;
        }
        
        const user = JSON.parse(userData);
        const userRole = user.role ? user.role.toLowerCase() : '';
        
        // Only allow admin or IT Support roles
        if (userRole !== 'admin' && userRole !== 'it support') {
            showAccessDenied();
            return false;
        }
        
        return true;
    } catch (error) {
        console.error('Auth check error:', error);
        showAccessDenied();
        return false;
    }
}
```

### Key Principles
1. **Consistency**: Use the same auth method across all admin tools
2. **Simplicity**: localStorage checks are reliable and immediate
3. **No Dynamic Loading**: Avoid complex script loading for auth checks

### Testing
1. Log in as admin or IT support role
2. Navigate to IT dashboard
3. Click on "IT Technical Guide" link
4. Document should load immediately

### Related Files
- `/documentation/it-technical-guide-viewer.html` - The viewer page
- `/it-dashboard.html` - Uses same auth pattern
- `/secure-auth-client.js` - Authentication client (not needed for simple checks)

### Commit Reference
Fixed in commit: `7f286e6` - "Fix IT Technical Guide authentication - simplified to use localStorage check like IT dashboard"
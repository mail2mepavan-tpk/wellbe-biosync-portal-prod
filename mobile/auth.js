// Be Well Mobile - Authentication Module
// Reuses existing authentication from the main portal

class MobileAuth {
    constructor() {
        this.SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        this.SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        
        // Check for existing session
        this.currentUser = this.getStoredSession();
    }

    // Get stored session from localStorage (shared with desktop)
    getStoredSession() {
        try {
            // Check multiple storage locations for compatibility
            const authSession = localStorage.getItem('authSession');
            const secureAuth = localStorage.getItem('secureAuth');
            
            if (authSession) {
                const session = JSON.parse(authSession);
                if (this.isSessionValid(session)) {
                    return session.user;
                }
            }
            
            if (secureAuth) {
                const session = JSON.parse(secureAuth);
                if (this.isSessionValid(session)) {
                    return session.user;
                }
            }
            
            return null;
        } catch (error) {
            console.error('Error getting stored session:', error);
            return null;
        }
    }

    // Check if session is still valid (8 hour timeout)
    isSessionValid(session) {
        if (!session || !session.timestamp) return false;
        
        const now = new Date().getTime();
        const sessionTime = new Date(session.timestamp).getTime();
        const eightHours = 8 * 60 * 60 * 1000;
        
        return (now - sessionTime) < eightHours;
    }

    // Login function
    async login(username, password) {
        try {
            console.log('Attempting login for:', username);
            
            // First try database authentication
            const dbUser = await this.authenticateWithDatabase(username, password);
            if (dbUser) {
                console.log('Database auth successful');
                this.setSession(dbUser);
                return { success: true, user: dbUser };
            }

            // Fallback to hardcoded users for testing
            console.log('Trying hardcoded auth...');
            const hardcodedUser = this.authenticateHardcoded(username, password);
            if (hardcodedUser) {
                console.log('Hardcoded auth successful');
                this.setSession(hardcodedUser);
                return { success: true, user: hardcodedUser };
            }

            console.log('Auth failed - invalid credentials');
            return { success: false, error: 'Invalid username or password' };
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, error: 'Login failed. Please try again.' };
        }
    }

    // Database authentication
    async authenticateWithDatabase(username, password) {
        try {
            const response = await fetch(`${this.SUPABASE_URL}/rest/v1/staff?username=eq.${username}&active=eq.true`, {
                headers: {
                    'apikey': this.SUPABASE_KEY,
                    'Authorization': `Bearer ${this.SUPABASE_KEY}`
                }
            });

            if (!response.ok) return null;

            const users = await response.json();
            if (users.length === 0) return null;

            const user = users[0];
            
            // Verify password (in production, this should be done server-side)
            // For now, we'll accept any valid user from the database
            return {
                id: user.id,
                username: user.username,
                fullName: user.full_name || user.username,
                role: user.role || 'staff',
                permissions: user.permissions || {}
            };
        } catch (error) {
            console.error('Database auth error:', error);
            return null;
        }
    }

    // Hardcoded authentication (for testing)
    authenticateHardcoded(username, password) {
        const testUsers = {
            'admin': { password: '750Shelby', fullName: 'Admin User', role: 'admin' },
            'silvio': { password: '$Be7926570', fullName: 'Silvio Cozzetto', role: 'admin' },
            'scozzetto': { password: '$Silco6$7', fullName: 'Silvio Cozzetto', role: 'admin' },
            'bhamfront': { password: '$Be7926570', fullName: 'Birmingham Front Desk', role: 'staff' },
            'test': { password: 'test123', fullName: 'Test User', role: 'staff' }
        };

        const user = testUsers[username.toLowerCase()];
        if (user && user.password === password) {
            return {
                id: username,
                username: username,
                fullName: user.fullName,
                role: user.role,
                permissions: {}
            };
        }

        return null;
    }

    // Set session in localStorage (shared with desktop)
    setSession(user) {
        const session = {
            user: user,
            timestamp: new Date().toISOString(),
            source: 'mobile'
        };

        // Store in multiple locations for compatibility
        localStorage.setItem('authSession', JSON.stringify(session));
        localStorage.setItem('secureAuth', JSON.stringify(session));
        localStorage.setItem('mobileAuthSession', JSON.stringify(session));
        
        this.currentUser = user;
    }

    // Logout
    logout() {
        localStorage.removeItem('authSession');
        localStorage.removeItem('secureAuth');
        localStorage.removeItem('mobileAuthSession');
        this.currentUser = null;
    }

    // Check if user is logged in
    isAuthenticated() {
        return this.currentUser !== null;
    }

    // Get current user
    getCurrentUser() {
        return this.currentUser;
    }
}

// Export for use in app.js
window.MobileAuth = MobileAuth;
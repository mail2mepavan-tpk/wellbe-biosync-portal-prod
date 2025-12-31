/**
 * Secure Authentication Client for Be Well
 * Handles authentication with the server
 */
class SecureAuthClient {
    constructor() {
        this.baseUrl = '/.netlify/functions/secure-auth-with-logging';
        this.token = localStorage.getItem('auth_token');
        this.user = null;
        this.sessionId = this.getOrCreateSessionId();
    }

    getOrCreateSessionId() {
        let sessionId = sessionStorage.getItem('session_id');
        if (!sessionId) {
            sessionId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
            sessionStorage.setItem('session_id', sessionId);
        }
        return sessionId;
    }

    getCurrentLocation() {
        return localStorage.getItem('selectedLocation') || 'unknown';
    }

    async loginMember(email, password) {
        try {
            const response = await fetch(this.baseUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    action: 'login',
                    type: 'member',
                    credentials: { email, password },
                    sessionId: this.sessionId,
                    location: this.getCurrentLocation()
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Login failed');
            }

            // Store token and user info
            this.token = data.token;
            this.user = data.user;
            localStorage.setItem('auth_token', data.token);
            localStorage.setItem('user_type', 'member');

            return data;
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        }
    }

    async loginStaff(username, password) {
        try {
            const response = await fetch(this.baseUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    action: 'login',
                    type: 'staff',
                    credentials: { username, password },
                    sessionId: this.sessionId,
                    location: this.getCurrentLocation()
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Login failed');
            }

            // Store token and user info
            this.token = data.token;
            this.user = data.user;
            localStorage.setItem('auth_token', data.token);
            localStorage.setItem('user_type', 'staff');
            
            // Store user data in bewell_current_user format for compatibility
            localStorage.setItem('bewell_current_user', JSON.stringify({
                username: data.user.username,
                email: data.user.email,
                full_name: data.user.name,
                role: data.user.role,
                id: data.user.id
            }));

            return data;
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        }
    }

    async verifySession() {
        if (!this.token) {
            return false;
        }

        try {
            const response = await fetch(this.baseUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.token}`
                },
                credentials: 'include',
                body: JSON.stringify({
                    action: 'verify'
                })
            });

            const data = await response.json();

            if (!response.ok) {
                this.clearAuth();
                return false;
            }

            this.user = data.user;
            
            // Update bewell_current_user in localStorage for compatibility
            if (data.user) {
                localStorage.setItem('bewell_current_user', JSON.stringify({
                    username: data.user.username,
                    email: data.user.email,
                    full_name: data.user.name,
                    role: data.user.role,
                    id: data.user.id
                }));
            }
            
            return true;
        } catch (error) {
            console.error('Verify error:', error);
            this.clearAuth();
            return false;
        }
    }

    async logout() {
        try {
            await fetch(this.baseUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    action: 'logout',
                    sessionId: this.sessionId,
                    location: this.getCurrentLocation()
                })
            });
        } catch (error) {
            console.error('Logout error:', error);
        }

        this.clearAuth();
        window.location.href = '/secure-login.html';
    }

    clearAuth() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_type');
        localStorage.removeItem('bewell_current_user');
    }

    isAuthenticated() {
        return !!this.token;
    }

    getCurrentUser() {
        return this.user;
    }

    getUserType() {
        return localStorage.getItem('user_type');
    }

    redirectToLogin() {
        window.location.href = '/secure-login.html';
    }

    redirectToPortal() {
        const userType = this.getUserType();
        if (userType === 'member') {
            window.location.href = '/secure-member-portal.html';
        } else if (userType === 'staff') {
            window.location.href = '/secure-staff-portal.html';
        } else {
            this.redirectToLogin();
        }
    }

    async resetPassword(type, email) {
        try {
            const response = await fetch(this.baseUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    action: 'reset-password',
                    type: type,
                    credentials: { email }
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Password reset failed');
            }

            return data;
        } catch (error) {
            console.error('Password reset error:', error);
            throw error;
        }
    }

    async confirmPasswordReset(token, newPassword) {
        try {
            const response = await fetch(this.baseUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    action: 'reset-password-confirm',
                    token: token,
                    newPassword: newPassword
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Password reset confirmation failed');
            }

            return data;
        } catch (error) {
            console.error('Password reset confirm error:', error);
            throw error;
        }
    }
}

// Export class to window for other scripts to use
window.SecureAuthClient = SecureAuthClient;

// Create global instance
window.authClient = new SecureAuthClient();
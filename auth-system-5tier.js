/**
 * Extended Authentication System for 5-Tier Permissions
 * Builds on existing auth-system.js to add new tier support
 */

class AuthSystem5Tier extends AuthSystem {
    constructor() {
        super();
        
        // Define 5-tier role mappings
        this.tierMappings = {
            // Legacy to 5-tier mapping
            'management': 'administrative',
            'admin': 'management', 
            'staff': 'general_employee',
            
            // New 5-tier roles
            'administrative': {
                tier: 5,
                name: 'Administrative',
                description: 'Full system access, user management, all permissions',
                badge: 'SUPER ADMIN',
                color: '#e53e3e'
            },
            'management': {
                tier: 4,
                name: 'Management',
                description: 'Operational control, review proposals, most features',
                badge: 'MANAGER',
                color: '#3182ce'
            },
            'general_employee': {
                tier: 3,
                name: 'General Employee',
                description: 'Front desk, basic accounting, patient management',
                badge: 'STAFF',
                color: '#48bb78'
            },
            'accounting': {
                tier: 2,
                name: 'Accounting',
                description: 'View-only access to financial data, print reports',
                badge: 'VIEW ONLY',
                color: '#ed8936'
            },
            'it': {
                tier: 1,
                name: 'IT Support',
                description: 'Code viewer, propose changes, no financial access',
                badge: 'IT SUPPORT',
                color: '#9f7aea'
            }
        };
        
        // IT-specific security settings
        this.itSecurityConfig = {
            require_mfa: false, // Will be true in production
            allowed_file_patterns: ['*.html', '*.js', '*.css'],
            blocked_paths: ['config/', 'secrets/', '.env', 'supabase-client.js'],
            session_timeout: 3600, // 1 hour
            max_proposals_per_day: 20
        };
    }
    
    /**
     * Override getCurrentUser to handle 5-tier system
     */
    getCurrentUser() {
        const user = super.getCurrentUser();
        if (!user) return null;
        
        // Check if 5-tier is enabled
        if (window.featureFlags && window.featureFlags.isEnabled('USE_5TIER_PERMISSIONS', user.username)) {
            // Map legacy role to 5-tier if needed
            if (this.tierMappings[user.role] && typeof this.tierMappings[user.role] === 'string') {
                user.role = this.tierMappings[user.role];
            }
            
            // Add tier information
            const tierInfo = this.tierMappings[user.role];
            if (tierInfo && typeof tierInfo === 'object') {
                user.tier = tierInfo.tier;
                user.role_info = tierInfo;
            }
        }
        
        return user;
    }
    
    /**
     * Check if user has permission for specific action in 5-tier system
     */
    hasPermission5Tier(action, resource = null) {
        const user = this.getCurrentUser();
        if (!user) return false;
        
        const tierInfo = this.tierMappings[user.role];
        if (!tierInfo || typeof tierInfo === 'string') {
            // Fall back to original permission check
            return super.hasActionPermission(action);
        }
        
        // Tier-based permission logic
        switch (action) {
            case 'manage_users':
                return tierInfo.tier >= 5; // Administrative only
                
            case 'review_proposals':
                return tierInfo.tier >= 4; // Management and above
                
            case 'edit_patients':
                return tierInfo.tier >= 3; // General Employee and above
                
            case 'view_accounting':
                return tierInfo.tier >= 2 || user.role === 'accounting';
                
            case 'propose_code_changes':
                return user.role === 'it' || tierInfo.tier >= 5;
                
            case 'access_code_viewer':
                return user.role === 'it' || tierInfo.tier >= 5;
                
            default:
                // Check tier hierarchy for general actions
                const requiredTier = this.getRequiredTierForAction(action);
                return tierInfo.tier >= requiredTier;
        }
    }
    
    /**
     * Get required tier level for an action
     */
    getRequiredTierForAction(action) {
        const actionTiers = {
            'delete': 4,
            'create': 3,
            'edit': 3,
            'view': 2,
            'print': 2,
            'export': 3
        };
        
        return actionTiers[action] || 3; // Default to tier 3
    }
    
    /**
     * Validate IT role access with additional security
     */
    async validateITAccess(context = {}) {
        const user = this.getCurrentUser();
        if (!user || user.role !== 'it') return false;
        
        // Log IT access attempt
        this.logAuthEvent('it_access_attempt', {
            user: user.username,
            context: context,
            ip: this.getClientIP(),
            timestamp: new Date().toISOString()
        });
        
        // Check session timeout for IT users
        const session = this.getSession();
        if (session) {
            const sessionAge = Date.now() - new Date(session.created_at).getTime();
            if (sessionAge > this.itSecurityConfig.session_timeout * 1000) {
                this.logout();
                return false;
            }
        }
        
        // Check daily proposal limit
        if (context.action === 'create_proposal') {
            const today = new Date().toDateString();
            const proposalsToday = this.getITProposalsCount(user.username, today);
            if (proposalsToday >= this.itSecurityConfig.max_proposals_per_day) {
                this.logAuthEvent('it_proposal_limit_exceeded', {
                    user: user.username,
                    count: proposalsToday
                });
                return false;
            }
        }
        
        // Check file access permissions
        if (context.file) {
            if (!this.isFileAllowed(context.file)) {
                this.logAuthEvent('it_file_access_denied', {
                    user: user.username,
                    file: context.file
                });
                return false;
            }
        }
        
        return true;
    }
    
    /**
     * Check if file is allowed for IT access
     */
    isFileAllowed(filePath) {
        // Check blocked paths
        for (const blocked of this.itSecurityConfig.blocked_paths) {
            if (filePath.includes(blocked)) {
                return false;
            }
        }
        
        // Check allowed patterns
        for (const pattern of this.itSecurityConfig.allowed_file_patterns) {
            const regex = new RegExp(pattern.replace('*', '.*'));
            if (regex.test(filePath)) {
                return true;
            }
        }
        
        return false;
    }
    
    /**
     * Get IT proposals count for rate limiting
     */
    getITProposalsCount(username, date) {
        const proposals = JSON.parse(localStorage.getItem('itProposals') || '[]');
        return proposals.filter(p => 
            p.submittedBy === username && 
            new Date(p.submittedAt).toDateString() === date
        ).length;
    }
    
    /**
     * Create audit log entry for 5-tier system
     */
    logAuthEvent5Tier(event, details = {}) {
        const log = {
            id: this.generateId(),
            timestamp: new Date().toISOString(),
            event: event,
            user: this.getCurrentUser()?.username || 'anonymous',
            role: this.getCurrentUser()?.role || 'none',
            tier: this.getCurrentUser()?.tier || 0,
            details: details,
            ip: this.getClientIP(),
            user_agent: navigator.userAgent,
            feature_flags: window.featureFlags?.getStatus() || {}
        };
        
        // Store in enhanced audit log
        const logs = JSON.parse(localStorage.getItem('auth_logs_5tier') || '[]');
        logs.push(log);
        
        // Keep last 1000 entries
        if (logs.length > 1000) {
            logs.splice(0, logs.length - 1000);
        }
        
        localStorage.setItem('auth_logs_5tier', JSON.stringify(logs));
        
        // Also log to original system for compatibility
        super.logAuthEvent(event, details);
        
        return log;
    }
    
    /**
     * Get client IP (placeholder - would use server-side in production)
     */
    getClientIP() {
        return 'client-ip-placeholder';
    }
}

// Initialize if auth system exists
if (window.AuthSystem) {
    window.AuthSystem5Tier = AuthSystem5Tier;
}
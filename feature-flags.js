/**
 * Feature Flag System for Be Well LifeStyle Centers
 * Controls rollout of new features including 5-tier permissions
 */

class FeatureFlagSystem {
    constructor() {
        this.flags = {
            USE_5TIER_PERMISSIONS: {
                enabled: false,
                description: '5-tier permission system (Administrative, Management, General Employee, Accounting, IT)',
                rollout_percentage: 0,
                allowed_users: [],
                excluded_users: [],
                created: '2025-01-26',
                last_modified: new Date().toISOString()
            }
        };
        
        // Load saved flags from localStorage
        this.loadFlags();
    }
    
    loadFlags() {
        try {
            const saved = localStorage.getItem('bewell_feature_flags');
            if (saved) {
                const parsed = JSON.parse(saved);
                // Merge with defaults to ensure all flags exist
                this.flags = { ...this.flags, ...parsed };
            }
        } catch (error) {
            console.error('Error loading feature flags:', error);
        }
    }
    
    saveFlags() {
        try {
            localStorage.setItem('bewell_feature_flags', JSON.stringify(this.flags));
        } catch (error) {
            console.error('Error saving feature flags:', error);
        }
    }
    
    isEnabled(flagName, userId = null) {
        const flag = this.flags[flagName];
        if (!flag) return false;
        
        // Check if user is explicitly excluded
        if (userId && flag.excluded_users.includes(userId)) {
            return false;
        }
        
        // Check if user is explicitly allowed
        if (userId && flag.allowed_users.includes(userId)) {
            return true;
        }
        
        // Check global enable
        if (!flag.enabled) {
            return false;
        }
        
        // Check percentage rollout
        if (userId && flag.rollout_percentage < 100) {
            const hash = this.hashUserId(userId);
            return hash < flag.rollout_percentage;
        }
        
        return flag.enabled;
    }
    
    hashUserId(userId) {
        // Simple hash to number between 0-100 for percentage rollout
        let hash = 0;
        for (let i = 0; i < userId.length; i++) {
            hash = ((hash << 5) - hash) + userId.charCodeAt(i);
            hash = hash & hash;
        }
        return Math.abs(hash % 100);
    }
    
    setFlag(flagName, settings) {
        if (!this.flags[flagName]) {
            console.error(`Unknown feature flag: ${flagName}`);
            return false;
        }
        
        this.flags[flagName] = {
            ...this.flags[flagName],
            ...settings,
            last_modified: new Date().toISOString()
        };
        
        this.saveFlags();
        return true;
    }
    
    enableForUser(flagName, userId) {
        const flag = this.flags[flagName];
        if (!flag) return false;
        
        if (!flag.allowed_users.includes(userId)) {
            flag.allowed_users.push(userId);
        }
        
        // Remove from excluded if present
        flag.excluded_users = flag.excluded_users.filter(id => id !== userId);
        
        this.saveFlags();
        return true;
    }
    
    disableForUser(flagName, userId) {
        const flag = this.flags[flagName];
        if (!flag) return false;
        
        if (!flag.excluded_users.includes(userId)) {
            flag.excluded_users.push(userId);
        }
        
        // Remove from allowed if present
        flag.allowed_users = flag.allowed_users.filter(id => id !== userId);
        
        this.saveFlags();
        return true;
    }
    
    getStatus() {
        const status = {};
        for (const [key, flag] of Object.entries(this.flags)) {
            status[key] = {
                enabled: flag.enabled,
                rollout: flag.rollout_percentage + '%',
                allowed_users: flag.allowed_users.length,
                excluded_users: flag.excluded_users.length
            };
        }
        return status;
    }
}

// Initialize global feature flag system
window.featureFlags = new FeatureFlagSystem();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FeatureFlagSystem;
}
// Configuration file for Be Well website
// This centralizes all configuration in one place
// In production, these should come from environment variables

const config = {
    // API URLs
    api: {
        supabase: {
            // Tasks and Auth database
            url: window.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
            anonKey: window.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
        },
        supabaseNotes: {
            // Notes database
            url: window.SUPABASE_NOTES_URL || 'https://ecobmlezbqjbmsmhjwgi.supabase.co',
            anonKey: window.SUPABASE_NOTES_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVjb2JtbGV6YnFqYm1zbWhqd2dpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjE2MDg5NjUsImV4cCI6MjAzNzE4NDk2NX0.fqFYqwRH2oB2N4_GfBVX1lCFEXTDLUBYy8tJfFMYiuM'
        }
    },
    
    // Security settings
    security: {
        sessionTimeout: 8 * 60 * 60 * 1000, // 8 hours (extended for front desk use)
        maxLoginAttempts: 5,
        lockoutDuration: 15 * 60 * 1000, // 15 minutes
        passwordMinLength: 12,
        requireStrongPassword: true
    },
    
    // Feature flags
    features: {
        enableNotifications: true,
        enableAutoSync: false, // DISABLED - Local only mode
        syncInterval: 0, // DISABLED - No sync
        enableDebugMode: false,
        enableAnalytics: true
    },
    
    // UI settings
    ui: {
        dateFormat: 'MM/DD/YYYY',
        timeFormat: '12h',
        timezone: 'America/Detroit',
        theme: 'light'
    },
    
    // Business rules
    business: {
        businessHours: {
            monday: { open: '09:00', close: '18:00' },
            tuesday: { open: '09:00', close: '18:00' },
            wednesday: { open: '09:00', close: '18:00' },
            thursday: { open: '09:00', close: '18:00' },
            friday: { open: '09:00', close: '18:00' },
            saturday: { open: '10:00', close: '14:00' },
            sunday: { closed: true }
        },
        locations: [
            { id: 'birmingham', name: 'Birmingham', primary: true },
            { id: 'berkley', name: 'Berkley', primary: false },
            { id: 'uwm', name: 'UWM Campus', primary: false }
        ]
    },
    
    // Development settings (should be overridden in production)
    development: {
        mockData: false,
        skipAuth: false,
        verboseLogging: false
    }
};

// Helper function to get config value with fallback
function getConfig(path, defaultValue) {
    const keys = path.split('.');
    let value = config;
    
    for (const key of keys) {
        if (value && typeof value === 'object' && key in value) {
            value = value[key];
        } else {
            return defaultValue;
        }
    }
    
    return value;
}

// Freeze config to prevent accidental modification
Object.freeze(config);

// Export for use
window.BeWellConfig = config;
window.getConfig = getConfig;

// Also create BEWELL_CONFIG for compatibility with dropbox-style-sync
window.BEWELL_CONFIG = {
    SUPABASE_URL: config.api.supabase.url,
    SUPABASE_ANON_KEY: config.api.supabase.anonKey
};
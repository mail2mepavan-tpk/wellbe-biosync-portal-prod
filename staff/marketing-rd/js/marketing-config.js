// Marketing R&D Configuration - PRODUCTION VERSION
// Version: 1.0.0

const MARKETING_CONFIG = {
    // Production mode - no sandbox features
    PRODUCTION_MODE: true,
    
    // Supabase Configuration
    SUPABASE_URL: 'https://atkfcwdmmwayzyixlpum.supabase.co',
    SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI',
    
    // BeWell Locations
    LOCATIONS: [
        { value: 'all', label: 'All Locations' },
        { value: 'birmingham', label: 'Birmingham' },
        { value: 'berkley', label: 'Berkley' },
        { value: 'uwm', label: 'UWM' }
    ],
    
    // Event Types for Calendar
    EVENT_TYPES: [
        { value: 'campaign', label: 'Podcast', color: '#3b82f6' },
        { value: 'special', label: 'Special', color: '#10b981' },
        { value: 'holiday', label: 'Holiday', color: '#f59e0b' },
        { value: 'promotion', label: 'Promotion', color: '#8b5cf6' },
        { value: 'event', label: 'Event', color: '#ec4899' },
        { value: 'internal', label: 'Internal', color: '#6b7280' }
    ],
    
    // Idea Categories
    IDEA_CATEGORIES: [
        { value: 'campaign', label: 'Campaign Idea' },
        { value: 'social', label: 'Social Media' },
        { value: 'event', label: 'Event Concept' },
        { value: 'product', label: 'Product/Service' },
        { value: 'process', label: 'Process Improvement' },
        { value: 'partnership', label: 'Partnership' },
        { value: 'other', label: 'Other' }
    ],
    
    // Idea Statuses
    IDEA_STATUSES: [
        { value: 'new', label: 'New Idea' },
        { value: 'review', label: 'Under Review' },
        { value: 'approved', label: 'Approved' },
        { value: 'testing', label: 'Testing' },
        { value: 'implemented', label: 'Implemented' },
        { value: 'rejected', label: 'Rejected' }
    ],
    
    // SOP Categories
    SOP_CATEGORIES: [
        { value: 'social_media', label: 'Social Media' },
        { value: 'email_marketing', label: 'Email Marketing' },
        { value: 'events', label: 'Events' },
        { value: 'partnerships', label: 'Partnerships' },
        { value: 'analytics', label: 'Analytics' },
        { value: 'general', label: 'General' }
    ],
    
    // Chart Colors
    CHART_COLORS: {
        primary: '#3E5B3D',
        secondary: '#A47C5B',
        success: '#10b981',
        warning: '#f59e0b',
        danger: '#ef4444',
        info: '#3b82f6'
    },
    
    // Analytics Metrics
    ANALYTICS_METRICS: [
        'new_patients',
        'returning_patients',
        'campaign_engagement',
        'social_media_reach',
        'conversion_rate',
        'revenue_impact'
    ]
};

// Initialize Supabase client
let supabaseClient = null;

async function initializeSupabase() {
    if (!supabaseClient) {
        const { createClient } = window.supabase;
        supabaseClient = createClient(
            MARKETING_CONFIG.SUPABASE_URL,
            MARKETING_CONFIG.SUPABASE_ANON_KEY
        );
        console.log('✅ Marketing R&D Supabase initialized');
    }
    return supabaseClient;
}

// Get current user from staff portal auth
function getCurrentUser() {
    // First try the auth client
    if (window.authClient && window.authClient.getCurrentUser) {
        return window.authClient.getCurrentUser();
    }
    
    // Fallback to sessionStorage
    const sessionUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
    
    // Fallback to localStorage (for compatibility)
    const localUser = JSON.parse(localStorage.getItem('bewell_current_user') || '{}');
    
    return {
        email: sessionUser.email || localUser.email || 'unknown@bewelllifestylecenters.com',
        name: sessionUser.name || localUser.name || 'Unknown User',
        role: sessionUser.role || localUser.role || 'staff',
        location: sessionUser.location || localUser.location || 'all'
    };
}

// Check if user has specific permission
function hasPermission(module, action, resourceOwner = null) {
    const user = getCurrentUser();
    const role = user.role;
    
    // Admin has all permissions
    if (role === 'admin') return true;
    
    // Module-specific permissions
    switch (module) {
        case 'events':
            if (action === 'view') return true;
            if (action === 'create') return true;
            if (action === 'edit') {
                if (role === 'management') return true;
                if (resourceOwner && resourceOwner === user.email) return true;
                return false;
            }
            if (action === 'delete') {
                return (role === 'management' || role === 'admin');
            }
            break;
            
        case 'ideas':
            if (action === 'view') return true;
            if (action === 'create') return true;
            if (action === 'vote') return true;
            if (action === 'edit') {
                if (role === 'management') return true;
                if (resourceOwner && resourceOwner === user.email) return true;
                return false;
            }
            if (action === 'changeStatus') return role === 'management';
            if (action === 'delete') return role === 'management';
            break;
            
        case 'sops':
            if (action === 'view') return true;
            if (action === 'create') return role === 'management';
            if (action === 'edit') return role === 'management';
            if (action === 'delete') return role === 'admin';
            break;
            
        case 'analytics':
            if (action === 'view') return true;
            if (action === 'edit') return role === 'management';
            break;
            
        case 'notes':
            if (action === 'view') return true;
            if (action === 'create') return true;
            if (action === 'edit') return resourceOwner && resourceOwner === user.email;
            if (action === 'delete') return resourceOwner && resourceOwner === user.email;
            break;
    }
    
    return false;
}

// Check if user has specific role
function hasRole(roles) {
    const user = getCurrentUser();
    if (!Array.isArray(roles)) roles = [roles];
    return roles.includes(user.role);
}

// Production error handling
function handleError(error, context) {
    console.error(`Error in ${context}:`, error);
    
    let errorMessage = 'An error occurred. Please try again or contact support.';
    let errorDetails = '';
    
    // Check for specific error types
    if (error.code === '42501' || (error.message && error.message.includes('row-level security'))) {
        errorMessage = 'Permission denied: Unable to create event.';
        errorDetails = 'Please ensure you are logged in with proper permissions. If this persists, contact your administrator to enable event creation permissions.';
    } else if (error.message && error.message.includes('JWT')) {
        errorMessage = 'Authentication error: Please log in again.';
        errorDetails = 'Your session may have expired. Please refresh the page and log in again.';
    } else if (error.message) {
        // Include specific error message if available
        errorDetails = error.message;
    }
    
    // Show user-friendly error message
    const notification = document.createElement('div');
    notification.className = 'error-notification';
    notification.innerHTML = `
        <div style="font-weight: bold; margin-bottom: ${errorDetails ? '0.5rem' : '0'};">${errorMessage}</div>
        ${errorDetails ? `<div style="font-size: 0.9rem; opacity: 0.9;">${errorDetails}</div>` : ''}
    `;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ef4444;
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 4px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        animation: slideIn 0.3s ease;
        max-width: 400px;
    `;
    
    document.body.appendChild(notification);
    
    // Keep notification longer if there are details
    const duration = errorDetails ? 8000 : 5000;
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, duration);
}

console.log('Marketing R&D Production Config Initialized', MARKETING_CONFIG);
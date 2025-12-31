// BeWell Configuration File
// Contains Supabase and other service configurations

window.BEWELL_CONFIG = {
    // Supabase Configuration
    SUPABASE_URL: 'https://atkfcwdmmwayzyixlpum.supabase.co',
    SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI',
    
    // Location Configuration
    LOCATIONS: [
        { value: 'Birmingham', label: 'Birmingham' },
        { value: 'Berkley', label: 'Berkley' },
        { value: 'UWM', label: 'UWM' }
    ],
    
    // Service Types
    SERVICES: [
        'Chiropractic',
        'Massage',
        'Colon Hydrotherapy',
        'Vitamin Injections',
        'IV Therapy',
        'Dry Needling',
        'Cupping',
        'Blood Labs',
        'Consultation',
        'Consultations',
        'BioSync Consultation',
        'Total Transformation'
    ],
    
    // Archive Types
    ARCHIVE_TYPES: {
        ACCOUNTING_ARCHIVE: 'accounting_archive',
        ACCOUNTING_EXPORT: 'accounting_export',
        DAILY_REPORT: 'daily_report',
        PATIENT_CHECKINS: 'patient_checkins'
    }
};

// Initialize Supabase client globally
function initializeSupabaseClient() {
    if (window.supabase && !window.supabaseClient) {
        window.supabaseClient = window.supabase.createClient(
            window.BEWELL_CONFIG.SUPABASE_URL,
            window.BEWELL_CONFIG.SUPABASE_ANON_KEY
        );
        console.log('[BeWell Config] Supabase client initialized');
        return true;
    }
    return false;
}

// Try to initialize immediately
if (!initializeSupabaseClient()) {
    // If it failed, wait for Supabase to load
    document.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => {
            if (!initializeSupabaseClient()) {
                console.warn('[BeWell Config] Failed to initialize Supabase client');
            }
        }, 1000);
    });
}
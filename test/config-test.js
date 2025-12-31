// TEST ENVIRONMENT CONFIGURATION
// This configuration points to the isolated test database
// NEVER use in production - test data only!

const testConfig = {
    // Test Supabase Database (isolated from production)
    api: {
        supabase: {
            url: 'https://wxetegbitybszkdscdmi.supabase.co',
            anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind4ZXRlZ2JpdHlic3prZHNjZG1pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAxMjg2ODksImV4cCI6MjA3NTcwNDY4OX0.qEP24tmbTp7vE-Wm78MCz1dgssli0cRnjkK2ZIXFuK4'
        }
    },
    
    // Test environment settings
    environment: 'test',
    testMode: true,
    
    // Visual indicators for test environment
    ui: {
        testBanner: true,
        testBannerText: '🧪 TEST ENVIRONMENT - TEST DATA ONLY',
        testBannerColor: '#ff4444'
    },
    
    // Test locations
    locations: [
        { id: 'birmingham', name: 'Birmingham (TEST)', primary: true },
        { id: 'berkley', name: 'Berkley (TEST)', primary: false },
        { id: 'uwm', name: 'UWM (TEST)', primary: false }
    ],
    
    // Test patient data for validation
    testPatients: [
        { phone: '5550001', name: 'John Testpatient', clientId: 'BW-TEST-001' },
        { phone: '5550002', name: 'Jane Demouser', clientId: 'BW-TEST-002' },
        { phone: '5550003', name: 'Mike Samplecase', clientId: 'BW-TEST-003' },
        { phone: '5550004', name: 'Sarah Testcase', clientId: 'BW-TEST-004' },
        { phone: '5550005', name: 'David Mockdata', clientId: 'BW-TEST-005' }
    ]
};

// Global export for test environment
window.TestConfig = testConfig;
window.isTestEnvironment = true;

// Helper function to initialize test Supabase client
function createTestSupabaseClient() {
    if (typeof window.supabase === 'undefined') {
        console.error('Supabase client library not loaded');
        return null;
    }
    
    return window.supabase.createClient(
        testConfig.api.supabase.url,
        testConfig.api.supabase.anonKey
    );
}

// Export test client creation function
window.createTestSupabaseClient = createTestSupabaseClient;

// Create test client automatically if Supabase is loaded
if (typeof window.supabase !== 'undefined') {
    window.testSupabase = createTestSupabaseClient();
    console.log('✅ Test Supabase client created');
} else {
    // Wait for Supabase to load then create client
    window.addEventListener('DOMContentLoaded', function() {
        if (typeof window.supabase !== 'undefined') {
            window.testSupabase = createTestSupabaseClient();
            console.log('✅ Test Supabase client created (after DOM load)');
        }
    });
}

console.log('🧪 TEST ENVIRONMENT CONFIG LOADED');
console.log('📊 Test Database:', testConfig.api.supabase.url);
console.log('👥 Test Patients Available:', testConfig.testPatients.length);
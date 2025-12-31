/**
 * Archive System Fix for Be Well
 * Implements location-aware archives that preserve data from all locations
 */

// Enhanced archive creation that preserves all location data
function createLocationAwareArchive(date, location, data) {
    console.log(`📁 Creating location-aware archive for ${location} on ${date}`);
    
    // Create both unified and location-specific archives
    const unifiedArchiveKey = `accounting_archive_${date}`;
    const locationArchiveKey = `accounting_archive_${location}_${date}`;
    
    // Get existing unified archive
    let unifiedArchive = JSON.parse(localStorage.getItem(unifiedArchiveKey) || '{}');
    
    // Initialize structure if new
    if (!unifiedArchive.locations) {
        unifiedArchive = {
            date: date,
            locations: {},
            lastUpdated: new Date().toISOString(),
            version: '3.4.1'
        };
    }
    
    // Add or update location data
    unifiedArchive.locations[location] = {
        patients: data,
        exportedAt: new Date().toISOString(),
        exportedBy: sessionStorage.getItem('currentUser') || 'System',
        patientCount: data.length
    };
    
    // Update timestamp
    unifiedArchive.lastUpdated = new Date().toISOString();
    
    // Save unified archive
    localStorage.setItem(unifiedArchiveKey, JSON.stringify(unifiedArchive));
    
    // Also save location-specific archive for backward compatibility
    localStorage.setItem(locationArchiveKey, JSON.stringify({
        date: date,
        location: location,
        patients: data,
        exportedAt: new Date().toISOString(),
        exportedBy: sessionStorage.getItem('currentUser') || 'System'
    }));
    
    console.log(`✅ Archive saved: ${data.length} patients for ${location}`);
    
    // Return success
    return {
        success: true,
        unified: unifiedArchiveKey,
        locationSpecific: locationArchiveKey
    };
}

// Enhanced archive loading that combines all location data
function loadLocationAwareArchive(date, selectedLocation = 'All Locations') {
    console.log(`📂 Loading archive for ${date}, Location: ${selectedLocation}`);
    
    // Priority 1: Try unified archive first
    const unifiedArchiveKey = `accounting_archive_${date}`;
    const unifiedArchive = JSON.parse(localStorage.getItem(unifiedArchiveKey) || '{}');
    
    let allPatients = [];
    
    if (unifiedArchive.locations) {
        // Extract patients from all locations
        for (const [location, data] of Object.entries(unifiedArchive.locations)) {
            if (selectedLocation === 'All Locations' || location === selectedLocation) {
                allPatients = allPatients.concat(data.patients || []);
            }
        }
        console.log(`📊 Found ${allPatients.length} patients in unified archive`);
    }
    
    // Priority 2: Check location-specific archives (backward compatibility)
    if (allPatients.length === 0) {
        const locations = ['Birmingham', 'Berkley', 'UWM'];
        
        for (const location of locations) {
            if (selectedLocation === 'All Locations' || location === selectedLocation) {
                // Try new format
                const locationKey = `accounting_archive_${location}_${date}`;
                const locationData = JSON.parse(localStorage.getItem(locationKey) || '{}');
                
                if (locationData.patients && locationData.patients.length > 0) {
                    allPatients = allPatients.concat(locationData.patients);
                    console.log(`📍 Found ${locationData.patients.length} patients in ${location} archive`);
                }
                
                // Try legacy format
                const legacyKey = `archive_${location}_${date}`;
                const legacyData = JSON.parse(localStorage.getItem(legacyKey) || '[]');
                
                if (Array.isArray(legacyData) && legacyData.length > 0) {
                    allPatients = allPatients.concat(legacyData);
                    console.log(`📍 Found ${legacyData.length} patients in legacy ${location} archive`);
                }
            }
        }
    }
    
    // Priority 3: Fall back to date-only archives
    if (allPatients.length === 0) {
        const fallbackKeys = [
            `accounting_archive_${date}`,
            `archive_${date}`,
            `daily_report_${date}`,
            `accounting_export_${date}`,
            `accounting_final_${date}`
        ];
        
        for (const key of fallbackKeys) {
            const data = JSON.parse(localStorage.getItem(key) || '[]');
            
            if (Array.isArray(data) && data.length > 0) {
                // Filter by location if needed
                if (selectedLocation === 'All Locations') {
                    allPatients = data;
                } else {
                    allPatients = data.filter(p => p.location === selectedLocation);
                }
                
                console.log(`📋 Found ${allPatients.length} patients in ${key}`);
                break;
            }
        }
    }
    
    // Priority 4: Check current allCheckins as last resort
    if (allPatients.length === 0) {
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const datePatients = allCheckins.filter(p => p.dateIn === date);
        
        if (selectedLocation === 'All Locations') {
            allPatients = datePatients;
        } else {
            allPatients = datePatients.filter(p => p.location === selectedLocation);
        }
        
        console.log(`📝 Found ${allPatients.length} patients in current data`);
    }
    
    return allPatients;
}

// Fix for sendToAccounting to preserve all locations
function enhancedSendToAccounting() {
    const originalFunction = window.sendToAccounting;
    
    window.sendToAccounting = async function() {
        console.log('🔧 Enhanced sendToAccounting called');
        
        // Get current date and location
        const date = new Date().toLocaleDateString('en-CA');
        const currentLocation = localStorage.getItem('selectedLocationName') || 
                               new URLSearchParams(window.location.search).get('location') || 
                               'Birmingham';
        
        // Get all check-ins for today
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const todayCheckins = allCheckins.filter(c => c.dateIn === date);
        
        // Group by location
        const locationGroups = {};
        todayCheckins.forEach(patient => {
            const loc = patient.location || 'Unknown';
            if (!locationGroups[loc]) {
                locationGroups[loc] = [];
            }
            locationGroups[loc].push(patient);
        });
        
        // Create archives for each location
        for (const [location, patients] of Object.entries(locationGroups)) {
            createLocationAwareArchive(date, location, patients);
        }
        
        // Call original function
        if (originalFunction) {
            return originalFunction.apply(this, arguments);
        }
    };
}

// Fix for archive viewer to use enhanced loading
function enhanceArchiveViewer() {
    if (typeof window.loadArchive === 'function') {
        const originalLoadArchive = window.loadArchive;
        
        window.loadArchive = function() {
            console.log('🔧 Enhanced loadArchive called');
            
            const dateInput = document.getElementById('archiveDate');
            const locationSelect = document.getElementById('locationFilter');
            
            if (dateInput && locationSelect) {
                const date = dateInput.value;
                const location = locationSelect.value || 'All Locations';
                
                // Use enhanced loading
                const patients = loadLocationAwareArchive(date, location);
                
                // Display the data
                if (typeof window.displayArchiveData === 'function') {
                    window.displayArchiveData(patients);
                }
                
                return patients;
            }
            
            // Fall back to original if needed
            return originalLoadArchive.apply(this, arguments);
        };
    }
}

// Data recovery function to find missing Birmingham data
function recoverBirminghamData() {
    console.log('🔍 Searching for Birmingham archive data...');
    
    const recoveredData = {};
    const keys = Object.keys(localStorage);
    
    // Search for any Birmingham-related keys
    keys.forEach(key => {
        if (key.includes('Birmingham') || key.includes('birmingham')) {
            const data = localStorage.getItem(key);
            try {
                const parsed = JSON.parse(data);
                if (parsed && (Array.isArray(parsed) || parsed.patients)) {
                    recoveredData[key] = parsed;
                    console.log(`✅ Found Birmingham data in ${key}`);
                }
            } catch (e) {
                // Not JSON data
            }
        }
    });
    
    // Search in unified archives
    keys.forEach(key => {
        if (key.startsWith('archive_') || key.startsWith('accounting_')) {
            const data = localStorage.getItem(key);
            try {
                const parsed = JSON.parse(data);
                
                if (Array.isArray(parsed)) {
                    const birminghamPatients = parsed.filter(p => 
                        p.location === 'Birmingham' || 
                        p.location === 'birmingham'
                    );
                    
                    if (birminghamPatients.length > 0) {
                        recoveredData[key] = birminghamPatients;
                        console.log(`✅ Found ${birminghamPatients.length} Birmingham patients in ${key}`);
                    }
                }
            } catch (e) {
                // Not JSON data
            }
        }
    });
    
    return recoveredData;
}

// Initialize enhancements
function initializeArchiveFixes() {
    console.log('🚀 Initializing archive system fixes...');
    
    // Enhance sendToAccounting
    enhancedSendToAccounting();
    
    // Enhance archive viewer if on that page
    if (window.location.pathname.includes('archive-viewer')) {
        enhanceArchiveViewer();
    }
    
    // Add recovery function to window for manual use
    window.recoverBirminghamData = recoverBirminghamData;
    window.createLocationAwareArchive = createLocationAwareArchive;
    window.loadLocationAwareArchive = loadLocationAwareArchive;
    
    console.log('✅ Archive system fixes initialized');
    console.log('💡 To recover Birmingham data, run: recoverBirminghamData()');
}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeArchiveFixes);
} else {
    initializeArchiveFixes();
}
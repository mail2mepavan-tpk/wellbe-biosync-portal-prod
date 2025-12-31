/**
 * Local-Only Patient Check-in System
 * Simple localStorage-based system that works reliably
 */

(function() {
    console.log('📋 Local-only check-in system active');
    
    // Get current location
    function getCurrentLocation() {
        return localStorage.getItem('selectedLocation') || 
               document.querySelector('.location-display')?.textContent?.trim() || 
               'Birmingham';
    }
    
    // Get today's date
    function getToday() {
        return new Date().toISOString().split('T')[0];
    }
    
    // Get localStorage key for today's checkins
    function getStorageKey() {
        const location = getCurrentLocation();
        const date = getToday();
        return `checkins_${location}_${date}`;
    }
    
    // Get all checkins for today
    window.getLocalCheckins = function() {
        const key = getStorageKey();
        const allCheckinsKey = 'allCheckins';
        
        // Try location/date specific key first
        let checkins = JSON.parse(localStorage.getItem(key) || '[]');
        
        // If empty, check allCheckins and filter
        if (checkins.length === 0) {
            const allCheckins = JSON.parse(localStorage.getItem(allCheckinsKey) || '[]');
            const location = getCurrentLocation();
            const today = getToday();
            
            checkins = allCheckins.filter(c => 
                c.location === location && 
                (c.dateIn === today || c.date_in === today)
            );
            
            // Save to specific key
            if (checkins.length > 0) {
                localStorage.setItem(key, JSON.stringify(checkins));
            }
        }
        
        return checkins;
    };
    
    // Save checkins
    window.saveLocalCheckins = function(checkins) {
        const key = getStorageKey();
        localStorage.setItem(key, JSON.stringify(checkins));
        
        // Also update allCheckins for compatibility
        const allCheckinsKey = 'allCheckins';
        const allCheckins = JSON.parse(localStorage.getItem(allCheckinsKey) || '[]');
        const location = getCurrentLocation();
        const today = getToday();
        
        // Remove today's checkins for this location
        const otherCheckins = allCheckins.filter(c => 
            !(c.location === location && (c.dateIn === today || c.date_in === today))
        );
        
        // Add updated checkins
        const updatedAll = [...otherCheckins, ...checkins];
        localStorage.setItem(allCheckinsKey, JSON.stringify(updatedAll));
        
        // Trigger UI update
        if (window.loadCheckins) {
            window.loadCheckins();
        }
    };
    
    // Add new patient
    window.addLocalPatient = function(patientData) {
        // Ensure required fields
        patientData.id = patientData.id || Date.now().toString();
        patientData.location = getCurrentLocation();
        patientData.dateIn = patientData.dateIn || getToday();
        patientData.date_in = patientData.dateIn;
        patientData.status = patientData.status || 'waiting';
        patientData.timestamp = new Date().toISOString();
        
        const checkins = window.getLocalCheckins();
        checkins.push(patientData);
        window.saveLocalCheckins(checkins);
        
        return patientData.id;
    };
    
    // Update patient
    window.updateLocalPatient = function(patientId, updates) {
        const checkins = window.getLocalCheckins();
        const index = checkins.findIndex(c => c.id === patientId);
        
        if (index !== -1) {
            checkins[index] = {
                ...checkins[index],
                ...updates,
                updated_at: new Date().toISOString()
            };
            window.saveLocalCheckins(checkins);
            return true;
        }
        return false;
    };
    
    // Delete patient
    window.deleteLocalPatient = function(patientId) {
        const checkins = window.getLocalCheckins();
        const patient = checkins.find(c => c.id === patientId);
        
        if (!patient) {
            console.log('Patient already deleted:', patientId);
            return false;
        }
        
        if (confirm(`Delete ${patient.name}?`)) {
            const filtered = checkins.filter(c => c.id !== patientId);
            window.saveLocalCheckins(filtered);
            
            // Add to deleted list to prevent any sync issues
            const deletedPatients = JSON.parse(localStorage.getItem('deletedPatients') || '[]');
            if (!deletedPatients.includes(patientId)) {
                deletedPatients.push(patientId);
                localStorage.setItem('deletedPatients', JSON.stringify(deletedPatients));
            }
            
            alert(`${patient.name} deleted.`);
            return true;
        }
        return false;
    };
    
    // Override global deletePatient function
    window.deletePatient = window.deleteLocalPatient;
    
    console.log('✅ Local-only check-in system ready');
})();
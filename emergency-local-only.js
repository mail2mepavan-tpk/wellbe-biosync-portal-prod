/**
 * EMERGENCY LOCAL-ONLY SYSTEM
 * Version: v3.5.8
 * Date: 2025-08-06
 * Purpose: Complete local storage system - NO SUPABASE
 */

window.EmergencyLocalSystem = {
    version: 'v3.5.8',
    
    // Initialize the system
    init() {
        console.log('🚨 EMERGENCY LOCAL-ONLY SYSTEM ACTIVE');
        
        // Disable ALL Supabase connections
        window.supabase = null;
        if (window.BeWellSync) window.BeWellSync.disabled = true;
        if (window.syncManager) window.syncManager.disabled = true;
        if (window.DropboxStyleSync) window.DropboxStyleSync.disabled = true;
        if (window.ProperSyncSystem) window.ProperSyncSystem.disabled = true;
        
        // Override any sync functions
        window.syncToCloud = () => console.log('Cloud sync disabled');
        window.pullFromCloud = () => console.log('Cloud sync disabled');
        
        this.setupLocalHandlers();
    },
    
    // Get today's patients from localStorage
    getTodaysPatients() {
        const key = `checkins_${new Date().toDateString()}`;
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : [];
    },
    
    // Save patient to localStorage
    savePatient(patient) {
        const key = `checkins_${new Date().toDateString()}`;
        const patients = this.getTodaysPatients();
        
        // Find existing or add new
        const index = patients.findIndex(p => p.id === patient.id);
        if (index >= 0) {
            patients[index] = patient;
        } else {
            patients.push(patient);
        }
        
        localStorage.setItem(key, JSON.stringify(patients));
        
        // Force UI refresh
        if (typeof window.loadDashboardData === 'function') {
            window.loadDashboardData();
        }
    },
    
    // Check out patient
    checkOutPatient(patientId) {
        const patients = this.getTodaysPatients();
        const patient = patients.find(p => p.id === patientId);
        
        if (patient) {
            patient.status = 'Checked Out';
            patient.checkedOutTime = new Date().toISOString();
            const key = `checkins_${new Date().toDateString()}`;
            localStorage.setItem(key, JSON.stringify(patients));
            
            // Force UI refresh
            if (typeof window.loadDashboardData === 'function') {
                window.loadDashboardData();
            }
            
            return true;
        }
        return false;
    },
    
    // Delete patient
    deletePatient(patientId) {
        const key = `checkins_${new Date().toDateString()}`;
        const patients = this.getTodaysPatients();
        const filtered = patients.filter(p => p.id !== patientId);
        
        localStorage.setItem(key, JSON.stringify(filtered));
        
        // Also track deletion
        const deletedKey = 'deletedPatients';
        const deleted = JSON.parse(localStorage.getItem(deletedKey) || '[]');
        if (!deleted.includes(patientId)) {
            deleted.push(patientId);
            localStorage.setItem(deletedKey, JSON.stringify(deleted));
        }
        
        // Force UI refresh
        if (typeof window.loadDashboardData === 'function') {
            window.loadDashboardData();
        }
        
        return true;
    },
    
    // Setup event handlers
    setupLocalHandlers() {
        // Override window functions
        window.updatePatientStatus = (patientId, status) => {
            console.log('Local update:', patientId, status);
            const patients = this.getTodaysPatients();
            const patient = patients.find(p => p.id === patientId);
            
            if (patient) {
                patient.status = status;
                if (status === 'Checked Out') {
                    patient.checkedOutTime = new Date().toISOString();
                }
                this.savePatient(patient);
            }
        };
        
        window.deletePatient = (patientId) => {
            console.log('Local delete:', patientId);
            if (confirm('Are you sure you want to delete this patient?')) {
                this.deletePatient(patientId);
            }
        };
        
        window.checkOutPatient = (patientId) => {
            console.log('Local checkout:', patientId);
            this.checkOutPatient(patientId);
        };
    }
};

// Auto-initialize on load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.EmergencyLocalSystem.init();
    });
} else {
    window.EmergencyLocalSystem.init();
}
/**
 * Lazy loading for patient detail sections
 * Only loads data when sections are expanded
 */

// Track which sections have been loaded
const loadedSections = new Set();

// Store loading functions for each section
const sectionLoaders = new Map();

// Initialize lazy loading when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    // Override the original loading functions to be lazy
    const originalLoadPatientServices = window.loadPatientServices;
    const originalLoadBioSyncReports = window.loadBioSyncReports;
    const originalLoadPatientForms = window.loadPatientForms;
    const originalLoadEmailHistory = window.loadEmailHistory;
    const originalLoadPatientLabs = window.loadPatientLabs;
    const originalRenderPatientDetails = window.renderPatientDetails;
    
    // Store the original functions
    if (originalLoadPatientServices) {
        sectionLoaders.set('services', originalLoadPatientServices);
    }
    if (originalLoadBioSyncReports) {
        sectionLoaders.set('biosync', originalLoadBioSyncReports);
    }
    if (originalLoadPatientForms) {
        sectionLoaders.set('forms', originalLoadPatientForms);
    }
    if (originalLoadEmailHistory) {
        sectionLoaders.set('email', originalLoadEmailHistory);
    }
    if (originalLoadPatientLabs) {
        sectionLoaders.set('labs', originalLoadPatientLabs);
    }
});

// Function to load section data when expanded
function loadSectionData(sectionType, patientId) {
    const key = `${sectionType}-${patientId}`;
    
    // Don't reload if already loaded
    if (loadedSections.has(key)) {
        return;
    }
    
    // Mark as loaded
    loadedSections.add(key);
    
    // Get the loader function
    const loader = sectionLoaders.get(sectionType);
    if (loader) {
        // For some loaders we need to pass the patient object
        if (sectionType === 'biosync' || sectionType === 'email') {
            const patient = window.currentPatient;
            if (patient) {
                loader(patient);
            }
        } else {
            loader(patientId);
        }
    }
}

// Modified viewPatient wrapper to implement lazy loading
function wrapViewPatientForLazyLoad() {
    const originalViewPatient = window.viewPatient;
    if (originalViewPatient && !originalViewPatient._lazyWrapped) {
        window.viewPatient = function(patientId) {
            // Clear loaded sections when opening new patient
            loadedSections.clear();
            
            // Temporarily disable auto-loading
            const tempLoadPatientServices = window.loadPatientServices;
            const tempLoadBioSyncReports = window.loadBioSyncReports;
            const tempLoadPatientForms = window.loadPatientForms;
            const tempLoadEmailHistory = window.loadEmailHistory;
            const tempLoadPatientLabs = window.loadPatientLabs;
            
            // Replace with no-ops
            window.loadPatientServices = function() {};
            window.loadBioSyncReports = function() {};
            window.loadPatientForms = function() {};
            window.loadEmailHistory = function() {};
            window.loadPatientLabs = function() {};
            
            // Call original function
            const result = originalViewPatient.apply(this, arguments);
            
            // Restore original functions
            setTimeout(() => {
                window.loadPatientServices = tempLoadPatientServices;
                window.loadBioSyncReports = tempLoadBioSyncReports;
                window.loadPatientForms = tempLoadPatientForms;
                window.loadEmailHistory = tempLoadEmailHistory;
                window.loadPatientLabs = tempLoadPatientLabs;
                
                // Only load essential data immediately
                const patient = window.currentPatient;
                if (patient) {
                    // Load services (small data)
                    loadSectionData('services', patient.id);
                    
                    // Load extended patient info
                    if (window.renderPatientDetails) {
                        window.renderPatientDetails(patient);
                    }
                    
                    // Load QR code
                    if (window.loadPatientQRCode) {
                        window.loadPatientQRCode(patient);
                    }
                    
                    // For now, also load all other sections to fix the loading issue
                    // We can optimize this later
                    loadSectionData('biosync', patient.id);
                    // Add a small delay for forms to ensure container is ready
                    setTimeout(() => {
                        loadSectionData('forms', patient.id);
                        
                        // Double-check forms are loaded after another delay
                        setTimeout(() => {
                            const formsContainer = document.getElementById(`patient-forms-${patient.id}`);
                            if (formsContainer && formsContainer.innerHTML.includes('Loading patient forms...')) {
                                console.log('[Lazy Load] Forms still not loaded, forcing direct call...');
                                if (window.loadPatientForms) {
                                    window.loadPatientForms(patient.id);
                                }
                            }
                        }, 1000);
                    }, 200);
                    loadSectionData('email', patient.id);
                    loadSectionData('labs', patient.id);
                }
            }, 50);
            
            return result;
        };
        window.viewPatient._lazyWrapped = true;
    }
}

// Modified collapsible wrapper to load data on expand
const originalMakePatientSectionsCollapsible = window.makePatientSectionsCollapsible;
if (originalMakePatientSectionsCollapsible) {
    window.makePatientSectionsCollapsible = function(modalId) {
        // Call original
        const result = originalMakePatientSectionsCollapsible.apply(this, arguments);
        
        // Add lazy loading to collapsible sections
        setTimeout(() => {
            const modal = document.getElementById(modalId || 'patientModal');
            if (!modal) return;
            
            // Find all collapsible headers
            const headers = modal.querySelectorAll('.collapsible-header');
            headers.forEach(header => {
                // Check if we've already added the listener
                if (header._lazyLoadListener) return;
                
                header._lazyLoadListener = true;
                header.addEventListener('click', function(e) {
                    // Check if we're expanding (not collapsing)
                    const wrapper = this.closest('.collapsible-section');
                    if (!wrapper || wrapper.classList.contains('collapsed')) {
                        // We're expanding - load the data
                        const patient = window.currentPatient;
                        if (!patient) return;
                        
                        const titleText = this.querySelector('h3, h4')?.textContent || '';
                        
                        // Determine which section to load based on title
                        if (titleText.includes('BioSync')) {
                            loadSectionData('biosync', patient.id);
                        } else if (titleText.includes('Patient Forms')) {
                            loadSectionData('forms', patient.id);
                        } else if (titleText.includes('Email History')) {
                            loadSectionData('email', patient.id);
                        } else if (titleText.includes('Labs')) {
                            loadSectionData('labs', patient.id);
                        }
                    }
                });
            });
        }, 100);
        
        return result;
    };
}

// Initialize on load
window.addEventListener('load', function() {
    wrapViewPatientForLazyLoad();
});

// Also try on DOM ready
document.addEventListener('DOMContentLoaded', function() {
    wrapViewPatientForLazyLoad();
});

// Export for manual use
window.loadSectionData = loadSectionData;
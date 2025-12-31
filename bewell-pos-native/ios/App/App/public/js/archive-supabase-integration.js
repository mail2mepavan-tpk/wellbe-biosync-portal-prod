// Archive Supabase Integration
// This enhances the existing archive system to save to Supabase for 2+ years retention

(function() {
    'use strict';
    
    console.log('[Archive Supabase Integration] Initializing...');
    
    // Wait for archive manager to be available
    const waitForArchiveManager = () => {
        if (window.archiveManager) {
            enhanceArchiveSystem();
        } else {
            setTimeout(waitForArchiveManager, 100);
        }
    };
    
    const enhanceArchiveSystem = () => {
        console.log('[Archive Supabase Integration] Enhancing archive system...');
        
        // Store original archiveLocationData function
        const originalArchiveLocationData = window.BeWellArchiveFix?.archiveLocationData || window.archiveLocationData;
        
        // Enhanced archive function that saves to both localStorage and Supabase
        const enhancedArchiveLocationData = async (date, location, type, data) => {
            console.log(`[Archive Supabase Integration] Archiving ${type} for ${date} - ${location}`);
            
            // Call original function to save to localStorage
            if (originalArchiveLocationData) {
                originalArchiveLocationData(date, location, type, data);
            }
            
            // Save to Supabase
            try {
                await window.archiveManager.saveArchive(date, location, data, type);
                console.log('[Archive Supabase Integration] Successfully saved to Supabase');
            } catch (error) {
                console.error('[Archive Supabase Integration] Failed to save to Supabase:', error);
                // Don't throw - localStorage backup is still available
            }
        };
        
        // Override the global functions
        if (window.BeWellArchiveFix) {
            window.BeWellArchiveFix.archiveLocationData = enhancedArchiveLocationData;
        }
        if (window.archiveLocationData) {
            window.archiveLocationData = enhancedArchiveLocationData;
        }
        
        // Also enhance sendToAccounting if it exists
        const originalSendToAccounting = window.sendToAccounting;
        if (originalSendToAccounting) {
            window.sendToAccounting = async function() {
                console.log('[Archive Supabase Integration] Intercepting sendToAccounting');
                
                // Get current data
                const today = new Date().toLocaleDateString('en-CA');
                const office = localStorage.getItem('selectedLocationName') || 
                              localStorage.getItem('deviceLocation') || 
                              'Birmingham';
                
                const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
                const todayCheckins = allCheckins.filter(c => 
                    c.dateIn === today && c.location === office
                );
                
                // Save to Supabase
                try {
                    const archiveData = {
                        date: today,
                        location: office,
                        checkins: todayCheckins,
                        generated: new Date().toISOString()
                    };
                    
                    await window.archiveManager.saveArchive(today, office, archiveData, 'accounting_export');
                    console.log('[Archive Supabase Integration] Accounting archive saved to Supabase');
                } catch (error) {
                    console.error('[Archive Supabase Integration] Failed to save accounting archive:', error);
                }
                
                // Call original
                return originalSendToAccounting.apply(this, arguments);
            };
        }
        
        // Add migration button to page if on front desk dashboard
        if (window.location.pathname.includes('front-desk-dashboard')) {
            addMigrationButton();
        }
        
        console.log('[Archive Supabase Integration] Enhancement complete');
    };
    
    // Migration button removed - archives already sync to cloud automatically
    const addMigrationButton = () => {
        // Function disabled - no longer needed
        console.log('[Archive Supabase Integration] Migration button disabled - archives auto-sync to cloud');
    };
    
    // Auto-load archive viewer from Supabase
    const enhanceArchiveViewer = () => {
        const originalLoadArchive = window.loadArchive;
        
        if (originalLoadArchive) {
            window.loadArchive = async function(selectedDate) {
                console.log('[Archive Supabase Integration] Loading archive from Supabase');
                
                const location = document.getElementById('locationFilter')?.value || 'ALL_LOCATIONS';
                
                try {
                    // Try Supabase first
                    const archive = await window.archiveManager.getArchive(selectedDate, location);
                    
                    if (archive) {
                        console.log('[Archive Supabase Integration] Archive loaded from Supabase');
                        
                        // Display the archive data
                        const checkins = archive.data.checkins || archive.data;
                        displayArchiveData(checkins, selectedDate);
                        
                        return;
                    }
                } catch (error) {
                    console.error('[Archive Supabase Integration] Failed to load from Supabase:', error);
                }
                
                // Fallback to original localStorage method
                return originalLoadArchive.apply(this, arguments);
            };
        }
    };
    
    // Display archive data (helper function)
    const displayArchiveData = (checkins, date) => {
        const tbody = document.querySelector('#archiveTable tbody') || 
                     document.querySelector('#reportContent tbody');
        
        if (!tbody) {
            console.error('[Archive Supabase Integration] No table body found to display data');
            return;
        }
        
        tbody.innerHTML = '';
        
        checkins.forEach(checkin => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${checkin.time_in || checkin.timeIn || '--'}</td>
                <td>${checkin.name}</td>
                <td>${checkin.phone || '--'}</td>
                <td>${checkin.location}</td>
                <td>${checkin.reason || '--'}</td>
                <td>${checkin.sub_reason || '--'}</td>
                <td>${checkin.status || '--'}</td>
            `;
        });
        
        // Update status
        const statusEl = document.getElementById('archiveStatus');
        if (statusEl) {
            statusEl.innerHTML = `<div class="alert alert-success">Loaded ${checkins.length} check-ins for ${date} from cloud storage</div>`;
        }
    };
    
    // Start the enhancement
    waitForArchiveManager();
    
    // Also enhance viewer if it exists
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', enhanceArchiveViewer);
    } else {
        enhanceArchiveViewer();
    }
    
})();
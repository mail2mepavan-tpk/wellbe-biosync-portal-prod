/**
 * BE WELL ARCHIVE SYSTEM FIX - PRODUCTION IMPLEMENTATION
 * Version: 1.0.0
 * 
 * This production-ready implementation fixes the critical archive data loss issue
 * where Birmingham data disappears when Berkley creates an archive.
 * 
 * INSTALLATION INSTRUCTIONS:
 * 1. Add this script to all HTML pages before closing </body> tag:
 *    <script src="/bewell-archive-fix-implementation.js"></script>
 * 
 * 2. The script will automatically:
 *    - Override the broken archive functions
 *    - Implement location-aware archiving
 *    - Create automatic backups
 *    - Ensure data integrity
 */

(function() {
    'use strict';

    console.log('🔧 Be Well Archive Fix v1.0.0 - Initializing...');

    // Configuration
    const CONFIG = {
        version: '1.0.0',
        locations: ['Birmingham', 'Berkley', 'UWM'],
        debugMode: false // Set to true for verbose logging
    };

    // Helper Functions
    const log = (message, type = 'info') => {
        if (!CONFIG.debugMode && type === 'debug') return;
        const timestamp = new Date().toISOString();
        console.log(`[Archive Fix ${timestamp}] ${message}`);
    };

    const getLocationArchiveKey = (date, location, type = 'archive') => {
        return `${type}_${date}_${location.toLowerCase().replace(/\s+/g, '_')}`;
    };

    const getMergedArchiveKey = (date, type = 'archive') => {
        return `${type}_${date}_ALL_LOCATIONS`;
    };

    // Core Archive Functions
    const archiveLocationData = (date, location, type, data) => {
        log(`Archiving ${type} for ${location} on ${date}`);
        
        try {
            // Save location-specific archive
            const locationKey = getLocationArchiveKey(date, location, type);
            const archiveData = {
                ...data,
                location: location,
                archivedAt: new Date().toISOString(),
                archiveVersion: CONFIG.version
            };
            
            localStorage.setItem(locationKey, JSON.stringify(archiveData));
            log(`✅ Saved location archive: ${locationKey}`, 'debug');
            
            // Create backup
            const backupKey = `${locationKey}_backup_${Date.now()}`;
            localStorage.setItem(backupKey, JSON.stringify(archiveData));
            
            // Update merged archive
            updateMergedArchive(date, type);
            
            return true;
        } catch (error) {
            log(`❌ Archive error: ${error.message}`, 'error');
            return false;
        }
    };

    const updateMergedArchive = (date, type) => {
        log(`Updating merged archive for ${date}`, 'debug');
        
        const mergedData = {
            date: date,
            type: type,
            locations: {},
            allCheckins: [],
            stats: {
                total: 0,
                byLocation: {},
                byStatus: {}
            },
            mergedAt: new Date().toISOString()
        };
        
        // Collect data from all locations
        CONFIG.locations.forEach(location => {
            const locationKey = getLocationArchiveKey(date, location, type);
            const locationData = localStorage.getItem(locationKey);
            
            if (locationData) {
                try {
                    const parsed = JSON.parse(locationData);
                    mergedData.locations[location] = parsed;
                    
                    const checkins = parsed.checkins || parsed.patients || [];
                    checkins.forEach(checkin => {
                        if (!checkin.location) checkin.location = location;
                        mergedData.allCheckins.push(checkin);
                    });
                    
                    mergedData.stats.total += checkins.length;
                    mergedData.stats.byLocation[location] = checkins.length;
                } catch (e) {
                    log(`Error parsing ${locationKey}: ${e.message}`, 'error');
                }
            }
        });
        
        // Save merged archive
        const mergedKey = getMergedArchiveKey(date, type);
        localStorage.setItem(mergedKey, JSON.stringify(mergedData));
        
        // Also save to standard key for backward compatibility
        localStorage.setItem(`${type}_${date}`, JSON.stringify({
            date: date,
            checkins: mergedData.allCheckins,
            archivedAt: mergedData.mergedAt,
            stats: mergedData.stats
        }));
        
        log(`✅ Merged archive updated: ${mergedData.stats.total} total records`);
    };

    const loadArchiveData = (date, location = 'ALL_LOCATIONS', type = 'archive') => {
        log(`Loading ${type} archive for ${date}, location: ${location}`, 'debug');
        
        if (location === 'ALL_LOCATIONS' || location === 'all' || !location) {
            // Load merged archive
            const mergedKey = getMergedArchiveKey(date, type);
            let mergedData = localStorage.getItem(mergedKey);
            
            if (!mergedData) {
                // Try to reconstruct from location archives
                updateMergedArchive(date, type);
                mergedData = localStorage.getItem(mergedKey);
            }
            
            return mergedData ? JSON.parse(mergedData) : null;
        } else {
            // Load location-specific archive
            const locationKey = getLocationArchiveKey(date, location, type);
            const locationData = localStorage.getItem(locationKey);
            
            if (locationData) {
                return JSON.parse(locationData);
            }
            
            // Try to extract from merged archive
            const merged = loadArchiveData(date, 'ALL_LOCATIONS', type);
            if (merged && merged.allCheckins) {
                const filteredCheckins = merged.allCheckins.filter(c => 
                    c.location === location
                );
                
                return {
                    date: date,
                    location: location,
                    checkins: filteredCheckins,
                    stats: { total: filteredCheckins.length }
                };
            }
        }
        
        return null;
    };

    // Override broken functions
    const overrideSendToAccounting = () => {
        const original = window.sendToAccounting;
        
        window.sendToAccounting = function() {
            log('Intercepting sendToAccounting');
            
            const today = new Date().toLocaleDateString('en-CA');
            const params = new URLSearchParams(window.location.search);
            const office = params.get('location') || 
                          localStorage.getItem('selectedLocationName') || 
                          'Birmingham';
            
            // Get all check-ins
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            
            // Filter by location and date
            const todayCheckins = allCheckins.filter(c => 
                c.dateIn === today && c.location === office
            );
            
            // Create archive data
            const archiveData = {
                date: today,
                location: office,
                checkins: todayCheckins,
                generated: new Date().toISOString()
            };
            
            // Use new archive system
            archiveLocationData(today, office, 'accounting_export', archiveData);
            
            // Call original function if it exists
            if (typeof original === 'function') {
                return original.apply(this, arguments);
            }
        };
        
        log('✅ sendToAccounting override installed');
    };

    const overridePrintReport = () => {
        const original = window.printReport;
        
        window.printReport = function() {
            log('Intercepting printReport');
            
            const today = new Date().toLocaleDateString('en-CA');
            const params = new URLSearchParams(window.location.search);
            const office = params.get('location') || 
                          localStorage.getItem('selectedLocationName') || 
                          localStorage.getItem('deviceLocation') ||
                          'Birmingham';
            
            // Get all check-ins
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            
            // Filter by location and date
            const todayCheckins = allCheckins.filter(c => 
                c.dateIn === today && c.location === office
            );
            
            // Check for waiting patients
            const waitingList = todayCheckins.filter(c => c.status === 'waiting');
            
            if (waitingList.length > 0) {
                const names = waitingList
                    .map(c => `• ${c.name} (${c.status})`)
                    .join('\n');
                alert(
                    `Cannot print report yet!\n` +
                    `${waitingList.length} patient(s) at ${office} are still "waiting":\n` +
                    names
                );
                return;
            }
            
            // Create report data
            const reportData = {
                date: today,
                location: office,
                checkins: todayCheckins,
                generated: new Date().toISOString()
            };
            
            // Use new archive system
            archiveLocationData(today, office, 'daily_report', reportData);
            
            // Create archive
            const archiveData = {
                date: today,
                location: office,
                checkins: todayCheckins,
                archivedAt: new Date().toISOString(),
                stats: {
                    total: todayCheckins.length,
                    completed: todayCheckins.filter(c => c.status === 'completed').length,
                    active: todayCheckins.filter(c => c.status === 'active').length
                }
            };
            
            archiveLocationData(today, office, 'archive', archiveData);
            
            // Call original function if it exists
            if (typeof original === 'function') {
                return original.apply(this, arguments);
            } else {
                // Fallback: open report window
                const reportWindow = window.open('/accounting/daily-report.html', '_blank');
                if (!reportWindow) {
                    alert('Popup blocked! Please allow popups for this site.');
                }
            }
        };
        
        log('✅ printReport override installed');
    };

    const overrideLoadArchive = () => {
        const original = window.loadArchive;
        
        window.loadArchive = function() {
            log('Intercepting loadArchive');
            
            const dateInput = document.getElementById('archiveDate');
            const locationSelect = document.getElementById('locationFilter') || 
                                  document.getElementById('officeFilter');
            const viewMode = document.getElementById('viewMode');
            
            if (!dateInput || !dateInput.value) {
                alert('Please select a date');
                return;
            }
            
            const selectedDate = dateInput.value;
            const selectedLocation = locationSelect ? 
                (locationSelect.value || 'all') : 'all';
            
            // Use new load function
            const archiveData = loadArchiveData(selectedDate, selectedLocation);
            
            // If we found data, call the original function with the proper context
            if (archiveData || original) {
                // Call the original loadArchive function to handle display
                if (typeof original === 'function') {
                    return original.apply(this, arguments);
                } else {
                    // If no original function, try to display the data
                    const checkins = archiveData ? (archiveData.allCheckins || archiveData.checkins || []) : [];
                    
                    if (typeof window.displayArchiveData === 'function') {
                        window.displayArchiveData(checkins);
                    } else {
                        console.log(`Found ${checkins.length} records for ${selectedDate}`);
                        // Try to find and populate the table directly
                        const tbody = document.querySelector('#archiveTable tbody, #archiveContent tbody, tbody');
                        if (tbody && checkins.length > 0) {
                            tbody.innerHTML = '';
                            checkins.forEach(checkin => {
                                const row = tbody.insertRow();
                                row.innerHTML = `
                                    <td>${checkin.timeIn || checkin.time_in || '--'}</td>
                                    <td>${checkin.name || checkin.patient_name || '--'}</td>
                                    <td>${checkin.phone || '--'}</td>
                                    <td>${checkin.location || '--'}</td>
                                    <td>${checkin.reason || '--'}</td>
                                    <td>${checkin.subReason || checkin.sub_reason || '--'}</td>
                                    <td>${checkin.status || 'completed'}</td>
                                `;
                            });
                        }
                    }
                    
                    return checkins;
                }
            } else {
                // No data found - call original to show proper error
                if (typeof original === 'function') {
                    return original.apply(this, arguments);
                } else {
                    alert('No archived data found for the selected date');
                    return [];
                }
            }
        };
        
        log('✅ loadArchive override installed');
    };

    // Recovery function
    const recoverArchiveData = (date) => {
        log(`Attempting to recover archive data for ${date}`);
        
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const dateCheckins = allCheckins.filter(c => 
            c.dateIn === date || c.date_in === date
        );
        
        if (dateCheckins.length > 0) {
            log(`✅ Recovered ${dateCheckins.length} records from allCheckins`);
            
            // Group by location and create archives
            const byLocation = {};
            dateCheckins.forEach(checkin => {
                const loc = checkin.location || 'Unknown';
                if (!byLocation[loc]) byLocation[loc] = [];
                byLocation[loc].push(checkin);
            });
            
            // Create location archives
            Object.entries(byLocation).forEach(([location, checkins]) => {
                archiveLocationData(date, location, 'archive', {
                    date: date,
                    checkins: checkins,
                    recovered: true
                });
            });
            
            return dateCheckins;
        }
        
        return [];
    };

    // Migration function
    const migrateExistingArchives = () => {
        log('Starting archive migration...');
        
        let migrated = 0;
        const keys = Object.keys(localStorage);
        const archivePattern = /^(archive|daily_report|accounting_export|accounting_final)_(\d{4}-\d{2}-\d{2})$/;
        
        keys.forEach(key => {
            const match = key.match(archivePattern);
            if (match) {
                const type = match[1];
                const date = match[2];
                
                try {
                    const data = JSON.parse(localStorage.getItem(key));
                    const checkins = data.checkins || data.patients || [];
                    
                    // Group by location
                    const byLocation = {};
                    checkins.forEach(checkin => {
                        const loc = checkin.location || 'Unknown';
                        if (!byLocation[loc]) byLocation[loc] = [];
                        byLocation[loc].push(checkin);
                    });
                    
                    // Create location-specific archives
                    Object.entries(byLocation).forEach(([location, locationCheckins]) => {
                        archiveLocationData(date, location, type, {
                            ...data,
                            checkins: locationCheckins,
                            location: location,
                            migratedFrom: key
                        });
                    });
                    
                    migrated++;
                } catch (e) {
                    log(`Error migrating ${key}: ${e.message}`, 'error');
                }
            }
        });
        
        log(`✅ Migration complete: ${migrated} archives migrated`);
        return migrated;
    };

    // Initialize the fix
    const initialize = () => {
        // Install overrides
        overrideSendToAccounting();
        overridePrintReport();
        overrideLoadArchive();
        
        // Run migration if needed
        const migrationKey = 'archive_fix_migration_completed';
        if (!localStorage.getItem(migrationKey)) {
            const migrated = migrateExistingArchives();
            if (migrated > 0) {
                localStorage.setItem(migrationKey, new Date().toISOString());
            }
        }
        
        // Expose API for testing
        window.BeWellArchiveFix = {
            version: CONFIG.version,
            archiveLocationData,
            loadArchiveData,
            updateMergedArchive,
            recoverArchiveData,
            migrateExistingArchives,
            getLocationArchiveKey,
            getMergedArchiveKey
        };
        
        log('✅ Be Well Archive Fix initialized successfully!');
    };

    // Wait for DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }

})();
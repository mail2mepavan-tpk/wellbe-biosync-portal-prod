// Archive Viewer Date Fix - Ensures the new date range system works properly
// This runs after other scripts and restores the proper loadArchive function

(function() {
    console.log('📅 Archive Viewer Date Fix initializing...');
    
    // Wait for other scripts to load, then restore our loadArchive
    setTimeout(() => {
        // Store any existing overrides (in case they're needed)
        const oldLoadArchive = window.loadArchive;
        
        // Restore the proper loadArchive function for date ranges
        window.loadArchive = function() {
            const fromDateInput = document.getElementById('fromDate');
            const toDateInput = document.getElementById('toDate');
            const locationInput = document.getElementById('locationFilter');
            
            const fromDate = fromDateInput ? fromDateInput.value : null;
            const toDate = toDateInput ? toDateInput.value : null;
            const selectedLocation = locationInput ? locationInput.value : null;
            
            console.log('📊 Date Range loadArchive called:', {
                fromDate,
                toDate,
                selectedLocation
            });
            
            if (!fromDate || !toDate) {
                alert('Please select both From and To dates');
                return;
            }
            
            // Get the date range
            const dates = window.getDateRange(fromDate, toDate);
            if (!dates || dates.length === 0) {
                return; // Date validation failed
            }
            
            // Look for data in multiple possible locations
            let combinedData = [];
            const foundIn = [];
            const processedPatientIds = new Set();
            
            dates.forEach((dateKey) => {
                console.log(`🔍 Processing date: ${dateKey}`);
                
                // Check various archive formats
                const keysToCheck = [
                    `accounting_archive_${selectedLocation}_${dateKey}`,
                    `accounting_archive_${dateKey}`,
                    `archive_${selectedLocation}_${dateKey}`,
                    `archive_${dateKey}_${selectedLocation}`,
                    `archive_${dateKey}`,
                    `daily_report_${selectedLocation}_${dateKey}`,
                    `daily_report_${dateKey}`,
                    `accounting_export_${dateKey}`,
                    `accounting_final_${dateKey}`,
                    `archive_${dateKey}_ALL_LOCATIONS` // Check the merged archive
                ];
                
                keysToCheck.forEach(key => {
                    const data = localStorage.getItem(key);
                    if (data) {
                        try {
                            const parsed = JSON.parse(data);
                            const checkins = parsed.checkins || parsed.patients || (Array.isArray(parsed) ? parsed : []);
                            
                            if (checkins.length > 0) {
                                console.log(`✅ Found ${checkins.length} records in ${key}`);
                                
                                checkins.forEach(checkin => {
                                    // Filter by location
                                    const checkinLocation = checkin.location || parsed.location_name || 'Unknown';
                                    if (checkinLocation !== selectedLocation && checkinLocation !== 'Unknown') {
                                        return; // Skip if wrong location
                                    }
                                    
                                    const patientId = checkin.id || `${dateKey}_${selectedLocation}_${checkin.name}_${checkin.phone}`;
                                    
                                    if (!processedPatientIds.has(patientId)) {
                                        processedPatientIds.add(patientId);
                                        
                                        // Normalize the data
                                        const normalizedPatient = {
                                            id: patientId,
                                            name: checkin.patient_name || checkin.name || '',
                                            phone: checkin.phone || '',
                                            dateIn: dateKey,
                                            timeIn: checkin.check_in_time || checkin.timeIn || '',
                                            firstVisit: checkin.is_new_patient ? 'YES' : (checkin.firstVisit || 'NO'),
                                            reason: checkin.services?.[0] || checkin.reason || checkin.service1 || '',
                                            subReason: checkin.services?.[1] || checkin.subReason || checkin.service2 || '-',
                                            status: checkin.status || 'completed',
                                            location: selectedLocation,
                                            payment_method: checkin.payment_method || '-',
                                            practitioner_assignments: checkin.practitioner_assignments || {},
                                            service_amounts: checkin.service_amounts || {},
                                            service_tips: checkin.service_tips || {},
                                            service_payments: checkin.service_payments || {}
                                        };
                                        
                                        combinedData.push(normalizedPatient);
                                    }
                                });
                                
                                if (!foundIn.includes(key)) {
                                    foundIn.push(key);
                                }
                            }
                        } catch (e) {
                            console.error(`❌ Error parsing ${key}:`, e);
                        }
                    }
                });
            });
            
            console.log(`📊 Total records found: ${combinedData.length}`);
            console.log(`📁 Data sources: ${foundIn.join(', ') || 'none'}`);
            
            // Display the data
            if (window.displayArchiveData) {
                window.displayArchiveData(combinedData, dates, selectedLocation);
            } else {
                console.error('❌ displayArchiveData function not found!');
            }
        };
        
        console.log('✅ Archive Viewer Date Fix applied successfully!');
    }, 500); // Wait for other scripts to load
})();
// Patch existing accounting data to add required serviceDate and location fields
console.log('🔧 Patching existing accounting data...');

function patchAccountingData() {
    // Get today's date in Eastern Time
    function getEasternDate() {
        const now = new Date();
        const easternNow = new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }));
        const year = easternNow.getFullYear();
        const month = String(easternNow.getMonth() + 1).padStart(2, '0');
        const day = String(easternNow.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    
    const today = getEasternDate();
    let patchedCount = 0;
    
    // Keys to check and patch
    const keysToCheck = [
        `accounting_final_${today}`,
        `accounting_final_${today}_Birmingham`,
        `accounting_final_${today}_Berkley`,
        `accounting_final_${today}_UWM`,
        `accounting_export_${today}`,
        `accounting_normalized_${today}`,
        `accounting_archive_${today}`
    ];
    
    keysToCheck.forEach(key => {
        const data = localStorage.getItem(key);
        if (data) {
            try {
                const parsed = JSON.parse(data);
                let modified = false;
                
                // Determine location from key or data
                let location = parsed.location || parsed.location_name;
                if (!location && key.includes('_Birmingham')) location = 'Birmingham';
                if (!location && key.includes('_Berkley')) location = 'Berkley';
                if (!location && key.includes('_UWM')) location = 'UWM';
                if (!location) location = 'Birmingham'; // Default
                
                // Ensure date is set
                if (!parsed.date) {
                    parsed.date = today;
                    modified = true;
                }
                
                // Patch checkins array
                if (parsed.checkins && Array.isArray(parsed.checkins)) {
                    parsed.checkins.forEach(checkin => {
                        // Add serviceDate if missing
                        if (!checkin.serviceDate) {
                            checkin.serviceDate = parsed.date || today;
                            modified = true;
                        }
                        // Add location if missing
                        if (!checkin.location) {
                            checkin.location = location;
                            modified = true;
                        }
                    });
                }
                
                // Patch patients array (for export data)
                if (parsed.patients && Array.isArray(parsed.patients)) {
                    // Convert to checkins format
                    const checkins = [];
                    parsed.patients.forEach(patient => {
                        if (patient.services && Array.isArray(patient.services)) {
                            patient.services.forEach(service => {
                                checkins.push({
                                    patientName: patient.name || 'Unknown',
                                    practitioner: service.practitioner || '',
                                    serviceName: service.name || service.service || '',
                                    category: (service.name || '').toLowerCase().includes('chiro') ? 'Chiropractic' :
                                             (service.name || '').toLowerCase().includes('massage') ? 'Massage' : '',
                                    duration_min: null,
                                    quantity: 1,
                                    price: parseFloat(service.price || service.paymentAmount || 0),
                                    tip: parseFloat(service.tip || 0),
                                    paymentMethod: patient.paymentMethod || service.paymentType || '',
                                    timeIn: patient.timeIn || patient.checkinTime || '',
                                    isNew: patient.newPatient === 'YES' || patient.newPatient === true,
                                    // Add required fields
                                    serviceDate: parsed.date || today,
                                    location: location
                                });
                            });
                        }
                    });
                    
                    // Replace patients with checkins
                    if (checkins.length > 0) {
                        parsed.checkins = checkins;
                        delete parsed.patients;
                        
                        // Calculate totals
                        const serviceRevenue = checkins.reduce((sum, c) => sum + c.price, 0);
                        const tips = checkins.reduce((sum, c) => sum + c.tip, 0);
                        parsed.totals = {
                            serviceRevenue: parseFloat(serviceRevenue.toFixed(2)),
                            tips: parseFloat(tips.toFixed(2)),
                            grandTotal: parseFloat((serviceRevenue + tips).toFixed(2))
                        };
                        
                        modified = true;
                    }
                }
                
                // Save if modified
                if (modified) {
                    localStorage.setItem(key, JSON.stringify(parsed));
                    patchedCount++;
                    console.log(`✅ Patched ${key} - added serviceDate/location to ${parsed.checkins ? parsed.checkins.length : 0} rows`);
                }
                
            } catch (e) {
                console.error(`Error patching ${key}:`, e);
            }
        }
    });
    
    // Also ensure we have both base and location-specific keys
    const finalKey = `accounting_final_${today}`;
    const finalData = localStorage.getItem(finalKey);
    
    if (finalData) {
        const parsed = JSON.parse(finalData);
        const location = parsed.location || 'Birmingham';
        const locKey = `accounting_final_${today}_${location}`;
        
        // Save to location-specific key if it doesn't exist
        if (!localStorage.getItem(locKey)) {
            localStorage.setItem(locKey, finalData);
            console.log(`✅ Created location-specific key: ${locKey}`);
        }
    }
    
    console.log(`✅ Patching complete! Updated ${patchedCount} keys.`);
    return patchedCount;
}

// Run the patch
const result = patchAccountingData();

if (result > 0) {
    alert(`✅ Patched ${result} accounting data entries!\n\nDaily Entry should now display the data correctly.`);
    
    // Reload if on Daily Entry page
    if (window.location.pathname.includes('daily-entry')) {
        window.location.reload();
    }
} else {
    alert('No data needed patching - all data already has required fields.');
}
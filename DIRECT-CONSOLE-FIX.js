// Direct console fix - copy this entire block and paste in console
(function() {
    console.log('🔧 Patching existing accounting data...');
    
    const today = '2025-09-05';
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
                
                // Determine location
                let location = parsed.location || parsed.location_name || 'Berkley';
                if (key.includes('_Birmingham')) location = 'Birmingham';
                if (key.includes('_Berkley')) location = 'Berkley';
                if (key.includes('_UWM')) location = 'UWM';
                
                // Ensure date
                if (!parsed.date) {
                    parsed.date = today;
                    modified = true;
                }
                
                // Patch checkins array
                if (parsed.checkins && Array.isArray(parsed.checkins)) {
                    parsed.checkins.forEach(checkin => {
                        if (!checkin.serviceDate) {
                            checkin.serviceDate = today;
                            modified = true;
                        }
                        if (!checkin.location) {
                            checkin.location = location;
                            modified = true;
                        }
                    });
                }
                
                // Handle export data with patients array
                if (parsed.patients && Array.isArray(parsed.patients)) {
                    const checkins = [];
                    parsed.patients.forEach(patient => {
                        if (patient.services && Array.isArray(patient.services)) {
                            patient.services.forEach(service => {
                                checkins.push({
                                    patientName: patient.name || 'Unknown',
                                    practitioner: service.practitioner || '',
                                    serviceName: service.name || '',
                                    category: (service.name || '').toLowerCase().includes('chiro') ? 'Chiropractic' : 'Massage',
                                    duration_min: null,
                                    quantity: 1,
                                    price: parseFloat(service.price || 0),
                                    tip: parseFloat(service.tip || 0),
                                    paymentMethod: patient.paymentMethod || '',
                                    timeIn: patient.timeIn || '',
                                    isNew: patient.newPatient === 'YES',
                                    serviceDate: today,
                                    location: location
                                });
                            });
                        }
                    });
                    
                    if (checkins.length > 0) {
                        parsed.checkins = checkins;
                        delete parsed.patients;
                        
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
                
                if (modified) {
                    localStorage.setItem(key, JSON.stringify(parsed));
                    patchedCount++;
                    console.log(`✅ Patched ${key}`);
                }
                
            } catch (e) {
                console.error(`Error patching ${key}:`, e);
            }
        }
    });
    
    // Ensure both base and location keys exist
    const finalKey = `accounting_final_${today}`;
    const finalData = localStorage.getItem(finalKey);
    
    if (finalData) {
        try {
            const parsed = JSON.parse(finalData);
            const location = parsed.location || 'Berkley';
            const locKey = `accounting_final_${today}_${location}`;
            
            if (!localStorage.getItem(locKey)) {
                localStorage.setItem(locKey, finalData);
                console.log(`✅ Created ${locKey}`);
            }
        } catch (e) {}
    }
    
    console.log(`✅ Patching complete! Updated ${patchedCount} keys.`);
    alert(`✅ Fixed ${patchedCount} accounting entries!\n\nDaily Entry should now display correctly.`);
    
    if (window.location.pathname.includes('daily-entry')) {
        window.location.reload();
    }
})();
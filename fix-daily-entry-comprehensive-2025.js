// COMPREHENSIVE DAILY ENTRY FIX - 2025-09-06
// This script fixes the data structure mismatch between Export Review and Daily Entry

(function() {
    console.log('🔧 COMPREHENSIVE DAILY ENTRY FIX STARTING...');
    
    // Configuration
    const targetDate = '2025-09-05';
    const targetLocation = 'Berkley';
    
    // Step 1: Find and analyze all data sources
    console.log('\n📊 Step 1: Analyzing data sources...');
    
    const dataKeys = {
        export: `accounting_export_${targetDate}`,
        exportWithLocation: `accounting_export_${targetDate}_${targetLocation.toLowerCase()}`,
        final: `accounting_final_${targetDate}`,
        finalWithLocation: `accounting_final_${targetDate}_${targetLocation}`,
        normalized: `accounting_normalized_${targetDate}`,
        normalizedWithLocation: `accounting_normalized_${targetDate}_${targetLocation}`
    };
    
    let sourceData = null;
    let sourceKey = null;
    
    // Try each key to find valid data
    for (const [type, key] of Object.entries(dataKeys)) {
        const data = localStorage.getItem(key);
        if (data) {
            try {
                const parsed = JSON.parse(data);
                if (parsed.checkins && parsed.checkins.length > 0) {
                    console.log(`✅ Found data in ${key}: ${parsed.checkins.length} items`);
                    sourceData = parsed;
                    sourceKey = key;
                    break;
                }
            } catch (e) {
                console.error(`❌ Error parsing ${key}:`, e.message);
            }
        }
    }
    
    if (!sourceData) {
        console.error('❌ No valid source data found!');
        console.log('\n🔍 All localStorage keys with "accounting":');
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.includes('accounting')) {
                console.log(`  - ${key}`);
            }
        }
        return;
    }
    
    console.log(`\n✅ Using source data from: ${sourceKey}`);
    console.log(`   Location in data: ${sourceData.location || sourceData.location_name || 'Not specified'}`);
    
    // Step 2: Transform data to Daily Entry format
    console.log('\n🔄 Step 2: Transforming data to Daily Entry format...');
    
    // Handle different data structures
    let transformedCheckins = [];
    
    if (sourceData.checkins[0] && sourceData.checkins[0].patient_name) {
        // Export Review format (patients with services)
        console.log('   Detected Export Review format');
        
        transformedCheckins = sourceData.checkins.flatMap(patient => {
            // Create one entry per service for Daily Entry
            if (!patient.services || patient.services.length === 0) {
                return [{
                    // Patient data
                    name: patient.patient_name,
                    patientName: patient.patient_name,
                    phone: patient.patient_phone || '',
                    timeIn: patient.checkin_time || '',
                    
                    // Service data
                    serviceName: 'No Service',
                    services: ['No Service'],
                    practitioner: 'Not Assigned',
                    practitioner_assignments: {},
                    
                    // Financial data
                    price: 0,
                    tip: 0,
                    service_amounts: {},
                    service_tips: {},
                    paymentMethod: patient.payment_method || 'Insurance',
                    
                    // Metadata
                    newPatient: patient.is_new_patient ? 'YES' : 'NO',
                    isNew: patient.is_new_patient || false,
                    location: targetLocation,
                    serviceDate: targetDate,
                    date: targetDate
                }];
            }
            
            return patient.services.map(serviceName => ({
                // Patient data
                name: patient.patient_name,
                patientName: patient.patient_name,
                phone: patient.patient_phone || '',
                timeIn: patient.checkin_time || '',
                
                // Service data
                serviceName: serviceName,
                services: patient.services,
                practitioner: patient.practitioner_assignments?.[serviceName] || 'Not Assigned',
                practitioner_assignments: patient.practitioner_assignments || {},
                
                // Financial data
                price: patient.service_amounts?.[serviceName] || 0,
                tip: patient.service_tips?.[serviceName] || 0,
                service_amounts: patient.service_amounts || {},
                service_tips: patient.service_tips || {},
                paymentMethod: patient.payment_method || 'Insurance',
                
                // Metadata
                newPatient: patient.is_new_patient ? 'YES' : 'NO',
                isNew: patient.is_new_patient || false,
                location: targetLocation,
                serviceDate: targetDate,
                date: targetDate
            }));
        });
    } else if (sourceData.checkins[0] && sourceData.checkins[0].name) {
        // Already in Daily Entry format
        console.log('   Data already in Daily Entry format');
        transformedCheckins = sourceData.checkins.map(checkin => ({
            ...checkin,
            patientName: checkin.patientName || checkin.name,
            location: checkin.location || targetLocation,
            serviceDate: checkin.serviceDate || targetDate,
            date: checkin.date || targetDate
        }));
    } else {
        console.error('❌ Unknown data format!');
        console.log('   First checkin:', sourceData.checkins[0]);
        return;
    }
    
    console.log(`✅ Transformed ${transformedCheckins.length} service entries`);
    
    // Step 3: Create properly formatted data objects
    console.log('\n📝 Step 3: Creating formatted data objects...');
    
    // Daily Entry format
    const dailyEntryData = {
        date: targetDate,
        location: targetLocation,
        location_name: targetLocation,
        cafe_sales: sourceData.cafe_sales || 0,
        retail_sales: sourceData.retail_sales || 0,
        daily_notes: sourceData.daily_notes || '',
        checkins: transformedCheckins
    };
    
    // Normalized format (for compatibility)
    const normalizedData = {
        version: 1,
        date: targetDate,
        location: targetLocation,
        checkins: transformedCheckins,
        totals: {
            serviceRevenue: transformedCheckins.reduce((sum, c) => sum + (c.price || 0), 0),
            tips: transformedCheckins.reduce((sum, c) => sum + (c.tip || 0), 0),
            grandTotal: transformedCheckins.reduce((sum, c) => sum + (c.price || 0) + (c.tip || 0), 0)
        }
    };
    
    // Step 4: Clear conflicting data and save
    console.log('\n💾 Step 4: Saving data to localStorage...');
    
    // Clear ALL potential conflicting keys
    const keysToRemove = [
        `accounting_final_${targetDate}`,
        `accounting_final_${targetDate}_Birmingham`,
        `accounting_final_${targetDate}_UWM`,
        `accounting_normalized_${targetDate}`,
        `accounting_normalized_${targetDate}_Birmingham`,
        `accounting_normalized_${targetDate}_UWM`
    ];
    
    keysToRemove.forEach(key => {
        if (localStorage.getItem(key)) {
            localStorage.removeItem(key);
            console.log(`   Removed: ${key}`);
        }
    });
    
    // Save the correct data
    localStorage.setItem(`accounting_final_${targetDate}_${targetLocation}`, JSON.stringify(dailyEntryData));
    localStorage.setItem(`accounting_final_${targetDate}`, JSON.stringify(dailyEntryData)); // Fallback
    localStorage.setItem(`accounting_normalized_${targetDate}_${targetLocation}`, JSON.stringify(normalizedData));
    
    console.log('✅ Data saved successfully!');
    
    // Step 5: Update the page if we're on Daily Entry
    console.log('\n🔄 Step 5: Updating Daily Entry page...');
    
    if (window.location.pathname.includes('daily-entry')) {
        // Check if page has already loaded
        const noDataSection = document.getElementById('noDataSection');
        const reportContent = document.getElementById('reportContent');
        
        if (noDataSection && reportContent) {
            console.log('   Daily Entry page detected, injecting report...');
            
            // Hide no data message
            noDataSection.style.display = 'none';
            reportContent.style.display = 'block';
            
            // Generate report HTML
            const patients = {};
            transformedCheckins.forEach(entry => {
                const key = entry.name || entry.patientName;
                if (!patients[key]) {
                    patients[key] = {
                        name: key,
                        phone: entry.phone,
                        timeIn: entry.timeIn,
                        services: [],
                        practitioners: [],
                        totalAmount: 0,
                        totalTip: 0,
                        paymentMethod: entry.paymentMethod
                    };
                }
                patients[key].services.push(entry.serviceName);
                patients[key].practitioners.push(`${entry.serviceName}: ${entry.practitioner}`);
                patients[key].totalAmount += entry.price || 0;
                patients[key].totalTip += entry.tip || 0;
            });
            
            const patientList = Object.values(patients);
            const totalRevenue = patientList.reduce((sum, p) => sum + p.totalAmount, 0);
            const totalTips = patientList.reduce((sum, p) => sum + p.totalTip, 0);
            
            reportContent.innerHTML = `
                <div class="summary-section">
                    <h3>Daily Report - ${targetLocation} - ${targetDate}</h3>
                    <table class="summary-table">
                        <tr><td>Total Patients:</td><td>${patientList.length}</td></tr>
                        <tr><td>Total Services:</td><td>${transformedCheckins.length}</td></tr>
                        <tr><td>Service Revenue:</td><td>$${totalRevenue.toFixed(2)}</td></tr>
                        <tr><td>Tips:</td><td>$${totalTips.toFixed(2)}</td></tr>
                        <tr class="total-row">
                            <td><strong>Grand Total:</strong></td>
                            <td><strong>$${(totalRevenue + totalTips).toFixed(2)}</strong></td>
                        </tr>
                    </table>
                </div>
                
                <div class="details-section">
                    <h3>Patient Details</h3>
                    <table class="report-table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Patient</th>
                                <th>Time</th>
                                <th>Services</th>
                                <th>Payment</th>
                                <th>Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${patientList.map((patient, i) => `
                                <tr>
                                    <td>${i + 1}</td>
                                    <td>${patient.name}</td>
                                    <td>${patient.timeIn}</td>
                                    <td>${patient.services.join(', ')}</td>
                                    <td>${patient.paymentMethod}</td>
                                    <td>$${(patient.totalAmount + patient.totalTip).toFixed(2)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
            
            // Update window data
            window.dailyReportData = dailyEntryData;
            
            console.log('✅ Report injected successfully!');
        } else {
            console.log('   Reloading page to apply changes...');
            window.location.reload();
        }
    } else {
        console.log('✅ Data fixed! Please go to Daily Entry or reload the page.');
        alert(`✅ Daily Entry data fixed!\n\n${targetLocation} data restored:\n- ${Object.keys(patients || {}).length} patients\n- ${transformedCheckins.length} services\n\nPlease reload Daily Entry.`);
    }
    
    console.log('\n✨ FIX COMPLETE!');
    
})();
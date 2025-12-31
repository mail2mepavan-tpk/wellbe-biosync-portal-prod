// FORCE EXPORT BERKLEY DATA FROM EXPORT REVIEW
// Run this on the Export Review page showing Berkley patients

(function() {
    console.log('🔧 Forcing Berkley export from current page...');
    
    // Get all patient cards from the page
    const patientCards = document.querySelectorAll('.patient-card');
    console.log(`Found ${patientCards.length} patients on page`);
    
    if (patientCards.length === 0) {
        alert('❌ No patient cards found! Make sure you\'re on Export Review page.');
        return;
    }
    
    // Extract patient data from the DOM
    const patients = [];
    
    patientCards.forEach(card => {
        const nameEl = card.querySelector('.patient-name');
        const phoneEl = card.querySelector('.phone');
        const timeEl = card.querySelector('.time-in');
        const newPatientEl = card.querySelector('.new-patient');
        
        const patient = {
            name: nameEl ? nameEl.textContent.trim() : 'Unknown',
            phone: phoneEl ? phoneEl.textContent.replace('Phone:', '').trim() : '',
            timeIn: timeEl ? timeEl.textContent.replace('Check-in:', '').trim() : '',
            newPatient: newPatientEl ? (newPatientEl.textContent.includes('First Visit') ? 'YES' : 'NO') : 'NO',
            paymentMethod: 'Insurance',
            services: []
        };
        
        // Get services for this patient
        const serviceRows = card.querySelectorAll('.service-row');
        serviceRows.forEach(row => {
            const serviceSelect = row.querySelector('select[name*="service"]');
            const practitionerSelect = row.querySelector('select[name*="practitioner"]');
            const priceInput = row.querySelector('input[name*="amount"]');
            const tipInput = row.querySelector('input[name*="tip"]');
            
            if (serviceSelect && practitionerSelect) {
                patient.services.push({
                    name: serviceSelect.value || serviceSelect.options[serviceSelect.selectedIndex]?.text || 'Unknown',
                    practitioner: practitionerSelect.value || practitionerSelect.options[practitionerSelect.selectedIndex]?.text || '',
                    price: parseFloat(priceInput?.value || 0),
                    tip: parseFloat(tipInput?.value || 0)
                });
            }
        });
        
        // If no services found, check for the displayed service info
        if (patient.services.length === 0) {
            const serviceTexts = card.querySelectorAll('.service-info');
            serviceTexts.forEach(text => {
                const content = text.textContent;
                if (content.includes('Chiropractic') || content.includes('Massage')) {
                    patient.services.push({
                        name: content.includes('Chiropractic') ? 'Chiropractic' : 'Massage',
                        practitioner: content.includes('Dr. Kenneth') ? 'Dr. Kenneth Bahoora' : 'NOI',
                        price: 0,
                        tip: 0
                    });
                }
            });
        }
        
        patients.push(patient);
    });
    
    console.log(`Extracted ${patients.length} patients with services`);
    
    // Create export data
    const exportData = {
        date: '2025-09-05',
        location: 'Berkley',
        location_name: 'Berkley',
        patients: patients,
        checkins: [] // We'll also create the normalized version
    };
    
    // Create normalized checkins for Daily Entry
    patients.forEach(patient => {
        patient.services.forEach(service => {
            exportData.checkins.push({
                patientName: patient.name,
                practitioner: service.practitioner,
                serviceName: service.name,
                category: service.name,
                duration_min: null,
                quantity: 1,
                price: service.price,
                tip: service.tip,
                paymentMethod: patient.paymentMethod,
                timeIn: patient.timeIn,
                isNew: patient.newPatient === 'YES',
                // CRITICAL FIELDS
                serviceDate: '2025-09-05',
                location: 'Berkley',
                date: '2025-09-05'
            });
        });
    });
    
    // Calculate totals
    const serviceRevenue = exportData.checkins.reduce((sum, c) => sum + c.price, 0);
    const tips = exportData.checkins.reduce((sum, c) => sum + c.tip, 0);
    
    // Create final data structure
    const finalData = {
        version: 1,
        date: '2025-09-05',
        location: 'Berkley',
        checkins: exportData.checkins,
        totals: {
            serviceRevenue: serviceRevenue,
            tips: tips,
            grandTotal: serviceRevenue + tips
        }
    };
    
    // Save to all storage keys
    const keys = [
        'accounting_export_2025-09-05',
        'accounting_final_2025-09-05',
        'accounting_final_2025-09-05_Berkley',
        'accounting_normalized_2025-09-05',
        'accounting_archive_2025-09-05'
    ];
    
    // Save export format
    localStorage.setItem('accounting_export_2025-09-05', JSON.stringify(exportData));
    
    // Save final format to other keys
    keys.slice(1).forEach(key => {
        localStorage.setItem(key, JSON.stringify(finalData));
        console.log(`✅ Saved to ${key}`);
    });
    
    // Update location
    localStorage.setItem('selectedLocationName', 'Berkley');
    
    console.log('✅ Export complete!');
    console.log(`- ${patients.length} patients`);
    console.log(`- ${exportData.checkins.length} total services`);
    
    alert(
        `✅ Successfully exported Berkley data!\n\n` +
        `Patients: ${patients.length}\n` +
        `Total Services: ${exportData.checkins.length}\n\n` +
        `Click OK to open Daily Entry.`
    );
    
    // Open Daily Entry
    window.open('/accounting/daily-entry.html?date=2025-09-05&location=Berkley', '_blank');
})();
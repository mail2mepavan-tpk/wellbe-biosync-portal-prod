// RESTORE BERKLEY EXPORT DATA
(function() {
    console.log('🔧 Restoring Berkley export data...');
    
    // Get the Berkley export data that's still there
    const berkleyExport = localStorage.getItem('accounting_export_2025-09-05');
    if (!berkleyExport) {
        alert('❌ No Berkley export data found!');
        return;
    }
    
    const exportData = JSON.parse(berkleyExport);
    console.log(`Found ${exportData.checkins.length} Berkley patients`);
    
    // Transform to Daily Entry format
    const dailyEntryData = {
        date: '2025-09-05',
        location: 'Berkley',
        cafe_sales: exportData.cafe_sales || 0,
        retail_sales: exportData.retail_sales || 0,
        daily_notes: exportData.daily_notes || '',
        checkins: exportData.checkins.map(checkin => ({
            // Map to Daily Entry format
            name: checkin.patient_name || checkin.name,
            phone: checkin.patient_phone,
            timeIn: checkin.checkin_time,
            services: checkin.services,
            practitioner_assignments: checkin.practitioner_assignments,
            service_amounts: checkin.service_amounts,
            service_tips: checkin.service_tips,
            service_payments: checkin.service_payments,
            accounting_notes: checkin.accounting_notes,
            paymentMethod: checkin.payment_method,
            newPatient: checkin.is_new_patient ? 'YES' : 'NO',
            location: 'Berkley'
        }))
    };
    
    // Save ONLY to Berkley-specific final key
    localStorage.setItem('accounting_final_2025-09-05_Berkley', JSON.stringify(dailyEntryData));
    
    // Also create a normalized version
    const normalizedData = {
        version: 1,
        date: '2025-09-05',
        location: 'Berkley',
        checkins: exportData.checkins.flatMap(patient => {
            return patient.services.map(serviceName => ({
                patientName: patient.patient_name,
                practitioner: patient.practitioner_assignments?.[serviceName] || '',
                serviceName: serviceName,
                category: serviceName,
                duration_min: null,
                quantity: 1,
                price: patient.service_amounts?.[serviceName] || 0,
                tip: patient.service_tips?.[serviceName] || 0,
                paymentMethod: patient.payment_method || 'Insurance',
                timeIn: patient.checkin_time,
                isNew: patient.is_new_patient,
                location: 'Berkley',
                serviceDate: '2025-09-05',
                date: '2025-09-05'
            }));
        }),
        totals: {
            serviceRevenue: 0,
            tips: 0,
            grandTotal: 0
        }
    };
    
    localStorage.setItem('accounting_normalized_2025-09-05_Berkley', JSON.stringify(normalizedData));
    
    console.log('✅ Restored Berkley data:');
    console.log(`- ${dailyEntryData.checkins.length} patients`);
    console.log(`- ${normalizedData.checkins.length} total services`);
    
    alert('✅ Berkley data restored!\n\nNow reload Daily Entry or click Update Report.');
    
    // Try to trigger update if on Daily Entry page
    if (window.location.pathname.includes('daily-entry')) {
        if (typeof window.updateReport === 'function') {
            window.updateReport();
        }
        const updateBtn = document.querySelector('button[onclick*="updateReport"]');
        if (updateBtn) updateBtn.click();
    }
})();
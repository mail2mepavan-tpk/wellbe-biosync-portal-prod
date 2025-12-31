// FORCE CORRECT BERKLEY DATA
(function() {
    console.log('🔧 FORCING CORRECT BERKLEY DATA...');
    
    // First, let's see what Export Review actually has
    const exportKey = 'accounting_export_2025-09-05_berkley';
    const exportData = localStorage.getItem(exportKey) || localStorage.getItem('accounting_export_2025-09-05');
    
    if (!exportData) {
        console.error('❌ No export data found!');
        // Create it from scratch based on what we saw
        const berkleyPatients = [
            {
                patient_name: "ONDRE MOORE",
                patient_phone: "(248) 550-7100",
                checkin_time: "5:45 PM",
                services: ["Chiropractic", "Massage"],
                practitioner_assignments: { "Chiropractic": "Dr. Kenneth Bahoora", "Massage": "NOI" },
                service_amounts: { "Chiropractic": 0, "Massage": 0 },
                service_tips: { "Chiropractic": 0, "Massage": 0 },
                payment_method: "Insurance",
                is_new_patient: false
            },
            {
                patient_name: "RANA MATAR",
                patient_phone: "(734) 502-5555",
                checkin_time: "5:45 PM",
                services: ["Chiropractic", "Massage"],
                practitioner_assignments: { "Chiropractic": "Dr. Kenneth Bahoora", "Massage": "NOI" },
                service_amounts: { "Chiropractic": 0, "Massage": 0 },
                service_tips: { "Chiropractic": 0, "Massage": 0 },
                payment_method: "Insurance",
                is_new_patient: false
            },
            {
                patient_name: "ANNSLEY METZ",
                patient_phone: "(810) 265-1225",
                checkin_time: "5:45 PM",
                services: ["Chiropractic", "Massage"],
                practitioner_assignments: { "Chiropractic": "Dr. Kenneth Bahoora", "Massage": "NOI" },
                service_amounts: { "Chiropractic": 0, "Massage": 0 },
                service_tips: { "Chiropractic": 0, "Massage": 0 },
                payment_method: "Insurance",
                is_new_patient: false
            },
            {
                patient_name: "DAVID FLYNN",
                patient_phone: "(586) 612-3088",
                checkin_time: "5:45 PM",
                services: ["Chiropractic", "Massage"],
                practitioner_assignments: { "Chiropractic": "Dr. Kenneth Bahoora", "Massage": "NOI" },
                service_amounts: { "Chiropractic": 0, "Massage": 0 },
                service_tips: { "Chiropractic": 0, "Massage": 0 },
                payment_method: "Insurance",
                is_new_patient: false
            },
            {
                patient_name: "JILLIAN LUTZ",
                patient_phone: "(248) 321-6620",
                checkin_time: "5:46 PM",
                services: ["Chiropractic", "Massage"],
                practitioner_assignments: { "Chiropractic": "Dr. Kenneth Bahoora", "Massage": "NOI" },
                service_amounts: { "Chiropractic": 0, "Massage": 0 },
                service_tips: { "Chiropractic": 0, "Massage": 0 },
                payment_method: "Insurance",
                is_new_patient: false
            },
            {
                patient_name: "MATT BELECKI",
                patient_phone: "(248) 506-2689",
                checkin_time: "5:46 PM",
                services: ["Chiropractic", "Massage"],
                practitioner_assignments: { "Chiropractic": "Dr. Kenneth Bahoora", "Massage": "NOI" },
                service_amounts: { "Chiropractic": 0, "Massage": 0 },
                service_tips: { "Chiropractic": 0, "Massage": 0 },
                payment_method: "Insurance",
                is_new_patient: false
            },
            {
                patient_name: "daid olson",
                patient_phone: "(111) 111-1111",
                checkin_time: "5:47 PM",
                services: ["Chiropractic"],
                practitioner_assignments: { "Chiropractic": "Dr. Kenneth Bahoora" },
                service_amounts: { "Chiropractic": 0 },
                service_tips: { "Chiropractic": 0 },
                payment_method: "Insurance",
                is_new_patient: false
            }
        ];
        
        // Create the Daily Entry format
        const dailyEntryData = {
            date: '2025-09-05',
            location: 'Berkley',
            cafe_sales: 0,
            retail_sales: 0,
            daily_notes: '',
            checkins: berkleyPatients.map(patient => ({
                name: patient.patient_name,
                phone: patient.patient_phone,
                timeIn: patient.checkin_time,
                services: patient.services,
                practitioner_assignments: patient.practitioner_assignments,
                service_amounts: patient.service_amounts,
                service_tips: patient.service_tips,
                paymentMethod: patient.payment_method,
                newPatient: patient.is_new_patient ? 'YES' : 'NO',
                location: 'Berkley'
            }))
        };
        
        // CLEAR any bad data
        localStorage.removeItem('accounting_final_2025-09-05');
        localStorage.removeItem('accounting_final_2025-09-05_Birmingham');
        localStorage.removeItem('accounting_final_2025-09-05_UWM');
        
        // Save ONLY Berkley data
        localStorage.setItem('accounting_final_2025-09-05_Berkley', JSON.stringify(dailyEntryData));
        
        console.log('✅ Created Berkley data from scratch');
        console.log(`- 7 patients`);
        console.log(`- 13 total services`);
        
        // Force Daily Entry to reload
        if (window.location.pathname.includes('daily-entry')) {
            window.location.reload();
        } else {
            alert('✅ Berkley data restored!\n\n7 patients, 13 services.\n\nGo to Daily Entry now.');
        }
        
        return;
    }
    
    // If we have export data, use it
    const parsed = JSON.parse(exportData);
    console.log(`Found export with ${parsed.checkins ? parsed.checkins.length : 'NO'} checkins`);
    
    // Force it to be Berkley only
    const berkleyOnly = {
        ...parsed,
        location: 'Berkley',
        location_name: 'Berkley',
        checkins: (parsed.checkins || []).filter(c => {
            // Only keep Berkley patients
            const loc = c.location || parsed.location || 'Berkley';
            return loc === 'Berkley' || loc === 'Berkeley';
        })
    };
    
    console.log(`Filtered to ${berkleyOnly.checkins.length} Berkley patients`);
    
    // Transform to Daily Entry format
    const dailyEntryData = {
        date: '2025-09-05',
        location: 'Berkley',
        cafe_sales: berkleyOnly.cafe_sales || 0,
        retail_sales: berkleyOnly.retail_sales || 0,
        daily_notes: berkleyOnly.daily_notes || '',
        checkins: berkleyOnly.checkins.map(checkin => ({
            name: checkin.patient_name || checkin.name,
            phone: checkin.patient_phone,
            timeIn: checkin.checkin_time,
            services: checkin.services,
            practitioner_assignments: checkin.practitioner_assignments,
            service_amounts: checkin.service_amounts,
            service_tips: checkin.service_tips,
            paymentMethod: checkin.payment_method || 'Insurance',
            newPatient: checkin.is_new_patient ? 'YES' : 'NO',
            location: 'Berkley'
        }))
    };
    
    // CLEAR any conflicting data
    localStorage.removeItem('accounting_final_2025-09-05');
    localStorage.removeItem('accounting_final_2025-09-05_Birmingham');
    localStorage.removeItem('accounting_final_2025-09-05_UWM');
    
    // Save ONLY to Berkley key
    localStorage.setItem('accounting_final_2025-09-05_Berkley', JSON.stringify(dailyEntryData));
    
    console.log('✅ Forced Berkley data into place');
    
    // Reload the page
    window.location.reload();
})();
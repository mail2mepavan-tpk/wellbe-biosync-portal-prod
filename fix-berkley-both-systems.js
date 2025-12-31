// FINAL FIX - Works with BOTH Daily Entry systems
(function() {
    console.log('🔧 Creating Berkley data for BOTH Daily Entry systems...');
    
    // The 7 Berkley patients
    const berkleyPatients = [
        {
            name: "ONDRE MOORE",
            phone: "(248) 550-7100",
            timeIn: "5:45 PM",
            services: [
                { name: "Chiropractic", practitioner: "Dr. Kenneth Bahoora", price: 0, tip: 0 },
                { name: "Massage", practitioner: "NOI", price: 0, tip: 0 }
            ],
            paymentMethod: "Insurance",
            newPatient: "NO"
        },
        {
            name: "RANA MATAR",
            phone: "(734) 502-5555",
            timeIn: "5:45 PM",
            services: [
                { name: "Chiropractic", practitioner: "Dr. Kenneth Bahoora", price: 0, tip: 0 },
                { name: "Massage", practitioner: "NOI", price: 0, tip: 0 }
            ],
            paymentMethod: "Insurance",
            newPatient: "NO"
        },
        {
            name: "ANNSLEY METZ",
            phone: "(810) 265-1225",
            timeIn: "5:45 PM",
            services: [
                { name: "Chiropractic", practitioner: "Dr. Kenneth Bahoora", price: 0, tip: 0 },
                { name: "Massage", practitioner: "NOI", price: 0, tip: 0 }
            ],
            paymentMethod: "Insurance",
            newPatient: "NO"
        },
        {
            name: "DAVID FLYNN",
            phone: "(586) 612-3088",
            timeIn: "5:45 PM",
            services: [
                { name: "Chiropractic", practitioner: "Dr. Kenneth Bahoora", price: 0, tip: 0 },
                { name: "Massage", practitioner: "NOI", price: 0, tip: 0 }
            ],
            paymentMethod: "Insurance",
            newPatient: "NO"
        },
        {
            name: "JILLIAN LUTZ",
            phone: "(248) 321-6620",
            timeIn: "5:46 PM",
            services: [
                { name: "Chiropractic", practitioner: "Dr. Kenneth Bahoora", price: 0, tip: 0 },
                { name: "Massage", practitioner: "NOI", price: 0, tip: 0 }
            ],
            paymentMethod: "Insurance",
            newPatient: "NO"
        },
        {
            name: "MATT BELECKI",
            phone: "(248) 506-2689",
            timeIn: "5:46 PM",
            services: [
                { name: "Chiropractic", practitioner: "Dr. Kenneth Bahoora", price: 0, tip: 0 },
                { name: "Massage", practitioner: "NOI", price: 0, tip: 0 }
            ],
            paymentMethod: "Insurance",
            newPatient: "NO"
        },
        {
            name: "daid olson",
            phone: "(111) 111-1111",
            timeIn: "5:47 PM",
            services: [
                { name: "Chiropractic", practitioner: "Dr. Kenneth Bahoora", price: 0, tip: 0 }
            ],
            paymentMethod: "Insurance",
            newPatient: "NO"
        }
    ];
    
    // Create BOTH data formats
    
    // Format 1: For the original daily-entry.html system
    const checkinsForOriginal = berkleyPatients.map(patient => {
        const serviceNames = patient.services.map(s => s.name);
        const practitionerAssignments = {};
        const serviceAmounts = {};
        const serviceTips = {};
        
        patient.services.forEach(s => {
            practitionerAssignments[s.name] = s.practitioner;
            serviceAmounts[s.name] = s.price;
            serviceTips[s.name] = s.tip;
        });
        
        return {
            name: patient.name,
            phone: patient.phone,
            timeIn: patient.timeIn,
            services: serviceNames,  // Array of service names
            practitioner_assignments: practitionerAssignments,
            service_amounts: serviceAmounts,
            service_tips: serviceTips,
            paymentMethod: patient.paymentMethod,
            newPatient: patient.newPatient,
            location: 'Berkley'
        };
    });
    
    // Format 2: For the normalizer system (flat structure)
    const checkinsFlat = [];
    berkleyPatients.forEach(patient => {
        patient.services.forEach(service => {
            checkinsFlat.push({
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
                location: 'Berkley',
                serviceDate: '2025-09-05',
                date: '2025-09-05'
            });
        });
    });
    
    // Create data for original system
    const dataForOriginal = {
        date: '2025-09-05',
        location: 'Berkley',
        checkins: checkinsForOriginal,
        cafe_sales: 0,
        retail_sales: 0,
        daily_notes: ''
    };
    
    // Create data for normalizer system
    const dataForNormalizer = {
        version: 1,
        date: '2025-09-05',
        location: 'Berkley',
        checkins: checkinsFlat,
        totals: {
            serviceRevenue: 0,
            tips: 0,
            grandTotal: 0
        },
        cafe_sales: 0,
        retail_sales: 0,
        daily_notes: ''
    };
    
    // Create export format (what Export Review creates)
    const exportData = {
        date: '2025-09-05',
        location: 'Berkley',
        location_name: 'Berkley',
        patients: berkleyPatients
    };
    
    // Save ALL formats to ALL keys
    const keys = [
        'accounting_final_2025-09-05',
        'accounting_final_2025-09-05_Berkley',
        'accounting_normalized_2025-09-05',
        'accounting_archive_2025-09-05'
    ];
    
    // Save both formats to ensure compatibility
    keys.forEach(key => {
        // Use original format for final keys, normalized for others
        const dataToSave = key.includes('final') ? dataForOriginal : dataForNormalizer;
        localStorage.setItem(key, JSON.stringify(dataToSave));
        console.log(`✅ Saved to ${key}`);
    });
    
    // Also save export format
    localStorage.setItem('accounting_export_2025-09-05', JSON.stringify(exportData));
    
    // Update location
    localStorage.setItem('selectedLocationName', 'Berkley');
    localStorage.setItem('currentPracticeLocation', 'Berkley');
    
    // Make data globally available for BOTH systems
    window.dailyReportData = dataForOriginal;
    window.__ACCOUNTING_DAILY = dataForNormalizer;
    window.ACCOUNTING_DATA = dataForNormalizer;
    
    console.log('✅ Created data for BOTH systems');
    console.log('- Original system: 7 patients with services arrays');
    console.log('- Normalizer system: 13 flat checkin records');
    
    // Force reload the page to ensure clean state
    alert('✅ Berkley data loaded!\n\n7 patients, 13 services.\n\nThe page will reload to display the data.');
    
    // Reload with correct parameters
    window.location.href = '/accounting/daily-entry.html?date=2025-09-05&location=Berkley';
})();
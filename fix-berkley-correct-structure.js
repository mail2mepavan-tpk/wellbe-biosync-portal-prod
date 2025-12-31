// FIX BERKLEY DATA WITH CORRECT STRUCTURE FOR DAILY ENTRY
// This creates the exact structure Daily Entry expects

(function() {
    console.log('🔧 Creating Berkley data with correct structure...');
    
    // The 7 Berkley patients from Export Review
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
    
    // Convert to the structure Daily Entry expects
    const checkins = berkleyPatients.map(patient => {
        // Extract service names array
        const serviceNames = patient.services.map(s => s.name);
        
        // Create practitioner assignments object
        const practitionerAssignments = {};
        patient.services.forEach(s => {
            practitionerAssignments[s.name] = s.practitioner;
        });
        
        // Create service amounts object
        const serviceAmounts = {};
        patient.services.forEach(s => {
            serviceAmounts[s.name] = s.price;
        });
        
        // Create service tips object
        const serviceTips = {};
        patient.services.forEach(s => {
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
            location: 'Berkley',  // CRITICAL: Add location to each checkin
            date: '2025-09-05'    // Add date too
        };
    });
    
    // Create the final data structure
    const finalData = {
        date: '2025-09-05',
        location: 'Berkley',
        checkins: checkins,
        cafe_sales: 0,
        retail_sales: 0,
        daily_notes: ''
    };
    
    // Save to the key Daily Entry looks for
    const key = 'accounting_final_2025-09-05';
    localStorage.setItem(key, JSON.stringify(finalData));
    console.log(`✅ Saved to ${key}`);
    
    // Also save location-specific key
    const locKey = 'accounting_final_2025-09-05_Berkley';
    localStorage.setItem(locKey, JSON.stringify(finalData));
    console.log(`✅ Saved to ${locKey}`);
    
    // Update location
    localStorage.setItem('selectedLocationName', 'Berkley');
    
    // Make data globally available
    window.dailyReportData = finalData;
    
    // Log what we created
    console.log('✅ Created data structure:');
    console.log('- 7 patients');
    console.log('- 13 total services');
    console.log('- Structure matches Daily Entry expectations');
    
    // Update form fields
    const setInput = (selector, value) => {
        const el = document.querySelector(selector);
        if (el) {
            el.value = value;
            el.dispatchEvent(new Event('change', { bubbles: true }));
        }
    };
    
    setInput('#fromDate', '09/05/2025');
    setInput('#toDate', '09/05/2025');
    setInput('#location', 'Berkley');
    
    // Try to render
    if (typeof window.loadDailyReport === 'function') {
        console.log('Calling loadDailyReport...');
        window.loadDailyReport();
    }
    
    // Click update button
    const updateBtn = document.querySelector('button[onclick*="updateReport"]');
    if (updateBtn) {
        console.log('Clicking update button...');
        updateBtn.click();
    }
    
    alert('✅ Berkley data loaded with correct structure!\n\n7 patients, 13 services.\n\nThe report should now display.');
})();
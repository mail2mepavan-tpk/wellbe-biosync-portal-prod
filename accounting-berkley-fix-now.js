// IMMEDIATE FIX FOR BERKLEY DAILY ENTRY
// This script forces Berkley data to appear in Daily Entry
// Run this in browser console on Daily Entry page

(function() {
    console.log('🔧 Forcing Berkley data into Daily Entry...');
    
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
    
    // Convert to Daily Entry format
    const checkins = [];
    berkleyPatients.forEach(patient => {
        patient.services.forEach(service => {
            checkins.push({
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
                // CRITICAL FIELDS FOR DAILY ENTRY
                serviceDate: '2025-09-05',
                location: 'Berkley',
                date: '2025-09-05'
            });
        });
    });
    
    console.log(`Created ${checkins.length} Berkley check-ins (7 patients, 13 services)`);
    
    // Create the data structure Daily Entry expects
    const finalData = {
        version: 1,
        date: '2025-09-05',
        location: 'Berkley',
        checkins: checkins,
        totals: {
            serviceRevenue: 0,
            tips: 0,
            grandTotal: 0
        }
    };
    
    // Save to ALL possible storage keys
    const keys = [
        'accounting_final_2025-09-05',
        'accounting_final_2025-09-05_Berkley',
        'accounting_normalized_2025-09-05',
        'accounting_archive_2025-09-05',
        'accounting_export_2025-09-05'
    ];
    
    keys.forEach(key => {
        localStorage.setItem(key, JSON.stringify(finalData));
        console.log(`✅ Saved to ${key}`);
    });
    
    // Update location
    localStorage.setItem('selectedLocationName', 'Berkley');
    localStorage.setItem('currentPracticeLocation', 'Berkley');
    
    // Make data globally available
    window.__DAILY_ENTRY_DATA = finalData;
    window.ACCOUNTING_DATA = finalData;
    window.dailyReportData = finalData;
    
    // Update form fields
    const setInput = (selector, value) => {
        const el = document.querySelector(selector);
        if (el) {
            el.value = value;
            el.dispatchEvent(new Event('change', { bubbles: true }));
            el.dispatchEvent(new Event('input', { bubbles: true }));
        }
    };
    
    setInput('#fromDate', '09/05/2025');
    setInput('#toDate', '09/05/2025');
    setInput('#location', 'Berkley');
    
    // Try all render methods
    if (typeof window.renderDailyAccounting === 'function') {
        window.renderDailyAccounting(finalData);
    }
    if (typeof window.updateReport === 'function') {
        window.updateReport();
    }
    
    // Click update button
    const updateBtn = document.querySelector('button[onclick*="updateReport"]');
    if (updateBtn) {
        updateBtn.click();
    }
    
    // Force page reload with Berkley
    if (!window.location.search.includes('location=Berkley')) {
        setTimeout(() => {
            window.location.href = 'daily-entry.html?date=2025-09-05&location=Berkley';
        }, 500);
    } else {
        alert('✅ Berkley data loaded! 7 patients, 13 services.\n\nThe report should now display.');
    }
})();
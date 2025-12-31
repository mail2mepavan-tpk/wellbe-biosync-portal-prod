// FIX EXPORT REVIEW TO DAILY ENTRY WORKFLOW
// This ensures Export Review creates data in the format Daily Entry expects

(function() {
    console.log('🔧 Fixing Export to Daily Entry workflow...');
    
    // Override the export function in Export Review
    if (window.location.pathname.includes('export-review')) {
        console.log('📊 On Export Review page - patching export function...');
        
        // Store the original function
        const originalExport = window.exportToAccounting || function() {};
        
        // Create new export function that creates the correct format
        window.exportToAccounting = function() {
            console.log('🔄 Custom export function running...');
            
            // Get the data from the page
            const patientCards = document.querySelectorAll('.patient-card');
            const date = document.querySelector('#reportDate')?.value || '2025-09-05';
            const location = document.querySelector('#location')?.textContent || 
                           localStorage.getItem('selectedLocationName') || 'Berkley';
            
            // Build the checkins in the format Daily Entry expects
            const checkins = [];
            
            patientCards.forEach(card => {
                const name = card.querySelector('.patient-name')?.textContent.trim() || '';
                const phone = card.querySelector('.phone')?.textContent.replace('Phone:', '').trim() || '';
                const timeIn = card.querySelector('.time-in')?.textContent.replace('Check-in:', '').trim() || '';
                const paymentMethod = card.querySelector('select[name*="paymentMethod"]')?.value || 'Insurance';
                const newPatient = card.querySelector('.new-patient')?.textContent.includes('First Visit') ? 'YES' : 'NO';
                
                // Get all services for this patient
                const serviceNames = [];
                const practitionerAssignments = {};
                const serviceAmounts = {};
                const serviceTips = {};
                
                const serviceRows = card.querySelectorAll('.service-row');
                serviceRows.forEach(row => {
                    const serviceName = row.querySelector('select[name*="service"]')?.value || 
                                      row.querySelector('.service-name')?.textContent || '';
                    const practitioner = row.querySelector('select[name*="practitioner"]')?.value || '';
                    const amount = parseFloat(row.querySelector('input[name*="amount"]')?.value || 0);
                    const tip = parseFloat(row.querySelector('input[name*="tip"]')?.value || 0);
                    
                    if (serviceName) {
                        serviceNames.push(serviceName);
                        practitionerAssignments[serviceName] = practitioner;
                        serviceAmounts[serviceName] = amount;
                        serviceTips[serviceName] = tip;
                    }
                });
                
                if (serviceNames.length > 0) {
                    checkins.push({
                        name: name,
                        phone: phone,
                        timeIn: timeIn,
                        services: serviceNames,
                        practitioner_assignments: practitionerAssignments,
                        service_amounts: serviceAmounts,
                        service_tips: serviceTips,
                        paymentMethod: paymentMethod,
                        newPatient: newPatient,
                        location: location
                    });
                }
            });
            
            // Create the final data structure
            const exportData = {
                date: date,
                location: location,
                checkins: checkins,
                cafe_sales: parseFloat(document.querySelector('input[name="cafeSales"]')?.value || 0),
                retail_sales: parseFloat(document.querySelector('input[name="retailSales"]')?.value || 0),
                daily_notes: document.querySelector('textarea[name="dailyNotes"]')?.value || ''
            };
            
            // Save to the correct keys
            localStorage.setItem(`accounting_final_${date}`, JSON.stringify(exportData));
            localStorage.setItem(`accounting_final_${date}_${location}`, JSON.stringify(exportData));
            
            console.log(`✅ Exported ${checkins.length} patients in Daily Entry format`);
            
            // Open Daily Entry
            window.open(`/accounting/daily-entry.html?date=${date}&location=${location}`, '_blank');
        };
    }
    
    // If on Daily Entry, ensure it can read the data
    if (window.location.pathname.includes('daily-entry')) {
        console.log('📊 On Daily Entry page - ensuring compatibility...');
        
        // Make sure the normalizer doesn't break our data
        window.__NORMALIZER_DISABLED = true;
    }
})();
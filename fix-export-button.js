// FIX THE EXPORT BUTTON TO CREATE CORRECT DATA FORMAT
(function() {
    console.log('🔧 Fixing Export Review button...');
    
    // Find the export button
    const exportButton = document.querySelector('button[onclick*="exportToAccounting"]') || 
                        document.querySelector('button:contains("Export Data")') ||
                        Array.from(document.querySelectorAll('button')).find(b => 
                            b.textContent.includes('Export Data'));
    
    if (!exportButton) {
        console.error('❌ Could not find export button!');
        return;
    }
    
    console.log('✅ Found export button, replacing onclick...');
    
    // Replace the onclick handler
    exportButton.onclick = function() {
        console.log('🔄 Custom export running...');
        
        // Get all patient cards
        const patientCards = document.querySelectorAll('.patient-card');
        const date = '2025-09-05';
        const location = 'Berkley';
        
        // Build checkins array in Daily Entry format
        const checkins = [];
        
        patientCards.forEach(card => {
            const nameEl = card.querySelector('.patient-name, h3');
            const name = nameEl ? nameEl.textContent.trim() : 'Unknown';
            
            // Get services for this patient
            const serviceNames = [];
            const practitionerAssignments = {};
            const serviceAmounts = {};
            const serviceTips = {};
            
            // Look for service dropdowns or service text
            const serviceSelects = card.querySelectorAll('select[name*="service"]');
            if (serviceSelects.length > 0) {
                // Use dropdowns
                serviceSelects.forEach((select, i) => {
                    const serviceName = select.value || select.options[select.selectedIndex]?.text || '';
                    if (serviceName && serviceName !== 'Select Service') {
                        serviceNames.push(serviceName);
                        
                        // Find corresponding practitioner
                        const practSelect = card.querySelectorAll('select[name*="practitioner"]')[i];
                        if (practSelect) {
                            practitionerAssignments[serviceName] = practSelect.value || 
                                practSelect.options[practSelect.selectedIndex]?.text || '';
                        }
                        
                        // Find amounts
                        const amountInput = card.querySelectorAll('input[name*="amount"]')[i];
                        const tipInput = card.querySelectorAll('input[name*="tip"]')[i];
                        serviceAmounts[serviceName] = parseFloat(amountInput?.value || 0);
                        serviceTips[serviceName] = parseFloat(tipInput?.value || 0);
                    }
                });
            } else {
                // Look for text indicators
                const hasChiro = card.textContent.includes('Chiropractic');
                const hasMassage = card.textContent.includes('Massage');
                
                if (hasChiro) {
                    serviceNames.push('Chiropractic');
                    practitionerAssignments['Chiropractic'] = 'Dr. Kenneth Bahoora';
                    serviceAmounts['Chiropractic'] = 0;
                    serviceTips['Chiropractic'] = 0;
                }
                
                if (hasMassage) {
                    serviceNames.push('Massage');
                    practitionerAssignments['Massage'] = 'NOI';
                    serviceAmounts['Massage'] = 0;
                    serviceTips['Massage'] = 0;
                }
            }
            
            if (serviceNames.length > 0) {
                checkins.push({
                    name: name,
                    phone: card.querySelector('.phone')?.textContent.replace('Phone:', '').trim() || '',
                    timeIn: card.querySelector('.time-in')?.textContent.replace('Check-in:', '').trim() || '',
                    services: serviceNames,
                    practitioner_assignments: practitionerAssignments,
                    service_amounts: serviceAmounts,
                    service_tips: serviceTips,
                    paymentMethod: 'Insurance',
                    newPatient: 'NO',
                    location: location
                });
            }
        });
        
        console.log(`📊 Created ${checkins.length} patients for Daily Entry`);
        
        // Create the final data
        const finalData = {
            date: date,
            location: location,
            checkins: checkins,
            cafe_sales: parseFloat(document.querySelector('input[name*="cafe"]')?.value || 0),
            retail_sales: parseFloat(document.querySelector('input[name*="retail"]')?.value || 0),
            daily_notes: document.querySelector('textarea')?.value || ''
        };
        
        // Save to localStorage
        localStorage.setItem(`accounting_final_${date}`, JSON.stringify(finalData));
        localStorage.setItem(`accounting_final_${date}_${location}`, JSON.stringify(finalData));
        localStorage.setItem('selectedLocationName', location);
        
        console.log('✅ Data saved in correct format!');
        
        // Show success message
        alert(`✅ Exported ${checkins.length} patients for ${location}!\n\nOpening Daily Entry...`);
        
        // Open Daily Entry
        window.open(`/accounting/daily-entry.html?date=${date}&location=${location}`, '_blank');
    };
    
    console.log('✅ Export button fixed!');
    
    // Also add a manual trigger button
    const manualBtn = document.createElement('button');
    manualBtn.textContent = '🔧 Force Correct Export';
    manualBtn.className = 'btn btn-warning';
    manualBtn.style.marginLeft = '10px';
    manualBtn.onclick = exportButton.onclick;
    
    exportButton.parentElement.appendChild(manualBtn);
})();
// Fix Accounting Export - Local Only System v3.5.8
(function() {
    console.log('🔧 Accounting Export Fix v3.5.8 - Loading...');
    
    // Override the Export to Accounting button functionality
    function fixExportButton() {
        // Find all export buttons by multiple possible selectors
        const selectors = [
            'button:contains("Export to Accounting")',
            '.btn-primary:contains("Export")',
            '[onclick*="exportToAccounting"]',
            '#exportButton',
            '.export-btn'
        ];
        
        // Custom contains selector
        const findButtonByText = (text) => {
            const buttons = document.querySelectorAll('button');
            for (let button of buttons) {
                if (button.textContent.includes(text)) {
                    return button;
                }
            }
            return null;
        };
        
        // Try to find the export button
        let exportButton = findButtonByText('Export to Accounting');
        
        if (exportButton) {
            console.log('✅ Found Export to Accounting button');
            
            // Remove old onclick
            exportButton.removeAttribute('onclick');
            
            // Add new click handler
            exportButton.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('🚀 Export to Accounting clicked - using local system');
                localExportToAccounting();
            });
        }
    }
    
    // Local export function that works without Supabase
    function localExportToAccounting() {
        console.log('📊 Starting local export to accounting...');
        
        try {
            // Get current date
            const today = new Date();
            const dateStr = today.toLocaleDateString('en-CA'); // YYYY-MM-DD format
            
            // Get location from page (default to Birmingham)
            let location = 'Birmingham';
            const locationElement = document.querySelector('#locationDisplay') || 
                                  document.querySelector('.location-info') ||
                                  document.querySelector('[data-location]');
            
            if (locationElement) {
                const text = locationElement.textContent;
                if (text.includes('Berkley')) location = 'Berkley';
                else if (text.includes('UWM')) location = 'UWM';
            }
            
            console.log(`📍 Location: ${location}, Date: ${dateStr}`);
            
            // Get today's patients from localStorage
            const todayKey = `checkins_${today.toDateString()}`;
            const allCheckinsKey = 'allCheckins';
            
            let todayPatients = [];
            
            // Try today's specific key first
            const todayData = localStorage.getItem(todayKey);
            if (todayData) {
                try {
                    todayPatients = JSON.parse(todayData);
                    console.log(`✅ Found ${todayPatients.length} patients in today's data`);
                } catch (e) {
                    console.error('Error parsing today data:', e);
                }
            }
            
            // Also check allCheckins for today's patients
            const allData = localStorage.getItem(allCheckinsKey);
            if (allData) {
                try {
                    const allCheckins = JSON.parse(allData);
                    const todayFromAll = allCheckins.filter(p => {
                        const checkInDate = p.dateIn || p.date_in || '';
                        return checkInDate === dateStr || checkInDate.startsWith(dateStr);
                    });
                    
                    // Merge with todayPatients, avoiding duplicates
                    const existingIds = new Set(todayPatients.map(p => p.id));
                    todayFromAll.forEach(p => {
                        if (!existingIds.has(p.id)) {
                            todayPatients.push(p);
                        }
                    });
                    
                    console.log(`✅ Total patients after merge: ${todayPatients.length}`);
                } catch (e) {
                    console.error('Error parsing all checkins:', e);
                }
            }
            
            // Filter for completed patients only
            const completedPatients = todayPatients.filter(p => 
                p.status === 'completed' || p.status === 'checked-out'
            );
            
            console.log(`✅ Found ${completedPatients.length} completed patients`);
            
            if (completedPatients.length === 0) {
                alert('No completed patients to export. Please check out patients first.');
                return;
            }
            
            // Prepare export data
            const exportData = {
                date: dateStr,
                location: location,
                location_id: location === 'Birmingham' ? '1' : 
                            location === 'Berkley' ? '2' : '3',
                checkins: completedPatients.map(patient => ({
                    patient_name: patient.name || patient.patient_name || 'Unknown',
                    phone: patient.phone || '',
                    check_in_time: patient.timeIn || patient.time_in || patient.check_in_time || '',
                    check_out_time: patient.outTime || patient.out_time || patient.check_out_time || '',
                    services: [patient.reason || patient.service1 || 'Unknown'],
                    is_new_patient: patient.firstVisit === 'YES' || patient.first_visit === true,
                    status: 'completed',
                    original_id: patient.id
                })),
                exported_at: new Date().toISOString(),
                exported_by: localStorage.getItem('userEmail') || 'front-desk'
            };
            
            // Save to localStorage
            const exportKey = `accounting_export_${dateStr}`;
            localStorage.setItem(exportKey, JSON.stringify(exportData));
            console.log(`✅ Saved export data to ${exportKey}`);
            
            // Also save to review key
            const reviewKey = `accounting_review_${dateStr}`;
            localStorage.setItem(reviewKey, JSON.stringify(exportData));
            
            // Navigate to export review page
            console.log('🚀 Navigating to export review...');
            window.location.href = `/accounting/export-review.html?date=${dateStr}&location=${location}`;
            
        } catch (error) {
            console.error('❌ Export error:', error);
            alert('Error exporting to accounting. Please try again or contact IT support.');
        }
    }
    
    // Also provide global function for other scripts
    window.localExportToAccounting = localExportToAccounting;
    
    // Fix button when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', fixExportButton);
    } else {
        fixExportButton();
    }
    
    // Also try to fix after a delay (in case button is added dynamically)
    setTimeout(fixExportButton, 1000);
    setTimeout(fixExportButton, 2000);
    
    console.log('✅ Accounting Export Fix v3.5.8 - Ready');
})();
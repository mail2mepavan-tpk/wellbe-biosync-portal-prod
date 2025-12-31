/**
 * Birmingham Print & Analytics Fix
 * This overrides the print and analytics functions to get data from the visible table
 * since Birmingham uses server-only mode and localStorage is empty
 */

console.log('🏥 Birmingham Print & Analytics Fix Loading...');

// Wait for page to load
window.addEventListener('DOMContentLoaded', function() {
    // Override printReport function
    const originalPrintReport = window.printReport;
    window.printReport = function() {
        console.log('🖨️ Birmingham Print Fix Active');
        
        // Get the date in Eastern Time to match what the dashboard shows
        const now = new Date();
        const easternTime = new Date(now.toLocaleString("en-US", {timeZone: "America/New_York"}));
        const today = easternTime.toLocaleDateString('en-CA'); // YYYY-MM-DD format
        
        console.log('📅 Current time:', now.toISOString());
        console.log('📅 Eastern time:', easternTime.toISOString());
        console.log('📅 Today\'s date (Eastern):', today);
        
        const location = localStorage.getItem('selectedLocation') || localStorage.getItem('dashboardLocation') || 'Birmingham';
        
        // Get all patients from the visible table
        const tableRows = document.querySelectorAll('#checkinsTable tbody tr');
        const todayCheckins = [];
        
        tableRows.forEach(row => {
            const cells = row.querySelectorAll('td');
            if (cells.length >= 6 && !cells[0].textContent.includes('No check-ins')) {
                const checkin = {
                    timeIn: cells[0]?.textContent || '',
                    time_in: cells[0]?.textContent || '',
                    name: cells[1]?.textContent || '',
                    patient_name: cells[1]?.textContent || '',
                    phone: cells[2]?.textContent || '',
                    firstVisit: cells[3]?.textContent || 'NO',
                    first_visit: cells[3]?.textContent || 'NO',
                    service: cells[4]?.textContent?.split('\n')[0] || '',
                    service1: cells[4]?.textContent?.split('\n')[0] || '',
                    reason: cells[4]?.textContent?.split('\n')[0] || '',
                    subService: cells[4]?.textContent?.split('\n')[1]?.trim() || '',
                    service2: cells[4]?.textContent?.split('\n')[1]?.trim() || '-',
                    subReason: cells[4]?.textContent?.split('\n')[1]?.trim() || '',
                    services: [],
                    comment: cells[5]?.textContent || '',
                    notes: cells[5]?.textContent || '',
                    status: 'completed',
                    dateIn: today,
                    date_in: today,
                    location: location,
                    // Additional fields for compatibility
                    service_type: cells[4]?.textContent?.split('\n')[0] || '',
                    sub_service: cells[4]?.textContent?.split('\n')[1]?.trim() || '',
                    check_in_time: cells[0]?.textContent || '',
                    outTime: '-',
                    out_time: '-',
                    outBy: '-',
                    out_by: '-'
                };
                
                // Build services array
                if (checkin.service) {
                    checkin.services.push(checkin.service);
                }
                if (checkin.subService && checkin.subService !== '-') {
                    checkin.services.push(checkin.subService);
                }
                
                todayCheckins.push(checkin);
            }
        });
        
        console.log(`📊 Found ${todayCheckins.length} patients from table`);
        
        // Save to localStorage in all the formats the print report expects
        const archiveData = {
            date: today,
            location: location,
            checkins: todayCheckins,
            patients: todayCheckins,
            archived: new Date().toISOString(),
            archivedBy: 'Birmingham Print Fix'
        };
        
        // Save archive data
        localStorage.setItem(`archive_${today}`, JSON.stringify(archiveData));
        
        // Save daily report data
        localStorage.setItem(`daily_report_${today}`, JSON.stringify({
            date: today,
            checkins: todayCheckins,
            generated: new Date().toISOString()
        }));
        
        // Also update allCheckins temporarily for the print function
        localStorage.setItem('allCheckins', JSON.stringify(todayCheckins));
        
        console.log(`✅ Saved ${todayCheckins.length} patients to archives`);
        
        // Call original print function
        if (originalPrintReport) {
            originalPrintReport.call(this);
        } else {
            // If no original function, open the report directly
            window.open(`accounting/daily-report.html?location=${location}`, '_blank');
        }
    };
    
    // Override sendToAccountingAnalytics function
    const originalSendToAccounting = window.sendToAccountingAnalytics;
    window.sendToAccountingAnalytics = function() {
        console.log('📊 Birmingham Analytics Fix Active');
        
        // Get the date in Eastern Time to match what the dashboard shows
        const now = new Date();
        const easternTime = new Date(now.toLocaleString("en-US", {timeZone: "America/New_York"}));
        const today = easternTime.toLocaleDateString('en-CA'); // YYYY-MM-DD format
        
        console.log('📅 Analytics - Today\'s date (Eastern):', today);
        
        const location = localStorage.getItem('selectedLocation') || localStorage.getItem('dashboardLocation') || 'Birmingham';
        
        // Get all patients from the visible table
        const tableRows = document.querySelectorAll('#checkinsTable tbody tr');
        const todayCheckins = [];
        
        tableRows.forEach(row => {
            const cells = row.querySelectorAll('td');
            if (cells.length >= 6 && !cells[0].textContent.includes('No check-ins')) {
                const patient = {
                    patient_name: cells[1]?.textContent || '',
                    phone: cells[2]?.textContent || '',
                    check_in_time: cells[0]?.textContent || '',
                    is_new_patient: cells[3]?.textContent === 'YES',
                    services: [],
                    service_type: cells[4]?.textContent?.split('\n')[0] || '',
                    comment: cells[5]?.textContent || ''
                };
                
                // Build services array
                const service1 = cells[4]?.textContent?.split('\n')[0];
                const service2 = cells[4]?.textContent?.split('\n')[1]?.trim();
                
                if (service1) patient.services.push(service1);
                if (service2 && service2 !== '-') patient.services.push(service2);
                
                todayCheckins.push(patient);
            }
        });
        
        console.log(`📊 Found ${todayCheckins.length} patients for accounting`);
        
        // Create accounting data
        const accountingData = {
            location_id: location === 'Birmingham' ? '1' : location === 'Berkley' ? '2' : '3',
            date: today,
            checkins: todayCheckins,
            created_at: new Date().toISOString(),
            created_by: localStorage.getItem('currentUser') || 'Front Desk'
        };
        
        // Save to localStorage
        localStorage.setItem('pendingAccountingExport', JSON.stringify(accountingData));
        
        // Show success and open export review
        if (todayCheckins.length === 0) {
            alert('No patients found for today. The accounting page will show 0 patients.');
        } else {
            alert(`${todayCheckins.length} patients prepared for accounting.\\n\\nClick OK to open the Export Review page.`);
        }
        
        // Open export review page
        window.location.href = '/accounting/export-review.html';
    };
    
    console.log('✅ Birmingham Print & Analytics Fix Applied');
});
/**
 * Birmingham Cloud Print Fix
 * This properly archives cloud data from Supabase for printing
 */

console.log('☁️ Birmingham Cloud Print Fix Loading...');

window.addEventListener('DOMContentLoaded', function() {
    // Override the print function to properly archive cloud data
    const originalPrintReport = window.printReport;
    
    window.printReport = async function() {
        console.log('☁️ Cloud Print Fix Active');
        
        const location = localStorage.getItem('selectedLocation') || localStorage.getItem('dashboardLocation') || 'Birmingham';
        const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
        
        console.log(`📅 Archiving cloud data for ${location} on ${today}`);
        
        try {
            // Fetch current data from Supabase
            const response = await fetch('/.netlify/functions/checkin-list', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ location: location })
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch cloud data');
            }
            
            const { rows = [] } = await response.json();
            console.log(`☁️ Got ${rows.length} patients from cloud`);
            
            // Filter for today's patients
            const todayPatients = rows.filter(row => {
                const checkinDate = row.date_in || row.dateIn || '';
                return checkinDate === today;
            });
            
            console.log(`📊 Found ${todayPatients.length} patients for today`);
            
            // Format for archive
            const formattedPatients = todayPatients.map(row => ({
                // Core fields
                id: row.id,
                name: row.patient_name || row.name || '',
                patient_name: row.patient_name || row.name || '',
                phone: row.phone || '',
                
                // Date/time fields
                dateIn: today,
                date_in: today,
                timeIn: row.time_in || row.timeIn || '',
                time_in: row.time_in || row.timeIn || '',
                check_in_time: row.time_in || row.timeIn || '',
                
                // Service fields
                firstVisit: row.first_visit === 'YES' ? 'YES' : 'NO',
                first_visit: row.first_visit === 'YES' ? 'YES' : 'NO',
                service: row.service_type || row.service || '',
                service1: row.service_type || row.service || '',
                service_type: row.service_type || row.service || '',
                reason: row.service_type || row.service || '',
                
                // Sub service
                service2: row.sub_service || '-',
                subService: row.sub_service || '-',
                sub_service: row.sub_service || '-',
                subReason: row.sub_service || '-',
                
                // Services array
                services: [row.service_type || row.service || ''],
                
                // Other fields
                status: row.status || 'completed',
                location: row.location || location,
                comment: row.notes || row.comment || '',
                notes: row.notes || row.comment || '',
                
                // Checkout fields
                outTime: row.check_out_time || row.outTime || '-',
                out_time: row.check_out_time || row.outTime || '-',
                outBy: row.checked_out_by || row.outBy || '-',
                out_by: row.checked_out_by || row.outBy || '-'
            }));
            
            // Add sub service to services array if exists
            formattedPatients.forEach(p => {
                if (p.sub_service && p.sub_service !== '-') {
                    p.services.push(p.sub_service);
                }
            });
            
            // Save in all formats needed for reports
            const archiveData = {
                date: today,
                location: location,
                checkins: formattedPatients,
                patients: formattedPatients,
                archived: new Date().toISOString(),
                archivedBy: 'Cloud Print Fix'
            };
            
            // Archive the data
            localStorage.setItem(`archive_${today}`, JSON.stringify(archiveData));
            localStorage.setItem(`daily_report_${today}`, JSON.stringify({
                date: today,
                checkins: formattedPatients,
                generated: new Date().toISOString()
            }));
            
            // Also save for accounting
            localStorage.setItem('allCheckins', JSON.stringify(formattedPatients));
            
            console.log(`✅ Archived ${formattedPatients.length} patients from cloud`);
            
            // Call original print function
            if (originalPrintReport) {
                return originalPrintReport.call(this);
            } else {
                // Open report directly
                window.open(`/accounting/daily-report.html?location=${location}`, '_blank');
            }
            
        } catch (error) {
            console.error('☁️ Cloud print error:', error);
            alert('Error fetching cloud data. Please try again.');
        }
    };
    
    // Also fix the accounting export
    const originalSendToAccounting = window.sendToAccountingAnalytics;
    
    window.sendToAccountingAnalytics = async function() {
        console.log('☁️ Cloud Analytics Fix Active');
        
        const location = localStorage.getItem('selectedLocation') || localStorage.getItem('dashboardLocation') || 'Birmingham';
        const today = new Date().toLocaleDateString('en-CA');
        
        try {
            // Fetch current data from Supabase
            const response = await fetch('/.netlify/functions/checkin-list', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ location: location })
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch cloud data');
            }
            
            const { rows = [] } = await response.json();
            
            // Filter for today
            const todayPatients = rows.filter(row => {
                const checkinDate = row.date_in || row.dateIn || '';
                return checkinDate === today;
            });
            
            console.log(`☁️ Found ${todayPatients.length} patients for accounting`);
            
            // Format for accounting
            const accountingData = {
                location_id: location === 'Birmingham' ? '1' : location === 'Berkley' ? '2' : '3',
                date: today,
                checkins: todayPatients.map(row => ({
                    patient_name: row.patient_name || row.name || '',
                    phone: row.phone || '',
                    check_in_time: row.time_in || row.timeIn || '',
                    is_new_patient: row.first_visit === 'YES',
                    services: [row.service_type || ''].filter(s => s),
                    service_type: row.service_type || '',
                    comment: row.notes || row.comment || ''
                })),
                created_at: new Date().toISOString(),
                created_by: localStorage.getItem('currentUser') || 'Front Desk'
            };
            
            // Add sub services
            todayPatients.forEach((row, idx) => {
                if (row.sub_service && row.sub_service !== '-') {
                    accountingData.checkins[idx].services.push(row.sub_service);
                }
            });
            
            // Save for export review
            localStorage.setItem('pendingAccountingExport', JSON.stringify(accountingData));
            
            if (accountingData.checkins.length === 0) {
                alert('No patients found for today.');
            } else {
                alert(`${accountingData.checkins.length} patients prepared for accounting.\\n\\nClick OK to open the Export Review page.`);
            }
            
            // Open export review
            window.location.href = '/accounting/export-review.html';
            
        } catch (error) {
            console.error('☁️ Cloud analytics error:', error);
            alert('Error fetching cloud data. Please try again.');
        }
    };
    
    console.log('✅ Birmingham Cloud Print Fix Applied');
    console.log('💡 Print and Analytics now fetch fresh data from cloud');
});
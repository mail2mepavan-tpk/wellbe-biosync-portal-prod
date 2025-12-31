/**
 * Birmingham Emergency Fix - Forces print to work with visible data
 * This completely overrides the print function to use what's on screen
 */

console.log('🚨 Birmingham Emergency Fix Loading...');

// Create a global function that can be called from console
window.birminghamEmergencyPrint = function() {
    console.log('🚨 EMERGENCY PRINT ACTIVATED');
    
    // Get current date in Eastern Time
    const now = new Date();
    const easternTime = new Date(now.toLocaleString("en-US", {timeZone: "America/New_York"}));
    const today = easternTime.toLocaleDateString('en-CA'); // YYYY-MM-DD
    
    console.log('📅 Using date:', today);
    
    // Get all visible patients from the table
    const tableRows = document.querySelectorAll('#checkinsTable tbody tr');
    const patients = [];
    
    tableRows.forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length >= 6 && !cells[0].textContent.includes('No check-ins')) {
            // Extract patient data
            const timeIn = cells[0]?.textContent || '';
            const name = cells[1]?.textContent || '';
            const phone = cells[2]?.textContent || '';
            const firstVisit = cells[3]?.textContent || 'NO';
            const services = cells[4]?.textContent || '';
            const comment = cells[5]?.textContent || '';
            
            // Parse services
            const serviceLines = services.split('\n').filter(s => s.trim());
            const service1 = serviceLines[0] || '';
            const service2 = serviceLines[1] || '-';
            
            // Create patient object with all possible field names
            const patient = {
                // IDs
                id: `${today}_${Math.random().toString(36).substr(2, 9)}`,
                
                // Name fields
                name: name,
                patient_name: name,
                
                // Phone
                phone: phone,
                
                // Date fields
                dateIn: today,
                date_in: today,
                
                // Time fields
                timeIn: timeIn,
                time_in: timeIn,
                check_in_time: timeIn,
                
                // First visit
                firstVisit: firstVisit,
                first_visit: firstVisit,
                
                // Service fields
                service: service1,
                service1: service1,
                service_type: service1,
                reason: service1,
                
                // Sub service fields
                service2: service2,
                subService: service2,
                sub_service: service2,
                subReason: service2,
                
                // Services array
                services: serviceLines,
                
                // Status
                status: 'completed',
                
                // Location
                location: 'Birmingham',
                
                // Comments
                comment: comment,
                notes: comment,
                
                // Check out fields
                outTime: '-',
                out_time: '-',
                outBy: '-',
                out_by: '-'
            };
            
            patients.push(patient);
            console.log(`✅ Added patient: ${name}`);
        }
    });
    
    console.log(`📊 Found ${patients.length} patients total`);
    
    if (patients.length === 0) {
        alert('No patients found in the table. Make sure patients are visible on screen.');
        return;
    }
    
    // Save in ALL possible formats
    const archiveData = {
        date: today,
        location: 'Birmingham',
        checkins: patients,
        patients: patients,
        archived: new Date().toISOString(),
        archivedBy: 'Emergency Fix'
    };
    
    // 1. Archive format
    localStorage.setItem(`archive_${today}`, JSON.stringify(archiveData));
    console.log(`✅ Saved archive_${today}`);
    
    // 2. Daily report format
    localStorage.setItem(`daily_report_${today}`, JSON.stringify({
        date: today,
        checkins: patients,
        patients: patients,
        generated: new Date().toISOString()
    }));
    console.log(`✅ Saved daily_report_${today}`);
    
    // 3. Accounting formats
    localStorage.setItem('accountingData', JSON.stringify(archiveData));
    localStorage.setItem('pendingAccountingData', JSON.stringify([archiveData]));
    console.log('✅ Saved accounting data');
    
    // 4. All checkins format
    localStorage.setItem('allCheckins', JSON.stringify(patients));
    console.log('✅ Saved allCheckins');
    
    // Now open the report
    const reportUrl = `/accounting/daily-report.html?location=Birmingham&date=${today}`;
    console.log(`📄 Opening report: ${reportUrl}`);
    window.open(reportUrl, '_blank');
    
    return `Successfully prepared ${patients.length} patients for printing`;
};

// Also override the print button
window.addEventListener('DOMContentLoaded', function() {
    // Find print button and override its click
    setTimeout(() => {
        const printButton = document.querySelector('button[onclick*="printReport"]');
        if (printButton) {
            console.log('🚨 Overriding print button');
            printButton.onclick = function() {
                window.birminghamEmergencyPrint();
            };
        }
    }, 2000);
});

console.log('✅ Birmingham Emergency Fix Loaded');
console.log('💡 You can also run: birminghamEmergencyPrint() in the console');
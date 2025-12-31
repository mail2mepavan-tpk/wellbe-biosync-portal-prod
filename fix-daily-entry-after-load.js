// FIX DAILY ENTRY AFTER IT HAS ALREADY LOADED
(function() {
    console.log('🔧 Fixing Daily Entry after load...');
    
    // Get the data we know exists
    const date = '2025-09-05';
    const location = 'Berkley';
    const key = `accounting_final_${date}_${location}`;
    const data = localStorage.getItem(key);
    
    if (!data) {
        console.error('No data found!');
        return;
    }
    
    const parsed = JSON.parse(data);
    console.log(`Found ${parsed.checkins.length} checkins`);
    
    // First, hide the no data message
    const noDataSection = document.getElementById('noDataSection');
    if (noDataSection) {
        noDataSection.style.display = 'none';
    }
    
    // Show the report content section
    const reportContent = document.getElementById('reportContent');
    if (!reportContent) {
        console.error('No reportContent element found!');
        return;
    }
    
    reportContent.style.display = 'block';
    
    // Build the report HTML
    let totalPatients = 0;
    let totalServices = parsed.checkins.length;
    let totalRevenue = 0;
    let totalTips = 0;
    
    // Group by patient
    const patientMap = {};
    parsed.checkins.forEach(checkin => {
        if (!patientMap[checkin.patientName]) {
            patientMap[checkin.patientName] = {
                name: checkin.patientName,
                services: [],
                totalAmount: 0,
                totalTip: 0,
                paymentMethod: checkin.paymentMethod,
                timeIn: checkin.timeIn
            };
        }
        patientMap[checkin.patientName].services.push(checkin.serviceName);
        patientMap[checkin.patientName].totalAmount += checkin.price;
        patientMap[checkin.patientName].totalTip += checkin.tip;
        totalRevenue += checkin.price;
        totalTips += checkin.tip;
    });
    
    const patients = Object.values(patientMap);
    totalPatients = patients.length;
    
    // Service breakdown
    const serviceBreakdown = {};
    const practitionerBreakdown = {};
    
    parsed.checkins.forEach(checkin => {
        // Service summary
        if (!serviceBreakdown[checkin.serviceName]) {
            serviceBreakdown[checkin.serviceName] = { count: 0, revenue: 0 };
        }
        serviceBreakdown[checkin.serviceName].count++;
        serviceBreakdown[checkin.serviceName].revenue += checkin.price;
        
        // Practitioner summary
        if (!practitionerBreakdown[checkin.practitioner]) {
            practitionerBreakdown[checkin.practitioner] = { count: 0, revenue: 0 };
        }
        practitionerBreakdown[checkin.practitioner].count++;
        practitionerBreakdown[checkin.practitioner].revenue += checkin.price + checkin.tip;
    });
    
    // Build the HTML
    const html = `
        <div class="summary-section">
            <h3>Summary</h3>
            <table class="summary-table">
                <tr>
                    <td>Total Patients:</td>
                    <td>${totalPatients}</td>
                </tr>
                <tr>
                    <td>Total Services:</td>
                    <td>${totalServices}</td>
                </tr>
                <tr>
                    <td>Service Revenue:</td>
                    <td>$${totalRevenue.toFixed(2)}</td>
                </tr>
                <tr>
                    <td>Tips:</td>
                    <td>$${totalTips.toFixed(2)}</td>
                </tr>
                <tr class="total-row">
                    <td><strong>Grand Total:</strong></td>
                    <td><strong>$${(totalRevenue + totalTips).toFixed(2)}</strong></td>
                </tr>
            </table>
        </div>
        
        <div class="service-section">
            <h3>Service Breakdown</h3>
            <table class="report-table">
                <thead>
                    <tr>
                        <th>Service</th>
                        <th>Count</th>
                        <th>Revenue</th>
                    </tr>
                </thead>
                <tbody>
                    ${Object.entries(serviceBreakdown).map(([service, data]) => `
                        <tr>
                            <td>${service}</td>
                            <td>${data.count}</td>
                            <td>$${data.revenue.toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        
        <div class="practitioner-section">
            <h3>Practitioner Summary</h3>
            <table class="report-table">
                <thead>
                    <tr>
                        <th>Practitioner</th>
                        <th>Services</th>
                        <th>Revenue + Tips</th>
                    </tr>
                </thead>
                <tbody>
                    ${Object.entries(practitionerBreakdown).map(([practitioner, data]) => `
                        <tr>
                            <td>${practitioner}</td>
                            <td>${data.count}</td>
                            <td>$${data.revenue.toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        
        <div class="details-section">
            <h3>Patient Details</h3>
            <table class="report-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Patient</th>
                        <th>Time</th>
                        <th>Services</th>
                        <th>Payment</th>
                        <th>Amount</th>
                        <th>Tip</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${patients.map((patient, i) => `
                        <tr>
                            <td>${i + 1}</td>
                            <td>${patient.name}</td>
                            <td>${patient.timeIn}</td>
                            <td>${patient.services.join(', ')}</td>
                            <td>${patient.paymentMethod}</td>
                            <td>$${patient.totalAmount.toFixed(2)}</td>
                            <td>$${patient.totalTip.toFixed(2)}</td>
                            <td>$${(patient.totalAmount + patient.totalTip).toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    // Insert the HTML
    reportContent.innerHTML = html;
    
    // Update window data for print/PDF functions
    window.dailyReportData = parsed;
    
    // Add CSS if missing
    if (!document.querySelector('style[data-daily-entry-styles]')) {
        const style = document.createElement('style');
        style.setAttribute('data-daily-entry-styles', 'true');
        style.textContent = `
            .summary-table { width: auto; margin-bottom: 20px; }
            .summary-table td { padding: 8px 15px; }
            .summary-table .total-row { border-top: 2px solid #333; font-size: 1.1em; }
            .report-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
            .report-table th { background: #f8f9fa; padding: 10px; text-align: left; border-bottom: 2px solid #dee2e6; }
            .report-table td { padding: 8px 10px; border-bottom: 1px solid #dee2e6; }
            .report-table tbody tr:hover { background: #f8f9fa; }
            .service-section, .practitioner-section, .details-section { margin: 30px 0; }
        `;
        document.head.appendChild(style);
    }
    
    console.log('✅ Report rendered successfully!');
    console.log(`- ${totalPatients} patients`);
    console.log(`- ${totalServices} services`);
    console.log(`- $${(totalRevenue + totalTips).toFixed(2)} total`);
})();
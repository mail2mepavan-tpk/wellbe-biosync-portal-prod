/**
 * BioSync Report Debug and Fix Script
 * Run this in the browser console on the biosync-reports-v2.html page
 */

// Debug function to check report issues
async function debugBioSyncReports() {
    console.log('=== BioSync Reports Debug ===');
    
    // Check Supabase connection
    if (!window.supabase) {
        console.error('Supabase client not initialized!');
        return;
    }
    
    try {
        // Fetch all reports
        const { data: reports, error } = await supabase
            .from('biosync_reports')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) {
            console.error('Error fetching reports:', error);
            return;
        }
        
        console.log(`Total reports found: ${reports.length}`);
        
        // Analyze report issues
        const issues = {
            noHtml: [],
            pendingTooLong: [],
            bloodWorkNotShowing: [],
            poopTester: null
        };
        
        reports.forEach(report => {
            // Check for "Poop Tester"
            if (report.patient_name?.toLowerCase().includes('poop') || 
                report.patient_name?.toLowerCase().includes('tester')) {
                issues.poopTester = report;
                console.log('Found Poop Tester:', report);
            }
            
            // Check for missing HTML
            if (report.report_status === 'generated' && !report.report_html) {
                issues.noHtml.push(report);
            }
            
            // Check for stuck pending reports
            const hoursSinceCreation = (Date.now() - new Date(report.created_at).getTime()) / (1000 * 60 * 60);
            if (report.report_status === 'pending' && hoursSinceCreation > 24) {
                issues.pendingTooLong.push(report);
            }
            
            // Check for blood work
            const formData = report.form_data || {};
            const hasBloodWork = formData.blood_work === 'yes' || 
                                formData.blood_work_files || 
                                formData.blood_work_link ||
                                formData.hasBloodWork;
            
            if (hasBloodWork) {
                issues.bloodWorkNotShowing.push({
                    id: report.id,
                    name: report.patient_name,
                    bloodWorkData: {
                        blood_work: formData.blood_work,
                        blood_work_files: formData.blood_work_files,
                        blood_work_link: formData.blood_work_link,
                        hasBloodWork: formData.hasBloodWork
                    }
                });
            }
        });
        
        // Report findings
        console.log('\n=== ISSUES FOUND ===');
        console.log(`Reports with status 'generated' but no HTML: ${issues.noHtml.length}`);
        if (issues.noHtml.length > 0) {
            console.table(issues.noHtml.map(r => ({
                id: r.id,
                name: r.patient_name,
                created: r.created_at,
                status: r.report_status
            })));
        }
        
        console.log(`\nReports pending for over 24 hours: ${issues.pendingTooLong.length}`);
        if (issues.pendingTooLong.length > 0) {
            console.table(issues.pendingTooLong.map(r => ({
                id: r.id,
                name: r.patient_name,
                created: r.created_at,
                hoursPending: Math.round((Date.now() - new Date(r.created_at).getTime()) / (1000 * 60 * 60))
            })));
        }
        
        console.log(`\nReports with blood work uploads: ${issues.bloodWorkNotShowing.length}`);
        if (issues.bloodWorkNotShowing.length > 0) {
            console.table(issues.bloodWorkNotShowing);
        }
        
        if (issues.poopTester) {
            console.log('\n=== POOP TESTER REPORT ===');
            console.log('ID:', issues.poopTester.id);
            console.log('Name:', issues.poopTester.patient_name);
            console.log('Status:', issues.poopTester.report_status);
            console.log('Has HTML:', !!issues.poopTester.report_html);
            console.log('HTML Length:', issues.poopTester.report_html?.length || 0);
            console.log('Form Data:', issues.poopTester.form_data);
        }
        
        return issues;
    } catch (error) {
        console.error('Debug error:', error);
    }
}

// Function to fix report display issues
async function fixReportDisplay(reportId) {
    try {
        const { data: report, error } = await supabase
            .from('biosync_reports')
            .select('*')
            .eq('id', reportId)
            .single();
        
        if (error || !report) {
            console.error('Report not found:', reportId);
            return;
        }
        
        console.log('Fixing report:', report.patient_name);
        
        // Check if report has HTML but wrong status
        if (report.report_html && report.report_status !== 'generated') {
            console.log('Updating status to generated...');
            const { error: updateError } = await supabase
                .from('biosync_reports')
                .update({
                    report_status: 'generated',
                    report_generated_at: report.report_generated_at || new Date().toISOString()
                })
                .eq('id', reportId);
            
            if (updateError) {
                console.error('Update failed:', updateError);
            } else {
                console.log('Status updated successfully!');
            }
        }
        
        // If no HTML and status is generated, mark as failed
        if (!report.report_html && report.report_status === 'generated') {
            console.log('Marking as failed due to missing HTML...');
            const { error: updateError } = await supabase
                .from('biosync_reports')
                .update({
                    report_status: 'failed',
                    notes: 'No HTML content found'
                })
                .eq('id', reportId);
            
            if (updateError) {
                console.error('Update failed:', updateError);
            } else {
                console.log('Status updated to failed!');
            }
        }
        
        // Refresh the page to show updated data
        location.reload();
    } catch (error) {
        console.error('Fix error:', error);
    }
}

// Function to regenerate a report
async function regenerateReport(reportId) {
    try {
        const { data: report, error } = await supabase
            .from('biosync_reports')
            .select('*')
            .eq('id', reportId)
            .single();
        
        if (error || !report) {
            console.error('Report not found:', reportId);
            return;
        }
        
        console.log('Regenerating report for:', report.patient_name);
        
        // Call the generate-biosync-report function
        const response = await fetch('/.netlify/functions/generate-biosync-report', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                schema: {
                    title: "Be Well BioSync™ Initial Insight Summary",
                    sections: [
                        { id: "client-info", heading: "Client Information" },
                        { id: "goals", heading: "Goals & Concerns" },
                        { id: "assessment", heading: "Assessment Summary" },
                        { id: "diagnostics", heading: "Recommended Diagnostics" },
                        { id: "services", heading: "Service Recommendations" },
                        { id: "next-steps", heading: "Next Steps" }
                    ]
                },
                submission: {
                    ...report.form_data,
                    submission_id: report.id,
                    submitted_at: report.created_at
                }
            })
        });
        
        if (!response.ok) {
            console.error('Generation failed:', response.status);
            return;
        }
        
        const result = await response.json();
        console.log('Generation result:', result);
        
        // Update the database with the new report
        if (result.reportHtml) {
            const { error: updateError } = await supabase
                .from('biosync_reports')
                .update({
                    report_html: result.reportHtml,
                    report_status: 'generated',
                    report_generated_at: new Date().toISOString()
                })
                .eq('id', reportId);
            
            if (updateError) {
                console.error('Update failed:', updateError);
            } else {
                console.log('Report regenerated successfully!');
                location.reload();
            }
        }
    } catch (error) {
        console.error('Regeneration error:', error);
    }
}

// Function to display blood work information
function displayBloodWorkInfo() {
    const reports = window.allReports || [];
    const bloodWorkReports = reports.filter(r => {
        const fd = r.form_data || {};
        return fd.blood_work === 'yes' || fd.blood_work_files || fd.blood_work_link || fd.hasBloodWork;
    });
    
    console.log(`\n=== BLOOD WORK UPLOADS (${bloodWorkReports.length} total) ===`);
    bloodWorkReports.forEach(report => {
        const fd = report.form_data || {};
        console.log(`\nPatient: ${report.patient_name}`);
        console.log(`Blood work indicated: ${fd.blood_work}`);
        console.log(`Blood work files: ${fd.blood_work_files || 'None'}`);
        console.log(`Blood work link: ${fd.blood_work_link || 'None'}`);
        console.log(`Has blood work flag: ${fd.hasBloodWork || 'Not set'}`);
    });
}

// Auto-run debug on page load
console.log('BioSync Debug Script Loaded');
console.log('Available functions:');
console.log('- debugBioSyncReports() - Run full diagnostic');
console.log('- fixReportDisplay(reportId) - Fix display issues for a specific report');
console.log('- regenerateReport(reportId) - Regenerate AI report');
console.log('- displayBloodWorkInfo() - Show all blood work uploads');

// Run debug automatically
debugBioSyncReports();
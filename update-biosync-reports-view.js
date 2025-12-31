/**
 * Update Script for BioSync Reports Dashboard
 * This script updates the biosync-reports-v2.html to display master patient IDs
 */

// Find the loadReports function and update it to use the unified view
const updatedLoadReportsFunction = `
async function loadReports() {
    try {
        // Use the unified view that includes master patient data
        const query = supabase
            .from('biosync_reports_with_master')
            .select('*');
        
        // Apply search filter if present
        if (currentSearch) {
            query.or(\`patient_name.ilike.%\${currentSearch}%,patient_email.ilike.%\${currentSearch}%,master_patient_number.ilike.%\${currentSearch}%\`);
        }
        
        // Apply status filter
        if (currentFilter !== 'all') {
            query.eq('report_status', currentFilter);
        }
        
        // Apply location filter
        if (currentLocation !== 'all') {
            query.eq('location', currentLocation);
        }
        
        const { data: reports, error } = await query.order('created_at', { ascending: false });
        
        if (error) {
            console.error('Error loading reports:', error);
            showError('Failed to load reports');
            return;
        }
        
        displayReports(reports || []);
    } catch (err) {
        console.error('Unexpected error:', err);
        showError('An unexpected error occurred');
    }
}`;

// Update the report card display to show both IDs
const updatedReportCardHTML = `
// In the displayReports function, update the report card HTML:
const reportCard = document.createElement('div');
reportCard.className = 'report-card';
reportCard.innerHTML = \`
    <div class="report-header">
        <div class="patient-info">
            <h3>\${report.patient_name || 'Unknown Patient'}</h3>
            <div class="patient-ids">
                <span class="master-id">
                    <i class="fas fa-id-card"></i> 
                    <strong>Patient ID:</strong> \${report.master_patient_number || 'Not Linked'}
                </span>
                <span class="submission-id">
                    <i class="fas fa-file-medical"></i>
                    <strong>Submission:</strong> \${report.submission_id || report.id}
                </span>
            </div>
        </div>
        <div class="report-meta">
            <span class="location-badge \${report.location ? report.location.toLowerCase() : ''}">\${report.location || 'No Location'}</span>
            <span class="status-badge \${report.report_status}">\${report.report_status || 'pending'}</span>
            <span class="date">\${formatDate(report.created_at)}</span>
        </div>
    </div>
    
    <div class="patient-details">
        <div class="detail-item">
            <i class="fas fa-envelope"></i>
            <span>\${report.patient_email || 'No email'}</span>
        </div>
        <div class="detail-item">
            <i class="fas fa-phone"></i>
            <span>\${report.patient_phone || 'No phone'}</span>
        </div>
        \${report.first_visit_date ? \`
        <div class="detail-item">
            <i class="fas fa-calendar-check"></i>
            <span>First Visit: \${formatDate(report.first_visit_date)}</span>
        </div>
        \` : ''}
    </div>
    
    <div class="services-selected">
        <strong>Services:</strong> \${report.services ? report.services.join(', ') : 'None selected'}
    </div>
    
    <!-- Practitioner Notes Section -->
    <div class="practitioner-notes \${report.practitioner_notes ? '' : 'collapsed'}" data-report-id="\${report.id}">
        <div class="practitioner-notes-header" onclick="toggleNotes(this)">
            <h4><i class="fas fa-user-md"></i> Practitioner Notes</h4>
            <span class="collapse-icon">▼</span>
        </div>
        <div class="practitioner-notes-content">
            <div class="notes-display" id="notes-display-\${report.id}">
                \${report.practitioner_notes 
                    ? \`<div class="notes-content">\${escapeHtml(report.practitioner_notes)}</div>\`
                    : '<div class="notes-empty">No practitioner notes yet. Click to add.</div>'
                }
            </div>
            <div class="notes-edit" id="notes-edit-\${report.id}" style="display: none;">
                <textarea class="notes-editor" id="notes-editor-\${report.id}">\${report.practitioner_notes || ''}</textarea>
                <div class="notes-actions">
                    <button class="btn btn-primary btn-small" onclick="saveNotes('\${report.id}')">
                        <i class="fas fa-save"></i> Save
                    </button>
                    <button class="btn btn-secondary btn-small" onclick="cancelEdit('\${report.id}')">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                </div>
            </div>
            \${report.practitioner_notes_updated_at ? \`
                <div class="notes-metadata">
                    Last updated: \${formatDate(report.practitioner_notes_updated_at)}
                </div>
            \` : ''}
        </div>
    </div>
    
    <div class="report-actions">
        <a href="view-biosync-report.html?id=\${report.id}" class="btn btn-primary" target="_blank" rel="noopener noreferrer">
            <i class="fas fa-eye"></i> View Report
        </a>
        <a href="../staff/master-patient-database.html?patient=\${report.master_patient_number}" class="btn btn-secondary">
            <i class="fas fa-user"></i> Patient Profile
        </a>
        <button class="btn btn-success" onclick="editReport('\${report.id}')">
            <i class="fas fa-edit"></i> Edit
        </button>
        \${report.report_status === 'archived' 
            ? \`<button class="btn btn-secondary" onclick="unarchiveReport('\${report.id}')">
                <i class="fas fa-undo"></i> Unarchive
               </button>\`
            : \`<button class="btn btn-danger" onclick="archiveReport('\${report.id}')">
                <i class="fas fa-archive"></i> Archive
               </button>\`
        }
    </div>
\`;
`;

// Add CSS styles for the patient ID display
const additionalCSS = `
<style>
    .patient-ids {
        display: flex;
        gap: 1.5rem;
        margin-top: 0.5rem;
        font-size: 0.9rem;
    }
    
    .patient-ids span {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        color: #666;
    }
    
    .patient-ids .master-id {
        color: #667eea;
        font-weight: 500;
    }
    
    .patient-ids .submission-id {
        color: #999;
        font-size: 0.85rem;
    }
    
    .patient-ids i {
        font-size: 0.9rem;
    }
    
    .report-header {
        display: flex;
        justify-content: space-between;
        align-items: start;
        margin-bottom: 1rem;
    }
    
    .patient-info h3 {
        margin-bottom: 0.25rem;
    }
    
    .patient-details {
        display: flex;
        gap: 2rem;
        margin: 1rem 0;
        font-size: 0.9rem;
    }
    
    .detail-item {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        color: #666;
    }
    
    .detail-item i {
        color: #667eea;
        font-size: 0.9rem;
    }
</style>
`;

console.log(`
=== BioSync Reports Dashboard Update Instructions ===

1. Add the master patient ID linkage by updating the loadReports function
2. Update the report card HTML to display both Patient ID and Submission ID
3. Add the CSS styles for proper formatting
4. The dashboard will now show:
   - Master Patient ID (e.g., BW-2025-00008)
   - BioSync Submission ID (e.g., biosync-1754748166535-telban5tj)
   - Link to patient profile in Master Patient Database

Remember to run the SQL migration first:
/sql/integrate-biosync-with-master.sql

This will create the necessary database linkages and views.
`);
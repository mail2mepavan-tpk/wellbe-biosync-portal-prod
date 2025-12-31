/**
 * Master Patient Labs Management
 * Handles lab uploads and display for master patient database
 */

// Load patient labs
async function loadPatientLabs(patientId) {
    const container = document.getElementById(`patient-labs-${patientId}`);
    if (!container) return;
    
    try {
        // Query labs from database
        const { data: labs, error } = await supabase
            .from('master_patient_labs')
            .select('*')
            .eq('patient_id', patientId)
            .order('lab_date', { ascending: false });
        
        if (error) {
            console.error('Error loading labs:', error);
            container.innerHTML = '<p style="color: #e74c3c;">Error loading labs.</p>';
            return;
        }
        
        if (labs && labs.length > 0) {
            let html = '<div style="max-height: 300px; overflow-y: auto;">';
            
            labs.forEach(lab => {
                const labDate = lab.lab_date ? new Date(lab.lab_date).toLocaleDateString() : 'No date';
                const uploadDateTime = new Date(lab.uploaded_at);
                const uploadDate = uploadDateTime.toLocaleDateString();
                const uploadTime = uploadDateTime.toLocaleTimeString('en-US', { 
                    hour: 'numeric', 
                    minute: '2-digit',
                    hour12: true 
                });
                const hasAbnormal = lab.abnormal_findings && lab.abnormal_findings.length > 0;
                
                html += `
                    <div style="background: white; padding: 0.75rem; border-radius: 4px; margin-bottom: 0.5rem; border: 1px solid #e5e7eb;">
                        <div style="display: flex; justify-content: space-between; align-items: start;">
                            <div style="flex: 1;">
                                <div style="font-weight: 600; font-size: 0.9rem; margin-bottom: 0.25rem;">
                                    ${lab.lab_name}
                                    ${hasAbnormal ? '<span style="color: #e74c3c; font-size: 0.8rem;"> ⚠️ Abnormal</span>' : ''}
                                </div>
                                <div style="font-size: 0.8rem; color: #666;">
                                    Lab Date: ${labDate} • Uploaded: ${uploadDate} at ${uploadTime}
                                </div>
                                ${lab.lab_provider ? `<div style="font-size: 0.8rem; color: #666;">Provider: ${lab.lab_provider}</div>` : ''}
                                ${lab.dr_bio_session_id ? '<div style="font-size: 0.8rem; color: #22c55e;">✓ Dr. Bio Analysis</div>' : ''}
                            </div>
                            <div style="display: flex; gap: 4px;">
                                <button onclick="viewPatientLab('${lab.id}')" 
                                        class="btn btn-primary btn-small" 
                                        style="background: #6B46C1; color: white; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer; font-size: 0.8rem;">
                                    View
                                </button>
                                <button onclick="downloadPatientLab('${lab.id}', '${lab.file_name}')" 
                                        class="btn btn-primary btn-small" 
                                        style="background: #059669; color: white; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer; font-size: 0.8rem;">
                                    Download
                                </button>
                                ${!lab.parsed_data ? `
                                <button onclick="parsePatientLab('${lab.id}', '${patientId}')" 
                                        class="btn btn-primary btn-small" 
                                        style="background: #f59e0b; color: white; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer; font-size: 0.8rem;"
                                        title="Extract structured data from this lab">
                                    Parse
                                </button>
                                ` : ''}
                                <button onclick="deletePatientLab('${lab.id}', '${patientId}', '${lab.lab_name}')" 
                                        class="btn btn-danger btn-small" 
                                        style="background: #e74c3c; color: white; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer; font-size: 0.8rem;">
                                    Delete
                                </button>
                                <button onclick="composeEmailFromLab('${patientId}', '${lab.dr_bio_session_id || lab.id}')" 
                                        class="btn btn-info btn-small compose-email-btn" 
                                        style="background: #0ea5e9; color: white; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer; font-size: 0.8rem;">
                                    <i class="fas fa-envelope"></i> Email
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            });
            
            html += '</div>';
            container.innerHTML = html;
        } else {
            container.innerHTML = '<p style="color: #666; margin: 10px 0;">No labs uploaded yet.</p>';
        }
        
        // Check if we have parsed lab results
        const { data: parsedResults } = await supabase
            .from('master_lab_results')
            .select('result_date')
            .eq('patient_id', patientId)
            .limit(2);
            
        const canGenerateTrends = parsedResults && parsedResults.length >= 2;
        
        // Add upload and generate buttons
        container.innerHTML += `
            <div style="display: flex; gap: 8px; margin-top: 10px;">
                <button onclick="uploadPatientLab('${patientId}')" 
                        class="btn btn-primary" 
                        style="background: #22c55e; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer;">
                    <i class="fas fa-upload"></i> Upload Lab
                </button>
                ${canGenerateTrends ? `
                    <button onclick="generateLabTrendReport('${patientId}')" 
                            class="btn btn-primary" 
                            style="background: #6B46C1; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer;">
                        <i class="fas fa-chart-line"></i> Generate Trend Report
                    </button>
                ` : ''}
            </div>
        `;
        
    } catch (error) {
        console.error('Error in loadPatientLabs:', error);
        container.innerHTML = '<p style="color: #e74c3c;">Error loading labs.</p>';
    }
}

// Upload patient lab
window.uploadPatientLab = function uploadPatientLab(patientId) {
    // Create upload modal
    const modal = document.createElement('div');
    modal.className = 'lab-upload-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
    `;
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 8px; padding: 2rem; max-width: 500px; width: 90%;">
            <h2 style="margin-bottom: 1rem; color: #333;">Upload Lab Result</h2>
            
            <div style="margin-bottom: 1rem;">
                <label style="display: block; margin-bottom: 0.5rem; color: #555;">Lab Name <span style="color: red;">*</span></label>
                <input type="text" id="lab-name" placeholder="e.g., CBC Complete - Sept 2025" 
                       style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
            </div>
            
            <div style="margin-bottom: 1rem;">
                <label style="display: block; margin-bottom: 0.5rem; color: #555;">Lab Date</label>
                <input type="date" id="lab-date" 
                       style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
            </div>
            
            <div style="margin-bottom: 1rem;">
                <label style="display: block; margin-bottom: 0.5rem; color: #555;">Lab Provider</label>
                <select id="lab-provider" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                    <option value="">Select Provider</option>
                    <option value="Quest Diagnostics">Quest Diagnostics</option>
                    <option value="LabCorp">LabCorp</option>
                    <option value="Access Medical Labs">Access Medical Labs</option>
                    <option value="Other">Other</option>
                </select>
            </div>
            
            <div style="margin-bottom: 1rem;">
                <label style="display: block; margin-bottom: 0.5rem; color: #555;">Lab File <span style="color: red;">*</span></label>
                <input type="file" id="lab-file" accept=".pdf,.jpg,.jpeg,.png" 
                       style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                <small style="color: #666;">Accepts PDF, JPG, PNG files</small>
            </div>
            
            <div style="margin-bottom: 1rem;">
                <label style="display: block; margin-bottom: 0.5rem; color: #555;">Notes (Optional)</label>
                <textarea id="lab-notes" rows="3" 
                          style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;"
                          placeholder="Any additional notes about this lab..."></textarea>
            </div>
            
            <div style="display: flex; justify-content: flex-end; gap: 1rem;">
                <button onclick="this.closest('.lab-upload-modal').remove()" 
                        style="padding: 0.5rem 1rem; border: 1px solid #ddd; background: white; border-radius: 4px; cursor: pointer;">
                    Cancel
                </button>
                <button onclick="savePatientLab('${patientId}')" 
                        style="padding: 0.5rem 1rem; background: #22c55e; color: white; border: none; border-radius: 4px; cursor: pointer;">
                    Upload Lab
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Save patient lab
window.savePatientLab = async function savePatientLab(patientId) {
    const labName = document.getElementById('lab-name').value.trim();
    const labDate = document.getElementById('lab-date').value;
    const labProvider = document.getElementById('lab-provider').value;
    const labNotes = document.getElementById('lab-notes').value.trim();
    const fileInput = document.getElementById('lab-file');
    const file = fileInput.files[0];
    
    if (!labName || !file) {
        showToast('Please provide a lab name and file', 'error');
        return;
    }
    
    try {
        showToast('Uploading lab...', 'info');
        
        // Generate unique filename
        const timestamp = Date.now();
        const fileName = `${timestamp}_${file.name}`;
        const filePath = `labs/${patientId}/${fileName}`;
        
        // Upload file to Supabase storage
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('patient-files')
            .upload(filePath, file);
        
        if (uploadError) {
            console.error('Upload error:', uploadError);
            showToast('Failed to upload file', 'error');
            return;
        }
        
        // Get public URL
        const { data: urlData } = supabase.storage
            .from('patient-files')
            .getPublicUrl(filePath);
        
        // Save lab record to database
        const { data: labData, error: dbError } = await supabase
            .from('master_patient_labs')
            .insert({
                patient_id: patientId,
                lab_name: labName,
                lab_date: labDate || null,
                lab_provider: labProvider || null,
                file_url: urlData.publicUrl,
                file_name: file.name,
                file_size: file.size,
                storage_path: filePath,
                notes: labNotes || null,
                uploaded_by: localStorage.getItem('userName') || 'Unknown',
                lab_type: file.type.includes('image') ? 'imaging' : 'blood_work'
            })
            .select();
        
        if (dbError) {
            console.error('Database error:', dbError);
            showToast('Failed to save lab record', 'error');
            
            // Clean up uploaded file
            await supabase.storage.from('patient-files').remove([filePath]);
            return;
        }
        
        showToast('Lab uploaded successfully!', 'success');
        
        // Close modal
        document.querySelector('.lab-upload-modal').remove();
        
        // Reload labs
        loadPatientLabs(patientId);
        
    } catch (error) {
        console.error('Error uploading lab:', error);
        showToast('Error uploading lab', 'error');
    }
}

// View patient lab
window.viewPatientLab = async function viewPatientLab(labId) {
    console.log('viewPatientLab called with labId:', labId);
    
    try {
        // Make sure supabase is initialized
        if (!window.supabase) {
            console.error('Supabase not initialized');
            showToast('Database connection not available', 'error');
            return;
        }
        
        const { data: lab, error } = await supabase
            .from('master_patient_labs')
            .select('*')
            .eq('id', labId)
            .single();
        
        if (error) {
            console.error('Error loading lab:', error);
            showToast('Failed to load lab: ' + error.message, 'error');
            return;
        }
        
        console.log('Lab data loaded:', lab);
        
        // Check if this is a Dr. Bio analysis
        if (lab.dr_bio_session_id && lab.notes) {
            // Create a modal to display the Dr. Bio analysis
            viewDrBioAnalysis(lab);
        } else if (lab.file_url) {
            // Open file in new tab
            window.open(lab.file_url, '_blank');
        } else {
            showToast('No file or analysis found', 'error');
        }
        
    } catch (error) {
        console.error('Error viewing lab:', error);
        showToast('Error viewing lab', 'error');
    }
}

// View Dr. Bio Analysis
window.viewDrBioAnalysis = function viewDrBioAnalysis(lab) {
    // Create modal
    const modal = document.createElement('div');
    modal.className = 'dr-bio-analysis-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
    `;
    
    // Extract findings for display
    const findings = lab.abnormal_findings || [];
    const findingsHtml = findings.length > 0 
        ? findings.map(f => `<li style="margin: 0.5rem 0;">${f}</li>`).join('')
        : '<li>No abnormal findings detected</li>';
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 12px; width: 90%; max-width: 800px; max-height: 90vh; overflow: hidden; display: flex; flex-direction: column;">
            <div style="padding: 2rem 2rem 1rem; border-bottom: 1px solid #e5e7eb;">
                <h2 style="margin: 0 0 0.5rem 0; color: #1e40af; display: flex; align-items: center; gap: 0.5rem;">
                    🔬 ${lab.lab_name}
                </h2>
                <p style="margin: 0; color: #6b7280; font-size: 0.9rem;">
                    Date: ${lab.lab_date ? new Date(lab.lab_date).toLocaleDateString() : 'N/A'} 
                    | Provider: ${lab.lab_provider || 'N/A'}
                    | Session: ${lab.dr_bio_session_id}
                </p>
            </div>
            
            <div style="flex: 1; overflow-y: auto; padding: 2rem;">
                ${lab.notes || '<p>No analysis content available</p>'}
                
                ${findings.length > 0 ? `
                    <div style="margin-top: 2rem; padding: 1rem; background: #fef3c7; border-radius: 8px;">
                        <h3 style="margin: 0 0 1rem 0; color: #92400e;">⚠️ Abnormal Findings</h3>
                        <ul style="margin: 0; padding-left: 1.5rem;">
                            ${findingsHtml}
                        </ul>
                    </div>
                ` : ''}
            </div>
            
            <div style="padding: 1rem 2rem; border-top: 1px solid #e5e7eb; display: flex; justify-content: flex-end; gap: 1rem;">
                <button onclick="printDrBioAnalysis('${lab.id}')" 
                        style="padding: 0.5rem 1rem; background: #6b7280; color: white; border: none; border-radius: 6px; cursor: pointer;">
                    🖨️ Print
                </button>
                <button onclick="this.closest('.dr-bio-analysis-modal').remove()" 
                        style="padding: 0.5rem 1rem; background: #2563eb; color: white; border: none; border-radius: 6px; cursor: pointer;">
                    Close
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Close on background click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

// Print Dr. Bio Analysis
window.printDrBioAnalysis = async function printDrBioAnalysis(labId) {
    try {
        const { data: lab, error } = await supabase
            .from('master_patient_labs')
            .select('*')
            .eq('id', labId)
            .single();
        
        if (error) throw error;
        
        const printWindow = window.open('', 'Print Dr. Bio Analysis', 'height=600,width=800');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>${lab.lab_name}</title>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; margin: 20px; }
                    h1 { color: #1e40af; }
                    .info { color: #6b7280; margin-bottom: 2rem; }
                    @media print { body { margin: 0; } }
                </style>
            </head>
            <body>
                <h1>🔬 ${lab.lab_name}</h1>
                <div class="info">
                    Date: ${lab.lab_date ? new Date(lab.lab_date).toLocaleDateString() : 'N/A'}<br>
                    Provider: ${lab.lab_provider || 'N/A'}
                </div>
                ${lab.notes || '<p>No analysis content available</p>'}
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        printWindow.close();
        
    } catch (error) {
        console.error('Error printing analysis:', error);
        showToast('Error printing analysis', 'error');
    }
}

// Download patient lab
window.downloadPatientLab = async function downloadPatientLab(labId, fileName) {
    try {
        const { data: lab, error } = await supabase
            .from('master_patient_labs')
            .select('*')
            .eq('id', labId)
            .single();
        
        if (error) {
            console.error('Error loading lab:', error);
            showToast('Failed to load lab', 'error');
            return;
        }
        
        // Check if this is a Dr. Bio analysis
        if (lab.dr_bio_session_id && lab.notes) {
            // Create HTML content for download
            const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${lab.lab_name}</title>
    <style>
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
            line-height: 1.6; 
            max-width: 800px; 
            margin: 0 auto; 
            padding: 20px;
        }
        h1 { color: #1e40af; }
        .header { 
            background: #f0f9ff; 
            padding: 1rem; 
            border-radius: 8px; 
            margin-bottom: 2rem;
        }
        .findings {
            background: #fef3c7;
            padding: 1rem;
            border-radius: 8px;
            margin-top: 2rem;
        }
        .findings h3 {
            color: #92400e;
            margin-top: 0;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>🔬 ${lab.lab_name}</h1>
        <p><strong>Date:</strong> ${lab.lab_date ? new Date(lab.lab_date).toLocaleDateString() : 'N/A'}</p>
        <p><strong>Provider:</strong> ${lab.lab_provider || 'N/A'}</p>
        <p><strong>Session ID:</strong> ${lab.dr_bio_session_id}</p>
    </div>
    
    ${lab.notes || '<p>No analysis content available</p>'}
    
    ${lab.abnormal_findings && lab.abnormal_findings.length > 0 ? `
        <div class="findings">
            <h3>⚠️ Abnormal Findings</h3>
            <ul>
                ${lab.abnormal_findings.map(f => `<li>${f}</li>`).join('')}
            </ul>
        </div>
    ` : ''}
</body>
</html>`;
            
            // Create blob and download
            const blob = new Blob([htmlContent], { type: 'text/html' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName.replace(/\.[^/.]+$/, '') + '.html';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
        } else if (lab.file_url) {
            // Download regular file
            const a = document.createElement('a');
            a.href = lab.file_url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        } else {
            showToast('No file or analysis found', 'error');
        }
        
    } catch (error) {
        console.error('Error downloading lab:', error);
        showToast('Error downloading lab', 'error');
    }
}

// Save from Dr. Bio
window.saveDrBioToPatient = async function saveDrBioToPatient(sessionId, patientData) {
    try {
        // Get Dr. Bio session data
        const { data: chats, error: chatError } = await supabase
            .from('dr_bio_chats')
            .select('*')
            .eq('session_id', sessionId)
            .order('created_at');
        
        if (chatError) {
            console.error('Error loading Dr. Bio chats:', chatError);
            return { error: 'Failed to load chat data' };
        }
        
        // Get uploaded files
        const { data: uploads, error: uploadError } = await supabase
            .from('dr_bio_uploads')
            .select('*')
            .eq('session_id', sessionId);
        
        if (uploadError) {
            console.error('Error loading Dr. Bio uploads:', uploadError);
            return { error: 'Failed to load upload data' };
        }
        
        // Extract analysis from AI responses
        const aiResponses = chats.filter(c => c.message_type === 'assistant');
        const lastAnalysis = aiResponses[aiResponses.length - 1];
        
        // Extract abnormal findings from the analysis
        const abnormalFindings = [];
        if (lastAnalysis) {
            const text = lastAnalysis.message;
            // Simple extraction - look for common patterns
            const abnormalMatches = text.match(/(?:High|Low|Abnormal|Elevated|Decreased):\s*([^\n]+)/gi);
            if (abnormalMatches) {
                abnormalFindings.push(...abnormalMatches);
            }
        }
        
        // Save each uploaded file as a lab
        for (const upload of uploads) {
            const labData = {
                patient_id: patientData.patientId,
                lab_name: patientData.labName || upload.file_name,
                lab_date: patientData.labDate || null,
                lab_provider: patientData.labProvider || null,
                file_url: upload.file_url,
                file_name: upload.file_name,
                file_size: upload.file_size,
                storage_path: upload.file_path,
                dr_bio_session_id: sessionId,
                dr_bio_analysis: {
                    chats: chats,
                    analysis: lastAnalysis ? lastAnalysis.message : null
                },
                abnormal_findings: abnormalFindings,
                uploaded_by: localStorage.getItem('userName') || 'Dr. Bio Import',
                notes: 'Imported from Dr. Bio analysis'
            };
            
            const { data, error } = await supabase
                .from('master_patient_labs')
                .insert(labData)
                .select();
            
            if (error) {
                console.error('Error saving lab:', error);
                return { error: 'Failed to save lab record' };
            }
        }
        
        return { success: true, labCount: uploads.length };
        
    } catch (error) {
        console.error('Error in saveDrBioToPatient:', error);
        return { error: error.message };
    }
}

// Delete patient lab
window.deletePatientLab = async function deletePatientLab(labId, patientId, labName) {
    if (!confirm(`Are you sure you want to delete this lab: "${labName}"?\n\nThis will remove it from:\n- Master Patient Database\n- BioSync Reports (if connected)\n- All related records\n\nThis action cannot be undone.`)) {
        return;
    }
    
    try {
        // First get the lab to check if it has a Dr. Bio session
        const { data: lab, error: fetchError } = await supabase
            .from('master_patient_labs')
            .select('*')
            .eq('id', labId)
            .single();
        
        if (fetchError) {
            alert('Error fetching lab details');
            return;
        }
        
        // Delete from master_patient_labs (this is the main record)
        const { error: deleteError } = await supabase
            .from('master_patient_labs')
            .delete()
            .eq('id', labId);
        
        if (deleteError) {
            alert('Error deleting lab: ' + deleteError.message);
            return;
        }
        
        // If this lab has a Dr. Bio session, also delete from Dr. Bio tables
        if (lab.dr_bio_session_id) {
            // Delete Dr. Bio chats
            await supabase
                .from('dr_bio_chats')
                .delete()
                .eq('session_id', lab.dr_bio_session_id);
            
            // Delete Dr. Bio uploads
            await supabase
                .from('dr_bio_uploads')
                .delete()
                .eq('session_id', lab.dr_bio_session_id);
        }
        
        // If there's a file in storage, attempt to delete it
        if (lab.storage_path) {
            try {
                const { error: storageError } = await supabase.storage
                    .from('dr-bio-uploads')
                    .remove([lab.storage_path]);
                
                if (storageError) {
                    console.error('Storage deletion error:', storageError);
                    // Don't fail the whole operation if storage deletion fails
                }
            } catch (e) {
                console.error('Storage deletion error:', e);
            }
        }
        
        alert('Lab deleted successfully');
        
        // Reload the labs for this patient
        loadPatientLabs(patientId);
        
    } catch (error) {
        console.error('Error deleting lab:', error);
        alert('Error deleting lab: ' + error.message);
    }
}

// Export functions for use in other files
// Functions are already assigned to window in their definitions above
// Only loadPatientLabs needs explicit assignment as it wasn't changed:
window.loadPatientLabs = loadPatientLabs;

// Parse patient lab - extract structured data
window.parsePatientLab = async function parsePatientLab(labId, patientId) {
    try {
        // Show loading toast
        showToast('Parsing lab results...', 'info');
        
        // Get the lab details
        const { data: lab, error: labError } = await supabase
            .from('master_patient_labs')
            .select('*')
            .eq('id', labId)
            .single();
            
        if (labError || !lab) {
            showToast('Failed to find lab record', 'error');
            return;
        }
        
        // Get the Dr. Bio chat content if available
        let textContent = '';
        
        if (lab.dr_bio_session_id) {
            // Try to get content from Dr. Bio chat
            const { data: chats } = await supabase
                .from('dr_bio_chats')
                .select('message')
                .eq('session_id', lab.dr_bio_session_id)
                .eq('message_type', 'assistant')
                .order('created_at', { ascending: false })
                .limit(1);
                
            if (chats && chats.length > 0) {
                textContent = chats[0].message;
            }
        }
        
        // If no Dr. Bio content, we'll need to get it from the file
        if (!textContent && lab.file_url) {
            // For now, show message that file needs to be processed
            showToast('This lab needs to be analyzed by Dr. Bio first', 'warning');
            return;
        }
        
        // Call the parse function
        const response = await fetch('/.netlify/functions/parse-lab-upload', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                patient_id: patientId,
                upload_id: labId,
                text_content: textContent,
                file_name: lab.file_name,
                parse_with_ai: false
            })
        });
        
        const result = await response.json();
        
        if (response.ok && result.success) {
            // Update the lab record to mark as parsed
            await supabase
                .from('master_patient_labs')
                .update({ parsed_data: true })
                .eq('id', labId);
                
            showToast(`Successfully parsed ${result.parsed} lab values`, 'success');
            
            // Reload the labs
            loadPatientLabs(patientId);
        } else {
            showToast(result.error || 'Failed to parse lab', 'error');
        }
        
    } catch (error) {
        console.error('Parse error:', error);
        showToast('Error parsing lab results', 'error');
    }
}

// Generate lab trend report
window.generateLabTrendReport = async function generateLabTrendReport(patientId) {
    try {
        // Show loading toast
        showToast('Generating trend report...', 'info');
        
        // Get user email
        const userEmail = localStorage.getItem('userEmail') || 'staff@bewell.com';
        
        // Call the generate report function
        const response = await fetch('/.netlify/functions/generate-lab-trend-report', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                patient_id: patientId,
                created_by: userEmail,
                date_limit: 5
            })
        });
        
        const result = await response.json();
        
        if (response.ok && result.success) {
            showToast('Trend report generated successfully\!', 'success');
            
            // The report is automatically added to master_patient_links
            // Reload the links section if it exists
            if (typeof loadPatientLinks === 'function') {
                loadPatientLinks(patientId);
            }
            
            // Show summary
            const summary = result.summary;
            if (summary) {
                setTimeout(() => {
                    showToast(
                        `Report created: ${summary.total} markers analyzed - ${summary.improved} improved, ${summary.worse} need attention`, 
                        'info'
                    );
                }, 1500);
            }
        } else {
            showToast(result.error || 'Failed to generate report', 'error');
        }
        
    } catch (error) {
        console.error('Report generation error:', error);
        showToast('Error generating trend report', 'error');
    }
}

// Compose email from lab
window.composeEmailFromLab = async function composeEmailFromLab(patientId, labIdOrDrBioId) {
    try {
        // Check if email composer feature is enabled
        const response = await fetch('/.netlify/functions/check-feature-flag', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ feature: 'email_from_report' })
        });
        
        const data = await response.json();
        
        if (!data.enabled) {
            showToast('Email composer feature is not enabled', 'warning');
            return;
        }
        
        // Get the lab details to find the file URL
        const labId = labIdOrDrBioId.includes('drbio_') ? 
            labIdOrDrBioId.split('_').pop() : // Extract actual lab ID from drbio_sessionId_labId
            labIdOrDrBioId;
            
        // Get lab details
        const { data: lab, error: labError } = await supabase
            .from('master_patient_labs')
            .select('*')
            .eq('id', labId)
            .single();
            
        if (labError) {
            console.error('Error fetching lab:', labError);
            showToast('Error fetching lab details', 'error');
            return;
        }
        
        // Get patient details
        const { data: patient, error: patientError } = await supabase
            .from('master_patients')
            .select('*')
            .eq('id', patientId)
            .single();
            
        if (patientError) {
            console.error('Error fetching patient:', patientError);
        }
        
        const patientName = patient ? `${patient.first_name} ${patient.last_name}` : 'Patient';
        let patientEmail = patient?.email || '';
        
        if (!patientEmail) {
            const email = prompt(`Enter email address for ${patientName}:`);
            if (!email) return;
            patientEmail = email;
        }
        
        // Show simple email dialog
        const subject = prompt('Email Subject:', `Lab Results - ${lab.lab_name || new Date(lab.lab_date).toLocaleDateString()}`);
        if (!subject) return;
        
        const message = prompt('Additional Message (optional):', 'Please find your lab results attached.');
        
        // Show sending status
        showToast('Sending email...', 'info');
        
        try {
            const emailResponse = await fetch('/.netlify/functions/email-document', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    documentId: lab.id,
                    documentType: 'lab',
                    patientEmail: patientEmail,
                    patientName: patientName,
                    emailSubject: subject,
                    emailMessage: message,
                    sentBy: localStorage.getItem('userEmail') || 'Staff'
                })
            });
            
            const result = await emailResponse.json();
            
            if (emailResponse.ok && result.success) {
                showToast('Lab results emailed successfully!', 'success');
            } else {
                throw new Error(result.message || 'Failed to send email');
            }
        } catch (sendError) {
            throw sendError;
        }
        
    } catch (error) {
        console.error('Error sending lab email:', error);
        showToast('Failed to send lab email: ' + error.message, 'error');
    }
}

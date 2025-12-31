/**
 * Master Patient Labs Fix
 * Enhanced error handling for lab record saving
 */

// Enhanced saveLabRecord function with better error handling
async function saveLabRecord(labData) {
    console.log('saveLabRecord called with data:', labData);
    
    try {
        // Validate required fields
        if (!labData.patient_id) {
            throw new Error('Patient ID is required');
        }
        
        if (!labData.lab_name || !labData.lab_name.trim()) {
            throw new Error('Lab name is required');
        }
        
        // Ensure proper data types
        const cleanedData = {
            patient_id: labData.patient_id,
            lab_name: labData.lab_name.trim(),
            lab_date: labData.lab_date || null,
            lab_type: labData.lab_type || 'blood_work',
            lab_provider: labData.lab_provider || null,
            file_url: labData.file_url || null,
            file_name: labData.file_name || null,
            file_size: labData.file_size || null,
            storage_path: labData.storage_path || null,
            dr_bio_session_id: labData.dr_bio_session_id || null,
            dr_bio_analysis: labData.dr_bio_analysis || null,
            abnormal_findings: labData.abnormal_findings || [],
            key_values: labData.key_values || null,
            uploaded_by: labData.uploaded_by || localStorage.getItem('userName') || 'Unknown',
            notes: labData.notes || null
        };
        
        // Handle JSONB fields
        if (cleanedData.dr_bio_analysis && typeof cleanedData.dr_bio_analysis === 'string') {
            try {
                cleanedData.dr_bio_analysis = JSON.parse(cleanedData.dr_bio_analysis);
            } catch (e) {
                console.warn('Failed to parse dr_bio_analysis as JSON, keeping as string');
            }
        }
        
        if (cleanedData.key_values && typeof cleanedData.key_values === 'string') {
            try {
                cleanedData.key_values = JSON.parse(cleanedData.key_values);
            } catch (e) {
                console.warn('Failed to parse key_values as JSON, keeping as string');
            }
        }
        
        // Ensure abnormal_findings is an array
        if (!Array.isArray(cleanedData.abnormal_findings)) {
            cleanedData.abnormal_findings = cleanedData.abnormal_findings ? [cleanedData.abnormal_findings] : [];
        }
        
        console.log('Attempting to save lab record with cleaned data:', cleanedData);
        
        // Save to database
        const { data, error } = await supabase
            .from('master_patient_labs')
            .insert(cleanedData)
            .select();
        
        if (error) {
            console.error('Supabase error details:', error);
            throw new Error(`Database error: ${error.message || 'Unknown database error'}`);
        }
        
        console.log('Lab record saved successfully:', data);
        
        // Show success message
        if (window.showToast) {
            window.showToast('Lab record saved successfully!', 'success');
        }
        
        // Refresh the patient's lab list if the function exists
        if (window.loadPatientLabs && labData.patient_id) {
            await window.loadPatientLabs(labData.patient_id);
        }
        
        return { success: true, data };
        
    } catch (error) {
        console.error('Error in saveLabRecord:', error);
        console.error('Error stack:', error.stack);
        
        // Show error message
        if (window.showToast) {
            window.showToast(`Failed to save lab record: ${error.message}`, 'error');
        }
        
        return { success: false, error: error.message };
    }
}

// Enhanced handleSaveWithLabRecords function
async function handleSaveWithLabRecords(patientData, labRecordData) {
    console.log('handleSaveWithLabRecords called with:', { patientData, labRecordData });
    
    try {
        // First save the patient data if needed
        if (patientData && Object.keys(patientData).length > 0) {
            console.log('Saving patient data first...');
            // Assuming there's a savePatient function
            if (window.savePatient) {
                const patientResult = await window.savePatient(patientData);
                if (!patientResult.success) {
                    throw new Error('Failed to save patient data');
                }
            }
        }
        
        // Then save the lab record
        if (labRecordData) {
            console.log('Saving lab record...');
            const labResult = await saveLabRecord(labRecordData);
            if (!labResult.success) {
                throw new Error(labResult.error || 'Failed to save lab record');
            }
        }
        
        return { success: true };
        
    } catch (error) {
        console.error('Error in handleSaveWithLabRecords:', error);
        return { success: false, error: error.message };
    }
}

// Check table structure (for debugging)
async function checkLabsTableStructure() {
    try {
        const { data, error } = await supabase
            .from('master_patient_labs')
            .select('*')
            .limit(0);
        
        if (error) {
            console.error('Error checking table structure:', error);
            return false;
        }
        
        console.log('Labs table is accessible');
        return true;
        
    } catch (error) {
        console.error('Error checking labs table:', error);
        return false;
    }
}

// Export functions
window.saveLabRecord = saveLabRecord;
window.handleSaveWithLabRecords = handleSaveWithLabRecords;
window.checkLabsTableStructure = checkLabsTableStructure;

// Run table check on load
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Checking master_patient_labs table structure...');
    await checkLabsTableStructure();
});
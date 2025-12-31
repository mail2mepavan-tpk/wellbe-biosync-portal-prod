/**
 * Save Peptide Instructions to Patient File (HTML Version)
 * Saves the peptide instructions as an HTML file that can be viewed/printed
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event, context) => {
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return { 
            statusCode: 405, 
            headers,
            body: JSON.stringify({ error: 'Method not allowed' }) 
        };
    }

    try {
        const { 
            patientId, 
            patientName,
            peptideName,
            peptideFullName,
            dosing,
            htmlContent,
            createdBy = 'System'
        } = JSON.parse(event.body);

        // Validate required fields
        if (!patientId || !patientName || !peptideName) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        console.log(`Saving peptide instructions for ${patientName} - ${peptideFullName}`);

        // Create a clean HTML document with embedded styles
        const cleanHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${peptideFullName} Instructions - ${patientName}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.6; }
        .header { text-align: center; border-bottom: 2px solid #3E5B3D; padding-bottom: 20px; margin-bottom: 30px; }
        .header h1 { color: #3E5B3D; margin: 0 0 10px; }
        .patient-info { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
        .section { margin-bottom: 30px; }
        .section h3 { color: #3E5B3D; }
        .instruction-box { background: #f0f9ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 20px; }
        .warning-box { background: #fef3c7; border: 1px solid #fbbf24; border-radius: 8px; padding: 20px; margin: 20px 0; }
        .warning-box h4 { color: #d97706; margin-top: 0; }
        .dosing-info { background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0; }
        @media print { 
            body { margin: 0.5in; }
            .no-print { display: none !important; }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>Be Well LifeStyle Centers</h1>
        <p>Patient Instructions for Peptide Administration</p>
    </div>
    
    <div class="patient-info">
        <strong>Patient Name:</strong> ${patientName}<br>
        <strong>Date:</strong> ${new Date().toLocaleDateString()}<br>
        <strong>Peptide:</strong> ${peptideFullName}
    </div>
    
    <div class="dosing-info">
        <h3>Your Prescribed Dosing</h3>
        <p><strong>Dose:</strong> ${dosing.prescribedDose}</p>
        <p><strong>Volume to Inject:</strong> ${dosing.volumeToInject}</p>
        <p><strong>Frequency:</strong> ${dosing.frequency}</p>
        <p><strong>Duration:</strong> ${dosing.duration}</p>
        <p><strong>Best Time:</strong> ${dosing.bestTime}</p>
    </div>
    
    <div class="section">
        <p>Please refer to the detailed instructions provided by your healthcare provider.</p>
        <p>If you have any questions, contact Be Well LifeStyle Centers at 248-792-6570.</p>
    </div>
    
    <div class="no-print">
        <p style="text-align: center; margin-top: 40px;">
            <button onclick="window.print()" style="padding: 10px 20px; background: #3E5B3D; color: white; border: none; border-radius: 6px; cursor: pointer;">Print Instructions</button>
        </p>
    </div>
</body>
</html>`;

        // Convert HTML to buffer
        const htmlBuffer = Buffer.from(cleanHtml, 'utf-8');

        // Create filename with timestamp including time to avoid conflicts
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-'); // HH-MM-SS
        const safePatientName = patientName.replace(/[^a-zA-Z0-9]/g, '_');
        const fileName = `${safePatientName}_${peptideName}_instructions_${dateStr}_${timeStr}.html`;
        
        // Storage path following the pattern: patients/{patientId}/documents/{filename}
        const storagePath = `patients/${patientId}/documents/${fileName}`;

        // Upload to Supabase storage
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('patient-files')
            .upload(storagePath, htmlBuffer, {
                contentType: 'text/html',
                upsert: false
            });

        if (uploadError) {
            throw new Error(`Failed to upload file: ${uploadError.message}`);
        }

        // Create metadata record in master_patient_uploads
        const { data: uploadRecord, error: recordError } = await supabase
            .from('master_patient_uploads')
            .insert({
                patient_id: patientId,
                file_name: fileName,
                file_type: 'other', // Must be one of: 'lab_results', 'imaging', 'insurance', 'consent', 'intake', 'id', 'other'
                file_category: 'peptide_instructions',
                file_url: storagePath,
                file_size: htmlBuffer.length,
                mime_type: 'text/html',
                document_date: dateStr,
                description: `${peptideFullName} Administration Instructions`,
                is_patient_visible: true,
                uploaded_by: createdBy,
                uploaded_at: new Date().toISOString()
            })
            .select()
            .single();

        if (recordError) {
            // Try to cleanup the uploaded file if metadata creation fails
            await supabase.storage
                .from('patient-files')
                .remove([storagePath]);
            
            throw new Error(`Failed to create upload record: ${recordError.message}`);
        }

        // Log in audit trail
        await supabase
            .from('audit_log')
            .insert({
                actor: createdBy,
                action: 'PEPTIDE_INSTRUCTIONS_SAVED',
                table_name: 'master_patient_uploads',
                row_pk: uploadRecord.id,
                after_data: {
                    patient_id: patientId,
                    file_name: fileName,
                    peptide: peptideName
                }
            });

        // Add a note to the patient record
        await supabase
            .from('master_patient_notes')
            .insert({
                patient_id: patientId,
                note: `Peptide instructions generated and saved: ${peptideFullName}`,
                category: 'clinical',
                is_private: false,
                created_by: createdBy,
                created_at: new Date().toISOString()
            });

        console.log(`Successfully saved peptide instructions: ${fileName}`);

        return {
            statusCode: 200,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: true,
                fileId: uploadRecord.id,
                fileName: fileName,
                message: `Peptide instructions saved successfully for ${patientName}`
            })
        };

    } catch (error) {
        console.error('Error saving peptide instructions:', error);
        return {
            statusCode: 500,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                error: 'Failed to save peptide instructions',
                message: error.message 
            })
        };
    }
};
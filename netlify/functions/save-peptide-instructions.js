/**
 * Save Peptide Instructions to Patient File
 * Saves HTML peptide instructions to the patient's file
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
        // Parse request body
        let requestData;
        try {
            requestData = JSON.parse(event.body);
        } catch (parseError) {
            console.error('Failed to parse request body:', parseError);
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid JSON in request body' })
            };
        }

        const { 
            patientId, 
            patientName,
            patientEmail,
            peptideName,
            peptideFullName,
            dosing,
            htmlContent,
            createdBy = 'System'
        } = requestData;

        console.log('Save peptide instructions request:', {
            patientId,
            patientName,
            peptideName,
            peptideFullName,
            htmlContentLength: htmlContent ? htmlContent.length : 0,
            createdBy
        });

        // Validate required fields
        if (!patientId || !patientName || !peptideName || !htmlContent) {
            console.error('Missing required fields:', {
                patientId: !!patientId,
                patientName: !!patientName,
                peptideName: !!peptideName,
                htmlContent: !!htmlContent
            });
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        let finalPatientId = patientId;

        // Handle new patient creation
        if (patientId.startsWith('NEW-')) {
            // Parse patient name
            const nameParts = patientName.trim().split(' ');
            const firstName = nameParts[0] || '';
            const lastName = nameParts.slice(1).join(' ') || '';

            // Generate unique patient ID
            const generatePatientId = () => {
                const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
                let id = 'BW';
                for (let i = 0; i < 8; i++) {
                    id += chars.charAt(Math.floor(Math.random() * chars.length));
                }
                return id;
            };

            // Check if patient ID exists and generate a new one if needed
            let uniquePatientId;
            let attempts = 0;
            do {
                uniquePatientId = generatePatientId();
                const { data: existing } = await supabase
                    .from('master_patients')
                    .select('id')
                    .eq('patient_id', uniquePatientId)
                    .single();
                
                if (!existing) break;
                attempts++;
            } while (attempts < 10);

            // Create new patient record
            const { data: newPatient, error: createError } = await supabase
                .from('master_patients')
                .insert({
                    patient_id: uniquePatientId,
                    first_name: firstName,
                    last_name: lastName,
                    email: patientEmail || null,
                    phone: requestData.patientPhone || null,
                    patient_type: 'prospective',
                    date_added: new Date().toISOString(),
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                })
                .select()
                .single();

            if (createError) {
                console.error('Error creating patient:', createError);
                return {
                    statusCode: 500,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Failed to create new patient',
                        details: createError.message 
                    })
                };
            }

            finalPatientId = newPatient.id;
            console.log(`Created new patient: ${patientName} with ID: ${finalPatientId}`);
        } else if (patientEmail) {
            // Update existing patient's email if we have one and they don't
            const { data: existingPatient } = await supabase
                .from('master_patients')
                .select('email')
                .eq('id', finalPatientId)
                .single();
                
            if (existingPatient && !existingPatient.email) {
                await supabase
                    .from('master_patients')
                    .update({ email: patientEmail })
                    .eq('id', finalPatientId);
                console.log(`Updated email for patient ${finalPatientId}`);
            }
        }

        console.log(`Saving peptide instructions for ${patientName} - ${peptideFullName}`);

        // Create filename with timestamp to ensure uniqueness
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
        const safePatientName = patientName.replace(/[^a-zA-Z0-9]/g, '_');
        const fileName = `${safePatientName}_${peptideName}_instructions_${dateStr}_${timeStr}.html`;

        // Create storage path
        const storagePath = `patients/${finalPatientId}/documents/${fileName}`;

        // Validate HTML content
        if (!htmlContent || typeof htmlContent !== 'string') {
            console.error('Invalid HTML content:', htmlContent ? 'empty' : typeof htmlContent);
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Invalid HTML content provided'
                })
            };
        }

        // Calculate file size safely
        let fileSize;
        try {
            fileSize = Buffer.from(htmlContent, 'utf8').length;
        } catch (bufferError) {
            console.error('Buffer error:', bufferError);
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Failed to process HTML content',
                    details: bufferError.message 
                })
            };
        }

        // Upload HTML content to Supabase storage
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('patient-files')
            .upload(storagePath, Buffer.from(htmlContent, 'utf8'), {
                contentType: 'text/html',
                upsert: false
            });

        if (uploadError) {
            console.error('Upload error:', uploadError);
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Failed to save peptide instructions',
                    details: uploadError.message 
                })
            };
        }

        // Get public URL
        const { data: urlData } = supabase.storage
            .from('patient-files')
            .getPublicUrl(storagePath);

        // Create metadata record
        const { data: metadataData, error: metadataError } = await supabase
            .from('master_patient_uploads')
            .insert({
                patient_id: finalPatientId,
                file_name: fileName,
                file_type: 'other',  // Valid values: 'lab_results', 'imaging', 'insurance', 'consent', 'intake', 'id', 'other'
                file_category: 'peptide_instructions',
                file_url: urlData.publicUrl,
                file_size: fileSize,
                mime_type: 'text/html',
                description: `${peptideFullName} Instructions`,
                document_date: new Date().toISOString().split('T')[0],
                is_patient_visible: true,
                uploaded_by: createdBy
                // Note: uploaded_at has a default value, so we don't need to set it
            })
            .select();

        if (metadataError) {
            console.error('Metadata error:', metadataError);
            console.error('Metadata insert data:', {
                patient_id: finalPatientId,
                file_name: fileName,
                storage_path: storagePath,
                file_size: fileSize
            });
            // Don't fail completely if metadata fails, but return warning
            return {
                statusCode: 200,
                headers: {
                    ...headers,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    success: true,
                    warning: 'File saved but metadata recording failed',
                    message: 'Peptide instructions saved successfully',
                    fileUrl: urlData?.publicUrl,
                    fileName: fileName,
                    patientId: finalPatientId,
                    metadataError: metadataError.message
                })
            };
        }

        // Add note to patient record
        const { error: noteError } = await supabase
            .from('master_patient_notes')
            .insert({
                patient_id: finalPatientId,
                note: `Peptide instructions saved: ${peptideFullName}`,
                category: 'clinical',
                is_private: false,
                created_by: createdBy,
                created_at: new Date().toISOString()
            });

        if (noteError) {
            console.error('Note creation error:', noteError);
            // Continue even if note fails
        }

        console.log(`Successfully saved peptide instructions for ${patientName}`);

        return {
            statusCode: 200,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: true,
                message: 'Peptide instructions saved successfully',
                fileUrl: urlData?.publicUrl,
                fileName: fileName,
                uploadId: metadataData?.[0]?.id,
                patientId: finalPatientId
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
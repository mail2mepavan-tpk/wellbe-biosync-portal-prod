/**
 * Direct TT Document Upload Handler
 * Simplified version that uploads directly without presigned URLs
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

exports.handler = async (event, context) => {
    const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers: cors };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: cors,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const {
            patient_id,
            intake_id,
            file_name,
            file_type,
            file_size,
            file_data, // Base64 encoded file data
            upload_type = 'blood_work',
            description = 'Blood work uploaded during intake',
            uploaded_by = 'patient'
        } = JSON.parse(event.body);

        console.log('Direct upload request:', {
            patient_id,
            file_name,
            upload_type,
            file_size
        });

        // Validate required fields
        if (!patient_id || !file_name || !file_data) {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        // Verify patient exists
        const { data: patient, error: patientError } = await supabase
            .from('master_patients')
            .select('id, client_id')
            .eq('id', patient_id)
            .single();

        if (patientError || !patient) {
            console.error('Patient not found:', patient_id);
            return {
                statusCode: 404,
                headers: cors,
                body: JSON.stringify({ error: 'Patient not found' })
            };
        }

        console.log('Found patient:', patient.client_id);

        // Generate file path
        const timestamp = Date.now();
        const safeName = file_name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const filePath = `tt-documents/${patient_id}/${timestamp}-${safeName}`;

        // Convert base64 to buffer
        const fileBuffer = Buffer.from(file_data, 'base64');

        // Upload to storage (using public bucket since tt-documents might not exist)
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('public')
            .upload(filePath, fileBuffer, {
                contentType: file_type,
                upsert: false
            });

        if (uploadError) {
            console.error('Storage upload error:', uploadError);
            return {
                statusCode: 500,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Failed to upload file to storage',
                    details: uploadError.message 
                })
            };
        }

        console.log('File uploaded to storage:', filePath);

        // Save document record
        const { data: document, error: dbError } = await supabase
            .from('tt_documents')
            .insert({
                patient_id,
                intake_id,
                file_name,
                file_type,
                file_size,
                file_url: `${process.env.SUPABASE_URL}/storage/v1/object/public/public/${filePath}`,
                upload_type,
                description,
                uploaded_by,
                metadata: {
                    original_name: file_name,
                    upload_method: 'direct',
                    timestamp: new Date().toISOString()
                }
            })
            .select()
            .single();

        if (dbError) {
            console.error('Database error:', dbError);
            // Try to clean up the uploaded file
            await supabase.storage.from('public').remove([filePath]);
            
            return {
                statusCode: 500,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Failed to save document metadata',
                    details: dbError.message 
                })
            };
        }

        console.log('Document saved:', document.id);

        // Log the upload
        await supabase.from('tt_audit_log').insert({
            patient_id,
            action: 'document_uploaded',
            details: {
                document_id: document.id,
                file_name,
                upload_type,
                uploaded_by,
                method: 'direct'
            },
            performed_by: uploaded_by
        });

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({ 
                success: true,
                document,
                message: 'Document uploaded successfully',
                file_url: document.file_url
            })
        };

    } catch (error) {
        console.error('Upload handler error:', error);
        return {
            statusCode: 500,
            headers: cors,
            body: JSON.stringify({ 
                error: 'Internal server error',
                message: error.message 
            })
        };
    }
};
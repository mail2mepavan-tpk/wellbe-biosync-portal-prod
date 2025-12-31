/**
 * Total Transformation Document Handler
 * Handles file uploads and management for TT patients
 * Based on BioSync document system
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
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers: cors };
    }

    const path = event.path.replace('/.netlify/functions/tt-document-handler', '');
    
    try {
        switch (event.httpMethod) {
            case 'GET':
                return await handleGet(path, event.queryStringParameters, cors);
            case 'POST':
                return await handlePost(path, event.body, cors);
            case 'DELETE':
                return await handleDelete(path, cors);
            default:
                return {
                    statusCode: 405,
                    headers: cors,
                    body: JSON.stringify({ error: 'Method not allowed' })
                };
        }
    } catch (error) {
        console.error('TT Document handler error:', error);
        return {
            statusCode: 500,
            headers: cors,
            body: JSON.stringify({ error: error.message })
        };
    }
};

async function handleGet(path, params, cors) {
    // GET /documents?patient_id=xxx - List documents for a patient
    if (path === '/documents' && params.patient_id) {
        const { data: documents, error } = await supabase
            .from('tt_documents')
            .select('*')
            .eq('patient_id', params.patient_id)
            .eq('is_active', true)
            .order('uploaded_at', { ascending: false });

        if (error) throw error;

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({ documents })
        };
    }

    // GET /document/[id] - Get specific document details
    const docMatch = path.match(/^\/document\/(.+)$/);
    if (docMatch) {
        const docId = docMatch[1];
        
        const { data: document, error } = await supabase
            .from('tt_documents')
            .select('*')
            .eq('id', docId)
            .single();

        if (error) throw error;

        // Note: file_url already contains the public URL from storage
        // No need to generate signed URL for public files
        document.download_url = document.file_url;

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({ document })
        };
    }

    return {
        statusCode: 404,
        headers: cors,
        body: JSON.stringify({ error: 'Not found' })
    };
}

async function handlePost(path, body, cors) {
    const data = JSON.parse(body);

    // POST /upload - Handle file upload metadata
    if (path === '/upload') {
        const {
            patient_id,
            intake_id,
            plan_id,
            file_name,
            file_type,
            file_size,
            file_url,
            upload_type,
            description,
            uploaded_by
        } = data;

        // Validate required fields
        if (!patient_id || !file_name || !upload_type || !uploaded_by) {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        // Save document record
        const { data: document, error } = await supabase
            .from('tt_documents')
            .insert({
                patient_id,
                intake_id,
                plan_id,
                file_name,
                file_type,
                file_size,
                file_url,
                upload_type,
                description,
                uploaded_by
            })
            .select()
            .single();

        if (error) throw error;

        // Log the upload
        await supabase.from('tt_audit_log').insert({
            patient_id,
            action: 'document_uploaded',
            details: {
                document_id: document.id,
                file_name,
                upload_type,
                uploaded_by
            },
            performed_by: uploaded_by
        });

        // If it's blood work, queue for AI analysis
        if (upload_type === 'blood_work') {
            await supabase.from('tt_ai_queue').insert({
                patient_id,
                document_id: document.id,
                task_type: 'analyze_blood_work',
                status: 'pending',
                created_by: uploaded_by
            });
        }

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({ 
                success: true, 
                document,
                message: upload_type === 'blood_work' ? 
                    'Blood work uploaded and queued for AI analysis' : 
                    'Document uploaded successfully'
            })
        };
    }

    // POST /presigned-url - Generate presigned URL for direct upload
    if (path === '/presigned-url') {
        const { patient_id, file_name, file_type } = data;

        if (!patient_id || !file_name) {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ error: 'Missing patient_id or file_name' })
            };
        }

        // Generate unique file path
        const timestamp = Date.now();
        const safeName = file_name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const filePath = `tt-documents/${patient_id}/${timestamp}-${safeName}`;

        // Create presigned upload URL - try public bucket (more reliable)
        let uploadData, error;
        
        // Use public bucket for now (until tt-documents bucket is created)
        ({ data: uploadData, error } = await supabase.storage
            .from('public')
            .createSignedUploadUrl(filePath));

        if (error) throw error;

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                upload_url: uploadData.signedUrl,
                file_path: filePath,
                token: uploadData.token
            })
        };
    }

    return {
        statusCode: 404,
        headers: cors,
        body: JSON.stringify({ error: 'Not found' })
    };
}

async function handleDelete(path, cors) {
    // DELETE /document/[id] - Soft delete a document
    const docMatch = path.match(/^\/document\/(.+)$/);
    if (docMatch) {
        const docId = docMatch[1];

        // Get document details first
        const { data: document, error: fetchError } = await supabase
            .from('tt_documents')
            .select('*')
            .eq('id', docId)
            .single();

        if (fetchError) throw fetchError;

        // Soft delete (mark as inactive)
        const { error: deleteError } = await supabase
            .from('tt_documents')
            .update({ is_active: false })
            .eq('id', docId);

        if (deleteError) throw deleteError;

        // Log the deletion
        await supabase.from('tt_audit_log').insert({
            patient_id: document.patient_id,
            action: 'document_deleted',
            details: {
                document_id: docId,
                file_name: document.file_name,
                deleted_by: 'admin' // In production, get from auth
            },
            performed_by: 'admin'
        });

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({ 
                success: true,
                message: 'Document deleted successfully'
            })
        };
    }

    return {
        statusCode: 404,
        headers: cors,
        body: JSON.stringify({ error: 'Not found' })
    };
}
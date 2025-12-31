/**
 * Total Transformation Document Handler - DEBUG VERSION
 * Enhanced logging to debug file upload issues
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

    console.log('TT Document Handler Debug - Request:', {
        method: event.httpMethod,
        path: event.path,
        headers: event.headers,
        queryParams: event.queryStringParameters
    });

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers: cors };
    }

    const path = event.path.replace('/.netlify/functions/tt-document-handler-debug', '');
    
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
            body: JSON.stringify({ 
                error: error.message,
                stack: error.stack,
                details: error
            })
        };
    }
};

async function handleGet(path, params, cors) {
    console.log('GET request:', { path, params });

    // GET /documents?patient_id=xxx - List documents for a patient
    if (path === '/documents' && params.patient_id) {
        console.log('Fetching documents for patient:', params.patient_id);
        
        const { data: documents, error } = await supabase
            .from('tt_documents')
            .select('*')
            .eq('patient_id', params.patient_id)
            .eq('is_active', true)
            .order('uploaded_at', { ascending: false });

        if (error) {
            console.error('Error fetching documents:', error);
            throw error;
        }

        console.log(`Found ${documents?.length || 0} documents`);

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({ documents })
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
    console.log('POST request:', { path, data });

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

        console.log('Saving document metadata:', {
            patient_id,
            file_name,
            upload_type,
            uploaded_by
        });

        // Validate required fields
        if (!patient_id || !file_name || !upload_type || !uploaded_by) {
            console.error('Missing required fields:', { patient_id, file_name, upload_type, uploaded_by });
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        // Check if tt_documents table exists
        const { data: tableCheck, error: tableError } = await supabase
            .from('tt_documents')
            .select('id')
            .limit(1);
        
        if (tableError && tableError.code === '42P01') {
            console.error('tt_documents table does not exist!');
            return {
                statusCode: 500,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'tt_documents table does not exist. Please run SQL migration.',
                    sqlFile: 'sql/tt-versioning-system.sql'
                })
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

        if (error) {
            console.error('Error saving document:', error);
            throw error;
        }

        console.log('Document saved successfully:', document);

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

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({ 
                success: true, 
                document,
                message: 'Document uploaded successfully'
            })
        };
    }

    // POST /presigned-url - Generate presigned URL for direct upload
    if (path === '/presigned-url') {
        const { patient_id, file_name, file_type } = data;

        console.log('Generating presigned URL:', { patient_id, file_name });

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

        console.log('File path:', filePath);

        // Check which buckets exist
        const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
        console.log('Available buckets:', buckets?.map(b => b.id));

        // Try tt-documents bucket first
        let uploadData, error;
        
        ({ data: uploadData, error } = await supabase.storage
            .from('tt-documents')
            .createSignedUploadUrl(filePath));

        if (error && error.message.includes('Bucket not found')) {
            console.log('tt-documents bucket not found, using public bucket');
            ({ data: uploadData, error } = await supabase.storage
                .from('public')
                .createSignedUploadUrl(filePath));
        }

        if (error) {
            console.error('Error creating presigned URL:', error);
            throw error;
        }

        console.log('Presigned URL created successfully');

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
    console.log('DELETE request:', { path });
    
    return {
        statusCode: 404,
        headers: cors,
        body: JSON.stringify({ error: 'Not implemented' })
    };
}
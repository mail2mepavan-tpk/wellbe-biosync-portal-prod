const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');

exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    const patientId = event.queryStringParameters?.patient_id;
    if (!patientId) {
        return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'Missing patient_id' })
        };
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    try {
        // Get documents
        const { data: documents, error } = await supabase
            .from('tt_documents')
            .select('*')
            .eq('patient_id', patientId)
            .eq('is_active', true);

        if (error) throw error;

        const results = [];

        for (const doc of documents || []) {
            const result = {
                id: doc.id,
                file_name: doc.file_name,
                file_url: doc.file_url,
                upload_type: doc.upload_type,
                tests: []
            };

            // Test 1: Direct HTTP fetch
            try {
                const httpResponse = await fetch(doc.file_url);
                result.tests.push({
                    method: 'Direct HTTP',
                    success: httpResponse.ok,
                    status: httpResponse.status,
                    statusText: httpResponse.statusText,
                    contentType: httpResponse.headers.get('content-type'),
                    size: httpResponse.headers.get('content-length')
                });
            } catch (e) {
                result.tests.push({
                    method: 'Direct HTTP',
                    success: false,
                    error: e.message
                });
            }

            // Test 2: Supabase download with full path
            try {
                let filePath = doc.file_url;
                if (filePath.includes('/storage/v1/object/public/tt-documents/')) {
                    filePath = filePath.split('/storage/v1/object/public/tt-documents/')[1];
                }
                
                const { data, error } = await supabase.storage
                    .from('tt-documents')
                    .download(filePath);
                
                result.tests.push({
                    method: 'Supabase Full Path',
                    success: !error,
                    path: filePath,
                    size: data?.size,
                    error: error?.message
                });
            } catch (e) {
                result.tests.push({
                    method: 'Supabase Full Path',
                    success: false,
                    error: e.message
                });
            }

            // Test 3: Just filename
            try {
                const fileName = doc.file_name;
                const { data, error } = await supabase.storage
                    .from('tt-documents')
                    .download(fileName);
                
                result.tests.push({
                    method: 'Filename Only',
                    success: !error,
                    path: fileName,
                    size: data?.size,
                    error: error?.message
                });
            } catch (e) {
                result.tests.push({
                    method: 'Filename Only',
                    success: false,
                    error: e.message
                });
            }

            // Test 4: With patient folder
            try {
                const pathWithPatient = `${patientId}/${doc.file_name}`;
                const { data, error } = await supabase.storage
                    .from('tt-documents')
                    .download(pathWithPatient);
                
                result.tests.push({
                    method: 'Patient Folder Path',
                    success: !error,
                    path: pathWithPatient,
                    size: data?.size,
                    error: error?.message
                });
            } catch (e) {
                result.tests.push({
                    method: 'Patient Folder Path',
                    success: false,
                    error: e.message
                });
            }

            results.push(result);
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                patient_id: patientId,
                documents_found: documents?.length || 0,
                results: results
            }, null, 2)
        };

    } catch (error) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: error.message })
        };
    }
};
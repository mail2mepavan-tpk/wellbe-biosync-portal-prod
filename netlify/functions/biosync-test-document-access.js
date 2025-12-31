const { createClient } = require('@supabase/supabase-js');

// Use native fetch if available, otherwise try to load node-fetch
let fetch;
if (typeof globalThis.fetch !== 'undefined') {
  fetch = globalThis.fetch;
} else {
  try {
    fetch = require('node-fetch');
  } catch (e) {
    console.error('Fetch not available:', e);
  }
}

exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    const reportId = event.queryStringParameters?.report_id;
    if (!reportId) {
        return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'Missing report_id' })
        };
    }

    // Check if fetch is available
    if (!fetch) {
        return {
            statusCode: 503,
            headers,
            body: JSON.stringify({ error: 'Fetch not available in this environment' })
        };
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    try {
        // Get documents
        const { data: documents, error } = await supabase
            .from('biosync_uploaded_files')
            .select('*')
            .eq('report_id', reportId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        const results = [];

        for (const doc of documents || []) {
            const result = {
                id: doc.id,
                file_name: doc.file_name,
                file_url: doc.file_url,
                file_path: doc.file_path,
                file_type: doc.file_type,
                tests: []
            };

            // Test 1: Direct HTTP fetch
            if (doc.file_url) {
                try {
                    console.log(`Testing direct HTTP for: ${doc.file_url}`);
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
            }

            // Test 2: Check which bucket the file is in
            const buckets = ['biosync-uploads', 'biosync-files', 'public'];
            for (const bucket of buckets) {
                try {
                    // Try different path variations
                    const paths = [
                        doc.file_path, // Original path
                        doc.file_name, // Just filename
                        `${doc.patient_email || doc.submission_id}/${doc.report_id}/${doc.file_name}`, // Constructed path
                    ];

                    for (const path of paths) {
                        if (!path) continue;
                        
                        try {
                            const { data: urlData } = supabase.storage
                                .from(bucket)
                                .getPublicUrl(path);
                            
                            // Test if URL is accessible
                            const testResponse = await fetch(urlData.publicUrl);
                            if (testResponse.ok) {
                                result.tests.push({
                                    method: `Bucket: ${bucket}`,
                                    success: true,
                                    path: path,
                                    publicUrl: urlData.publicUrl,
                                    status: testResponse.status
                                });
                                break; // Found working path
                            }
                        } catch (e) {
                            // Try next path
                        }
                    }
                } catch (e) {
                    result.tests.push({
                        method: `Bucket: ${bucket}`,
                        success: false,
                        error: e.message
                    });
                }
            }

            // Test 3: Extract path from URL and try download
            if (doc.file_url) {
                try {
                    // Extract path from URL patterns
                    let extractedPath = null;
                    const patterns = [
                        /\/storage\/v1\/object\/public\/([^\/]+)\/(.+)/, // Standard Supabase URL
                        /\/([^\/]+)\/([^\/]+)\/(.+)$/ // Path pattern
                    ];
                    
                    for (const pattern of patterns) {
                        const match = doc.file_url.match(pattern);
                        if (match) {
                            if (match[1] && match[2]) {
                                extractedPath = match[2];
                                break;
                            }
                        }
                    }
                    
                    if (extractedPath) {
                        result.tests.push({
                            method: 'Extracted Path',
                            extractedPath: extractedPath,
                            originalUrl: doc.file_url
                        });
                    }
                } catch (e) {
                    result.tests.push({
                        method: 'Path Extraction',
                        success: false,
                        error: e.message
                    });
                }
            }

            results.push(result);
        }

        // Also check storage buckets configuration
        const bucketInfo = [];
        for (const bucket of ['biosync-uploads', 'biosync-files', 'public']) {
            try {
                const { data: files, error } = await supabase.storage
                    .from(bucket)
                    .list('', { limit: 1 });
                
                bucketInfo.push({
                    bucket: bucket,
                    accessible: !error,
                    error: error?.message
                });
            } catch (e) {
                bucketInfo.push({
                    bucket: bucket,
                    accessible: false,
                    error: e.message
                });
            }
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                report_id: reportId,
                documents_found: documents?.length || 0,
                bucket_info: bucketInfo,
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
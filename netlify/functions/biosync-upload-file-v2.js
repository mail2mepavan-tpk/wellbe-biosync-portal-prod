/**
 * BioSync File Upload Handler V2
 * Fixed version with proper multipart handling
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

// File size limit: 10MB
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Allowed file types
const ALLOWED_TYPES = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx'
};

function parseMultipartForm(body, boundary) {
    const parts = body.split(`--${boundary}`);
    const fields = {};
    const files = [];
    
    for (const part of parts) {
        if (part.includes('Content-Disposition: form-data;')) {
            const nameMatch = part.match(/name="([^"]+)"/);
            const filenameMatch = part.match(/filename="([^"]+)"/);
            
            if (nameMatch) {
                const fieldName = nameMatch[1];
                
                if (filenameMatch) {
                    // This is a file
                    const filename = filenameMatch[1];
                    const contentTypeMatch = part.match(/Content-Type: ([^\r\n]+)/);
                    const contentType = contentTypeMatch ? contentTypeMatch[1] : 'application/octet-stream';
                    
                    // Find where the file content starts (after double CRLF)
                    const contentStart = part.indexOf('\r\n\r\n') + 4;
                    const contentEnd = part.lastIndexOf('\r\n');
                    
                    if (contentStart > 3 && contentEnd > contentStart) {
                        const fileContent = part.slice(contentStart, contentEnd);
                        files.push({
                            fieldName,
                            filename,
                            contentType,
                            content: Buffer.from(fileContent, 'binary')
                        });
                    }
                } else {
                    // This is a regular field
                    const valueStart = part.indexOf('\r\n\r\n') + 4;
                    const valueEnd = part.lastIndexOf('\r\n');
                    if (valueStart > 3 && valueEnd > valueStart) {
                        fields[fieldName] = part.slice(valueStart, valueEnd).trim();
                    }
                }
            }
        }
    }
    
    return { fields, files };
}

exports.handler = async (event, context) => {
    console.log('Upload V2 handler called:', {
        method: event.httpMethod,
        contentType: event.headers['content-type'],
        bodyLength: event.body?.length,
        isBase64: event.isBase64Encoded
    });

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Extract boundary from content-type
        const contentType = event.headers['content-type'] || '';
        const boundaryMatch = contentType.match(/boundary=([^\s;]+)/);
        
        if (!boundaryMatch) {
            return {
                statusCode: 400,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ error: 'No multipart boundary found' })
            };
        }

        const boundary = boundaryMatch[1];
        
        // Decode body
        const bodyBuffer = event.isBase64Encoded 
            ? Buffer.from(event.body, 'base64')
            : Buffer.from(event.body);

        // Parse multipart form
        const { fields, files } = parseMultipartForm(bodyBuffer.toString('binary'), boundary);
        
        console.log('Parsed form data:', {
            fields: Object.keys(fields),
            filesCount: files.length,
            fileNames: files.map(f => f.filename)
        });

        // Validate required fields
        const reportId = fields.report_id || fields.reportId;
        if (!reportId) {
            return {
                statusCode: 400,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ error: 'Missing required field: report_id' })
            };
        }

        // Process uploaded files
        const uploadedFiles = [];
        
        for (const file of files) {
            // Validate file type
            if (!ALLOWED_TYPES[file.contentType]) {
                console.log(`Skipping file ${file.filename}: unsupported type ${file.contentType}`);
                continue;
            }

            // Check file size
            if (file.content.length > MAX_FILE_SIZE) {
                console.log(`Skipping file ${file.filename}: too large (${file.content.length} bytes)`);
                continue;
            }

            try {
                // Create unique filename
                const timestamp = Date.now();
                const safeName = file.filename.replace(/[^a-zA-Z0-9.-]/g, '_');
                const uniqueName = `${timestamp}_${safeName}`;

                // Construct storage path
                const submissionId = fields.submission_id || fields.submissionId || 'unknown';
                const storagePath = `${submissionId}/${reportId}/${uniqueName}`;

                console.log(`Uploading file to storage: ${storagePath}`);

                // Upload to Supabase Storage
                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from('biosync-files')
                    .upload(storagePath, file.content, {
                        contentType: file.contentType,
                        upsert: false
                    });

                if (uploadError) {
                    console.error('Storage upload error:', uploadError);
                    throw new Error(`Failed to upload ${file.filename}: ${uploadError.message}`);
                }

                // Get public URL
                const { data: urlData } = supabase.storage
                    .from('biosync-files')
                    .getPublicUrl(storagePath);

                uploadedFiles.push({
                    name: file.filename,
                    path: storagePath,
                    url: urlData.publicUrl,
                    size: file.content.length,
                    mimeType: file.contentType,
                    type: fields.file_type || 'other'
                });

                console.log(`File uploaded successfully: ${file.filename}`);

            } catch (error) {
                console.error(`Error uploading file ${file.filename}:`, error);
                // Continue with other files
            }
        }

        // Store metadata in database if files were uploaded
        if (uploadedFiles.length > 0) {
            const fileRecords = uploadedFiles.map(file => ({
                report_id: reportId,
                submission_id: fields.submission_id || fields.submissionId,
                patient_email: fields.patient_email || fields.patientEmail,
                file_type: file.type,
                file_name: file.name,
                file_path: file.path,
                file_url: file.url,
                file_size: file.size,
                mime_type: file.mimeType,
                uploaded_by: fields.uploadedBy || 'Staff',
                metadata: {
                    public_url: file.url,
                    uploaded_at: new Date().toISOString()
                }
            }));

            const { data: insertedFiles, error: dbError } = await supabase
                .from('biosync_uploaded_files')
                .insert(fileRecords)
                .select();

            if (dbError) {
                console.error('Database error:', dbError);
                // Don't fail completely - files are uploaded
            }

            return {
                statusCode: 200,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
                },
                body: JSON.stringify({
                    success: true,
                    message: `Successfully uploaded ${uploadedFiles.length} file(s)`,
                    files: insertedFiles || uploadedFiles
                })
            };
        } else {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
                },
                body: JSON.stringify({
                    success: false,
                    error: 'No valid files were uploaded',
                    debug: {
                        filesSubmitted: files.length,
                        validationResults: files.map(f => ({
                            name: f.filename,
                            type: f.contentType,
                            size: f.content.length,
                            allowed: !!ALLOWED_TYPES[f.contentType],
                            sizeOk: f.content.length <= MAX_FILE_SIZE
                        }))
                    }
                })
            };
        }

    } catch (error) {
        console.error('Upload handler error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({
                error: 'Internal server error',
                details: error.message
            })
        };
    }
};
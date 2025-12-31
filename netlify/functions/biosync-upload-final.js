/**
 * BioSync File Upload - Final Working Version
 * This handler properly processes multipart file uploads
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase with service role key for full permissions
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event, context) => {
    console.log('Final upload handler called');
    
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // First, let's verify the table exists and check its structure
        const { data: tableCheck, error: tableError } = await supabase
            .from('biosync_uploaded_files')
            .select('id')
            .limit(1);
            
        if (tableError) {
            console.error('Table check error:', tableError);
            return {
                statusCode: 500,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    error: 'Database table error',
                    details: tableError.message,
                    code: tableError.code,
                    hint: 'Please run the SQL script to create the biosync_uploaded_files table'
                })
            };
        }
        
        // Parse the multipart form data
        const contentType = event.headers['content-type'] || '';
        const boundary = contentType.split('boundary=')[1];
        
        if (!boundary) {
            throw new Error('No boundary found in multipart data');
        }

        // Decode the body
        const bodyBuffer = event.isBase64Encoded 
            ? Buffer.from(event.body, 'base64')
            : Buffer.from(event.body);

        // Convert to string for parsing
        const bodyString = bodyBuffer.toString('binary');
        
        // Split by boundary
        const parts = bodyString.split(`--${boundary}`);
        
        const fields = {};
        const files = [];
        
        // Parse each part
        for (const part of parts) {
            if (!part || part === '--\r\n' || part === '--') continue;
            
            // Find the headers section
            const headerEndIndex = part.indexOf('\r\n\r\n');
            if (headerEndIndex === -1) continue;
            
            const headers = part.substring(0, headerEndIndex);
            const content = part.substring(headerEndIndex + 4);
            
            // Parse content-disposition
            const nameMatch = headers.match(/name="([^"]+)"/);
            if (!nameMatch) continue;
            
            const fieldName = nameMatch[1];
            const filenameMatch = headers.match(/filename="([^"]+)"/);
            
            if (filenameMatch) {
                // This is a file
                const filename = filenameMatch[1];
                const contentTypeMatch = headers.match(/Content-Type:\s*([^\r\n]+)/i);
                const contentType = contentTypeMatch ? contentTypeMatch[1].trim() : 'application/octet-stream';
                
                // Remove trailing boundary markers and whitespace
                let fileContent = content;
                if (fileContent.endsWith('\r\n')) {
                    fileContent = fileContent.slice(0, -2);
                }
                
                files.push({
                    fieldName,
                    filename,
                    contentType,
                    buffer: Buffer.from(fileContent, 'binary')
                });
                
                console.log(`Found file: ${filename}, type: ${contentType}, size: ${fileContent.length}`);
            } else {
                // This is a regular field
                let value = content;
                if (value.endsWith('\r\n')) {
                    value = value.slice(0, -2);
                }
                fields[fieldName] = value.trim();
            }
        }
        
        console.log('Parsed form data:', {
            fields: Object.keys(fields),
            files: files.map(f => ({ name: f.filename, size: f.buffer.length }))
        });
        
        // Validate we have required data
        const reportId = fields.report_id || fields.reportId;
        if (!reportId) {
            throw new Error('Missing report_id field');
        }
        
        if (files.length === 0) {
            throw new Error('No files found in upload');
        }
        
        const uploadedFiles = [];
        const errors = [];
        
        // Process each file
        for (const file of files) {
            try {
                // Create safe filename
                const timestamp = Date.now();
                const safeName = file.filename.replace(/[^a-zA-Z0-9.-]/g, '_');
                const uniqueName = `${timestamp}_${safeName}`;
                
                // Create storage path
                const submissionId = fields.submission_id || fields.submissionId || 'unknown';
                const storagePath = `${submissionId}/${reportId}/${uniqueName}`;
                
                console.log(`Uploading to storage: ${storagePath}`);
                
                // Upload to Supabase Storage
                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from('biosync-files')
                    .upload(storagePath, file.buffer, {
                        contentType: file.contentType,
                        upsert: false
                    });
                
                if (uploadError) {
                    console.error('Storage error:', uploadError);
                    errors.push({
                        filename: file.filename,
                        error: uploadError.message
                    });
                    continue;
                }
                
                // Get public URL
                const { data: { publicUrl } } = supabase.storage
                    .from('biosync-files')
                    .getPublicUrl(storagePath);
                
                console.log(`File uploaded, URL: ${publicUrl}`);
                
                // Save to database
                const dbRecord = {
                    report_id: reportId,
                    file_name: file.filename,
                    file_type: fields.file_type || 'document',
                    file_path: storagePath,
                    file_url: publicUrl,
                    file_size: file.buffer.length,
                    mime_type: file.contentType,
                    uploaded_by: fields.uploadedBy || 'Staff',
                    metadata: {
                        public_url: publicUrl,
                        original_name: file.filename,
                        upload_timestamp: new Date().toISOString()
                    }
                };
                
                // Only add optional fields if they have values
                if (submissionId && submissionId !== 'unknown') {
                    dbRecord.submission_id = submissionId;
                }
                
                if (fields.patient_email) {
                    dbRecord.patient_email = fields.patient_email;
                }
                
                console.log('Attempting database insert with:', dbRecord);
                
                const { data: savedRecord, error: dbError } = await supabase
                    .from('biosync_uploaded_files')
                    .insert(dbRecord)
                    .select()
                    .single();
                
                if (dbError) {
                    console.error('Database error details:', {
                        error: dbError,
                        code: dbError.code,
                        message: dbError.message,
                        details: dbError.details,
                        hint: dbError.hint
                    });
                    errors.push({
                        filename: file.filename,
                        error: `Database: ${dbError.message}`,
                        details: dbError.details || dbError.hint || 'Check server logs'
                    });
                    // File is uploaded but not tracked in DB
                } else {
                    console.log('Database insert successful:', savedRecord);
                    uploadedFiles.push(savedRecord);
                }
                
            } catch (error) {
                console.error(`Error processing ${file.filename}:`, error);
                errors.push({
                    filename: file.filename,
                    error: error.message
                });
            }
        }
        
        // Return results
        if (uploadedFiles.length > 0) {
            return {
                statusCode: 200,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
                },
                body: JSON.stringify({
                    success: true,
                    message: `Successfully uploaded ${uploadedFiles.length} file(s)`,
                    files: uploadedFiles,
                    errors: errors.length > 0 ? errors : undefined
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
                    error: 'Failed to upload any files',
                    errors: errors,
                    debug: {
                        filesAttempted: files.length,
                        reportId: reportId
                    }
                })
            };
        }
        
    } catch (error) {
        console.error('Handler error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({
                error: error.message,
                stack: error.stack
            })
        };
    }
};
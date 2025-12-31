/**
 * BioSync File Upload Handler - TT Pattern
 * Implements the exact successful pattern from TT system
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase with service role key
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

exports.handler = async (event, context) => {
    console.log('BioSync upload handler (TT pattern) called');
    
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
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
        
        // Validate required fields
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
                
                // Create storage path - use biosync-files bucket
                const storagePath = `uploads/${reportId}/${uniqueName}`;
                
                console.log(`Uploading to storage: ${storagePath}`);
                
                // Primary bucket name
                const bucketName = 'biosync-files';
                
                // Upload to Supabase Storage
                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from(bucketName)
                    .upload(storagePath, file.buffer, {
                        contentType: file.contentType,
                        upsert: false
                    });
                
                let publicUrl;
                let actualBucket = bucketName;
                
                if (uploadError) {
                    console.error('Storage error:', uploadError);
                    
                    // If bucket doesn't exist, try public bucket
                    if (uploadError.message.includes('not found')) {
                        const { data: publicUpload, error: publicError } = await supabase.storage
                            .from('public')
                            .upload(storagePath, file.buffer, {
                                contentType: file.contentType,
                                upsert: false
                            });
                        
                        if (publicError) {
                            throw publicError;
                        }
                        
                        actualBucket = 'public';
                        
                        // Get public URL from public bucket
                        const { data: urlData } = supabase.storage
                            .from('public')
                            .getPublicUrl(storagePath);
                        
                        publicUrl = urlData.publicUrl;
                    } else {
                        throw uploadError;
                    }
                } else {
                    // Get public URL from primary bucket
                    const { data: urlData } = supabase.storage
                        .from(bucketName)
                        .getPublicUrl(storagePath);
                    
                    publicUrl = urlData.publicUrl;
                }
                
                console.log(`File uploaded successfully. Public URL: ${publicUrl}`);
                
                // Save to database with DIRECT URL (TT pattern)
                const dbRecord = {
                    report_id: reportId,
                    submission_id: fields.submission_id || null,
                    file_name: file.filename,
                    file_type: fields.file_type || 'bloodwork',
                    file_path: storagePath,
                    file_url: publicUrl,  // CRITICAL: Store the complete public URL
                    file_size: file.buffer.length,
                    mime_type: file.contentType,
                    uploaded_by: fields.uploadedBy || 'Staff',
                    upload_date: new Date().toISOString(),
                    metadata: {
                        public_url: publicUrl,
                        bucket_name: actualBucket,
                        original_name: file.filename,
                        upload_timestamp: timestamp
                    }
                };
                
                const { data: dbData, error: dbError } = await supabase
                    .from('biosync_uploaded_files')
                    .insert(dbRecord)
                    .select()
                    .single();
                
                if (dbError) {
                    console.error('Database error:', dbError);
                    throw dbError;
                }
                
                uploadedFiles.push({
                    ...dbData,
                    url: publicUrl
                });
                
                console.log(`Successfully uploaded and saved: ${file.filename}`);
                
            } catch (fileError) {
                console.error(`Error uploading ${file.filename}:`, fileError);
                errors.push({
                    filename: file.filename,
                    error: fileError.message
                });
            }
        }
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({
                success: true,
                uploaded: uploadedFiles,
                errors: errors,
                message: `Successfully uploaded ${uploadedFiles.length} file(s)`
            })
        };
        
    } catch (error) {
        console.error('Upload error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({
                error: error.message,
                details: error.stack
            })
        };
    }
};
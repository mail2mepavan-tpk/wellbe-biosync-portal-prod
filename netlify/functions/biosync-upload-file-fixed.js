/**
 * BioSync File Upload Handler - Fixed Version
 * Ensures proper URL storage like TT system
 */

const busboy = require('busboy');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png'
};

exports.handler = async (event, context) => {
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }
    
    console.log('[UPLOAD-FIXED] Request received');
    
    return new Promise((resolve, reject) => {
        const bb = busboy({
            headers: event.headers,
            limits: { fileSize: MAX_FILE_SIZE }
        });
        
        const fields = {};
        const uploadedFiles = [];
        const filePromises = [];
        
        bb.on('field', (name, val) => {
            fields[name] = val;
        });
        
        bb.on('file', (name, file, info) => {
            const { filename, mimeType } = info;
            
            if (!ALLOWED_TYPES[mimeType]) {
                file.resume();
                return;
            }
            
            const filePromise = new Promise(async (fileResolve, fileReject) => {
                try {
                    const chunks = [];
                    let fileSize = 0;
                    
                    file.on('data', (data) => {
                        chunks.push(data);
                        fileSize += data.length;
                    });
                    
                    file.on('end', async () => {
                        const fileBuffer = Buffer.concat(chunks);
                        const timestamp = Date.now();
                        const safeFilename = filename.replace(/[^a-zA-Z0-9.-]/g, '_');
                        const storagePath = `reports/${fields.reportId || 'unknown'}/${timestamp}_${safeFilename}`;
                        
                        console.log('[UPLOAD-FIXED] Uploading to:', storagePath);
                        
                        // Upload to storage
                        const { data: uploadData, error: uploadError } = await supabase.storage
                            .from('biosync-uploads')
                            .upload(storagePath, fileBuffer, {
                                contentType: mimeType,
                                upsert: false
                            });
                            
                        if (uploadError) {
                            throw new Error(`Upload failed: ${uploadError.message}`);
                        }
                        
                        // Get public URL - construct it properly
                        const publicUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/biosync-uploads/${storagePath}`;
                        
                        console.log('[UPLOAD-FIXED] Generated URL:', publicUrl);
                        
                        uploadedFiles.push({
                            name: filename,
                            path: storagePath,
                            url: publicUrl,
                            size: fileSize,
                            mimeType: mimeType,
                            type: fields.fileType || fields.file_type || 'bloodwork'
                        });
                        
                        fileResolve();
                    });
                    
                    file.on('error', fileReject);
                    
                } catch (error) {
                    console.error('[UPLOAD-FIXED] Error:', error);
                    fileReject(error);
                }
            });
            
            filePromises.push(filePromise);
        });
        
        bb.on('finish', async () => {
            console.log('[UPLOAD-FIXED] Processing complete');
            
            try {
                await Promise.all(filePromises);
                
                if (uploadedFiles.length === 0) {
                    return resolve({
                        statusCode: 400,
                        body: JSON.stringify({ error: 'No files uploaded' })
                    });
                }
                
                const reportId = fields.reportId || fields.report_id;
                if (!reportId) {
                    return resolve({
                        statusCode: 400,
                        body: JSON.stringify({ error: 'Missing reportId' })
                    });
                }
                
                // Store in database with proper URL
                const fileRecords = uploadedFiles.map(file => ({
                    report_id: reportId,
                    submission_id: fields.submission_id || fields.submissionId,
                    file_type: file.type,
                    file_name: file.name,
                    file_path: file.path,
                    file_url: file.url, // This is now the full public URL
                    file_size: file.size,
                    mime_type: file.mimeType,
                    bucket_name: 'biosync-uploads',
                    bucket_path: file.path,
                    uploaded_by: fields.uploadedBy || 'Staff',
                    metadata: {
                        public_url: file.url,
                        original_name: file.name
                    }
                }));
                
                console.log('[UPLOAD-FIXED] Saving to database:', fileRecords.length, 'files');
                
                const { data: insertedFiles, error: dbError } = await supabase
                    .from('biosync_uploaded_files')
                    .insert(fileRecords)
                    .select();
                    
                if (dbError) {
                    console.error('[UPLOAD-FIXED] DB error:', dbError);
                    throw new Error(`Database error: ${dbError.message}`);
                }
                
                console.log('[UPLOAD-FIXED] Success! Files saved');
                
                resolve({
                    statusCode: 200,
                    headers: {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    body: JSON.stringify({
                        success: true,
                        message: `Successfully uploaded ${uploadedFiles.length} file(s)`,
                        files: insertedFiles
                    })
                });
                
            } catch (error) {
                console.error('[UPLOAD-FIXED] Final error:', error);
                resolve({
                    statusCode: 500,
                    body: JSON.stringify({ 
                        error: 'Upload failed',
                        details: error.message 
                    })
                });
            }
        });
        
        bb.on('error', (err) => {
            console.error('[UPLOAD-FIXED] Busboy error:', err);
            resolve({
                statusCode: 500,
                body: JSON.stringify({ error: 'Upload processing failed' })
            });
        });
        
        const bodyBuffer = event.isBase64Encoded 
            ? Buffer.from(event.body, 'base64')
            : Buffer.from(event.body);
            
        bb.end(bodyBuffer);
    });
};
/**
 * Total Transformation File Upload Handler
 * Based on BioSync's upload implementation
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase with service role key
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event, context) => {
    console.log('TT upload handler called');
    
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
        const patientId = fields.patientId || fields.patient_id;
        if (!patientId) {
            throw new Error('Missing patient_id field');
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
                
                // Create storage path - use tt-documents folder
                const storagePath = `tt-documents/${patientId}/${uniqueName}`;
                
                console.log(`Uploading to storage: ${storagePath}`);
                
                // Create the bucket if it doesn't exist
                const bucketName = 'tt-documents';
                
                // Upload to Supabase Storage
                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from(bucketName)
                    .upload(storagePath, file.buffer, {
                        contentType: file.contentType,
                        upsert: false
                    });
                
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
                        
                        // Get public URL from public bucket
                        const { data: { publicUrl } } = supabase.storage
                            .from('public')
                            .getPublicUrl(storagePath);
                        
                        // Save to database
                        const dbRecord = {
                            patient_id: patientId,
                            intake_id: fields.intakeId || null,
                            file_name: file.filename,
                            file_type: file.contentType,
                            file_size: file.buffer.length,
                            file_url: publicUrl,
                            upload_type: fields.documentType || 'other',
                            description: fields.notes || null,
                            uploaded_by: fields.uploadedBy || 'staff',
                            is_active: true
                        };
                        
                        const { data: dbData, error: dbError } = await supabase
                            .from('tt_documents')
                            .insert(dbRecord)
                            .select()
                            .single();
                        
                        if (dbError) throw dbError;
                        
                        uploadedFiles.push({
                            ...dbData,
                            url: publicUrl
                        });
                    } else {
                        throw uploadError;
                    }
                } else {
                    // Get public URL
                    const { data: { publicUrl } } = supabase.storage
                        .from(bucketName)
                        .getPublicUrl(storagePath);
                    
                    // Save to database
                    const dbRecord = {
                        patient_id: patientId,
                        intake_id: fields.intakeId || null,
                        file_name: file.filename,
                        file_type: file.contentType,
                        file_size: file.buffer.length,
                        file_url: publicUrl,
                        upload_type: fields.documentType || 'other',
                        description: fields.notes || null,
                        uploaded_by: fields.uploadedBy || 'staff',
                        is_active: true
                    };
                    
                    const { data: dbData, error: dbError } = await supabase
                        .from('tt_documents')
                        .insert(dbRecord)
                        .select()
                        .single();
                    
                    if (dbError) throw dbError;
                    
                    uploadedFiles.push({
                        ...dbData,
                        url: publicUrl
                    });
                }
                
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
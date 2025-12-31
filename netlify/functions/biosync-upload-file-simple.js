/**
 * Simple BioSync File Upload Handler
 * No external dependencies version
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

// Parse multipart form data without busboy
function parseMultipart(body, boundary) {
    const parts = body.split(new RegExp(`--${boundary}(?:--)?`));
    const result = { fields: {}, files: [] };
    
    for (const part of parts) {
        if (!part.trim()) continue;
        
        const headerEnd = part.indexOf('\r\n\r\n');
        if (headerEnd === -1) continue;
        
        const headers = part.substring(0, headerEnd);
        const content = part.substring(headerEnd + 4);
        
        const nameMatch = headers.match(/name="([^"]+)"/);
        if (!nameMatch) continue;
        
        const name = nameMatch[1];
        const filenameMatch = headers.match(/filename="([^"]+)"/);
        
        if (filenameMatch) {
            // This is a file
            const filename = filenameMatch[1];
            const contentTypeMatch = headers.match(/Content-Type:\s*([^\r\n]+)/i);
            const contentType = contentTypeMatch ? contentTypeMatch[1] : 'application/octet-stream';
            
            // Remove trailing newlines
            const fileContent = content.replace(/\r?\n$/, '');
            
            result.files.push({
                fieldName: name,
                filename: filename,
                contentType: contentType,
                data: Buffer.from(fileContent, 'binary')
            });
        } else {
            // This is a regular field
            result.fields[name] = content.trim();
        }
    }
    
    return result;
}

exports.handler = async (event, context) => {
    console.log('Simple upload handler called');
    
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Get boundary from content-type
        const contentType = event.headers['content-type'] || '';
        const boundaryMatch = contentType.match(/boundary=([^;]+)/);
        
        if (!boundaryMatch) {
            throw new Error('No multipart boundary found');
        }
        
        const boundary = boundaryMatch[1];
        
        // Decode body
        const bodyStr = event.isBase64Encoded 
            ? Buffer.from(event.body, 'base64').toString('binary')
            : event.body;
        
        // Parse multipart data
        const { fields, files } = parseMultipart(bodyStr, boundary);
        
        console.log('Parsed:', { 
            fieldCount: Object.keys(fields).length,
            fileCount: files.length 
        });
        
        // Get report ID
        const reportId = fields.report_id || fields.reportId;
        if (!reportId) {
            throw new Error('Missing report_id');
        }
        
        const uploadResults = [];
        
        // Process each file
        for (const file of files) {
            try {
                // Create unique filename
                const timestamp = Date.now();
                const safeName = file.filename.replace(/[^a-zA-Z0-9.-]/g, '_');
                const path = `uploads/${reportId}/${timestamp}_${safeName}`;
                
                // Upload to storage
                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from('biosync-files')
                    .upload(path, file.data, {
                        contentType: file.contentType,
                        upsert: false
                    });
                
                if (uploadError) throw uploadError;
                
                // Get public URL
                const { data: { publicUrl } } = supabase.storage
                    .from('biosync-files')
                    .getPublicUrl(path);
                
                // Save to database
                const { data: dbData, error: dbError } = await supabase
                    .from('biosync_uploaded_files')
                    .insert({
                        report_id: reportId,
                        submission_id: fields.submission_id,
                        file_name: file.filename,
                        file_type: fields.file_type || 'document',
                        file_path: path,
                        file_url: publicUrl,
                        file_size: file.data.length,
                        mime_type: file.contentType,
                        uploaded_by: fields.uploadedBy || 'Staff',
                        metadata: { 
                            public_url: publicUrl,
                            original_name: file.filename 
                        }
                    })
                    .select()
                    .single();
                
                if (dbError) {
                    console.error('DB error:', dbError);
                    // Continue anyway - file is uploaded
                }
                
                uploadResults.push({
                    success: true,
                    filename: file.filename,
                    url: publicUrl,
                    record: dbData
                });
                
            } catch (error) {
                console.error(`Error uploading ${file.filename}:`, error);
                uploadResults.push({
                    success: false,
                    filename: file.filename,
                    error: error.message
                });
            }
        }
        
        const successCount = uploadResults.filter(r => r.success).length;
        
        // If no files were found in the request
        if (files.length === 0) {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
                },
                body: JSON.stringify({
                    success: false,
                    error: 'No files found in request',
                    debug: {
                        boundary: boundary,
                        fieldsFound: Object.keys(fields),
                        bodyLength: bodyStr.length,
                        bodyPreview: bodyStr.substring(0, 200)
                    }
                })
            };
        }
        
        return {
            statusCode: successCount > 0 ? 200 : 400,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({
                success: successCount > 0,
                message: `Successfully uploaded ${successCount} of ${files.length} file(s)`,
                files: uploadResults.filter(r => r.success).map(r => r.record).filter(Boolean),
                details: uploadResults
            })
        };
        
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
                stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
            })
        };
    }
};
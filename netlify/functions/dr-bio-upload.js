/**
 * Dr. Bio File Upload Handler
 * Handles file uploads for the Dr. Bio chat widget
 * Stores files temporarily for analysis
 */

const { createClient } = require('@supabase/supabase-js');
const multipart = require('parse-multipart-data');

// Initialize Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

exports.handler = async (event, context) => {
    // Handle CORS preflight
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'POST, OPTIONS'
            }
        };
    }

    // Only accept POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Parse multipart form data
        const boundary = multipart.getBoundary(event.headers['content-type']);
        const parts = multipart.parse(Buffer.from(event.body, 'base64'), boundary);

        if (!parts || parts.length === 0) {
            throw new Error('No file uploaded');
        }

        // Get the file and metadata
        const file = parts.find(part => part.name === 'file');
        const sessionIdPart = parts.find(part => part.name === 'sessionId');
        const typePart = parts.find(part => part.name === 'type');

        if (!file || !file.data) {
            throw new Error('No file data found');
        }

        const sessionId = sessionIdPart ? sessionIdPart.data.toString() : 'unknown';
        const uploadType = typePart ? typePart.data.toString() : 'dr-bio-lab';
        const fileName = file.filename || 'unnamed-file';
        const fileType = file.type || 'application/octet-stream';

        console.log('Dr. Bio Upload:', {
            sessionId,
            fileName,
            fileType,
            size: file.data.length
        });

        // Validate file
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.data.length > maxSize) {
            throw new Error('File size exceeds 10MB limit');
        }

        // Validate file type
        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
        if (!allowedTypes.includes(fileType)) {
            throw new Error('Invalid file type. Only PDF, JPG, and PNG files are allowed.');
        }

        // Generate unique file path
        const timestamp = Date.now();
        const fileExt = fileName.split('.').pop();
        const storagePath = `dr-bio/${sessionId}/${timestamp}-${Math.random().toString(36).substring(7)}.${fileExt}`;

        // Upload to Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase
            .storage
            .from('biosync-uploads')
            .upload(storagePath, file.data, {
                contentType: fileType,
                cacheControl: '3600'
            });

        if (uploadError) {
            console.error('Upload error:', uploadError);
            throw new Error(`Failed to upload file: ${uploadError.message}`);
        }

        // Get public URL
        const { data: { publicUrl } } = supabase
            .storage
            .from('biosync-uploads')
            .getPublicUrl(storagePath);

        // Store file metadata in database
        const fileRecord = {
            id: `file_${timestamp}_${Math.random().toString(36).substring(7)}`,
            session_id: sessionId,
            file_name: fileName,
            file_type: fileType,
            file_size: file.data.length,
            storage_path: storagePath,
            public_url: publicUrl,
            upload_type: uploadType,
            created_at: new Date().toISOString()
        };

        const { data: dbData, error: dbError } = await supabase
            .from('dr_bio_uploads')
            .insert([fileRecord])
            .select()
            .single();

        if (dbError) {
            console.error('Database error:', dbError);
            // Don't fail the upload if database insert fails
            // File is still uploaded successfully
        }

        // Return success response
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({
                id: fileRecord.id,
                name: fileName,
                type: fileType,
                size: file.data.length,
                path: storagePath,
                url: publicUrl,
                sessionId: sessionId
            })
        };

    } catch (error) {
        console.error('Dr. Bio upload error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ 
                error: 'Upload failed',
                details: error.message 
            })
        };
    }
};
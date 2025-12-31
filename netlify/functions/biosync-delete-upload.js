const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Enable CORS
const headers = {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
};

exports.handler = async (event, context) => {
    // Handle CORS preflight
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers
        };
    }

    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // For now, skip authentication check since this is an internal staff tool
        // TODO: Implement proper authentication when staff_users table is set up
        const deletedBy = 'Staff User';

        // Parse request body
        const { fileId, reportId, fileName } = JSON.parse(event.body);

        if (!fileId) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'File ID is required' })
            };
        }

        console.log('Deleting file:', { fileId, reportId, fileName, deletedBy });

        // Get file details from database
        const { data: fileRecord, error: fetchError } = await supabase
            .from('biosync_uploaded_files')
            .select('*')
            .eq('id', fileId)
            .single();

        if (fetchError || !fileRecord) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'File not found' })
            };
        }

        // Delete from Supabase storage
        if (fileRecord.file_path) {
            const { error: storageError } = await supabase.storage
                .from('biosync-files')
                .remove([fileRecord.file_path]);

            if (storageError) {
                console.error('Storage deletion error:', storageError);
                // Continue with database deletion even if storage fails
            }
        }

        // Delete from database
        const { error: deleteError } = await supabase
            .from('biosync_uploaded_files')
            .delete()
            .eq('id', fileId);

        if (deleteError) {
            console.error('Database deletion error:', deleteError);
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ error: 'Failed to delete file record' })
            };
        }

        // Log the deletion
        console.log('File deleted successfully:', {
            fileId,
            fileName: fileRecord.file_name,
            deletedBy,
            timestamp: new Date().toISOString()
        });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                message: 'File deleted successfully',
                deletedFile: {
                    id: fileId,
                    name: fileRecord.file_name
                }
            })
        };

    } catch (error) {
        console.error('Delete upload error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Failed to delete file',
                details: error.message
            })
        };
    }
};
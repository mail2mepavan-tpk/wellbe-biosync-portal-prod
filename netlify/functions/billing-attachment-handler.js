const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

exports.handler = async (event, context) => {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { action, ...data } = JSON.parse(event.body);

        switch (action) {
            case 'upload':
                return await handleUpload(data);
            
            case 'list':
                return await listAttachments(data);
                
            case 'delete':
                return await deleteAttachment(data);
                
            case 'download':
                return await getDownloadUrl(data);
                
            default:
                return {
                    statusCode: 400,
                    body: JSON.stringify({ error: 'Invalid action' })
                };
        }
    } catch (error) {
        console.error('Handler error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};

// Handle file upload
async function handleUpload(data) {
    const { inquiryId, fileName, fileContent, fileType, fileSize, uploadedBy } = data;
    
    try {
        // Generate unique file name
        const timestamp = Date.now();
        const uniqueFileName = `${inquiryId}/${timestamp}-${fileName}`;
        
        // Convert base64 to buffer if needed
        const fileBuffer = fileContent.includes('base64,') 
            ? Buffer.from(fileContent.split('base64,')[1], 'base64')
            : Buffer.from(fileContent, 'base64');
        
        // Upload to Supabase storage
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('billing-attachments')
            .upload(uniqueFileName, fileBuffer, {
                contentType: fileType,
                cacheControl: '3600'
            });
            
        if (uploadError) {
            console.error('Upload error:', uploadError);
            throw uploadError;
        }
        
        // Get public URL
        const { data: { publicUrl } } = supabase.storage
            .from('billing-attachments')
            .getPublicUrl(uniqueFileName);
        
        // Save attachment record to database
        const { data: attachmentData, error: dbError } = await supabase
            .from('billing_inquiry_attachments')
            .insert({
                inquiry_id: inquiryId,
                file_name: fileName,
                file_size: fileSize,
                file_type: fileType,
                file_url: publicUrl,
                uploaded_by: uploadedBy
            })
            .select()
            .single();
            
        if (dbError) {
            console.error('Database error:', dbError);
            // Try to delete the uploaded file
            await supabase.storage
                .from('billing-attachments')
                .remove([uniqueFileName]);
            throw dbError;
        }
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                success: true,
                attachment: attachmentData
            })
        };
        
    } catch (error) {
        console.error('Upload handler error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: 'Failed to upload file',
                details: error.message 
            })
        };
    }
}

// List attachments for an inquiry
async function listAttachments(data) {
    const { inquiryId } = data;
    
    try {
        const { data: attachments, error } = await supabase
            .from('billing_inquiry_attachments')
            .select('*')
            .eq('inquiry_id', inquiryId)
            .order('uploaded_at', { ascending: false });
            
        if (error) throw error;
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                success: true,
                attachments: attachments || []
            })
        };
        
    } catch (error) {
        console.error('List attachments error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: 'Failed to list attachments',
                details: error.message 
            })
        };
    }
}

// Delete attachment
async function deleteAttachment(data) {
    const { attachmentId } = data;
    
    try {
        // First get the attachment to get the file path
        const { data: attachment, error: fetchError } = await supabase
            .from('billing_inquiry_attachments')
            .select('*')
            .eq('id', attachmentId)
            .single();
            
        if (fetchError) throw fetchError;
        
        // Extract file path from URL
        const urlParts = attachment.file_url.split('/');
        const filePath = `${attachment.inquiry_id}/${urlParts[urlParts.length - 1]}`;
        
        // Delete from storage
        const { error: storageError } = await supabase.storage
            .from('billing-attachments')
            .remove([filePath]);
            
        if (storageError) {
            console.error('Storage deletion error:', storageError);
            // Continue anyway to remove database record
        }
        
        // Delete from database
        const { error: dbError } = await supabase
            .from('billing_inquiry_attachments')
            .delete()
            .eq('id', attachmentId);
            
        if (dbError) throw dbError;
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                success: true,
                message: 'Attachment deleted successfully'
            })
        };
        
    } catch (error) {
        console.error('Delete attachment error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: 'Failed to delete attachment',
                details: error.message 
            })
        };
    }
}

// Get download URL
async function getDownloadUrl(data) {
    const { attachmentId } = data;
    
    try {
        // Get attachment record
        const { data: attachment, error } = await supabase
            .from('billing_inquiry_attachments')
            .select('*')
            .eq('id', attachmentId)
            .single();
            
        if (error) throw error;
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                success: true,
                url: attachment.file_url,
                fileName: attachment.file_name
            })
        };
        
    } catch (error) {
        console.error('Get download URL error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: 'Failed to get download URL',
                details: error.message 
            })
        };
    }
}
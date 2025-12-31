// Direct Supabase implementation for billing attachments
// This bypasses the serverless function and uses Supabase directly from the frontend

// Upload file directly to Supabase
async function uploadBillingFileDirect(inquiryId, file, uploadedBy) {
    try {
        // Generate unique file name
        const timestamp = Date.now();
        const uniqueFileName = `${inquiryId}/${timestamp}-${file.name}`;
        
        // Upload to Supabase storage
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('billing-attachments')
            .upload(uniqueFileName, file, {
                cacheControl: '3600',
                upsert: true
            });
            
        if (uploadError) {
            console.error('Upload error:', uploadError);
            
            // If bucket doesn't exist, provide helpful error
            if (uploadError.message.includes('bucket') || uploadError.statusCode === 404) {
                throw new Error('Storage bucket not found. Please create "billing-attachments" bucket in Supabase.');
            }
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
                file_name: file.name,
                file_size: file.size,
                file_type: file.type,
                file_url: publicUrl,
                uploaded_by: uploadedBy
            })
            .select()
            .single();
            
        if (dbError) {
            console.error('Database error:', dbError);
            
            // If table doesn't exist, provide helpful error
            if (dbError.code === '42P01') {
                // Try to delete the uploaded file
                await supabase.storage
                    .from('billing-attachments')
                    .remove([uniqueFileName]);
                    
                throw new Error('Database table not found. Please run the SQL migration from /apply-billing-attachments-setup.html');
            }
            
            // Try to delete the uploaded file
            await supabase.storage
                .from('billing-attachments')
                .remove([uniqueFileName]);
                
            throw dbError;
        }
        
        return attachmentData;
        
    } catch (error) {
        console.error('Upload error:', error);
        throw error;
    }
}

// List attachments for an inquiry
async function listBillingAttachmentsDirect(inquiryId) {
    try {
        const { data: attachments, error } = await supabase
            .from('billing_inquiry_attachments')
            .select('*')
            .eq('inquiry_id', inquiryId)
            .order('uploaded_at', { ascending: false });
            
        if (error) {
            console.error('List attachments error:', error);
            
            // If table doesn't exist, return empty array instead of error
            if (error.code === '42P01') {
                return [];
            }
            
            throw error;
        }
        
        return attachments || [];
        
    } catch (error) {
        console.error('List attachments error:', error);
        return [];
    }
}

// Delete attachment
async function deleteBillingAttachmentDirect(attachmentId) {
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
        
        return true;
        
    } catch (error) {
        console.error('Delete attachment error:', error);
        throw error;
    }
}

// Make functions globally available
window.uploadBillingFileDirect = uploadBillingFileDirect;
window.listBillingAttachmentsDirect = listBillingAttachmentsDirect;
window.deleteBillingAttachmentDirect = deleteBillingAttachmentDirect;
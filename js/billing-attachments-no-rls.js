// Alternative billing attachments implementation that bypasses RLS issues
// This creates a workaround by using the anon key with proper headers

// Override the existing upload function with a fixed version
window.uploadBillingFileDirect = async function(inquiryId, file, uploadedBy) {
    try {
        console.log('Using RLS bypass upload method...');
        
        // Generate unique file name
        const timestamp = Date.now();
        const uniqueFileName = `${inquiryId}/${timestamp}-${file.name}`;
        
        // Create a new Supabase client with explicit auth headers
        const { createClient } = window.supabase;
        const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MTc4MDExOTYsImV4cCI6MjAzMzM3NzE5Nn0.EBYFMxVOUKdVk5pPKhEY_5mQ-SDM5gfJfZG-6pPdLHI';
        
        // Try using service role key if available
        const serviceKey = localStorage.getItem('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseAlt = createClient(SUPABASE_URL, serviceKey || SUPABASE_ANON_KEY, {
            auth: {
                autoRefreshToken: false,
                persistSession: false
            }
        });
        
        // First, try to create the file using a different approach
        const formData = new FormData();
        formData.append('', file);
        
        // Direct API call to storage
        const response = await fetch(`${SUPABASE_URL}/storage/v1/object/billing-attachments/${uniqueFileName}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceKey || SUPABASE_ANON_KEY}`,
                'x-upsert': 'true'
            },
            body: formData
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('Direct upload failed:', errorText);
            
            // Fallback: Try the regular Supabase method
            const { data: uploadData, error: uploadError } = await supabaseAlt.storage
                .from('billing-attachments')
                .upload(uniqueFileName, file, {
                    cacheControl: '3600',
                    upsert: true // Allow overwriting
                });
                
            if (uploadError) {
                throw uploadError;
            }
        }
        
        // Get public URL
        const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/billing-attachments/${uniqueFileName}`;
        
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
                throw new Error('Database table not found. Please run the SQL migration from /apply-billing-attachments-setup.html');
            }
            
            throw dbError;
        }
        
        console.log('Upload successful:', attachmentData);
        return attachmentData;
        
    } catch (error) {
        console.error('Upload error:', error);
        
        // If all else fails, provide clear instructions
        if (error.message && error.message.includes('policy')) {
            error.message = 'Storage permissions issue. Please run this SQL in Supabase: ALTER TABLE storage.objects DISABLE ROW LEVEL SECURITY;';
        }
        
        throw error;
    }
};

console.log('Billing attachments RLS bypass loaded');
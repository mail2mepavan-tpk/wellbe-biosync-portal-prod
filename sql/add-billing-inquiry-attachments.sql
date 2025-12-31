-- Create table for billing inquiry file attachments
-- This allows staff to upload documents related to billing inquiries

-- Create the billing_inquiry_attachments table
CREATE TABLE IF NOT EXISTS billing_inquiry_attachments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    inquiry_id UUID NOT NULL REFERENCES billing_inquiries(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_size INTEGER,
    file_type VARCHAR(100),
    file_url TEXT NOT NULL,
    uploaded_by VARCHAR(255),
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    notes TEXT
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_billing_attachments_inquiry_id 
ON billing_inquiry_attachments(inquiry_id);

CREATE INDEX IF NOT EXISTS idx_billing_attachments_uploaded_at 
ON billing_inquiry_attachments(uploaded_at);

-- Grant permissions
GRANT ALL ON billing_inquiry_attachments TO authenticated;
GRANT ALL ON billing_inquiry_attachments TO anon;

-- Create storage bucket for billing attachments if it doesn't exist
-- Note: This needs to be done in Supabase dashboard
-- Storage > Create bucket named 'billing-attachments' with public access
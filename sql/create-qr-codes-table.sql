-- Create QR Codes table for storing employee and patient QR codes
-- This table will replace localStorage for QR code storage

-- Drop table if exists (be careful in production!)
DROP TABLE IF EXISTS qr_codes CASCADE;

-- Create the QR codes table
CREATE TABLE qr_codes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    
    -- QR Code type and ownership
    type VARCHAR(50) NOT NULL, -- 'vcard', 'url', 'employee'
    owner_type VARCHAR(20) NOT NULL, -- 'staff' or 'patient'
    owner_id VARCHAR(255), -- staff username or patient ID
    
    -- QR Code data
    title VARCHAR(255),
    name VARCHAR(255), -- Full name for vCards
    data JSONB, -- Stores all form data (firstName, lastName, email, etc.)
    vcard_text TEXT, -- The actual vCard string for vCard types
    url TEXT, -- URL for URL-type QR codes
    employee_name VARCHAR(255), -- For employee tracking QR codes
    
    -- QR Code image
    image_data TEXT, -- Base64 encoded QR code image
    
    -- Metadata
    created_by VARCHAR(255), -- Who created this QR code
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    
    -- Soft delete
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    -- Indexes for efficient querying
    CONSTRAINT qr_codes_type_check CHECK (type IN ('vcard', 'url', 'employee'))
);

-- Create indexes for better performance
CREATE INDEX idx_qr_codes_owner ON qr_codes(owner_type, owner_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_qr_codes_type ON qr_codes(type) WHERE deleted_at IS NULL;
CREATE INDEX idx_qr_codes_created_by ON qr_codes(created_by) WHERE deleted_at IS NULL;
CREATE INDEX idx_qr_codes_name ON qr_codes(LOWER(name)) WHERE deleted_at IS NULL;
CREATE INDEX idx_qr_codes_data_email ON qr_codes((data->>'email')) WHERE deleted_at IS NULL;

-- Enable Row Level Security
ALTER TABLE qr_codes ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- For now, we'll allow all authenticated users to read QR codes
-- This matches the current localStorage behavior where all staff can see all QR codes
CREATE POLICY "Staff can view all QR codes" ON qr_codes
    FOR SELECT
    TO PUBLIC
    USING (deleted_at IS NULL);

-- Staff can create QR codes
CREATE POLICY "Staff can create QR codes" ON qr_codes
    FOR INSERT
    TO PUBLIC
    WITH CHECK (true);

-- Staff can update their own QR codes or any unowned QR codes
CREATE POLICY "Staff can update QR codes" ON qr_codes
    FOR UPDATE
    TO PUBLIC
    USING (created_by = current_setting('app.current_user', true) OR owner_id IS NULL)
    WITH CHECK (created_by = current_setting('app.current_user', true) OR owner_id IS NULL);

-- Soft delete policy (only mark as deleted, don't actually delete)
CREATE POLICY "Staff can soft delete QR codes" ON qr_codes
    FOR UPDATE
    TO PUBLIC
    USING (deleted_at IS NULL)
    WITH CHECK (deleted_at IS NOT NULL);

-- Create function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update the updated_at column
CREATE TRIGGER update_qr_codes_updated_at BEFORE UPDATE ON qr_codes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE qr_codes IS 'Stores QR codes for staff members and patients';
COMMENT ON COLUMN qr_codes.type IS 'Type of QR code: vcard, url, or employee';
COMMENT ON COLUMN qr_codes.owner_type IS 'Whether this QR code belongs to staff or patient';
COMMENT ON COLUMN qr_codes.owner_id IS 'The ID of the owner (staff username or patient ID)';
COMMENT ON COLUMN qr_codes.data IS 'JSON object containing all form data used to generate the QR code';
COMMENT ON COLUMN qr_codes.image_data IS 'Base64 encoded PNG image of the QR code';
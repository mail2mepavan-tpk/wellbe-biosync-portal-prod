-- Create table for storing specials page configuration
CREATE TABLE IF NOT EXISTS specials_config (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    page_title TEXT NOT NULL DEFAULT 'Specials For Someone Special',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_by TEXT
);

-- Insert default record if none exists
INSERT INTO specials_config (page_title)
SELECT 'Specials For Someone Special'
WHERE NOT EXISTS (SELECT 1 FROM specials_config);

-- Create function to update timestamp
CREATE OR REPLACE FUNCTION update_specials_config_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update timestamp
CREATE TRIGGER update_specials_config_timestamp
BEFORE UPDATE ON specials_config
FOR EACH ROW
EXECUTE FUNCTION update_specials_config_timestamp();

-- Grant permissions
GRANT ALL ON specials_config TO authenticated;
GRANT ALL ON specials_config TO anon;
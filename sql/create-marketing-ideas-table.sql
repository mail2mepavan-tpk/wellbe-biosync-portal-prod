-- Create marketing_ideas table if it doesn't exist
CREATE TABLE IF NOT EXISTS marketing_ideas (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    priority VARCHAR(20) DEFAULT 'low',
    status VARCHAR(50) DEFAULT 'new',
    expected_impact TEXT,
    resources_needed TEXT,
    submitted_by VARCHAR(100) NOT NULL,
    assigned_to VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(100)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_marketing_ideas_status ON marketing_ideas(status);
CREATE INDEX IF NOT EXISTS idx_marketing_ideas_category ON marketing_ideas(category);
CREATE INDEX IF NOT EXISTS idx_marketing_ideas_created_at ON marketing_ideas(created_at);

-- Enable Row Level Security
ALTER TABLE marketing_ideas ENABLE ROW LEVEL SECURITY;

-- Create policy for all authenticated users to read
CREATE POLICY "Allow all to read marketing ideas" ON marketing_ideas
    FOR SELECT
    TO public
    USING (true);

-- Create policy for all authenticated users to insert
CREATE POLICY "Allow all to insert marketing ideas" ON marketing_ideas
    FOR INSERT
    TO public
    WITH CHECK (true);

-- Create policy for all authenticated users to update
CREATE POLICY "Allow all to update marketing ideas" ON marketing_ideas
    FOR UPDATE
    TO public
    USING (true)
    WITH CHECK (true);

-- Create policy for all authenticated users to delete
CREATE POLICY "Allow all to delete marketing ideas" ON marketing_ideas
    FOR DELETE
    TO public
    USING (true);

-- Add comment to table
COMMENT ON TABLE marketing_ideas IS 'Marketing ideas and innovation tracking';

-- Sample data (optional - remove in production)
/*
INSERT INTO marketing_ideas (title, description, category, priority, status, submitted_by, created_by) VALUES
('Social Media Contest', 'Run a monthly photo contest on Instagram', 'social_media', 'medium', 'new', 'Marketing Team', 'Marketing Team'),
('Loyalty Program Enhancement', 'Add points for referrals and reviews', 'customer_engagement', 'high', 'review', 'Gabby', 'Gabby');
*/
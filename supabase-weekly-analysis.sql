-- Create weekly_analysis table for patient retention analytics
CREATE TABLE IF NOT EXISTS weekly_analysis (
    id SERIAL PRIMARY KEY,
    week_key VARCHAR(10) NOT NULL, -- Format: YYYY-MM-DD (Monday of the week)
    success_items TEXT[] DEFAULT '{}',
    improvement_items TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Create index for faster lookups
CREATE INDEX idx_weekly_analysis_week_key ON weekly_analysis(week_key);

-- Enable Row Level Security
ALTER TABLE weekly_analysis ENABLE ROW LEVEL SECURITY;

-- Create policy to allow anonymous reads
CREATE POLICY "Allow anonymous reads" ON weekly_analysis
    FOR SELECT 
    USING (true);

-- Create policy to allow anonymous inserts
CREATE POLICY "Allow anonymous inserts" ON weekly_analysis
    FOR INSERT 
    WITH CHECK (true);

-- Create policy to allow anonymous updates
CREATE POLICY "Allow anonymous updates" ON weekly_analysis
    FOR UPDATE 
    USING (true);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_weekly_analysis_updated_at BEFORE UPDATE
    ON weekly_analysis
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
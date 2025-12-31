-- Create view for current specials
CREATE OR REPLACE VIEW vw_current_specials AS
SELECT 
    title, 
    description, 
    start_date, 
    end_date, 
    location as locations
FROM marketing_campaigns
WHERE event_type = 'special'  -- Note: using event_type instead of category
  AND start_date <= CURRENT_DATE
  AND end_date >= CURRENT_DATE
ORDER BY start_date, title;

-- Create marketing leads table
CREATE TABLE IF NOT EXISTS marketing_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'specials_popup',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add index on email for faster lookups
CREATE INDEX IF NOT EXISTS idx_marketing_leads_email ON marketing_leads(email);

-- Add RLS policies for security
ALTER TABLE marketing_leads ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read leads
CREATE POLICY "Allow authenticated read leads" ON marketing_leads
  FOR SELECT
  TO authenticated
  USING (true);

-- Allow service role to insert leads
CREATE POLICY "Allow service role insert leads" ON marketing_leads
  FOR INSERT
  TO service_role
  WITH CHECK (true);
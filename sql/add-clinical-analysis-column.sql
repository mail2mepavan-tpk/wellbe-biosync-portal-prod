-- Add clinical_analysis column to biosync_reports table
-- This column is used by the AI comprehensive analysis feature

ALTER TABLE biosync_reports 
ADD COLUMN IF NOT EXISTS clinical_analysis TEXT;

ALTER TABLE biosync_reports 
ADD COLUMN IF NOT EXISTS clinical_analysis_generated_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE biosync_reports 
ADD COLUMN IF NOT EXISTS clinical_analysis_by TEXT;

-- Copy existing report_html to clinical_analysis for backwards compatibility
UPDATE biosync_reports
SET clinical_analysis = report_html
WHERE clinical_analysis IS NULL
  AND report_html IS NOT NULL
  AND length(report_html) > 0;

-- Verify the columns were added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'biosync_reports'
  AND column_name IN ('clinical_analysis', 'clinical_analysis_generated_at', 'clinical_analysis_by')
ORDER BY column_name;
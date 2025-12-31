-- ==========================================
-- ADD AI INSERTION POINT TO EXISTING REPORTS
-- ==========================================
-- This adds the AI_INSERTION_POINT marker to existing reports
-- so AI-generated sections have a clear place to be inserted
-- Date: 2025-08-07

-- Update reports that have a confidential notice
UPDATE public.biosync_reports 
SET report_html = REPLACE(
    report_html,
    '<div class="confidential-notice">',
    E'<!-- AI_INSERTION_POINT -->\n        <!-- AI-generated sections will be inserted here -->\n        \n        <div class="confidential-notice">'
)
WHERE report_html LIKE '%<div class="confidential-notice">%'
AND report_html NOT LIKE '%<!-- AI_INSERTION_POINT -->%';

-- For reports without confidential notice, add before closing body tag
UPDATE public.biosync_reports 
SET report_html = REPLACE(
    report_html,
    '</body>',
    E'        <!-- AI_INSERTION_POINT -->\n        <!-- AI-generated sections will be inserted here -->\n    </div>\n</body>'
)
WHERE report_html NOT LIKE '%<div class="confidential-notice">%'
AND report_html NOT LIKE '%<!-- AI_INSERTION_POINT -->%'
AND report_html LIKE '%</body>%';

-- Verify the updates
SELECT 
    id,
    patient_name,
    CASE 
        WHEN report_html LIKE '%<!-- AI_INSERTION_POINT -->%' THEN 'Has insertion point'
        ELSE 'Missing insertion point'
    END as status
FROM biosync_reports
ORDER BY created_at DESC;
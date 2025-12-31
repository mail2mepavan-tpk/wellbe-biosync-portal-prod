-- ==========================================
-- FIX AI CONTENT DISPLAY ISSUE
-- ==========================================
-- The issue: AI content is being added but not displaying
-- The cause: The report viewer strips or doesn't render certain HTML
-- The solution: Ensure AI content uses compatible HTML structure
-- Date: 2025-08-07

-- First, let's check what's in Ben Meldrum's report
SELECT 
    id,
    patient_name,
    LENGTH(report_html) as html_length,
    CASE 
        WHEN report_html LIKE '%<!-- AI_INSERTION_POINT -->%' THEN 'Has insertion point'
        ELSE 'Missing insertion point'
    END as insertion_point_status,
    CASE 
        WHEN report_html LIKE '%ai-clinical-section%' THEN 'Has AI sections'
        ELSE 'No AI sections'
    END as ai_section_status,
    practitioner_notes
FROM biosync_reports
WHERE patient_name ILIKE '%Ben Meldrum%'
ORDER BY created_at DESC
LIMIT 1;

-- Add AI insertion points to ALL reports that don't have them
UPDATE public.biosync_reports 
SET report_html = REPLACE(
    report_html,
    '<div class="confidential-notice">',
    E'\n        <!-- AI_INSERTION_POINT -->\n        <!-- AI-generated sections will be inserted here -->\n        \n        <div class="confidential-notice">'
)
WHERE report_html LIKE '%<div class="confidential-notice">%'
AND report_html NOT LIKE '%<!-- AI_INSERTION_POINT -->%';

-- For reports that already have content but it's not showing,
-- we need to ensure the HTML structure is correct
-- Let's check a sample of the HTML
SELECT 
    id,
    patient_name,
    SUBSTRING(report_html FROM POSITION('<!-- AI_INSERTION_POINT -->' IN report_html) - 100 FOR 500) as around_insertion_point
FROM biosync_reports
WHERE report_html LIKE '%<!-- AI_INSERTION_POINT -->%'
AND patient_name ILIKE '%Ben Meldrum%'
LIMIT 1;
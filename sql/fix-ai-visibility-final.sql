-- ==========================================
-- FINAL FIX FOR AI CONTENT VISIBILITY
-- ==========================================
-- Date: 2025-08-07
-- Issue: AI content is being added but not displaying
-- Solution: Ensure proper HTML structure and insertion points

-- Step 1: Check current state of Ben Meldrum's report
WITH ben_report AS (
    SELECT 
        id,
        patient_name,
        report_html,
        practitioner_notes,
        LENGTH(report_html) as html_length,
        POSITION('<!-- AI_INSERTION_POINT -->' IN report_html) as insertion_point_pos,
        POSITION('ai-clinical-section' IN report_html) as ai_section_pos
    FROM biosync_reports
    WHERE patient_name ILIKE '%Ben Meldrum%'
    ORDER BY created_at DESC
    LIMIT 1
)
SELECT 
    id,
    patient_name,
    html_length,
    CASE 
        WHEN insertion_point_pos > 0 THEN 'Has insertion point at position ' || insertion_point_pos
        ELSE 'Missing insertion point'
    END as insertion_status,
    CASE 
        WHEN ai_section_pos > 0 THEN 'Has AI section at position ' || ai_section_pos
        ELSE 'No AI section found'
    END as ai_content_status
FROM ben_report;

-- Step 2: Add AI insertion points to ALL reports that don't have them
UPDATE public.biosync_reports 
SET report_html = 
    CASE 
        -- If report has confidential notice, insert before it
        WHEN report_html LIKE '%<div class="confidential-notice">%' THEN
            REPLACE(
                report_html,
                '<div class="confidential-notice">',
                E'\n        <!-- AI_INSERTION_POINT -->\n        <!-- AI-generated sections will be inserted here -->\n        \n        <div class="confidential-notice">'
            )
        -- If report has closing report-container div, insert before it
        WHEN report_html LIKE '%</div>%</body>%' THEN
            regexp_replace(
                report_html,
                '(.*)(</div>\s*</body>.*)',
                E'\\1\n        <!-- AI_INSERTION_POINT -->\n        <!-- AI-generated sections will be inserted here -->\n        \\2'
            )
        -- Otherwise, insert before closing body tag
        ELSE
            REPLACE(
                report_html,
                '</body>',
                E'\n        <!-- AI_INSERTION_POINT -->\n        <!-- AI-generated sections will be inserted here -->\n    </body>'
            )
    END
WHERE report_html NOT LIKE '%<!-- AI_INSERTION_POINT -->%';

-- Step 3: Check how many reports were updated
SELECT 
    COUNT(*) as total_reports,
    COUNT(CASE WHEN report_html LIKE '%<!-- AI_INSERTION_POINT -->%' THEN 1 END) as reports_with_insertion_point,
    COUNT(CASE WHEN report_html LIKE '%ai-clinical-section%' THEN 1 END) as reports_with_ai_content
FROM biosync_reports;

-- Step 4: For debugging - show a sample of the HTML around the insertion point
SELECT 
    id,
    patient_name,
    SUBSTRING(
        report_html 
        FROM GREATEST(1, POSITION('<!-- AI_INSERTION_POINT -->' IN report_html) - 200)
        FOR 600
    ) as html_context
FROM biosync_reports
WHERE report_html LIKE '%<!-- AI_INSERTION_POINT -->%'
AND patient_name ILIKE '%Ben Meldrum%'
LIMIT 1;
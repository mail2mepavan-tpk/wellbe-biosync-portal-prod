-- Fix AI Content Display in BioSync Reports
-- This script updates report_html to include AI content where it's missing

-- First, let's check how many reports have AI content but not in HTML
SELECT 
    COUNT(*) as reports_with_ai_not_in_html,
    COUNT(CASE WHEN report_html LIKE '%<!-- AI_INSERTION_POINT -->%' THEN 1 END) as with_insertion_point,
    COUNT(CASE WHEN report_html LIKE '%ai-clinical-section%' THEN 1 END) as already_has_ai_section
FROM biosync_reports
WHERE clinical_analysis IS NOT NULL 
    AND LENGTH(clinical_analysis) > 100
    AND (report_html NOT LIKE '%ai-clinical-section%' 
         AND report_html NOT LIKE '%PATIENT SUMMARY%'
         AND report_html NOT LIKE '%CLINICAL OVERVIEW%');

-- Update reports that have the AI_INSERTION_POINT marker
UPDATE biosync_reports
SET report_html = REPLACE(
    report_html,
    '<!-- AI_INSERTION_POINT -->',
    CONCAT(
        '<div class="ai-clinical-section" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 12px; margin: 40px 0;">',
        '<h3 style="font-size: 24px; margin: 0 0 20px 0; display: flex; align-items: center; gap: 10px;">',
        '<i class="fas fa-brain"></i> AI Clinical Analysis',
        '</h3>',
        '<div style="background: rgba(255, 255, 255, 0.95); color: #2d3748; padding: 30px; border-radius: 8px;">',
        clinical_analysis,
        '</div>',
        '</div>'
    )
)
WHERE clinical_analysis IS NOT NULL 
    AND LENGTH(clinical_analysis) > 100
    AND report_html LIKE '%<!-- AI_INSERTION_POINT -->%'
    AND report_html NOT LIKE '%ai-clinical-section%';

-- For reports without insertion point, insert before confidential notice
UPDATE biosync_reports
SET report_html = REPLACE(
    report_html,
    '<div class="confidential-notice">',
    CONCAT(
        '<div class="ai-clinical-section" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 12px; margin: 40px 0;">',
        '<h3 style="font-size: 24px; margin: 0 0 20px 0; display: flex; align-items: center; gap: 10px;">',
        'AI Clinical Analysis',
        '</h3>',
        '<div style="background: rgba(255, 255, 255, 0.95); color: #2d3748; padding: 30px; border-radius: 8px;">',
        clinical_analysis,
        '</div>',
        '</div>',
        '<div class="confidential-notice">'
    )
)
WHERE clinical_analysis IS NOT NULL 
    AND LENGTH(clinical_analysis) > 100
    AND report_html NOT LIKE '%<!-- AI_INSERTION_POINT -->%'
    AND report_html NOT LIKE '%ai-clinical-section%'
    AND report_html LIKE '%<div class="confidential-notice">%';

-- For reports that don't have confidential notice, insert before closing body tag
UPDATE biosync_reports
SET report_html = REPLACE(
    report_html,
    '</body>',
    CONCAT(
        '<div class="ai-clinical-section" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 12px; margin: 40px 0;">',
        '<h3 style="font-size: 24px; margin: 0 0 20px 0; display: flex; align-items: center; gap: 10px;">',
        'AI Clinical Analysis',
        '</h3>',
        '<div style="background: rgba(255, 255, 255, 0.95); color: #2d3748; padding: 30px; border-radius: 8px;">',
        clinical_analysis,
        '</div>',
        '</div>',
        '</body>'
    )
)
WHERE clinical_analysis IS NOT NULL 
    AND LENGTH(clinical_analysis) > 100
    AND report_html NOT LIKE '%ai-clinical-section%'
    AND report_html NOT LIKE '%<div class="confidential-notice">%'
    AND report_html LIKE '%</body>%';

-- Verify the updates
SELECT 
    COUNT(*) as total_reports_with_ai,
    COUNT(CASE WHEN report_html LIKE '%ai-clinical-section%' THEN 1 END) as reports_with_ai_in_html,
    COUNT(CASE WHEN report_html NOT LIKE '%ai-clinical-section%' THEN 1 END) as reports_still_missing_ai
FROM biosync_reports
WHERE clinical_analysis IS NOT NULL 
    AND LENGTH(clinical_analysis) > 100;
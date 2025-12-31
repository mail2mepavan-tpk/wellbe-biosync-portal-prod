-- Fix BioSync reports that have HTML but show "no content"
-- This syncs report_html to clinical_analysis for legacy UI compatibility

-- One-time backfill: Copy report_html to clinical_analysis where missing
UPDATE biosync_reports
SET clinical_analysis = report_html
WHERE clinical_analysis IS NULL
  AND report_html IS NOT NULL
  AND length(report_html) > 0;

-- Check how many reports were fixed
SELECT COUNT(*) as fixed_reports
FROM biosync_reports
WHERE clinical_analysis = report_html
  AND report_html IS NOT NULL;

-- Verify the fix - should return 0 rows
SELECT id, patient_name, report_status, 
       (report_html IS NOT NULL AND length(report_html) > 0) as has_html,
       (clinical_analysis IS NOT NULL AND length(clinical_analysis) > 0) as has_clinical_analysis,
       length(report_html) as html_length
FROM biosync_reports
WHERE report_html IS NOT NULL 
  AND length(report_html) > 0
  AND (clinical_analysis IS NULL OR length(clinical_analysis) = 0)
ORDER BY created_at DESC;
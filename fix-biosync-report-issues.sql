-- Fix script for BioSync report issues
-- Run these queries in Supabase SQL Editor after reviewing the investigation results

-- 1. Update reports that have HTML content but wrong status
UPDATE biosync_reports
SET 
    report_status = 'generated',
    report_generated_at = COALESCE(report_generated_at, NOW()),
    updated_at = NOW()
WHERE report_html IS NOT NULL 
  AND LENGTH(report_html) > 100
  AND report_status != 'generated';

-- 2. Fix reports with status 'generated' but no HTML (mark as failed)
UPDATE biosync_reports
SET 
    report_status = 'failed',
    updated_at = NOW(),
    notes = COALESCE(notes || ' | ', '') || 'No HTML content found despite generated status'
WHERE report_status = 'generated'
  AND (report_html IS NULL OR LENGTH(report_html) < 100);

-- 3. Create a function to regenerate missing reports
CREATE OR REPLACE FUNCTION regenerate_biosync_report(report_id UUID)
RETURNS JSONB AS $$
DECLARE
    report_record RECORD;
    result JSONB;
BEGIN
    -- Get the report record
    SELECT * INTO report_record 
    FROM biosync_reports 
    WHERE id = report_id;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object('error', 'Report not found');
    END IF;
    
    -- Mark report as pending for regeneration
    UPDATE biosync_reports
    SET 
        report_status = 'pending',
        notes = COALESCE(notes || ' | ', '') || 'Marked for regeneration at ' || NOW()::text,
        updated_at = NOW()
    WHERE id = report_id;
    
    -- Return the report data that needs to be sent to the AI generator
    RETURN jsonb_build_object(
        'success', true,
        'report_id', report_id,
        'form_data', report_record.form_data,
        'patient_name', report_record.patient_name,
        'message', 'Report marked for regeneration. Call the generate-biosync-report function with this data.'
    );
END;
$$ LANGUAGE plpgsql;

-- 4. Add a helper view to easily identify problematic reports
CREATE OR REPLACE VIEW biosync_reports_issues AS
SELECT 
    id,
    patient_name,
    patient_email,
    created_at,
    report_status,
    CASE 
        WHEN report_status = 'generated' AND report_html IS NULL THEN 'Missing HTML'
        WHEN report_status = 'generated' AND LENGTH(report_html) < 100 THEN 'HTML too short'
        WHEN report_status = 'pending' AND created_at < NOW() - INTERVAL '24 hours' THEN 'Stuck in pending'
        WHEN report_status = 'failed' THEN 'Failed generation'
        ELSE 'OK'
    END as issue_type,
    LENGTH(report_html) as html_length,
    report_generated_at,
    viewed_at
FROM biosync_reports
WHERE 
    (report_status = 'generated' AND (report_html IS NULL OR LENGTH(report_html) < 100))
    OR (report_status = 'pending' AND created_at < NOW() - INTERVAL '24 hours')
    OR report_status = 'failed'
ORDER BY created_at DESC;

-- 5. Function to check and fix blood work upload visibility
CREATE OR REPLACE FUNCTION check_blood_work_uploads()
RETURNS TABLE (
    id UUID,
    patient_name TEXT,
    has_blood_work BOOLEAN,
    blood_work_type TEXT,
    blood_work_data TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        br.id,
        br.patient_name,
        COALESCE(
            (br.form_data->>'blood_work' = 'yes'),
            (br.form_data->>'hasBloodWork')::boolean,
            (br.form_data->>'blood_work_files' IS NOT NULL),
            (br.form_data->>'blood_work_link' IS NOT NULL)
        ) as has_blood_work,
        CASE 
            WHEN br.form_data->>'blood_work_files' IS NOT NULL THEN 'files'
            WHEN br.form_data->>'blood_work_link' IS NOT NULL THEN 'link'
            WHEN br.form_data->>'blood_work' = 'yes' THEN 'indicated'
            ELSE 'none'
        END as blood_work_type,
        COALESCE(
            br.form_data->>'blood_work_files',
            br.form_data->>'blood_work_link',
            br.form_data->>'blood_work'
        ) as blood_work_data
    FROM biosync_reports br
    WHERE 
        br.form_data->>'blood_work' IS NOT NULL
        OR br.form_data->>'blood_work_files' IS NOT NULL
        OR br.form_data->>'blood_work_link' IS NOT NULL
        OR br.form_data->>'hasBloodWork' IS NOT NULL
    ORDER BY br.created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- 6. Quick diagnostic query to run
SELECT 
    'Total Reports' as metric, 
    COUNT(*) as value 
FROM biosync_reports
UNION ALL
SELECT 
    'Reports with HTML' as metric, 
    COUNT(*) as value 
FROM biosync_reports 
WHERE report_html IS NOT NULL AND LENGTH(report_html) > 100
UNION ALL
SELECT 
    'Pending Reports' as metric, 
    COUNT(*) as value 
FROM biosync_reports 
WHERE report_status = 'pending'
UNION ALL
SELECT 
    'Failed Reports' as metric, 
    COUNT(*) as value 
FROM biosync_reports 
WHERE report_status = 'failed'
UNION ALL
SELECT 
    'Reports with Blood Work' as metric, 
    COUNT(*) as value 
FROM biosync_reports 
WHERE form_data::text ILIKE '%blood%work%';

-- Example usage:
-- To regenerate a specific report:
-- SELECT regenerate_biosync_report('your-report-id-here');
-- 
-- To view all problematic reports:
-- SELECT * FROM biosync_reports_issues;
--
-- To check blood work uploads:
-- SELECT * FROM check_blood_work_uploads();
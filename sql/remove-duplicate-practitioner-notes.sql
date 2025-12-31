-- ==========================================
-- REMOVE DUPLICATE PRACTITIONER NOTES FROM REPORT HTML
-- ==========================================
-- This removes the static practitioner notes section from stored report HTML
-- Date: 2025-08-07

-- First, let's check what we have for Ben Meldrum
SELECT 
    id, 
    patient_name, 
    LENGTH(report_html) as html_length,
    POSITION('Practitioner Notes' IN report_html) as notes_position
FROM biosync_reports 
WHERE patient_name = 'Ben Meldrum';

-- Remove the practitioner notes section from the HTML
-- This finds and removes everything from "<h3>Practitioner Notes</h3>" to the next "</div>"
UPDATE biosync_reports
SET report_html = 
    CASE 
        WHEN POSITION('<h3>Practitioner Notes</h3>' IN report_html) > 0 THEN
            -- Extract everything before the practitioner notes section
            SUBSTRING(report_html, 1, POSITION('<h3>Practitioner Notes</h3>' IN report_html) - 1) ||
            -- Find and skip to after the closing div of the notes section
            SUBSTRING(
                report_html, 
                POSITION('<h3>Practitioner Notes</h3>' IN report_html) + 
                POSITION('</div>', SUBSTRING(report_html, POSITION('<h3>Practitioner Notes</h3>' IN report_html))) + 5
            )
        ELSE 
            report_html
    END
WHERE patient_name = 'Ben Meldrum'
AND report_html LIKE '%Practitioner Notes%';

-- Alternative approach if the above doesn't work - remove the entire section
-- This looks for a div containing Practitioner Notes and removes the whole div
UPDATE biosync_reports
SET report_html = REGEXP_REPLACE(
    report_html,
    '<div[^>]*>[\s\S]*?<h3>Practitioner Notes</h3>[\s\S]*?</div>',
    '',
    'g'
)
WHERE patient_name = 'Ben Meldrum'
AND report_html LIKE '%Practitioner Notes%';

-- Verify the change
SELECT 
    id, 
    patient_name, 
    LENGTH(report_html) as html_length_after,
    POSITION('Practitioner Notes' IN report_html) as notes_position_after
FROM biosync_reports 
WHERE patient_name = 'Ben Meldrum';
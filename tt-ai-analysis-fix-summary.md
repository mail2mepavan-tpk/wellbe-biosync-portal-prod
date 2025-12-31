# TT AI Analysis Storage Fix Summary

## Issue Found
The AI Lab Analysis content (including the TSH 0.010 and BUN/Creatinine Ratio 32 values) is being stored but not showing in the print view.

## Root Cause
1. **Storage Location**: The AI analysis is correctly stored in `form_data._ai_analysis` within the `tt_intakes` table
2. **Display in Edit View**: The edit view correctly reads from both `intake.ai_analysis` and `form_data._ai_analysis`
3. **Display in Print View**: The print view (viewReport function) includes code to display `form_data._ai_analysis` but needs the latest data
4. **Version Mismatch**: The system was using an older API endpoint (v4) instead of the latest (v6)

## Database Structure
- Table: `tt_intakes`
- AI Analysis stored in: `form_data._ai_analysis` (JSON field)
- Additional metadata:
  - `form_data._ai_generated_at` - Timestamp of generation
  - `form_data._ai_version` - Version of AI generator used
  - `form_data._documents_analyzed` - Number of documents analyzed

## Files Updated
1. `/staff/tt-reports-v2.html` - Updated API endpoint from v4 to v6 (line 1398)
2. `/debug-tt-ai-analysis.html` - Updated API endpoint from v4 to v6 (line 251)

## How the System Works
1. **Generation**: When "Generate AI Report" is clicked:
   - Calls `tt-generate-ai-report-v6` function
   - Analyzes form data and uploaded documents
   - Stores result in `form_data._ai_analysis`

2. **Display in Edit View**: 
   - Reads from both `ai_analysis` column and `form_data._ai_analysis`
   - Shows in the AI Clinical Analysis section

3. **Display in Print View**:
   - The viewReport function includes the AI analysis section (lines 1200-1213)
   - Shows when `form_data._ai_analysis` exists
   - Displays in a blue-bordered box with generation timestamp

## Verification Steps
1. Generate a new AI report for a patient
2. Check that it appears in the edit view
3. Use the Print button - the AI analysis should now appear in the print preview
4. The AI analysis section will show:
   - The full formatted AI analysis content
   - Generation timestamp
   - Blue-bordered styling for easy identification

## Additional Script Created
- `fix-tt-ai-analysis-field.js` - Utility script to check and migrate any AI analyses stored in the old location

## Why It Wasn't Showing Before
After generating the AI analysis, the page needs to reload the data to include the newly generated content. The system does this automatically after generation, but it must fetch the updated `form_data` which includes the `_ai_analysis` field.
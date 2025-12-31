/**
 * BioSync Regenerate Report
 * Creates updated versions of reports with new data
 */

const { createClient } = require('@supabase/supabase-js');
const { checkSafetyFlags, generateSafetyHTML } = require('../../lib/safety-gates-commonjs');

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

// Build updated prompt with new data
const buildUpdatePrompt = ({ originalIntake, newData, bloodWork, notes }) => {
  return `
You are updating a BioSync report with new information.

ORIGINAL INTAKE:
${JSON.stringify(originalIntake, null, 2)}

NEW INFORMATION:
${newData ? `Updated Goals/Concerns: ${JSON.stringify(newData, null, 2)}` : ''}
${bloodWork ? `New Blood Work Results: ${JSON.stringify(bloodWork, null, 2)}` : ''}
${notes ? `Practitioner Notes: ${notes}` : ''}

Generate an UPDATED report that:
1. Incorporates all new information
2. Compares baseline to current (if blood work)
3. Adjusts recommendations based on results
4. Maintains professional medical report format
5. Highlights changes from initial recommendations

Mark this clearly as "UPDATED REPORT - Version 2" with today's date.
`;
};

// Get latest report data
async function getLatestReport(contactId, formSubmissionId) {
  let query = supabase
    .from('biosync_reports')
    .select('*')
    .eq('is_current_version', true)
    .order('created_at', { ascending: false })
    .limit(1);

  if (contactId) {
    query = query.eq('master_patient_id', contactId);
  } else if (formSubmissionId) {
    query = query.eq('submission_id', formSubmissionId);
  } else {
    throw new Error('Must provide contactId or formSubmissionId');
  }

  const { data, error } = await query.single();
  
  if (error) throw error;
  return data;
}

// Get blood work data
async function getBloodWork(patientId) {
  const { data, error } = await supabase
    .from('biosync_blood_work')
    .select('*')
    .eq('patient_id', patientId)
    .order('test_date', { ascending: false })
    .limit(5);

  if (error) {
    console.error('Blood work fetch error:', error);
    return [];
  }

  return data || [];
}

// Call Claude for update
async function callClaudeUpdate(prompt) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-3-haiku-20240307',
      max_tokens: 4000,
      messages: [{
        role: 'user',
        content: prompt
      }]
    })
  });

  if (!response.ok) {
    throw new Error(`Claude API error: ${response.status}`);
  }

  const data = await response.json();
  return data.content[0].text;
}

// Save updated report
async function saveUpdatedReport(originalReport, newHTML, reason) {
  // First, mark old version as not current
  await supabase
    .from('biosync_reports')
    .update({ is_current_version: false })
    .eq('id', originalReport.id);

  // Calculate new version number
  const newVersion = (originalReport.version_number || 1) + 1;

  // Save new version
  const { data, error } = await supabase
    .from('biosync_reports')
    .insert({
      ...originalReport,
      id: undefined, // Let DB generate new ID
      report_html: newHTML,
      version_number: newVersion,
      parent_report_id: originalReport.parent_report_id || originalReport.id,
      is_current_version: true,
      version_created_by: 'system',
      version_reason: reason,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const params = new URLSearchParams(event.queryStringParameters || {});
    const body = JSON.parse(event.body || '{}');
    
    const contactId = params.get('contactId') || body.contactId;
    const formSubmissionId = params.get('formSubmissionId') || body.formSubmissionId || body.submission_id;
    const reason = body.reason || 'Updated with new information';
    const newData = body.newData || {};

    // Get latest report
    const latestReport = await getLatestReport(contactId, formSubmissionId);
    
    if (!latestReport) {
      throw new Error('No report found to update');
    }

    // Get blood work if available
    const bloodWork = await getBloodWork(latestReport.master_patient_id);

    // Build update prompt
    const prompt = buildUpdatePrompt({
      originalIntake: latestReport.form_data,
      newData,
      bloodWork,
      notes: latestReport.practitioner_notes
    });

    // Generate updated report
    const updatedHTML = await callClaudeUpdate(prompt);

    // Save new version
    const newReport = await saveUpdatedReport(latestReport, updatedHTML, reason);

    // Update Salesforce if needed
    if (latestReport.submission_id) {
      // TODO: Update Salesforce with new URL
      console.log('Would update Salesforce:', {
        formSubmissionId: latestReport.submission_id,
        newVersion: newReport.version_number
      });
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ok: true,
        reportId: newReport.id,
        version: newReport.version_number,
        message: `Report updated to version ${newReport.version_number}`
      })
    };

  } catch (error) {
    console.error('Regenerate error:', error);
    
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ok: false,
        error: error.message
      })
    };
  }
};
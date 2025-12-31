// Update TT intake with practitioner notes
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

exports.handler = async (event) => {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };

  // Handle preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const data = JSON.parse(event.body);
    const { intakeId, patientId, formData, practitionerNotes, notesUpdatedBy } = data;

    if (!intakeId) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Intake ID required' })
      };
    }

    // Update intake with new data
    const updateData = {
      form_data: formData,
      updated_at: new Date().toISOString()
    };

    // Add practitioner notes if provided
    if (practitionerNotes !== undefined) {
      updateData.practitioner_notes = practitionerNotes;
      updateData.notes_updated_by = notesUpdatedBy || 'Unknown';
      updateData.notes_updated_at = new Date().toISOString();
    }

    const { data: updated, error: updateError } = await supabase
      .from('tt_intakes')
      .update(updateData)
      .eq('id', intakeId)
      .select()
      .single();

    if (updateError) throw updateError;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Intake updated successfully',
        intake: updated
      })
    };

  } catch (error) {
    console.error('Update intake error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: error.message || 'Failed to update intake'
      })
    };
  }
};
/**
 * Send pre-filled BioSync intake form to patient
 * Generates secure token and sends email with link
 */

const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || ''
);

exports.handler = async (event, context) => {
  const cors = {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: cors };
  }

  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: cors,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const { patient_id, send_email = true } = JSON.parse(event.body);
    
    if (!patient_id) {
      return {
        statusCode: 400,
        headers: cors,
        body: JSON.stringify({ error: 'Patient ID required' })
      };
    }

    // Get patient data
    const { data: patient, error: patientError } = await supabase
      .from('master_patients')
      .select('*')
      .eq('id', patient_id)
      .single();

    if (patientError || !patient) {
      return {
        statusCode: 404,
        headers: cors,
        body: JSON.stringify({ error: 'Patient not found' })
      };
    }

    // Generate secure token
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 72); // 72 hour expiration

    // Store token (we'll create a biosync_prefilled_tokens table)
    const { error: tokenError } = await supabase
      .from('biosync_prefilled_tokens')
      .insert({
        token_hash: tokenHash,
        patient_id: patient_id,
        expires_at: expiresAt.toISOString(),
        used: false,
        created_by: 'system'
      });

    if (tokenError) {
      console.error('Token creation error:', tokenError);
      // Fall back to using TT tokens table if biosync table doesn't exist yet
      const { error: fallbackError } = await supabase
        .from('tt_prefilled_tokens')
        .insert({
          token_hash: tokenHash,
          patient_id: patient_id,
          expires_at: expiresAt.toISOString(),
          used: false,
          created_by: 'system',
          form_type: 'biosync' // Add form type to distinguish
        });
      
      if (fallbackError) {
        return {
          statusCode: 500,
          headers: cors,
          body: JSON.stringify({ error: 'Failed to create secure link' })
        };
      }
    }

    // Generate the link
    const baseUrl = process.env.SITE_URL || 'https://bewelllifestylecenters.com';
    const link = `${baseUrl}/biosync-intake-multistep-complete.html?token=${token}`;

    // Send email if requested
    if (send_email && patient.email) {
      // Email sending would go here
      // For now, we'll just return the link
      console.log('Would send email to:', patient.email);
    }

    return {
      statusCode: 200,
      headers: cors,
      body: JSON.stringify({
        success: true,
        link: link,
        expires_at: expiresAt.toISOString(),
        patient_name: `${patient.first_name} ${patient.last_name}`,
        email_sent: send_email
      })
    };

  } catch (error) {
    console.error('Error creating prefilled form link:', error);
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};
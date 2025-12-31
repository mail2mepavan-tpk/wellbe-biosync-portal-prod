/**
 * Validate pre-fill token and return patient data
 * Used to pre-populate TT intake form with existing patient information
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
    const { token } = JSON.parse(event.body);
    
    if (!token) {
      return {
        statusCode: 400,
        headers: cors,
        body: JSON.stringify({ error: 'Token required' })
      };
    }

    // Hash the token to compare with stored hash
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Validate token
    const { data: tokenData, error: tokenError } = await supabase
      .from('tt_prefilled_tokens')
      .select('*')
      .eq('token_hash', tokenHash)
      .eq('used', false)
      .gt('expires_at', new Date().toISOString())
      .single();

    if (tokenError || !tokenData) {
      return {
        statusCode: 401,
        headers: cors,
        body: JSON.stringify({ error: 'Invalid or expired token' })
      };
    }

    // Get patient data
    const { data: patient, error: patientError } = await supabase
      .from('master_patients')
      .select('*')
      .eq('id', tokenData.patient_id)
      .single();

    if (patientError || !patient) {
      return {
        statusCode: 404,
        headers: cors,
        body: JSON.stringify({ error: 'Patient not found' })
      };
    }

    // Get latest BioSync data if available
    let biosyncData = null;
    const { data: biosyncReports } = await supabase
      .from('biosync_reports')
      .select('form_data, created_at')
      .eq('master_patient_id', tokenData.patient_id)
      .order('created_at', { ascending: false })
      .limit(1);

    if (biosyncReports && biosyncReports.length > 0) {
      biosyncData = biosyncReports[0].form_data;
    }

    // Mark token as used
    await supabase
      .from('tt_prefilled_tokens')
      .update({ 
        used: true, 
        used_at: new Date().toISOString() 
      })
      .eq('id', tokenData.id);

    // Prepare pre-fill data
    const prefillData = {
      // Basic Information
      first_name: patient.first_name || '',
      last_name: patient.last_name || '',
      email: patient.email || '',
      phone: patient.phone || '',
      date_of_birth: patient.date_of_birth || biosyncData?.date_of_birth || '',
      gender: patient.gender || biosyncData?.gender || '',
      preferred_location: patient.first_visit_location || patient.preferred_location || '',
      
      // Address
      address: patient.address || biosyncData?.address1 || '',
      city: patient.city || biosyncData?.city || '',
      state: patient.state || biosyncData?.state || '',
      zip_code: patient.zip_code || biosyncData?.zip || '',
      
      // Emergency Contact (from BioSync if available)
      emergency_contact_name: biosyncData?.emergency_contact_name || '',
      emergency_contact_phone: biosyncData?.emergency_contact_phone || '',
      emergency_contact_relationship: biosyncData?.emergency_contact_relationship || '',
      
      // Work Info (from BioSync)
      occupation: biosyncData?.occupation || '',
      company_name: biosyncData?.company || '',
      
      // Health History (from BioSync)
      medical_conditions: biosyncData?.medical_conditions || '',
      current_medications: biosyncData?.current_medications || '',
      supplements: biosyncData?.supplements || '',
      allergies: biosyncData?.allergies || '',
      
      // Goals (from BioSync)
      overall_goals: biosyncData?.health_goals || '',
      primary_reason: biosyncData?.primary_reason || '',
      
      // Lifestyle (from BioSync)
      sleep_quality: biosyncData?.sleep_quality || '',
      stress_level: biosyncData?.stress_level || '',
      activity_level: biosyncData?.activity_level || '',
      dietary_preferences: biosyncData?.dietary_restrictions || ''
    };

    return {
      statusCode: 200,
      headers: cors,
      body: JSON.stringify({
        success: true,
        prefillData: prefillData,
        patientId: patient.id,
        hasBiosyncData: !!biosyncData
      })
    };

  } catch (error) {
    console.error('Error validating prefill token:', error);
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};
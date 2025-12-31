/**
 * Validate pre-fill token and return patient data for BioSync form
 * Used to pre-populate BioSync intake form with existing patient information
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

    // Get latest TT intake data if available
    let ttData = null;
    const { data: ttIntakes } = await supabase
      .from('tt_intakes')
      .select('form_data')
      .eq('patient_id', tokenData.patient_id)
      .eq('is_current_version', true)
      .single();

    if (ttIntakes && ttIntakes.form_data) {
      ttData = ttIntakes.form_data;
    }

    // Mark token as used
    await supabase
      .from('tt_prefilled_tokens')
      .update({ 
        used: true, 
        used_at: new Date().toISOString() 
      })
      .eq('id', tokenData.id);

    // Prepare pre-fill data for BioSync
    const prefillData = {
      // Basic Information
      first_name: patient.first_name || '',
      last_name: patient.last_name || '',
      email: patient.email || '',
      mobile_phone: patient.phone || '',
      date_of_birth: patient.date_of_birth || ttData?.date_of_birth || '',
      gender: patient.gender || ttData?.gender || '',
      
      // Address
      address1: patient.address || ttData?.address || '',
      city: patient.city || ttData?.city || '',
      state: patient.state || ttData?.state || '',
      zip: patient.zip_code || ttData?.zip_code || '',
      
      // Emergency Contact (from TT if available)
      emergency_contact_name: ttData?.emergency_contact_name || '',
      emergency_contact_phone: ttData?.emergency_contact_phone || '',
      emergency_contact_relationship: ttData?.emergency_contact_relationship || '',
      
      // Work Info (from TT)
      occupation: ttData?.occupation || '',
      company: ttData?.company_name || '',
      
      // Health History (from TT)
      medical_conditions: ttData?.medical_conditions || ttData?.chronic_conditions || '',
      current_medications: ttData?.current_medications || ttData?.current_prescription_medications || '',
      supplements: ttData?.supplements || ttData?.current_supplements || '',
      allergies: ttData?.allergies || ttData?.allergies_sensitivities || '',
      
      // Goals (from TT)
      health_goals: ttData?.overall_goals || ttData?.main_health_goals || '',
      primary_reason: ttData?.primary_reason || '',
      
      // Lifestyle (from TT)
      sleep_quality: ttData?.sleep_quality || ttData?.how_rested_feeling || '',
      stress_level: ttData?.stress_level || ttData?.current_stress_level || '',
      activity_level: ttData?.activity_level || ttData?.current_exercise_frequency || '',
      dietary_restrictions: ttData?.dietary_preferences || ttData?.food_aversions || '',
      
      // Clinic location
      clinic_location: patient.first_visit_location || patient.preferred_location || ttData?.preferred_location || ''
    };

    return {
      statusCode: 200,
      headers: cors,
      body: JSON.stringify({
        success: true,
        prefillData: prefillData,
        patientId: patient.id,
        hasTTData: !!ttData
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
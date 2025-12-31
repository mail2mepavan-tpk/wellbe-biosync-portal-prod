// Simplified TT Intake Handler - Enhanced for Comprehensive Form
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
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
    console.log('Received intake data:', Object.keys(data));
    
    // Debug: Log array fields
    console.log('primary_goals:', data.primary_goals);
    console.log('medical_conditions:', data.medical_conditions);
    console.log('medications:', data.medications);

    // Create or update patient
    const patientData = {
      first_name: data.firstName || data.first_name,
      last_name: data.lastName || data.last_name,
      email: data.email,
      phone: data.phone,
      date_of_birth: data.dateOfBirth || data.dob,
      gender: data.gender || data.gender_at_birth,
      tt_enrollment_status: 'enrolled',
      updated_at: new Date().toISOString()
    };

    // First try to find existing patient by email
    const { data: existingPatient } = await supabase
      .from('master_patients')
      .select('id')
      .eq('email', patientData.email)
      .maybeSingle();

    let patient;
    if (existingPatient) {
      // Update existing patient
      const { data: updated, error: updateError } = await supabase
        .from('master_patients')
        .update(patientData)
        .eq('id', existingPatient.id)
        .select()
        .single();
      
      if (updateError) throw updateError;
      patient = updated;
    } else {
      // Create new patient
      const patientId = `BW-${new Date().getFullYear()}-TT${Date.now().toString().slice(-4)}`;
      const { data: created, error: createError } = await supabase
        .from('master_patients')
        .insert({
          ...patientData,
          patient_id: patientId
        })
        .select()
        .single();
      
      if (createError) throw createError;
      patient = created;
    }

    // Check if intake already exists
    const { data: existingIntake } = await supabase
      .from('tt_intakes')
      .select('id')
      .eq('patient_id', patient.id)
      .maybeSingle();

    // Extract specific fields that have dedicated columns
    const intakeFields = {
      // Basic fields (existing)
      height: parseInt(data.height_inches) || null,
      weight: parseInt(data.weight_lbs) || null,
      wake_time: data.wake_time || '06:30',
      bed_time: data.bed_time || '22:00',
      dietary_preference: data.dietary_preference || data.preferred_diet || 'No Preference',
      meal_prep_preference: data.meal_prep_preference || data.meal_prep_style || 'moderate',
      workout_location: data.workout_location || 'gym',
      
      // New fields from comprehensive form
      emergency_contact_name: data.emergency_contact_name || null,
      emergency_contact_phone: data.emergency_contact_phone || null,
      occupation: data.occupation || null,
      company_name: data.company_name || null,
      preferred_communication: data.preferred_communication || null,
      overall_health_rating: data.overall_health_rating || null,
      current_stress_level: data.current_stress_level ? parseInt(data.current_stress_level) : null,
      pregnancy_status: data.pregnancy_status || null,
      average_hours_sleep: data.average_hours_sleep || null,
      times_waking_per_night: data.times_waking_per_night || null,
      sleep_quality: data.sleep_quality || null,
      smoking_tobacco: data.smoking_tobacco || null,
      alcohol_consumption: data.alcohol_consumption || null,
      current_diet_rating: data.current_diet_rating || null,
      meals_per_day: data.meals_per_day || null,
      current_fitness_level: data.current_fitness_level || null,
      open_to_stress_techniques: data.open_to_stress_techniques || null,
      full_legal_name: data.full_legal_name || null,
      signature_timestamp: data.full_legal_name ? new Date().toISOString() : null,
      
      // Handle array fields
      primary_goals: Array.isArray(data.primary_goals) ? data.primary_goals : 
                    (data.primary_goals === 'none' || !data.primary_goals ? [] : [data.primary_goals]),
      
      // Medical fields (existing columns) - handle as arrays
      medical_conditions: Array.isArray(data.medical_conditions) ? data.medical_conditions : 
                         (data.medical_conditions === 'none' || !data.medical_conditions ? [] : [data.medical_conditions]),
      current_medications: Array.isArray(data.medications) ? data.medications : 
                          (data.medications === 'none' || !data.medications ? [] : [data.medications]),
      
      // Store complete form data
      form_data: data,
      updated_at: new Date().toISOString()
    };

    let intake;
    if (existingIntake) {
      // Update existing intake
      const { data: updated, error: updateError } = await supabase
        .from('tt_intakes')
        .update(intakeFields)
        .eq('id', existingIntake.id)
        .select()
        .single();
      
      if (updateError) throw updateError;
      intake = updated;
    } else {
      // Create new intake
      const newIntakeData = {
        ...intakeFields,
        patient_id: patient.id,
        created_at: new Date().toISOString(),
        is_current_version: true,
        version_number: 1,
        processing_status: 'pending'
      };

      const { data: created, error: createError } = await supabase
        .from('tt_intakes')
        .insert(newIntakeData)
        .select()
        .single();

      if (createError) throw createError;
      intake = created;
    }

    // Log successful submission
    await supabase
      .from('tt_audit_log')
      .insert({
        entity_type: 'intake',
        entity_id: intake.id,
        action: existingIntake ? 'update' : 'create',
        details: {
          patient_id: patient.id,
          form_version: 'comprehensive',
          fields_count: Object.keys(data).length
        }
      });

    // Return success
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Intake submitted successfully',
        patient_id: patient.id,
        intake_id: intake.id,
        redirect_url: `/staff/tt/report-viewer.html`
      })
    };

  } catch (error) {
    console.error('Intake handler error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: error.message || 'Failed to process intake'
      })
    };
  }
};
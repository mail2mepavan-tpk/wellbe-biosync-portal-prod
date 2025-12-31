const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
  // Handle CORS
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const appointmentData = JSON.parse(event.body);
    
    // Validate required fields
    const required = ['service_id', 'service_name', 'appointment_date', 'appointment_time', 
                     'first_name', 'last_name', 'email', 'phone', 'location'];
    
    for (const field of required) {
      if (!appointmentData[field]) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ error: `Missing required field: ${field}` })
        };
      }
    }

    // Check for conflicts (same date/time/location)
    const { data: conflicts, error: conflictError } = await supabase
      .from('appointments')
      .select('*')
      .eq('appointment_date', appointmentData.appointment_date)
      .eq('appointment_time', appointmentData.appointment_time)
      .eq('location', appointmentData.location)
      .neq('status', 'cancelled');

    if (conflictError) {
      throw new Error(`Conflict check failed: ${conflictError.message}`);
    }

    if (conflicts && conflicts.length > 0) {
      return {
        statusCode: 409,
        headers,
        body: JSON.stringify({ 
          error: 'Time slot no longer available',
          message: 'This time slot has been booked by another patient. Please select a different time.'
        })
      };
    }

    // Generate appointment ID
    const appointmentId = `BW-${Date.now().toString().slice(-6)}-${appointmentData.service_id.toUpperCase().slice(0,3)}`;
    
    // Add metadata
    const fullAppointmentData = {
      ...appointmentData,
      appointment_id: appointmentId,
      status: 'confirmed',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Save appointment
    const { data, error } = await supabase
      .from('appointments')
      .insert([fullAppointmentData])
      .select();

    if (error) {
      throw new Error(`Database error: ${error.message}`);
    }

    // Send confirmation email (optional - could be added later)
    // await sendConfirmationEmail(fullAppointmentData);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        appointment: data[0],
        message: 'Appointment booked successfully!'
      })
    };

  } catch (error) {
    console.error('Appointment booking error:', error);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to book appointment',
        message: error.message
      })
    };
  }
};

// Optional: Email confirmation function
async function sendConfirmationEmail(appointmentData) {
  // This could integrate with your existing email system
  // For now, it's just a placeholder
  console.log('Would send confirmation email for:', appointmentData.appointment_id);
}
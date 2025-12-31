/**
 * Send pre-filled patient intake form via email
 * Generates secure token and sends email with link to specific form type
 */

const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const supabase = createClient(
  process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || ''
);

// Email configuration
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Form type mapping
const FORM_TYPES = {
  'blood-urine-consent': 'Blood & Urine Testing Consent',
  'chiropractic-intake': 'Chiropractic Intake Form',
  'colon-therapy-intake': 'Colon Hydrotherapy Intake Form',
  'massage-intake': 'Massage Therapy Intake Form',
  'iv-vitamin-peptide-intake': 'IV/Vitamin/Peptide Therapy Intake Form'
};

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
    const { 
      patient_email, 
      patient_phone,
      form_type,
      patient_id,
      prefilled_data = {},
      send_by // Staff member sending the form
    } = JSON.parse(event.body);
    
    // Validate required fields
    if (!form_type || !FORM_TYPES[form_type]) {
      return {
        statusCode: 400,
        headers: cors,
        body: JSON.stringify({ error: 'Valid form type required' })
      };
    }

    if (!patient_email) {
      return {
        statusCode: 400,
        headers: cors,
        body: JSON.stringify({ error: 'Patient email required' })
      };
    }

    let patient = null;
    
    // If patient_id provided, fetch patient data
    if (patient_id) {
      const { data: patientData, error: patientError } = await supabase
        .from('master_patients')
        .select('*')
        .eq('id', patient_id)
        .single();

      if (!patientError && patientData) {
        patient = patientData;
      }
    } else if (patient_email || patient_phone) {
      // Try to find patient by email or phone
      let query = supabase.from('master_patients').select('*');
      
      if (patient_email) {
        query = query.eq('email', patient_email);
      } else if (patient_phone) {
        // Clean phone number for search
        const cleanPhone = patient_phone.replace(/\D/g, '');
        query = query.eq('phone', cleanPhone);
      }

      const { data: patients } = await query.single();
      if (patients) {
        patient = patients;
      }
    }

    // Generate secure token
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 72); // 72 hour expiration

    // Prepare prefilled data
    const formData = {
      ...prefilled_data,
      patient_name: patient ? `${patient.first_name} ${patient.last_name}` : prefilled_data.patient_name || '',
      email: patient_email,
      phone: patient_phone || patient?.phone || '',
      dob: patient?.date_of_birth || prefilled_data.dob || '',
      address: patient?.address || prefilled_data.address || '',
      city: patient?.city || prefilled_data.city || '',
      state: patient?.state || prefilled_data.state || '',
      zip: patient?.zip || prefilled_data.zip || ''
    };

    // Store token
    const { error: tokenError } = await supabase
      .from('patient_form_tokens')
      .insert({
        token_hash: tokenHash,
        patient_id: patient?.id || null,
        form_type: form_type,
        email: patient_email,
        expires_at: expiresAt.toISOString(),
        prefilled_data: formData,
        created_by: send_by || 'system'
      });

    if (tokenError) {
      console.error('Token creation error:', tokenError);
      return {
        statusCode: 500,
        headers: cors,
        body: JSON.stringify({ error: 'Failed to create secure link' })
      };
    }

    // Generate the form link
    const baseUrl = process.env.SITE_URL || 'https://bewelllifestylecenters.com';
    const formUrl = `${baseUrl}/forms/${form_type}.html?token=${token}`;

    // Send email
    const formName = FORM_TYPES[form_type];
    const patientName = formData.patient_name || 'Valued Patient';
    
    const emailOptions = {
      from: '"Be Well LifeStyle Centers" <' + process.env.EMAIL_USER + '>',
      to: patient_email,
      subject: `Please Complete Your ${formName} - Be Well LifeStyle Centers`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #A47C5B; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
            .button { display: inline-block; background: #A47C5B; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
            .info-box { background: white; padding: 15px; border-left: 4px solid #A47C5B; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Be Well LifeStyle Centers</h1>
            </div>
            <div class="content">
              <h2>Hello ${patientName},</h2>
              
              <p>We're looking forward to your visit! To help us serve you better, please complete your ${formName} before your appointment.</p>
              
              <div class="info-box">
                <p><strong>What to expect:</strong></p>
                <ul>
                  <li>The form will be partially filled with your information</li>
                  <li>It takes about 5-10 minutes to complete</li>
                  <li>Your information is secure and confidential</li>
                  <li>This link expires in 72 hours</li>
                </ul>
              </div>
              
              <center>
                <a href="${formUrl}" class="button">Complete Your Form</a>
              </center>
              
              <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #A47C5B;">${formUrl}</p>
              
              <p>If you have any questions or need assistance, please don't hesitate to contact us at (248) 951-0999.</p>
              
              <p>Thank you for choosing Be Well LifeStyle Centers!</p>
              
              <div class="footer">
                <p>This secure link will expire in 72 hours. Please do not share this link with others.</p>
                <p>Be Well LifeStyle Centers | Birmingham, Berkley & UWM Locations</p>
              </div>
            </div>
          </div>
        </body>
        </html>
      `
    };

    await transporter.sendMail(emailOptions);

    // Log activity
    if (patient?.id) {
      await supabase
        .from('activity_logs')
        .insert({
          patient_id: patient.id,
          activity_type: 'form_email_sent',
          details: {
            form_type: form_type,
            sent_to: patient_email,
            sent_by: send_by
          }
        });
    }

    return {
      statusCode: 200,
      headers: cors,
      body: JSON.stringify({
        success: true,
        message: `Form link sent to ${patient_email}`,
        form_type: form_type,
        expires_in_hours: 72
      })
    };

  } catch (error) {
    console.error('Form email error:', error);
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({ 
        error: 'Failed to send form email',
        details: error.message 
      })
    };
  }
};
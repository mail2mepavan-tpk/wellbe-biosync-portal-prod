/**
 * BioSync Intake Unified Handler
 * Saves BioSync forms to patient_forms table like all other forms
 */

const { createClient } = require('@supabase/supabase-js');
const nodemailer = require('nodemailer');

// Initialize Supabase
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || 
                   process.env.SUPABASE_SERVICE_ROLE_KEY || 
                   process.env.SUPABASE_ANON_KEY;

if (!process.env.SUPABASE_URL || !supabaseKey) {
  console.error('Missing Supabase environment variables');
}

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  supabaseKey || ''
);

// Email transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
    pass: process.env.EMAIL_PASS
  }
});

// Generate UUID
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

exports.handler = async (event, context) => {
    console.log('BioSync Unified Handler - Request received');
    
    const cors = {
        'Access-Control-Allow-Origin': '*',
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
        const data = JSON.parse(event.body || '{}');
        console.log('Received BioSync form data');
        
        // Extract basic info for patient_forms table
        const firstName = data.first_name || '';
        const lastName = data.last_name || '';
        const email = (data.email || '').toLowerCase();
        const phone = data.phone || '';
        const patientName = `${firstName} ${lastName}`.trim();
        
        // Find or create patient in master_patients
        let patientId = generateUUID(); // Always generate a patientId as fallback
        
        if (email) {
            try {
                // Try to find existing patient
                const { data: existingPatient, error: findError } = await supabase
                    .from('master_patients')
                    .select('id')
                    .eq('email', email)
                    .single();
                
                if (existingPatient && !findError) {
                    patientId = existingPatient.id;
                    console.log('Found existing patient:', patientId);
                } else {
                    // Create new patient
                    const newPatientId = generateUUID();
                    const { data: newPatient, error: createError } = await supabase
                        .from('master_patients')
                        .insert({
                            id: newPatientId,
                            first_name: firstName,
                            last_name: lastName,
                            email: email,
                            phone: phone,
                            preferred_location: data.preferred_location || 'Birmingham',
                            date_of_birth: data.dob || null,
                            created_at: new Date().toISOString(),
                            updated_at: new Date().toISOString()
                        })
                        .select()
                        .single();
                    
                    if (newPatient && !createError) {
                        patientId = newPatient.id;
                        console.log('Created new patient:', patientId);
                    } else {
                        console.error('Error creating patient:', createError);
                        // Use fallback patientId instead of null
                        console.log('Using fallback patient ID:', patientId);
                    }
                }
            } catch (error) {
                console.error('Patient lookup/creation failed:', error);
                // Use fallback patientId instead of null
                console.log('Using fallback patient ID:', patientId);
            }
        }
        
        // Create form ID
        const formId = generateUUID();
        
        // Save to patient_forms table (using correct schema)
        const { error: formError } = await supabase
            .from('patient_forms')
            .insert({
                id: formId,
                patient_id: patientId,
                form_type: 'biosync',
                form_data: data, // Store complete form data as JSON
                uploaded_files: [],
                submitted_at: new Date().toISOString(),
                status: 'completed',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            });
        
        if (formError) {
            console.error('Error saving form:', formError);
            throw new Error(`Failed to save form: ${formError.message}`);
        }
        
        console.log('Form saved successfully:', formId);
        
        // Send thank you email if enabled
        if (process.env.EMAIL_PASS && email) {
            try {
                const thankYouMessage = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #6B46C1;">Thank You for Your BioSync Assessment!</h2>
                    <p>Dear ${firstName},</p>
                    <p>Thank you for completing your Be Well BioSync™ health assessment. We've received your information and our team is reviewing it.</p>
                    <p>One of our healthcare professionals will contact you soon to discuss your personalized wellness plan.</p>
                    <p><strong>What happens next:</strong></p>
                    <ul>
                        <li>Our team will review your assessment within 1-2 business days</li>
                        <li>You'll receive a call to schedule your consultation</li>
                        <li>We'll discuss your personalized treatment recommendations</li>
                    </ul>
                    <p>If you have any immediate questions, please don't hesitate to contact us:</p>
                    <p>
                        Phone: (248) 792-6570<br>
                        Email: info@bewelllifestylecenters.com
                    </p>
                    <p>We look forward to helping you achieve your health goals!</p>
                    <p>Best regards,<br>The Be Well Team</p>
                </div>
                `;
                
                await transporter.sendMail({
                    from: '"Be Well LifeStyle Centers" <info@bewelllifestylecenters.com>',
                    to: email,
                    subject: 'Thank You for Your BioSync Assessment',
                    html: thankYouMessage
                });
                
                console.log('Thank you email sent to:', email);
            } catch (emailError) {
                console.error('Error sending email:', emailError);
                // Don't fail the submission if email fails
            }
        }
        
        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                submission_id: formId,
                patient_id: patientId,
                message: 'BioSync assessment submitted successfully',
                redirect_url: `/biosync-thank-you.html?id=${formId}`
            })
        };
        
    } catch (error) {
        console.error('BioSync submission error:', error);
        return {
            statusCode: 500,
            headers: cors,
            body: JSON.stringify({
                success: false,
                error: 'Failed to process submission',
                message: error.message
            })
        };
    }
};
/**
 * Email Peptide Instructions to Patient
 * Sends peptide instructions as an HTML email
 */

const { createClient } = require('@supabase/supabase-js');
const nodemailer = require('nodemailer');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Reuse existing email configuration
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
        pass: process.env.EMAIL_PASS
    }
});

exports.handler = async (event, context) => {
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return { 
            statusCode: 405, 
            headers,
            body: JSON.stringify({ error: 'Method not allowed' }) 
        };
    }

    try {
        const { 
            patientId, 
            patientName,
            patientEmail,
            peptideName,
            peptideFullName,
            dosing,
            htmlContent,
            createdBy = 'System'
        } = JSON.parse(event.body);

        // Validate required fields
        if (!patientId || !patientName || !patientEmail || !peptideName || !htmlContent) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        let finalPatientId = patientId;

        // Handle new patient creation
        if (patientId.startsWith('NEW-') || patientId.startsWith('TEMP-')) {
            // Parse patient name
            const nameParts = patientName.trim().split(' ');
            const firstName = nameParts[0] || '';
            const lastName = nameParts.slice(1).join(' ') || '';

            // Create new patient record
            const { data: newPatient, error: createError } = await supabase
                .from('master_patients')
                .insert({
                    first_name: firstName,
                    last_name: lastName,
                    email: patientEmail,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                })
                .select()
                .single();

            if (createError) {
                console.error('Error creating patient:', createError);
                // Continue with temp ID if creation fails
                finalPatientId = patientId;
            } else {
                finalPatientId = newPatient.id;
                console.log(`Created new patient: ${patientName} with ID: ${finalPatientId}`);
            }
        } else if (patientEmail && finalPatientId && !finalPatientId.startsWith('TEMP-')) {
            // Update existing patient's email if we have one and they don't
            const { data: existingPatient } = await supabase
                .from('master_patients')
                .select('email')
                .eq('id', finalPatientId)
                .single();
                
            if (existingPatient && !existingPatient.email) {
                await supabase
                    .from('master_patients')
                    .update({ email: patientEmail })
                    .eq('id', finalPatientId);
                console.log(`Updated email for patient ${finalPatientId}`);
            }
        }

        console.log(`Emailing peptide instructions for ${patientName} - ${peptideFullName}`);

        // Create filename with timestamp to ensure uniqueness
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
        const safePatientName = patientName.replace(/[^a-zA-Z0-9]/g, '_');
        const fileName = `${safePatientName}_${peptideName}_instructions_${dateStr}_${timeStr}.html`;

        // Use the clean HTML content directly
        const emailHtml = htmlContent;

        // Send email with HTML content (no PDF attachment)
        const mailOptions = {
            from: '"Be Well LifeStyle Centers" <info@bewelllifestylecenters.com>',
            to: patientEmail,
            subject: `Your ${peptideFullName} Instructions - Be Well LifeStyle Centers`,
            html: emailHtml
        };

        await transporter.sendMail(mailOptions);

        // Save HTML content to patient file
        const storagePath = `patients/${finalPatientId}/documents/${fileName}`;
        
        // Upload to Supabase storage
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('patient-files')
            .upload(storagePath, Buffer.from(htmlContent, 'utf8'), {
                contentType: 'text/html',
                upsert: false
            });

        if (!uploadError) {
            // Get the public URL for the uploaded file
            const { data: urlData } = supabase.storage
                .from('patient-files')
                .getPublicUrl(storagePath);
                
            // Create metadata record
            await supabase
                .from('master_patient_uploads')
                .insert({
                    patient_id: finalPatientId,
                    file_name: fileName,
                    file_type: 'other',  // Valid values: 'lab_results', 'imaging', 'insurance', 'consent', 'intake', 'id', 'other'
                    file_category: 'peptide_instructions',
                    file_url: urlData?.publicUrl || storagePath,
                    file_size: Buffer.from(htmlContent).length,
                    mime_type: 'text/html',
                    description: `${peptideFullName} Instructions (Emailed)`,
                    document_date: new Date().toISOString().split('T')[0],
                    is_patient_visible: true,
                    uploaded_by: createdBy
                });
        }

        // Log email in patient communications
        await supabase
            .from('patient_communications')
            .insert({
                patient_id: finalPatientId,
                type: 'email',
                subject: `Your ${peptideFullName} Instructions`,
                body_html: emailHtml,
                body_text: `Peptide instructions for ${peptideFullName} sent to ${patientName}`,
                status: 'sent',
                sent_at: new Date().toISOString(),
                sent_by: createdBy,
                metadata: {
                    peptide: peptideName
                }
            });
            
        // Also log to patient_email_history for display in master database
        await supabase
            .from('patient_email_history')
            .insert({
                patient_id: finalPatientId,
                patient_name: patientName,
                patient_email: patientEmail,
                template_used: `${peptideFullName} Instructions`,
                template_type: 'peptide_instructions',
                email_subject: `Your ${peptideFullName} Instructions - Be Well LifeStyle Centers`,
                email_content: emailHtml,
                sent_by: createdBy || 'System',
                sent_at: new Date().toISOString(),
                metadata: {
                    peptide: peptideName,
                    dosing: dosing
                }
            });

        // Add note to patient record
        await supabase
            .from('master_patient_notes')
            .insert({
                patient_id: finalPatientId,
                note: `Peptide instructions emailed: ${peptideFullName} sent to ${patientEmail}`,
                category: 'clinical',
                is_private: false,
                created_by: createdBy,
                created_at: new Date().toISOString()
            });

        console.log(`Successfully emailed peptide instructions to ${patientEmail}`);

        return {
            statusCode: 200,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: true,
                message: `Peptide instructions sent successfully to ${patientEmail}`
            })
        };

    } catch (error) {
        console.error('Error emailing peptide instructions:', error);
        return {
            statusCode: 500,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                error: 'Failed to email peptide instructions',
                message: error.message 
            })
        };
    }
};
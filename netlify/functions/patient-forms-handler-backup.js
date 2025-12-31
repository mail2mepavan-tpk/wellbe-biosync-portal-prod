/**
 * Patient Forms Handler
 * Handles submission of various patient intake forms
 * Stores data in patient_forms table linked to master_patients
 */

const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

// Check if environment variables are set
if (!process.env.SUPABASE_URL || !(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)) {
    console.error('Missing Supabase environment variables');
}

const supabase = createClient(
    process.env.SUPABASE_URL || '',
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || ''
);

// Fallback UUID generator if crypto.randomUUID is not available
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = crypto.randomBytes(1)[0] % 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

exports.handler = async (event, context) => {
    const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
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
        const data = JSON.parse(event.body);
        
        // Validate required fields early
        if (!data.first_name || !data.last_name || !data.email) {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Missing required fields',
                    missing: {
                        first_name: !data.first_name,
                        last_name: !data.last_name,
                        email: !data.email
                    }
                })
            };
        }
        
        // Extract basic patient info
        const { 
            first_name, 
            last_name, 
            email, 
            phone,
            mobile_phone,
            date_of_birth,
            form_type,
            ...formData 
        } = data;
        
        // Handle both 'phone' and 'mobile_phone' for backwards compatibility
        const phoneNumber = phone || mobile_phone;

        console.log('Processing form submission:', {
            form_type,
            patient: `${first_name} ${last_name}`,
            email,
            phone,
            mobile_phone,
            phoneNumber,
            hasDateOfBirth: !!date_of_birth
        });

        // Check if patient exists
        let patient = null;
        
        // First try by email
        if (email) {
            const { data: existingPatient } = await supabase
                .from('master_patients')
                .select('*')
                .eq('email', email)
                .single();
            
            patient = existingPatient;
        }
        
        // If not found by email, try by name and DOB
        if (!patient && first_name && last_name && date_of_birth) {
            const { data: existingPatient } = await supabase
                .from('master_patients')
                .select('*')
                .eq('first_name', first_name)
                .eq('last_name', last_name)
                .eq('date_of_birth', date_of_birth)
                .single();
            
            patient = existingPatient;
        }
        
        // Create patient if doesn't exist
        if (!patient) {
            console.log('Creating new patient record');
            
            // Generate client ID with correct format: BW + 2 letters + 1 digit + 2 letters + 3 digits
            const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
            const digits = '0123456789';
            let clientId;
            let attempts = 0;
            
            do {
                const part1 = Array.from({ length: 2 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
                const part2 = digits[Math.floor(Math.random() * digits.length)];
                const part3 = Array.from({ length: 2 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
                const part4 = Array.from({ length: 3 }, () => digits[Math.floor(Math.random() * digits.length)]).join('');
                
                clientId = `BW${part1}${part2}${part3}${part4}`;
                
                const { data: existing } = await supabase
                    .from('master_patients')
                    .select('id')
                    .eq('client_id', clientId)
                    .single();
                
                if (!existing) break;
                attempts++;
            } while (attempts < 10);
            
            // Create the patient
            // Generate UUID for id and a unique patient_id
            const uuid = generateUUID();
            const timestamp = Date.now().toString();
            const patientIdText = `P${timestamp.slice(-8)}`; // P + last 8 digits of timestamp
            
            const { data: newPatient, error: createError } = await supabase
                .from('master_patients')
                .insert({
                    id: uuid,
                    patient_id: patientIdText,
                    client_id: clientId,
                    first_name,
                    last_name,
                    email,
                    phone: phoneNumber || '',
                    date_of_birth: date_of_birth || null,
                    address: formData.address1 || formData.address_1 || formData.address,
                    city: formData.city,
                    state: formData.state,
                    zip_code: formData.zip_code || formData.zip,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                })
                .select()
                .single();
            
            if (createError) {
                console.error('Error creating patient:', createError);
                console.error('Create error details:', {
                    error: createError,
                    data: {
                        id: uuid,
                        patient_id: patientIdText,
                        client_id: clientId,
                        first_name,
                        last_name,
                        email,
                        phone: phoneNumber,
                        date_of_birth,
                        address: formData.address1 || formData.address_1 || formData.address,
                        city: formData.city,
                        state: formData.state,
                        zip_code: formData.zip_code || formData.zip
                    }
                });
                throw new Error(`Failed to create patient record: ${createError.message || 'Unknown error'}`);
            }
            
            patient = newPatient;
        } else {
            // Update patient info if needed
            const updates = {};
            if (!patient.phone && phoneNumber) updates.phone = phoneNumber;
            if (!patient.address && (formData.address_1 || formData.address)) updates.address = formData.address_1 || formData.address;
            if (!patient.city && formData.city) updates.city = formData.city;
            if (!patient.state && formData.state) updates.state = formData.state;
            if (!patient.zip_code && (formData.zip_code || formData.zip)) updates.zip_code = formData.zip_code || formData.zip;
            
            if (Object.keys(updates).length > 0) {
                await supabase
                    .from('master_patients')
                    .update(updates)
                    .eq('id', patient.id);
            }
        }
        
        // Handle file uploads
        const uploadedFiles = [];
        
        if (data.license_file_data && data.license_file_name) {
            const fileBuffer = Buffer.from(data.license_file_data, 'base64');
            const filePath = `patient-documents/${patient.id}/license-${Date.now()}-${data.license_file_name}`;
            
            const { error: uploadError } = await supabase.storage
                .from('public')
                .upload(filePath, fileBuffer, {
                    contentType: 'application/octet-stream',
                    upsert: false
                });
            
            if (!uploadError) {
                uploadedFiles.push({
                    type: 'license',
                    file_name: data.license_file_name,
                    file_url: `${process.env.SUPABASE_URL}/storage/v1/object/public/public/${filePath}`
                });
            }
        }
        
        if (data.insurance_file_data && data.insurance_file_name) {
            const fileBuffer = Buffer.from(data.insurance_file_data, 'base64');
            const filePath = `patient-documents/${patient.id}/insurance-${Date.now()}-${data.insurance_file_name}`;
            
            const { error: uploadError } = await supabase.storage
                .from('public')
                .upload(filePath, fileBuffer, {
                    contentType: 'application/octet-stream',
                    upsert: false
                });
            
            if (!uploadError) {
                uploadedFiles.push({
                    type: 'insurance',
                    file_name: data.insurance_file_name,
                    file_url: `${process.env.SUPABASE_URL}/storage/v1/object/public/public/${filePath}`
                });
            }
        }
        
        // Remove file data from form data
        delete formData.license_file_data;
        delete formData.license_file_name;
        delete formData.insurance_file_data;
        delete formData.insurance_file_name;
        
        // Save form submission
        const { data: formSubmission, error: formError } = await supabase
            .from('patient_forms')
            .insert({
                patient_id: patient.id,
                form_type,
                form_data: formData,
                uploaded_files: uploadedFiles,
                submitted_at: new Date().toISOString(),
                status: 'completed'
            })
            .select()
            .single();
        
        if (formError) {
            console.error('Error saving form:', formError);
            throw new Error('Failed to save form submission');
        }
        
        // Log activity (but don't fail if it errors)
        try {
            await supabase
                .from('activity_logs')
                .insert({
                    user_id: 'patient_self_service',
                    action: 'form_submitted',
                    details: {
                        patient_id: patient.id,
                        form_id: formSubmission.id,
                        form_type,
                        patient_name: `${first_name} ${last_name}`
                    }
                });
        } catch (logError) {
            console.error('Activity log error (non-fatal):', logError);
        }
        
        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                patient_id: patient.id,
                form_id: formSubmission.id,
                message: 'Form submitted successfully'
            })
        };
        
    } catch (error) {
        console.error('Form handler error:', error);
        console.error('Error stack:', error.stack);
        console.error('Error details:', {
            message: error.message,
            type: error.constructor.name,
            hasSupabaseUrl: !!process.env.SUPABASE_URL,
            hasSupabaseKey: !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
        });
        
        return {
            statusCode: 500,
            headers: cors,
            body: JSON.stringify({ 
                error: 'Internal server error',
                message: error.message,
                details: process.env.NODE_ENV === 'development' ? error.stack : undefined
            })
        };
    }
};
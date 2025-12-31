/**
 * Create Patient from Check-in
 * Creates a new master patient record when someone checks in for the first time
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

exports.handler = async (event, context) => {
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
        const data = JSON.parse(event.body);
        
        // Validate required fields
        if (!data.first_name || !data.last_name || !data.phone) {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Missing required fields: first_name, last_name, phone' 
                })
            };
        }

        // Check if patient already exists by phone
        const { data: existingCheck } = await supabase
            .rpc('lookup_patient_by_phone', { p_phone: data.phone });

        if (existingCheck && existingCheck.length > 0) {
            // Patient already exists
            return {
                statusCode: 200,
                headers: cors,
                body: JSON.stringify({
                    success: true,
                    existing: true,
                    ...existingCheck[0]
                })
            };
        }

        // Create new patient record
        // The database trigger will automatically generate client_id and patient_id
        const patientData = {
            first_name: data.first_name,
            last_name: data.last_name,
            phone: data.phone,
            email: data.email || '', // Email might not be provided at check-in
            patient_type: 'active', // Changed from 'patient' to 'active' for kiosk check-ins
            status: 'active',
            first_visit_date: data.first_visit_date || new Date().toISOString().split('T')[0],
            first_visit_location: data.first_visit_location || data.location,
            first_visit_service: data.first_visit_service || data.service,
            referral_source: data.referral_source || 'Walk-in',
            marketing_consent: false, // Default to false until explicitly given
            email_opt_in: false, // Default to false until email provided and consent given
            sms_opt_in: false, // Default to false until consent given
            created_by: 'check-in-kiosk'
        };

        const { data: newPatient, error: createError } = await supabase
            .from('master_patients')
            .insert(patientData)
            .select()
            .single();

        if (createError) {
            console.error('Error creating patient:', createError);
            throw createError;
        }

        console.log('New patient created:', newPatient.client_id);

        // Log the creation
        await supabase
            .from('master_patient_notes')
            .insert({
                patient_id: newPatient.id,
                note_date: new Date().toISOString().split('T')[0],
                note_type: 'general',
                note_category: 'internal',
                note_text: `Patient record created from check-in kiosk at ${data.first_visit_location || 'unknown location'}. Service: ${data.first_visit_service || 'not specified'}.`,
                created_by: 'system'
            });

        // Add service interest if provided
        if (data.first_visit_service) {
            await supabase
                .from('master_patient_services')
                .insert({
                    patient_id: newPatient.id,
                    service_name: data.first_visit_service,
                    service_category: categorizeService(data.first_visit_service),
                    status: 'active',
                    first_service_date: new Date().toISOString().split('T')[0],
                    preferred_location: data.first_visit_location,
                    added_by: 'check-in-kiosk'
                });
        }

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                existing: false,
                id: newPatient.id,
                client_id: newPatient.client_id,
                patient_id: newPatient.patient_id,
                first_name: newPatient.first_name,
                last_name: newPatient.last_name,
                phone: newPatient.phone
            })
        };

    } catch (error) {
        console.error('Create patient error:', error);
        return {
            statusCode: 500,
            headers: cors,
            body: JSON.stringify({ 
                error: 'Internal server error',
                message: error.message 
            })
        };
    }
};

// Helper function to categorize services
function categorizeService(serviceName) {
    const serviceMap = {
        'Chiropractic': 'chiropractic',
        'Massage': 'bodywork',
        'Cupping': 'bodywork',
        'Dry Needling': 'bodywork',
        'E-stim': 'wellness',
        'Colon Hydrotherapy': 'wellness',
        'IV Therapy': 'iv_therapy',
        'Vitamin Injection': 'injection',
        'Blood Labs': 'diagnostic',
        'Peptide Therapy': 'peptide',
        'Weight Loss': 'program',
        'Total Transformation': 'program',
        'BioSync': 'program',
        'Red Light Therapy': 'wellness',
        'Compression Therapy': 'wellness',
        'Corporate': 'program',
        'Other': 'other'
    };

    for (const [key, category] of Object.entries(serviceMap)) {
        if (serviceName.includes(key)) {
            return category;
        }
    }

    return 'other';
}
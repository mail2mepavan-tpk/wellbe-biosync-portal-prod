/**
 * Total Transformation Cleanup Patient
 * Removes stuck/corrupt patient data from TT
 */

const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);

    if (!supabaseUrl || !supabaseServiceKey) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Missing configuration' })
        };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    try {
        const { email } = JSON.parse(event.body);

        if (!email) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing email' })
            };
        }

        console.log(`Cleaning up TT data for email: ${email}`);

        // Find the patient by email
        const { data: patient, error: patientError } = await supabase
            .from('master_patients')
            .select('id, first_name, last_name, patient_id')
            .eq('email', email)
            .single();
        
        if (patientError || !patient) {
            return {
                statusCode: 404,
                body: JSON.stringify({ error: 'Patient not found' })
            };
        }

        const patientId = patient.id;
        console.log(`Found patient: ${patient.first_name} ${patient.last_name} (${patientId})`);

        // Delete in order to avoid foreign key constraints
        
        // 1. Delete check-ins
        const { error: checkinsError } = await supabase
            .from('tt_checkins')
            .delete()
            .eq('patient_id', patientId);
        
        if (checkinsError) {
            console.log('No check-ins to delete or error:', checkinsError.message);
        }

        // 2. Delete forms sent
        const { error: formsError } = await supabase
            .from('tt_forms_sent')
            .delete()
            .eq('patient_id', patientId);
        
        if (formsError) {
            console.log('No forms sent to delete or error:', formsError.message);
        }

        // 3. Delete documents
        const { error: docsError } = await supabase
            .from('tt_documents')
            .delete()
            .eq('patient_id', patientId);
        
        if (docsError) {
            console.log('No documents to delete or error:', docsError.message);
        }

        // 4. Delete weekly plans
        const { error: plansError } = await supabase
            .from('tt_weekly_plans')
            .delete()
            .eq('patient_id', patientId);
        
        if (plansError) {
            console.log('No weekly plans to delete or error:', plansError.message);
        }

        // 5. Delete intakes
        const { error: intakesError } = await supabase
            .from('tt_intakes')
            .delete()
            .eq('patient_id', patientId);
        
        if (intakesError) {
            console.log('No intakes to delete or error:', intakesError.message);
        }

        // 6. Clear TT enrollment from master_patients
        const { error: clearError } = await supabase
            .from('master_patients')
            .update({
                tt_enrollment_status: null,
                tt_enrollment_date: null,
                tt_program_id: null,
                tt_current_week: null
            })
            .eq('id', patientId);
        
        if (clearError) {
            throw clearError;
        }

        console.log(`Successfully cleaned up all TT data for ${patient.first_name} ${patient.last_name}`);

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ 
                success: true, 
                message: `Cleaned up all TT data for ${patient.first_name} ${patient.last_name}`,
                patient: {
                    id: patient.id,
                    name: `${patient.first_name} ${patient.last_name}`,
                    email: email,
                    patient_id: patient.patient_id
                }
            })
        };

    } catch (error) {
        console.error('Cleanup error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};
/**
 * Total Transformation Cleanup Patient v2
 * Properly removes patient from TT (not just their forms)
 * Uses the new cleanup_tt_patient_data function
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
        const { patient_id, email } = JSON.parse(event.body);

        // Need either patient_id or email
        if (!patient_id && !email) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing patient_id or email' })
            };
        }

        console.log(`Cleaning up TT data for patient: ${patient_id || email}`);

        let patientId = patient_id;
        let patient;

        // If only email provided, find the patient
        if (!patientId && email) {
            const { data: patientData, error: patientError } = await supabase
                .from('master_patients')
                .select('id, first_name, last_name, patient_id, email')
                .eq('email', email)
                .single();
            
            if (patientError || !patientData) {
                return {
                    statusCode: 404,
                    body: JSON.stringify({ error: 'Patient not found' })
                };
            }
            
            patient = patientData;
            patientId = patient.id;
        } else {
            // Get patient details
            const { data: patientData, error: patientError } = await supabase
                .from('master_patients')
                .select('id, first_name, last_name, patient_id, email')
                .eq('id', patientId)
                .single();
            
            if (patientError || !patientData) {
                return {
                    statusCode: 404,
                    body: JSON.stringify({ error: 'Patient not found' })
                };
            }
            
            patient = patientData;
        }

        console.log(`Found patient: ${patient.first_name} ${patient.last_name} (${patientId})`);

        // Call the new cleanup function
        const { data: cleanupResult, error: cleanupError } = await supabase
            .rpc('cleanup_tt_patient_data', { p_patient_id: patientId });

        if (cleanupError) {
            console.error('Cleanup function error:', cleanupError);
            throw new Error(`Cleanup failed: ${cleanupError.message}`);
        }

        if (!cleanupResult || !cleanupResult.success) {
            throw new Error(cleanupResult?.error || 'Cleanup failed without error message');
        }

        console.log(`Successfully cleaned up all TT data for ${patient.first_name} ${patient.last_name}`);
        console.log('Deletion counts:', cleanupResult.deleted_counts);

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ 
                success: true, 
                message: `Successfully removed ${patient.first_name} ${patient.last_name} from Total Transformation`,
                patient: {
                    id: patient.id,
                    name: `${patient.first_name} ${patient.last_name}`,
                    email: patient.email,
                    patient_id: patient.patient_id
                },
                deleted_counts: cleanupResult.deleted_counts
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
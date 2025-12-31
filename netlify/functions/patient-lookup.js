/**
 * Universal Patient Lookup Function
 * Searches for patients by email, phone, or client ID
 * Returns patient information from master database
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
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers: cors };
    }

    if (event.httpMethod !== 'POST' && event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers: cors,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        let identifier;
        let patientId;
        
        if (event.httpMethod === 'POST') {
            const body = JSON.parse(event.body);
            identifier = body.identifier || body.email || body.phone || body.client_id;
            patientId = body.patient_id;
        } else {
            // GET request
            identifier = event.queryStringParameters?.identifier || 
                        event.queryStringParameters?.email || 
                        event.queryStringParameters?.phone ||
                        event.queryStringParameters?.client_id;
            patientId = event.queryStringParameters?.patient_id;
        }

        if (!identifier && !patientId) {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Missing identifier. Please provide email, phone, client ID, or patient ID.' 
                })
            };
        }

        let patient;

        if (patientId) {
            // Direct lookup by patient ID
            console.log('Looking up patient by ID:', patientId);
            const { data, error } = await supabase
                .from('master_patients')
                .select('*')
                .eq('id', patientId)
                .single();

            if (error || !data) {
                return {
                    statusCode: 404,
                    headers: cors,
                    body: JSON.stringify({ 
                        error: 'Patient not found',
                        searched: patientId
                    })
                };
            }
            patient = data;
        } else {
            // Direct lookup by identifier using multiple methods
            console.log('Looking up patient with identifier:', identifier);
            let data, error;

            // Try email first
            if (identifier.includes('@')) {
                ({ data, error } = await supabase
                    .from('master_patients')
                    .select('*')
                    .eq('email', identifier)
                    .limit(1));
            }
            // Try phone number
            else if (/^\d/.test(identifier)) {
                const phoneQuery = identifier.replace(/\D/g, ''); // Remove non-digits
                // Get all patients and filter by cleaned phone numbers
                const { data: allPatients, error: phoneError } = await supabase
                    .from('master_patients')
                    .select('*')
                    .not('phone', 'is', null);
                
                if (!phoneError && allPatients) {
                    // Find patient by matching cleaned phone numbers
                    const matchingPatient = allPatients.find(patient => {
                        const cleanDbPhone = (patient.phone || '').replace(/\D/g, '');
                        return cleanDbPhone === phoneQuery;
                    });
                    
                    if (matchingPatient) {
                        data = [matchingPatient];
                        error = null;
                    } else {
                        data = [];
                        error = null;
                    }
                } else {
                    error = phoneError;
                    data = [];
                }
            }
            // Try client ID
            else if (identifier.toUpperCase().startsWith('BW')) {
                ({ data, error } = await supabase
                    .from('master_patients')
                    .select('*')
                    .eq('client_id', identifier.toUpperCase())
                    .limit(1));
            }
            // Try name search as fallback
            else {
                ({ data, error } = await supabase
                    .from('master_patients')
                    .select('*')
                    .or(`first_name.ilike.%${identifier}%,last_name.ilike.%${identifier}%`)
                    .limit(1));
            }

            if (error) {
                console.error('Lookup error:', error);
                throw error;
            }

            if (!data || data.length === 0) {
                return {
                    statusCode: 404,
                    headers: cors,
                    body: JSON.stringify({ 
                        error: 'Patient not found',
                        searched: identifier
                    })
                };
            }
            patient = data[0];
        }

        // Get additional information
        const additionalInfo = await getAdditionalPatientInfo(patient.id);

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                patient: {
                    ...patient,
                    ...additionalInfo
                }
            })
        };

    } catch (error) {
        console.error('Patient lookup error:', error);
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

async function getAdditionalPatientInfo(patientId) {
    const info = {};

    try {
        // Get recent services
        const { data: services } = await supabase
            .from('master_patient_services')
            .select('service_name, service_category, status, last_service_date')
            .eq('patient_id', patientId)
            .eq('status', 'active')
            .order('last_service_date', { ascending: false })
            .limit(5);

        info.recent_services = services || [];

        // Get recent notes
        const { data: notes } = await supabase
            .from('master_patient_notes')
            .select('note_date, note_type, note_text, is_alert')
            .eq('patient_id', patientId)
            .eq('is_alert', true)
            .order('note_date', { ascending: false })
            .limit(3);

        info.alerts = notes || [];

        // Check for TT enrollment
        const { data: ttData } = await supabase
            .from('tt_intakes')
            .select('id, created_at')
            .eq('patient_id', patientId)
            .single();

        info.tt_enrolled = !!ttData;
        info.tt_enrollment_date = ttData?.created_at;

        // Check for BioSync reports
        const { data: biosyncData } = await supabase
            .from('biosync_reports')
            .select('id, created_at')
            .eq('master_patient_id', patientId)
            .order('created_at', { ascending: false })
            .limit(1);

        info.has_biosync = biosyncData && biosyncData.length > 0;
        info.last_biosync_date = biosyncData?.[0]?.created_at;

    } catch (error) {
        console.error('Error fetching additional info:', error);
    }

    return info;
}
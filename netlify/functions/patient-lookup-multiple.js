/**
 * Patient Lookup - Multiple Results
 * Returns ALL patients matching a phone number for email verification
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
        const body = JSON.parse(event.body);
        const { phone, returnMultiple } = body;

        if (!phone) {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ error: 'Phone number required' })
            };
        }

        // Clean phone number - remove all non-digits
        const phoneClean = phone.replace(/\D/g, '');
        
        console.log('Looking up patients with phone:', phoneClean);

        // Get ALL patients with this phone number
        const { data, error } = await supabase
            .from('master_patients')
            .select('id, first_name, last_name, email, phone, client_id')
            .or(`phone.ilike.%${phoneClean}%,mobile_phone.ilike.%${phoneClean}%`)
            .order('last_name', { ascending: true });

        if (error) {
            console.error('Database error:', error);
            throw error;
        }

        // Filter to ensure phone actually matches (not just contains)
        const matchingPatients = (data || []).filter(patient => {
            const patientPhone = (patient.phone || '').replace(/\D/g, '');
            const patientMobile = (patient.mobile_phone || '').replace(/\D/g, '');
            return patientPhone === phoneClean || patientMobile === phoneClean;
        });

        console.log(`Found ${matchingPatients.length} patients with phone ${phoneClean}`);

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                patients: matchingPatients,
                count: matchingPatients.length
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
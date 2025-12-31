/**
 * Patient Lookup Function for Peptide Instructions
 * Searches for patients by email, phone, or patient ID
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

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
        const { identifier } = JSON.parse(event.body);

        if (!identifier) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'No search identifier provided' })
            };
        }

        const searchTerm = identifier.trim().toLowerCase();
        
        // Build query
        let query = supabase
            .from('master_patients')
            .select('id, first_name, last_name, email, phone, patient_type, first_visit_location')
            .limit(1);

        // Check if it's a UUID (patient ID)
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (uuidRegex.test(searchTerm)) {
            query = query.eq('id', searchTerm);
        } 
        // Check if it's an email
        else if (searchTerm.includes('@')) {
            query = query.ilike('email', searchTerm);
        }
        // Check if it's a phone number (remove non-digits for comparison)
        else if (searchTerm.match(/^\d{10,}$/)) {
            // Search by phone - handle different formats
            query = query.or(`phone.eq.${searchTerm},phone.eq.${formatPhone(searchTerm)}`);
        }
        // Otherwise search by phone with formatting
        else {
            const cleanPhone = searchTerm.replace(/\D/g, '');
            if (cleanPhone.length >= 10) {
                query = query.or(`phone.eq.${cleanPhone},phone.eq.${formatPhone(cleanPhone)}`);
            } else {
                // If not enough digits, try as partial match
                query = query.ilike('phone', `%${searchTerm}%`);
            }
        }

        const { data, error } = await query;

        if (error) {
            console.error('Database error:', error);
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Database query failed',
                    message: error.message 
                })
            };
        }

        if (!data || data.length === 0) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ 
                    success: false,
                    message: 'No patient found with that information' 
                })
            };
        }

        // Return the first matching patient
        const patient = data[0];
        
        // Log the lookup for audit purposes
        await supabase
            .from('audit_log')
            .insert({
                actor: 'Clinical Staff',
                action: 'PATIENT_LOOKUP',
                table_name: 'master_patients',
                row_pk: patient.id,
                after_data: {
                    search_term: identifier,
                    found: true,
                    purpose: 'peptide_instructions'
                }
            });

        return {
            statusCode: 200,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: true,
                patient: patient
            })
        };

    } catch (error) {
        console.error('Lookup error:', error);
        return {
            statusCode: 500,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                error: 'Internal server error',
                message: error.message 
            })
        };
    }
};

// Helper function to format phone numbers
function formatPhone(phone) {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
        return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }
    return cleaned;
}
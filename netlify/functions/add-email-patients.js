const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
    // Set CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json'
    };

    // Handle OPTIONS request
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers };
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
        const { patients } = JSON.parse(event.body);
        
        if (!patients || !Array.isArray(patients) || patients.length === 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'No patients provided' })
            };
        }

        // Check for existing emails first (case-insensitive)
        const emailsToCheck = patients.map(p => p.email);
        let existingEmails = [];
        
        for (const email of emailsToCheck) {
            const { data: existing } = await supabase
                .from('master_patients')
                .select('email')
                .ilike('email', email);
            
            if (existing && existing.length > 0) {
                existingEmails.push(email);
            }
        }
        
        // Filter out patients that already exist
        const newPatients = patients.filter(p => 
            !existingEmails.some(existing => existing.toLowerCase() === p.email.toLowerCase())
        );
        
        if (newPatients.length === 0) {
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ 
                    success: true,
                    message: 'All email addresses already exist in the system',
                    existingCount: existingEmails.length
                })
            };
        }
        
        // Add only new patients to master_patients table
        const { data, error } = await supabase
            .from('master_patients')
            .insert(newPatients)
            .select();

        if (error) {
            console.error('Error adding patients:', error);
            throw error;
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                success: true,
                patients: data,
                message: `Successfully added ${data.length} new patient(s)${existingEmails.length > 0 ? `. ${existingEmails.length} email(s) already existed and were skipped.` : ''}`,
                newCount: data.length,
                existingCount: existingEmails.length
            })
        };

    } catch (error) {
        console.error('Error in add-email-patients:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to add patients',
                details: error.message 
            })
        };
    }
};
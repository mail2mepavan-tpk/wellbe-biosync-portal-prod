const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabaseUrl = process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co';
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

exports.handler = async (event) => {
    // Handle CORS
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'GET, OPTIONS'
            },
            body: ''
        };
    }

    // Only allow GET
    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Get all messages
        const { data: messages, error } = await supabase
            .from('sms_messages')
            .select('*')
            .order('timestamp', { ascending: false });

        if (error) {
            console.error('Error fetching conversations:', error);
            throw error;
        }

        // Group by patient and get latest message
        const conversationsMap = new Map();
        
        for (const msg of messages) {
            if (!conversationsMap.has(msg.patient_id)) {
                // Try to get patient info from master_patients
                const { data: patient } = await supabase
                    .from('master_patients')
                    .select('first_name, last_name, phone')
                    .eq('id', msg.patient_id)
                    .single();

                conversationsMap.set(msg.patient_id, {
                    patient_id: msg.patient_id,
                    name: patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient',
                    phone_number: msg.phone_number,
                    last_message: msg.message,
                    timestamp: msg.timestamp,
                    direction: msg.direction
                });
            }
        }

        const conversations = Array.from(conversationsMap.values());

        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: true,
                data: conversations
            })
        };

    } catch (error) {
        console.error('Handler error:', error);
        
        return {
            statusCode: 500,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: false,
                error: error.message || 'Failed to fetch conversations'
            })
        };
    }
};
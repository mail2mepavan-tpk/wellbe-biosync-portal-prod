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
        const data = JSON.parse(event.body);
        
        if (data.action === 'search') {
            let patient = null;
            
            // Search for patient by email or phone
            if (data.email) {
                const { data: patients } = await supabase
                    .from('master_patients')
                    .select('*')
                    .ilike('email', data.email)
                    .single();
                
                patient = patients;
            } else if (data.phone) {
                // Clean phone number for search
                const cleanPhone = data.phone.replace(/\D/g, '');
                const { data: patients } = await supabase
                    .from('master_patients')
                    .select('*')
                    .or(`phone.ilike.%${cleanPhone}%,phone.ilike.%${data.phone}%`)
                    .single();
                
                patient = patients;
            }
            
            if (!patient) {
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({ 
                        patient: null,
                        history: [],
                        stats: {}
                    })
                };
            }
            
            // Get email history for this patient
            console.log('Searching for patient emails:', { 
                patient_id: patient.id, 
                patient_email: patient.email 
            });
            
            // Build query conditions more robustly
            let query = supabase
                .from('patient_email_history')
                .select('*');
            
            // Build OR conditions array
            const conditions = [];
            
            // Add patient_id condition if available
            if (patient.id) {
                conditions.push(`patient_id.eq.${patient.id}`);
            }
            
            // Add email conditions if available
            if (patient.email) {
                // Exact match
                conditions.push(`patient_email.eq.${patient.email}`);
                // Case-insensitive match
                conditions.push(`patient_email.ilike.${patient.email}`);
                // Also check for patient_name field if it exists
                const fullName = `${patient.first_name || ''} ${patient.last_name || ''}`.trim();
                if (fullName) {
                    conditions.push(`patient_name.ilike.%${fullName}%`);
                }
            }
            
            // Apply conditions if any exist
            if (conditions.length > 0) {
                query = query.or(conditions.join(','));
            }
            
            const { data: history, error: historyError } = await query
                .order('sent_at', { ascending: false });
            
            if (historyError) {
                console.error('Error fetching email history:', historyError);
            }
            
            console.log(`Found ${history?.length || 0} emails for patient ${patient.id}`);
            
            // Debug: log first few results to verify data structure
            if (history && history.length > 0) {
                console.log('Sample email record:', {
                    id: history[0].id,
                    patient_id: history[0].patient_id,
                    patient_email: history[0].patient_email,
                    subject: history[0].email_subject,
                    sent_at: history[0].sent_at
                });
            }
            
            // Calculate stats
            const stats = {
                total_emails: history?.length || 0,
                campaigns: new Set(history?.map(h => h.campaign_id).filter(id => id)).size,
                last_30_days: history?.filter(h => {
                    const sentDate = new Date(h.sent_at);
                    const thirtyDaysAgo = new Date();
                    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                    return sentDate >= thirtyDaysAgo;
                }).length || 0,
                templates_used: new Set(history?.map(h => h.template_used).filter(t => t)).size
            };
            
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ 
                    patient,
                    history: history || [],
                    stats
                })
            };
            
        } else if (data.action === 'get-email') {
            // Get specific email details
            const { data: email } = await supabase
                .from('patient_email_history')
                .select('*')
                .eq('id', data.emailId)
                .single();
            
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ email })
            };
            
        } else {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid action' })
            };
        }

    } catch (error) {
        console.error('Error in patient-email-history:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to process request',
                details: error.message 
            })
        };
    }
};
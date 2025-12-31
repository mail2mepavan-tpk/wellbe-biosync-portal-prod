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
        
        if (data.action === 'preview') {
            // Build query based on recipient type
            let query = supabase
                .from('master_patients')
                .select('id, first_name, last_name, email, first_visit_date, preferred_location')
                .eq('is_active', true)
                .not('email', 'is', null)
                .order('first_name', { ascending: true });

            // Handle individual emails separately
            if (data.recipientType === 'individual' && data.emails && data.emails.length > 0) {
                // Convert all emails to lowercase for case-insensitive search
                const lowercaseEmails = data.emails.map(email => email.toLowerCase());
                
                // First, get any existing patients (using ilike for case-insensitive)
                let existingPatients = [];
                for (const email of data.emails) {
                    // Try exact match first
                    const { data: patients, error } = await supabase
                        .from('master_patients')
                        .select('id, first_name, last_name, email, first_visit_date, preferred_location, is_active')
                        .ilike('email', email);
                    
                    if (error) {
                        console.error(`Error fetching patient for email ${email}:`, error);
                    }
                    
                    if (patients && patients.length > 0) {
                        console.log(`Found patient for ${email}:`, patients[0]);
                        existingPatients.push(...patients);
                    } else {
                        // Try partial match for incomplete emails (e.g., .co instead of .com)
                        const emailBase = email.substring(0, email.lastIndexOf('.'));
                        console.log(`No exact match for ${email}, trying partial match with base: ${emailBase}`);
                        
                        const { data: partialMatches, error: partialError } = await supabase
                            .from('master_patients')
                            .select('id, first_name, last_name, email, first_visit_date, preferred_location, is_active')
                            .ilike('email', `${emailBase}%`);
                        
                        if (partialMatches && partialMatches.length > 0) {
                            console.log(`Found partial match for ${email}:`, partialMatches[0]);
                            // Use the first partial match but update the email to the correct one
                            const patientWithCorrectEmail = { ...partialMatches[0], email: email };
                            existingPatients.push(patientWithCorrectEmail);
                        } else {
                            console.log(`No patient found for ${email} even with partial match`);
                        }
                    }
                }
                
                // Create a map of existing emails (lowercase for comparison)
                const existingEmailsLower = new Set((existingPatients || []).map(p => p.email.toLowerCase()));
                
                // Add placeholder entries for emails not in database
                const placeholderRecipients = data.emails
                    .filter(email => !existingEmailsLower.has(email.toLowerCase()))
                    .map(email => ({
                        id: null,
                        first_name: '',
                        last_name: '',
                        email: email,
                        first_visit_date: null,
                        preferred_location: null
                    }));
                
                // Return combined results
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({ 
                        recipients: [...(existingPatients || []), ...placeholderRecipients],
                        total: (existingPatients || []).length + placeholderRecipients.length
                    })
                };
            }

            // Handle other recipient types
            switch (data.recipientType) {
                case 'location':
                    if (data.location) {
                        query = query.eq('preferred_location', data.location);
                    }
                    break;
                    
                case 'date-range':
                    if (data.dateFrom && data.dateTo) {
                        query = query
                            .gte('first_visit_date', data.dateFrom)
                            .lte('first_visit_date', data.dateTo);
                    }
                    break;
                    
                case 'warm-leads':
                    // First, let's check total warm leads count for debugging
                    const { count: totalWarmLeads } = await supabase
                        .from('warm_leads')
                        .select('*', { count: 'exact', head: true });
                    
                    console.log('Total warm leads in database:', totalWarmLeads);
                    
                    // Check warm leads with emails
                    const { count: warmLeadsWithEmail } = await supabase
                        .from('warm_leads')
                        .select('*', { count: 'exact', head: true })
                        .not('email', 'is', null);
                    
                    console.log('Warm leads with email addresses:', warmLeadsWithEmail);
                    
                    // Fetch warm leads instead of master_patients
                    // Let's try without the lead_status filters first to see if that's the issue
                    const { data: warmLeads, error: warmLeadsError } = await supabase
                        .from('warm_leads')
                        .select('id, first_name, last_name, email, phone, created_at, lead_status')
                        .not('email', 'is', null)
                        .neq('email', '')  // Also exclude empty strings
                        .order('first_name', { ascending: true })
                        .limit(500);  // Increased limit to get all leads with emails
                    
                    if (warmLeadsError) {
                        console.error('Warm leads query error:', warmLeadsError);
                        throw warmLeadsError;
                    }
                    
                    console.log('Warm leads query result count:', warmLeads ? warmLeads.length : 0);
                    if (warmLeads && warmLeads.length > 0) {
                        console.log('Sample warm lead:', warmLeads[0]);
                        // Log unique lead_status values
                        const uniqueStatuses = [...new Set(warmLeads.map(lead => lead.lead_status))];
                        console.log('Unique lead_status values found:', uniqueStatuses);
                    }
                    
                    // Transform warm leads to match recipient format
                    const warmLeadRecipients = (warmLeads || []).map(lead => ({
                        id: lead.id,
                        first_name: lead.first_name,
                        last_name: lead.last_name,
                        email: lead.email,
                        first_visit_date: lead.created_at,
                        preferred_location: null
                    }));
                    
                    return {
                        statusCode: 200,
                        headers,
                        body: JSON.stringify({ 
                            recipients: warmLeadRecipients,
                            total: warmLeadRecipients.length
                        })
                    };
                    
                case 'all':
                    // No additional filters needed
                    break;
            }

            // Limit to 100 for preview
            query = query.limit(100);

            const { data: recipients, error } = await query;

            if (error) throw error;

            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ 
                    recipients: recipients || [],
                    total: recipients ? recipients.length : 0
                })
            };
        }

        return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'Invalid action' })
        };

    } catch (error) {
        console.error('Error handling recipient request:', error);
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
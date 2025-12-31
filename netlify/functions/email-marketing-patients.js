const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { action, filters, patientIds } = JSON.parse(event.body);
        
        if (!action) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Action is required' })
            };
        }

        let result;

        switch (action) {
            case 'get_patients_by_date_range':
                result = await getPatientsByDateRange(filters);
                break;
                
            case 'get_all_active_patients':
                result = await getAllActivePatients();
                break;
                
            case 'get_patients_by_ids':
                result = await getPatientsByIds(patientIds);
                break;
                
            case 'get_inactive_patients':
                result = await getInactivePatients(filters);
                break;
                
            case 'search_patients':
                result = await searchPatients(filters);
                break;
                
            default:
                return {
                    statusCode: 400,
                    body: JSON.stringify({ error: 'Invalid action' })
                };
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(result)
        };
        
    } catch (error) {
        console.error('Email marketing patients error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: 'Failed to fetch patient data',
                details: error.message 
            })
        };
    }
};

// Get patients by first visit date range
async function getPatientsByDateRange(filters) {
    const { dateFrom, dateTo } = filters;
    
    let query = supabase
        .from('master_patients')
        .select('id, first_name, last_name, email, phone, first_visit_date, last_visit_date, preferred_location')
        .not('email', 'is', null);
    
    if (dateFrom) {
        query = query.gte('first_visit_date', dateFrom);
    }
    if (dateTo) {
        query = query.lte('first_visit_date', dateTo);
    }
    
    // Exclude unsubscribed patients
    const { data: unsubscribed } = await supabase
        .from('email_unsubscribes')
        .select('email');
    
    const unsubscribedEmails = unsubscribed?.map(u => u.email) || [];
    
    if (unsubscribedEmails.length > 0) {
        query = query.not('email', 'in', `(${unsubscribedEmails.join(',')})`);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    
    return {
        patients: data || [],
        count: data?.length || 0
    };
}

// Get all active patients with valid emails
async function getAllActivePatients() {
    // Get unsubscribed emails first
    const { data: unsubscribed } = await supabase
        .from('email_unsubscribes')
        .select('email');
    
    const unsubscribedEmails = unsubscribed?.map(u => u.email) || [];
    
    let query = supabase
        .from('master_patients')
        .select('id, first_name, last_name, email, phone, first_visit_date, last_visit_date, preferred_location')
        .not('email', 'is', null)
        .order('last_visit_date', { ascending: false, nullsFirst: false });
    
    if (unsubscribedEmails.length > 0) {
        query = query.not('email', 'in', `(${unsubscribedEmails.join(',')})`);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    
    return {
        patients: data || [],
        count: data?.length || 0
    };
}

// Get specific patients by IDs
async function getPatientsByIds(patientIds) {
    if (!patientIds || patientIds.length === 0) {
        return { patients: [], count: 0 };
    }
    
    const { data, error } = await supabase
        .from('master_patients')
        .select('id, first_name, last_name, email, phone, first_visit_date, last_visit_date, preferred_location')
        .in('id', patientIds);
    
    if (error) throw error;
    
    return {
        patients: data || [],
        count: data?.length || 0
    };
}

// Get patients who haven't visited recently (win-back campaigns)
async function getInactivePatients(filters) {
    const { daysSinceLastVisit = 90 } = filters;
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysSinceLastVisit);
    
    // Get unsubscribed emails
    const { data: unsubscribed } = await supabase
        .from('email_unsubscribes')
        .select('email');
    
    const unsubscribedEmails = unsubscribed?.map(u => u.email) || [];
    
    let query = supabase
        .from('master_patients')
        .select('id, first_name, last_name, email, phone, first_visit_date, last_visit_date, preferred_location')
        .not('email', 'is', null)
        .lt('last_visit_date', cutoffDate.toISOString())
        .order('last_visit_date', { ascending: false });
    
    if (unsubscribedEmails.length > 0) {
        query = query.not('email', 'in', `(${unsubscribedEmails.join(',')})`);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    
    return {
        patients: data || [],
        count: data?.length || 0,
        cutoffDate: cutoffDate.toISOString()
    };
}

// Search patients by name or email
async function searchPatients(filters) {
    const { searchTerm } = filters;
    
    if (!searchTerm) {
        return { patients: [], count: 0 };
    }
    
    // Get unsubscribed emails
    const { data: unsubscribed } = await supabase
        .from('email_unsubscribes')
        .select('email');
    
    const unsubscribedEmails = unsubscribed?.map(u => u.email) || [];
    
    // Search in multiple fields
    let query = supabase
        .from('master_patients')
        .select('id, first_name, last_name, email, phone, first_visit_date, last_visit_date, preferred_location')
        .not('email', 'is', null)
        .or(`first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`);
    
    if (unsubscribedEmails.length > 0) {
        query = query.not('email', 'in', `(${unsubscribedEmails.join(',')})`);
    }
    
    const { data, error } = await query
        .limit(100);
    
    if (error) throw error;
    
    return {
        patients: data || [],
        count: data?.length || 0
    };
}
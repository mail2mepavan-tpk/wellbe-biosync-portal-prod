const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase with service role key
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
        const { action, ...data } = JSON.parse(event.body);
        
        if (!action) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Action is required' })
            };
        }

        let result;

        switch (action) {
            case 'create':
                result = await createList(data);
                break;
                
            case 'list':
                result = await getLists(data);
                break;
                
            case 'get':
                result = await getList(data.id);
                break;
                
            case 'update':
                result = await updateList(data.id, data);
                break;
                
            case 'delete':
                result = await deleteList(data.id);
                break;
                
            case 'updateCount':
                result = await updateListPatientCount(data.id);
                break;
                
            default:
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ error: 'Invalid action' })
                };
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify(result)
        };
        
    } catch (error) {
        console.error('List API error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to process list request',
                details: error.message 
            })
        };
    }
};

// Create a new list
async function createList(data) {
    const { data: list, error } = await supabase
        .from('email_lists')
        .insert([{
            name: data.name,
            description: data.description,
            list_type: data.list_type,
            criteria: data.criteria,
            created_by: data.created_by || 'admin',
            patient_count: 0
        }])
        .select()
        .single();

    if (error) throw error;

    // Update patient count after creation
    if (list.id) {
        await updateListPatientCount(list.id);
    }

    return { success: true, list };
}

// Get all lists
async function getLists(filters = {}) {
    let query = supabase
        .from('email_lists')
        .select('*')
        .order('created_at', { ascending: false });

    const { data, error } = await query;

    if (error) throw error;

    return { lists: data || [] };
}

// Get single list
async function getList(id) {
    const { data, error } = await supabase
        .from('email_lists')
        .select('*')
        .eq('id', id)
        .single();

    if (error) throw error;

    return { list: data };
}

// Update list
async function updateList(id, updates) {
    const { data, error } = await supabase
        .from('email_lists')
        .update({
            ...updates,
            updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

    if (error) throw error;

    return { success: true, list: data };
}

// Delete list
async function deleteList(id) {
    // First delete all list members
    await supabase
        .from('email_list_members')
        .delete()
        .eq('list_id', id);

    // Then delete the list
    const { error } = await supabase
        .from('email_lists')
        .delete()
        .eq('id', id);

    if (error) throw error;

    return { success: true };
}

// Update patient count for a list
async function updateListPatientCount(listId) {
    // Get the list details
    const { data: list, error: listError } = await supabase
        .from('email_lists')
        .select('*')
        .eq('id', listId)
        .single();

    if (listError) throw listError;

    let count = 0;

    // Count patients based on list criteria
    if (list.list_type === 'all_patients') {
        const { count: patientCount } = await supabase
            .from('master_patients')
            .select('*', { count: 'exact', head: true })
            .not('email', 'is', null);
        count = patientCount || 0;
    } else if (list.list_type === 'date_range' && list.criteria) {
        const { count: patientCount } = await supabase
            .from('master_patients')
            .select('*', { count: 'exact', head: true })
            .gte('first_visit_date', list.criteria.from_date)
            .lte('first_visit_date', list.criteria.to_date)
            .not('email', 'is', null);
        count = patientCount || 0;
    } else if (list.list_type === 'location' && list.criteria) {
        const { count: patientCount } = await supabase
            .from('master_patients')
            .select('*', { count: 'exact', head: true })
            .eq('preferred_location', list.criteria.location)
            .not('email', 'is', null);
        count = patientCount || 0;
    }

    // Update the count
    const { error: updateError } = await supabase
        .from('email_lists')
        .update({ patient_count: count })
        .eq('id', listId);

    if (updateError) throw updateError;

    return { success: true, count };
}
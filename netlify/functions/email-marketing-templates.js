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
                result = await createTemplate(data);
                break;
                
            case 'list':
                result = await listTemplates(data);
                break;
                
            case 'get':
                result = await getTemplate(data.id);
                break;
                
            case 'update':
                result = await updateTemplate(data.id, data);
                break;
                
            case 'delete':
                result = await deleteTemplate(data.id);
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
        console.error('Template API error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to process template request',
                details: error.message 
            })
        };
    }
};

// Create a new template
async function createTemplate(data) {
    const { data: template, error } = await supabase
        .from('email_templates')
        .insert([{
            name: data.name,
            description: data.description,
            template_type: data.template_type,
            subject: data.subject,
            html_content: data.html_content,
            text_content: data.text_content,
            signature: data.signature || '',
            created_by: data.created_by || 'admin',
            is_active: true
        }])
        .select()
        .single();

    if (error) throw error;

    return { success: true, template };
}

// List templates
async function listTemplates(filters = {}) {
    let query = supabase
        .from('email_templates')
        .select('*')
        .order('created_at', { ascending: false });

    if (filters.is_active !== undefined) {
        query = query.eq('is_active', filters.is_active);
    }

    if (filters.template_type) {
        query = query.eq('template_type', filters.template_type);
    }

    const { data, error } = await query;

    if (error) throw error;

    return { templates: data || [] };
}

// Get single template
async function getTemplate(id) {
    const { data, error } = await supabase
        .from('email_templates')
        .select('*')
        .eq('id', id)
        .single();

    if (error) throw error;

    return { template: data };
}

// Update template
async function updateTemplate(id, updates) {
    // Extract only the fields we want to update
    const allowedUpdates = {
        name: updates.name,
        description: updates.description,
        template_type: updates.template_type,
        subject: updates.subject,
        html_content: updates.html_content,
        text_content: updates.text_content,
        signature: updates.signature || '',
        updated_at: new Date().toISOString()
    };
    
    const { data, error } = await supabase
        .from('email_templates')
        .update(allowedUpdates)
        .eq('id', id)
        .select()
        .single();

    if (error) throw error;

    return { success: true, template: data };
}

// Delete template
async function deleteTemplate(id) {
    // Soft delete by setting is_active to false
    const { error } = await supabase
        .from('email_templates')
        .update({ is_active: false })
        .eq('id', id);

    if (error) throw error;

    return { success: true };
}
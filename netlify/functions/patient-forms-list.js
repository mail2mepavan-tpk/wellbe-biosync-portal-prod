/**
 * Patient Forms List Handler
 * Retrieves list of patient form submissions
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
        const { form_type, patient_id, date_filter, location, limit = 50, offset = 0, since } = JSON.parse(event.body || '{}');
        
        // Build query
        let query = supabase
            .from('patient_forms_view')
            .select('*');
        
        // Apply date filter
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        
        // Handle 'since' parameter for notification system
        if (since) {
            query = query.gt('submitted_at', since);
        } else if (date_filter === 'today') {
            // Get forms submitted today
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            
            query = query
                .gte('submitted_at', today.toISOString())
                .lt('submitted_at', tomorrow.toISOString());
                
        } else if (date_filter === 'week') {
            // Get forms from last 7 days
            const weekAgo = new Date(today);
            weekAgo.setDate(weekAgo.getDate() - 7);
            
            query = query.gte('submitted_at', weekAgo.toISOString());
            
        } else if (date_filter === 'month') {
            // Get forms from last 30 days
            const monthAgo = new Date(today);
            monthAgo.setDate(monthAgo.getDate() - 30);
            
            query = query.gte('submitted_at', monthAgo.toISOString());
        }
        
        // Apply other filters
        if (form_type) {
            query = query.eq('form_type', form_type);
        }
        
        if (patient_id) {
            query = query.eq('patient_id', patient_id);
        }
        
        if (location) {
            query = query.eq('location', location);
        }
        
        // Apply pagination
        query = query
            .order('submitted_at', { ascending: false })
            .range(offset, offset + limit - 1);
        
        const { data: forms, error, count } = await query;
        
        if (error) {
            console.error('Error fetching forms:', error);
            throw error;
        }
        
        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                forms: forms || [],
                total: count,
                limit,
                offset
            })
        };
        
    } catch (error) {
        console.error('Forms list error:', error);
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
/**
 * Patient Forms Debug Function
 * Provides detailed form submission data for debugging
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL || '',
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || ''
);

exports.handler = async (event, context) => {
    const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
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
        const { search, form_type, date, problems_only, limit = 100 } = JSON.parse(event.body);
        
        // Build query
        let query = supabase
            .from('patient_forms_view')
            .select('*')
            .order('submitted_at', { ascending: false })
            .limit(limit);
        
        // Apply filters
        if (search) {
            query = query.or(`patient_name.ilike.%${search}%,email.ilike.%${search}%`);
        }
        
        if (form_type) {
            query = query.eq('form_type', form_type);
        }
        
        if (date) {
            const startDate = new Date(date);
            startDate.setHours(0, 0, 0, 0);
            const endDate = new Date(date);
            endDate.setHours(23, 59, 59, 999);
            
            query = query
                .gte('submitted_at', startDate.toISOString())
                .lte('submitted_at', endDate.toISOString());
        }
        
        const { data: forms, error } = await query;
        
        if (error) throw error;
        
        // Process forms to identify problems
        let processedForms = forms.map(form => {
            const fieldCount = form.form_data ? Object.keys(form.form_data).length : 0;
            const hasRawData = !!form.raw_data;
            const issues = [];
            
            if (fieldCount < 20) issues.push('low_field_count');
            if (!hasRawData) issues.push('no_raw_data');
            if (!form.form_type || form.form_type === 'unknown') issues.push('unknown_form_type');
            
            return {
                ...form,
                field_count: fieldCount,
                has_raw_data: hasRawData,
                issues: issues
            };
        });
        
        // Filter for problems only if requested
        if (problems_only) {
            processedForms = processedForms.filter(form => form.issues.length > 0);
        }
        
        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                forms: processedForms,
                total: processedForms.length
            })
        };
        
    } catch (error) {
        console.error('Debug function error:', error);
        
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
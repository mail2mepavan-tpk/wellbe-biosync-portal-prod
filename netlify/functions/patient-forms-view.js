/**
 * Patient Forms View Handler
 * Retrieves individual patient form submission details
 */

const { createClient } = require('@supabase/supabase-js');

// Check if environment variables are set
if (!process.env.SUPABASE_URL || !(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)) {
    console.error('Missing Supabase environment variables');
}

const supabase = createClient(
    process.env.SUPABASE_URL || '',
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || ''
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
        const { form_id } = JSON.parse(event.body);
        
        if (!form_id) {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ error: 'Form ID is required' })
            };
        }
        
        console.log('Fetching form with ID:', form_id);
        
        // Get form details - try patient_forms table directly first
        let { data: form, error } = await supabase
            .from('patient_forms')
            .select('*')
            .eq('id', form_id)
            .single();
        
        // If not found in patient_forms, try patient_forms_view if it exists
        if (error && error.code === 'PGRST116') {
            const { data: viewForm, error: viewError } = await supabase
                .from('patient_forms_view')
                .select('*')
                .eq('id', form_id)
                .single();
            
            if (!viewError) {
                form = viewForm;
                error = null;
            }
        }
        
        if (error) {
            console.error('Supabase error fetching form:', error);
            return {
                statusCode: 404,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Form not found',
                    details: error.message,
                    form_id: form_id
                })
            };
        }
        
        if (!form) {
            console.error('No form found with ID:', form_id);
            return {
                statusCode: 404,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Form not found',
                    form_id: form_id
                })
            };
        }
        
        console.log('Form found:', form.form_type, form.patient_name);
        
        // Get the patient's full address information from master_patients if needed
        if (form.patient_id) {
            const { data: patient } = await supabase
                .from('master_patients')
                .select('address, city, state, zip_code')
                .eq('id', form.patient_id)
                .single();
                
            if (patient) {
                // Add patient address info to the form object
                form.address = patient.address;
                form.city = patient.city;
                form.state = patient.state;
                form.zip_code = patient.zip_code;
            }
        }
        
        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                form
            })
        };
        
    } catch (error) {
        console.error('Form view error:', error);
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
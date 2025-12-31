const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);

    if (!supabaseUrl || !supabaseServiceKey) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Missing configuration' })
        };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    try {
        const { intakeId, patientId, formData, notes } = JSON.parse(event.body);

        if (!intakeId || !patientId || !formData) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        // Get current intake
        const { data: currentIntake, error: fetchError } = await supabase
            .from('tt_intakes')
            .select('*')
            .eq('id', intakeId)
            .single();

        if (fetchError || !currentIntake) {
            throw new Error('Current intake not found');
        }

        // Mark current version as not current
        const { error: updateError } = await supabase
            .from('tt_intakes')
            .update({ is_current_version: false })
            .eq('patient_id', patientId)
            .eq('is_current_version', true);

        if (updateError) throw updateError;

        // Create new version
        const newVersion = {
            patient_id: patientId,
            form_data: formData,
            processing_status: 'complete',
            version_number: (currentIntake.version_number || 1) + 1,
            is_current_version: true,
            parent_intake_id: currentIntake.parent_intake_id || currentIntake.id,
            version_notes: notes || 'Updated via report editor',
            created_by: 'staff' // In production, get from auth
        };

        const { data: newIntake, error: createError } = await supabase
            .from('tt_intakes')
            .insert(newVersion)
            .select()
            .single();

        if (createError) throw createError;

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com',
            },
            body: JSON.stringify({ 
                success: true, 
                message: 'New version created successfully',
                intake: newIntake
            })
        };

    } catch (error) {
        console.error('Error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com',
            },
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};
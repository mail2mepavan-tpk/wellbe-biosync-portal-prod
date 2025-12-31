/**
 * Unified Patient Forms List Handler
 * Retrieves forms from both patient_forms and biosync_reports tables
 * This ensures BioSync forms show up in the master patient database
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
        
        // Initialize results array
        let allForms = [];
        
        // Query 1: Get regular patient forms
        // Note: Using patient_forms_view instead of patient_forms table directly
        // because the view includes patient_name from the master_patients join
        let patientFormsQuery = supabase
            .from('patient_forms_view')
            .select('*');
        
        // Apply filters to patient_forms query
        if (patient_id) {
            patientFormsQuery = patientFormsQuery.eq('patient_id', patient_id);
        }
        
        if (location) {
            patientFormsQuery = patientFormsQuery.eq('location', location);
        }
        
        if (form_type && form_type !== 'biosync' && form_type !== 'biosync_assessment') {
            patientFormsQuery = patientFormsQuery.eq('form_type', form_type);
        }
        
        // Apply date filters
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        
        if (since) {
            patientFormsQuery = patientFormsQuery.gt('submitted_at', since);
        } else if (date_filter === 'today') {
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            patientFormsQuery = patientFormsQuery
                .gte('submitted_at', today.toISOString())
                .lt('submitted_at', tomorrow.toISOString());
        } else if (date_filter === 'week') {
            const weekAgo = new Date(today);
            weekAgo.setDate(weekAgo.getDate() - 7);
            patientFormsQuery = patientFormsQuery.gte('submitted_at', weekAgo.toISOString());
        } else if (date_filter === 'month') {
            const monthAgo = new Date(today);
            monthAgo.setDate(monthAgo.getDate() - 30);
            patientFormsQuery = patientFormsQuery.gte('submitted_at', monthAgo.toISOString());
        }
        
        const { data: patientForms, error: pfError } = await patientFormsQuery;
        
        if (!pfError && patientForms) {
            // Transform patient_forms data to unified format
            const transformedPatientForms = patientForms.map(form => {
                // The view already provides patient_name from the join
                let patientName = form.patient_name;
                
                // Fallback: If still no name, try to extract from form_data JSON
                if (!patientName && form.form_data) {
                    const formData = form.form_data;
                    const firstName = formData.first_name || formData.firstName || formData['First Name'] || '';
                    const lastName = formData.last_name || formData.lastName || formData['Last Name'] || '';
                    if (firstName || lastName) {
                        patientName = `${firstName} ${lastName}`.trim();
                    }
                }
                
                // Extract email from form_data if needed
                let email = form.email;
                if (!email && form.form_data) {
                    email = form.form_data.email || form.form_data.Email || '';
                }
                
                return {
                    id: form.id,
                    patient_id: form.patient_id,
                    patient_name: patientName || 'Unknown Patient',
                    email: email,
                    form_type: form.form_type,
                    form_name: form.form_name || form.form_type,
                    submitted_at: form.submitted_at || form.created_at,
                    status: form.status || 'completed',
                    location: form.location || form.preferred_location,
                    source_table: 'patient_forms'
                };
            });
            allForms = allForms.concat(transformedPatientForms);
        }
        
        // Query 2: Check biosync_reports table (legacy forms)
        if (!form_type || form_type === 'biosync' || form_type === 'biosync_assessment') {
            let biosyncQuery = supabase
                .from('biosync_reports')
                .select('*');
            
            if (patient_id) {
                // Try to match by patient_id or by name/email
                const { data: patient } = await supabase
                    .from('master_patients')
                    .select('first_name, last_name, email')
                    .eq('id', patient_id)
                    .single();
                
                if (patient) {
                    biosyncQuery = biosyncQuery.or(`patient_name.ilike.%${patient.first_name}%,patient_email.eq.${patient.email}`);
                }
            }
            
            const { data: biosyncReports } = await biosyncQuery;
            
            if (biosyncReports) {
                const transformedBiosync = biosyncReports.map(report => ({
                    id: report.id,
                    patient_id: report.master_patient_id || patient_id,
                    patient_name: report.patient_name,
                    email: report.patient_email,
                    form_type: 'biosync',
                    form_name: 'BioSync Health Assessment',
                    submitted_at: report.created_at,
                    status: report.report_status || 'completed',
                    location: report.location,
                    source_table: 'biosync_reports'
                }));
                allForms = allForms.concat(transformedBiosync);
            }
        }

        // Query 3: Check tt_intakes table
        if (!form_type || form_type === 'tt_intake' || form_type === 'total_transformation') {
            let ttQuery = supabase
                .from('tt_intakes')
                .select('*');
            
            if (patient_id) {
                ttQuery = ttQuery.eq('patient_id', patient_id);
            }
            
            const { data: ttIntakes } = await ttQuery;
            
            if (ttIntakes) {
                const transformedTT = ttIntakes.map(intake => ({
                    id: intake.id,
                    patient_id: intake.patient_id,
                    patient_name: `${intake.first_name || ''} ${intake.last_name || ''}`.trim(),
                    email: intake.email,
                    form_type: 'tt_intake',
                    form_name: 'Total Transformation Intake',
                    submitted_at: intake.created_at,
                    status: intake.status || 'completed',
                    location: intake.location,
                    source_table: 'tt_intakes'
                }));
                allForms = allForms.concat(transformedTT);
            }
        }
        
        // Sort all forms by submission date (newest first)
        allForms.sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));
        
        // Apply pagination
        const paginatedForms = allForms.slice(offset, offset + limit);
        
        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                forms: paginatedForms,
                total: allForms.length,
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
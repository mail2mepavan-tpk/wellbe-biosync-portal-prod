const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Missing configuration' })
        };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    try {
        // Get TT enrolled patients without intakes
        const { data: patients, error: pError } = await supabase
            .from('master_patients')
            .select('*')
            .not('tt_enrollment_status', 'is', null);

        if (pError) throw pError;

        const results = [];

        for (const patient of patients) {
            // Check if they have intakes
            const { data: existingIntakes } = await supabase
                .from('tt_intakes')
                .select('id')
                .eq('patient_id', patient.id);

            if (!existingIntakes || existingIntakes.length === 0) {
                // Create intake based on email
                let formData = {
                    first_name: patient.first_name,
                    last_name: patient.last_name,
                    email: patient.email,
                    phone: patient.phone,
                    preferred_location: patient.preferred_location || 'Birmingham',
                    submitted_at: new Date().toISOString()
                };

                // Add specific data based on patient
                if (patient.email === 'transformest@gmail.com') {
                    formData = {
                        ...formData,
                        height_inches: 70,
                        weight_lbs: 180,
                        body_fat_percentage: 25,
                        medical_conditions: 'None reported',
                        medications: 'None',
                        supplements: 'Multivitamin',
                        goals: 'Total body transformation - lose weight, gain muscle, improve health',
                        motivation: '10',
                        sleep_quality: 'Good',
                        stress_level: 'Moderate',
                        activity_level: 'Moderate',
                        dietary_preferences: 'No restrictions',
                        allergies: 'None',
                        previous_programs: 'None',
                        lifestyle_notes: 'Ready to start transformation journey',
                        dob: '1990-01-01'
                    };
                } else if (patient.email === 'test1transform@infinitymgtsys.com') {
                    formData = {
                        ...formData,
                        height_inches: 72,
                        weight_lbs: 190,
                        body_fat_percentage: 28,
                        medical_conditions: 'None',
                        medications: 'None',
                        supplements: 'Protein powder, creatine',
                        goals: 'Build muscle, lose body fat, improve energy levels',
                        motivation: '9',
                        sleep_quality: 'Fair',
                        stress_level: 'High',
                        activity_level: 'Low',
                        dietary_preferences: 'Low carb preference',
                        allergies: 'None',
                        previous_programs: 'Tried keto diet',
                        lifestyle_notes: 'Work stress affecting sleep and exercise routine',
                        dob: '1985-06-15'
                    };
                } else if (patient.email === 'cozzetto@infinitymgtsys.com') {
                    formData = {
                        ...formData,
                        height_inches: 71,
                        weight_lbs: 185,
                        body_fat_percentage: 26,
                        medical_conditions: 'Mild hypertension',
                        medications: 'Lisinopril 10mg',
                        supplements: 'Omega-3, Vitamin D',
                        goals: 'Lower blood pressure naturally, lose 20 lbs, increase energy',
                        motivation: '8',
                        sleep_quality: 'Poor',
                        stress_level: 'Very High',
                        activity_level: 'Sedentary',
                        dietary_preferences: 'Mediterranean diet interest',
                        allergies: 'Shellfish',
                        previous_programs: 'Weight Watchers, CrossFit',
                        lifestyle_notes: 'Long work hours, frequent travel, need flexible program',
                        dob: '1975-03-22'
                    };
                } else {
                    // Generic data for other patients
                    formData = {
                        ...formData,
                        height_inches: 70,
                        weight_lbs: 180,
                        medical_conditions: 'None',
                        medications: 'None',
                        goals: 'Total body transformation',
                        motivation: '8',
                        dob: '1990-01-01'
                    };
                }

                const intakeData = {
                    patient_id: patient.id,
                    form_data: formData,
                    processing_status: 'complete',
                    version_number: 1,
                    is_current_version: true
                };

                const { data: newIntake, error: createError } = await supabase
                    .from('tt_intakes')
                    .insert(intakeData)
                    .select();

                if (createError) {
                    results.push({
                        patient: `${patient.first_name} ${patient.last_name}`,
                        email: patient.email,
                        status: 'error',
                        error: createError.message
                    });
                } else {
                    results.push({
                        patient: `${patient.first_name} ${patient.last_name}`,
                        email: patient.email,
                        status: 'created',
                        intake_id: newIntake[0].id
                    });
                }
            } else {
                results.push({
                    patient: `${patient.first_name} ${patient.last_name}`,
                    email: patient.email,
                    status: 'exists',
                    intake_count: existingIntakes.length
                });
            }
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                success: true,
                results: results,
                message: `Processed ${patients.length} patients`
            })
        };

    } catch (error) {
        console.error('Error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};
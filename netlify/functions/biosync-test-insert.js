/**
 * BioSync Test Insert - Test if patient_forms table works
 */

const { createClient } = require('@supabase/supabase-js');

const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || 
                   process.env.SUPABASE_SERVICE_ROLE_KEY || 
                   process.env.SUPABASE_ANON_KEY;

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  supabaseKey || ''
);

function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

exports.handler = async (event, context) => {
    try {
        // Test basic table access
        console.log('Testing patient_forms table access...');
        
        const { data: existingForms, error: selectError } = await supabase
            .from('patient_forms')
            .select('id, form_type')
            .limit(1);
        
        if (selectError) {
            return {
                statusCode: 500,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    test: 'FAILED',
                    step: 'SELECT_TEST',
                    error: selectError.message,
                    details: selectError
                })
            };
        }
        
        console.log('Select test passed, attempting insert...');
        
        // Create test patient first
        const testPatientId = generateUUID();
        const testFormId = generateUUID();
        const testData = {
            first_name: 'Test',
            last_name: 'User',
            email: 'test@example.com',
            phone: '123-456-7890'
        };
        
        // First create a test patient
        const { error: patientError } = await supabase
            .from('master_patients')
            .insert({
                id: testPatientId,
                first_name: 'Test',
                last_name: 'User',
                email: 'test@example.com',
                phone: '123-456-7890',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            });
        
        if (patientError) {
            return {
                statusCode: 500,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    test: 'FAILED',
                    step: 'PATIENT_CREATE',
                    error: patientError.message,
                    details: patientError
                })
            };
        }
        
        console.log('Test patient created, attempting form insert...');
        
        // Now test form insert with valid patient_id
        const { error: insertError } = await supabase
            .from('patient_forms')
            .insert({
                id: testFormId,
                patient_id: testPatientId, // Use valid patient ID
                form_type: 'biosync',
                form_data: testData,
                uploaded_files: [],
                submitted_at: new Date().toISOString(),
                status: 'completed',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            });
        
        if (insertError) {
            return {
                statusCode: 500,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    test: 'FAILED',
                    step: 'INSERT_TEST',
                    error: insertError.message,
                    details: insertError,
                    testFormId
                })
            };
        }
        
        console.log('Insert test passed, cleaning up...');
        
        // Clean up test records
        await supabase
            .from('patient_forms')
            .delete()
            .eq('id', testFormId);
            
        await supabase
            .from('master_patients')
            .delete()
            .eq('id', testPatientId);
        
        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                test: 'PASSED',
                message: 'patient_forms table is working correctly',
                existingFormsCount: existingForms?.length || 0,
                testFormId: testFormId
            })
        };
        
    } catch (error) {
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                test: 'FAILED',
                step: 'GENERAL_ERROR',
                error: error.message,
                stack: error.stack
            })
        };
    }
};
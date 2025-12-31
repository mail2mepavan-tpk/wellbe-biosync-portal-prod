// Debug function to test each step of tt-generate-week
const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
    const results = {
        step: null,
        error: null,
        data: {},
        timing: {}
    };
    
    const startTime = Date.now();
    
    try {
        // Step 1: Check environment
        results.step = 'env_check';
        results.data.env = {
            hasSupabaseUrl: !!process.env.SUPABASE_URL,
            hasSupabaseKey: !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY),
            skipAI: process.env.TT_SKIP_AI
        };
        results.timing.env_check = Date.now() - startTime;
        
        // Step 2: Parse body
        results.step = 'parse_body';
        const body = JSON.parse(event.body || "{}");
        results.data.body = {
            patient_id: body.patient_id,
            week_number: body.week_number,
            skip_ai: body.skip_ai
        };
        results.timing.parse_body = Date.now() - startTime;
        
        // Step 3: Create Supabase client
        results.step = 'create_client';
        const clientStart = Date.now();
        const supabase = createClient(
            process.env.SUPABASE_URL,
            (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
        );
        results.timing.create_client = Date.now() - clientStart;
        
        // Step 4: Test basic query
        results.step = 'test_query';
        const queryStart = Date.now();
        const { data: testData, error: testError } = await supabase
            .from('master_patients')
            .select('id')
            .limit(1);
        results.timing.test_query = Date.now() - queryStart;
        
        if (testError) {
            results.error = `Test query failed: ${testError.message}`;
            return {
                statusCode: 500,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(results)
            };
        }
        
        // Step 5: Patient lookup
        results.step = 'patient_lookup';
        const patientStart = Date.now();
        const { data: patient, error: patientErr } = await supabase
            .from("master_patients")
            .select("id, first_name, last_name")
            .eq("id", body.patient_id)
            .maybeSingle();
        results.timing.patient_lookup = Date.now() - patientStart;
        
        if (patientErr) {
            results.error = `Patient lookup failed: ${patientErr.message}`;
        } else {
            results.data.patient = patient ? {
                found: true,
                name: `${patient.first_name} ${patient.last_name}`
            } : { found: false };
        }
        
        // Step 6: Intake lookup
        if (patient && !results.error) {
            results.step = 'intake_lookup';
            const intakeStart = Date.now();
            const { data: intake, error: intakeErr } = await supabase
                .from("tt_intakes")
                .select("id, patient_id, created_at")
                .eq("patient_id", body.patient_id)
                .order("created_at", { ascending: false })
                .limit(1)
                .maybeSingle();
            results.timing.intake_lookup = Date.now() - intakeStart;
            
            if (intakeErr) {
                results.error = `Intake lookup failed: ${intakeErr.message}`;
            } else {
                results.data.intake = intake ? {
                    found: true,
                    id: intake.id,
                    created_at: intake.created_at
                } : { found: false };
            }
        }
        
        // Step 7: Test insert (if everything else works)
        if (!results.error && results.data.patient?.found && results.data.intake?.found) {
            results.step = 'test_insert';
            const insertStart = Date.now();
            
            const testPlan = {
                patient_id: body.patient_id,
                week_number: 99, // Use 99 to avoid conflicts
                lab_date: null,
                bloodwork_insights: { test: true },
                daily_structure: { test: true },
                created_by: "debug",
                is_current: false,
                version: 1
            };
            
            const { data: inserted, error: insertErr } = await supabase
                .from("tt_structured_plans")
                .insert(testPlan)
                .select("id")
                .maybeSingle();
            
            results.timing.test_insert = Date.now() - insertStart;
            
            if (insertErr) {
                results.error = `Test insert failed: ${insertErr.message}`;
            } else {
                results.data.test_insert = {
                    success: true,
                    id: inserted?.id
                };
                
                // Clean up test record
                if (inserted?.id) {
                    await supabase
                        .from("tt_structured_plans")
                        .delete()
                        .eq("id", inserted.id);
                }
            }
        }
        
        results.timing.total = Date.now() - startTime;
        results.step = 'complete';
        
        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(results)
        };
        
    } catch (err) {
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                step: results.step,
                error: err.message,
                stack: err.stack,
                data: results.data,
                timing: results.timing
            })
        };
    }
};
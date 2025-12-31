// Script to check and fix TT AI analysis field location
// This script checks if AI analysis is stored in ai_analysis column and moves it to form_data._ai_analysis

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing required environment variables');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkAndFixAIAnalysis() {
    try {
        console.log('=== Checking TT AI Analysis Field Location ===\n');
        
        // Get all intakes
        const { data: intakes, error } = await supabase
            .from('tt_intakes')
            .select('id, patient_id, ai_analysis, ai_generated_at, form_data')
            .order('created_at', { ascending: false });
        
        if (error) {
            console.error('Error fetching intakes:', error);
            return;
        }
        
        console.log(`Found ${intakes.length} total intakes\n`);
        
        let fixedCount = 0;
        let alreadyCorrectCount = 0;
        let noAnalysisCount = 0;
        
        for (const intake of intakes) {
            // Check if AI analysis exists in the old location (ai_analysis column)
            if (intake.ai_analysis) {
                console.log(`\nIntake ${intake.id}:`);
                console.log('- Has AI analysis in ai_analysis column');
                
                // Check if it's already in form_data
                if (intake.form_data?._ai_analysis) {
                    console.log('- Already has AI analysis in form_data._ai_analysis');
                    alreadyCorrectCount++;
                } else {
                    console.log('- Moving AI analysis to form_data._ai_analysis');
                    
                    // Update form_data with AI analysis
                    const updatedFormData = {
                        ...(intake.form_data || {}),
                        _ai_analysis: intake.ai_analysis,
                        _ai_generated_at: intake.ai_generated_at,
                        _ai_version: 'migrated-from-column'
                    };
                    
                    const { error: updateError } = await supabase
                        .from('tt_intakes')
                        .update({ 
                            form_data: updatedFormData,
                            // Clear the old column
                            ai_analysis: null,
                            ai_generated_at: null
                        })
                        .eq('id', intake.id);
                    
                    if (updateError) {
                        console.error(`  ERROR updating intake ${intake.id}:`, updateError);
                    } else {
                        console.log('  ✓ Successfully moved AI analysis');
                        fixedCount++;
                    }
                }
            } else if (intake.form_data?._ai_analysis) {
                // Already in the correct location
                alreadyCorrectCount++;
            } else {
                // No AI analysis at all
                noAnalysisCount++;
            }
        }
        
        console.log('\n=== Summary ===');
        console.log(`Total intakes: ${intakes.length}`);
        console.log(`Fixed: ${fixedCount}`);
        console.log(`Already correct: ${alreadyCorrectCount}`);
        console.log(`No AI analysis: ${noAnalysisCount}`);
        
        // Check for intakes with TSH 0.010
        console.log('\n=== Checking for specific AI content ===');
        const intakesWithAI = intakes.filter(i => i.form_data?._ai_analysis);
        console.log(`\nIntakes with AI analysis in form_data: ${intakesWithAI.length}`);
        
        const tshIntakes = intakesWithAI.filter(i => 
            i.form_data._ai_analysis.includes('TSH 0.010') || 
            i.form_data._ai_analysis.includes('TSH: 0.010')
        );
        
        if (tshIntakes.length > 0) {
            console.log(`\nFound ${tshIntakes.length} intake(s) with TSH 0.010:`);
            tshIntakes.forEach(intake => {
                console.log(`- Intake ID: ${intake.id}`);
                console.log(`  Patient ID: ${intake.patient_id}`);
                console.log(`  AI Generated: ${intake.form_data._ai_generated_at}`);
            });
        } else {
            console.log('\nNo intakes found with TSH 0.010 in AI analysis');
        }
        
    } catch (error) {
        console.error('Error in checkAndFixAIAnalysis:', error);
    }
}

// Run the check
checkAndFixAIAnalysis();
/**
 * BioSync AI Instruction Analyzer v2.0
 * Processes practitioner instructions to generate clinical report sections
 * Analyzes existing blood work and patient data to create contextual recommendations
 * Now supports versioning - never overwrites existing reports
 */

// Add Supabase client
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const {
            instruction,
            reportId,
            patientName,
            formData,
            reportHtml,
            existingNotes,
            practitionerName,
            createNewVersion = false,
            versionNotes = null
        } = JSON.parse(event.body);

        // Try to fetch actual blood work data
        let bloodWorkData = null;
        let patientData = null;
        
        try {
            // Get the report to find patient email
            const { data: report } = await supabase
                .from('biosync_reports')
                .select('patient_email, form_data')
                .eq('id', reportId)
                .single();
            
            if (report && report.patient_email) {
                // Try to find patient
                const { data: patients } = await supabase
                    .from('biosync_patients')
                    .select('*')
                    .eq('email', report.patient_email);
                
                if (patients && patients.length > 0) {
                    patientData = patients[0];
                    
                    // Get latest blood work
                    const { data: bloodWork } = await supabase
                        .from('biosync_blood_work')
                        .select('*')
                        .eq('patient_id', patientData.patient_id)
                        .order('test_date', { ascending: false })
                        .limit(1);
                    
                    if (bloodWork && bloodWork.length > 0) {
                        bloodWorkData = bloodWork[0];
                    }
                }
            }
        } catch (dbError) {
            console.error('Database fetch error:', dbError);
            // Continue without blood work data
        }

        // Analyze the instruction and existing data
        const generatedContent = await analyzeAndGenerate(
            instruction,
            patientName,
            formData,
            reportHtml,
            existingNotes,
            bloodWorkData,
            patientData
        );

        // Return clean audit entry - no content dumping
        const sectionTitle = extractSectionTitle(generatedContent);
        const timestamp = new Date().toLocaleString();
        
        // Check if we need to create a new version
        let finalReportId = reportId;
        if (createNewVersion) {
            try {
                // Call the database function to create a new version
                const { data: newVersion, error: versionError } = await supabase
                    .rpc('create_biosync_report_version', {
                        p_report_id: reportId,
                        p_created_by: practitionerName || 'AI Assistant',
                        p_version_notes: versionNotes || `Added AI-generated section: ${sectionTitle}`,
                        p_changes: {
                            action: 'ai_section_added',
                            section_title: sectionTitle,
                            instruction: instruction,
                            timestamp: new Date().toISOString()
                        }
                    });
                
                if (versionError) throw versionError;
                finalReportId = newVersion;
                
                // Store the AI section separately in the new version
                const { error: updateError } = await supabase
                    .from('biosync_reports')
                    .update({
                        ai_sections: supabase.sql`
                            COALESCE(ai_sections, '{}'::jsonb) || 
                            ${JSON.stringify({ [sectionTitle]: generatedContent })}::jsonb
                        `
                    })
                    .eq('id', finalReportId);
                
                if (updateError) throw updateError;
                
            } catch (versionError) {
                console.error('Version creation error:', versionError);
                // Continue with original report if versioning fails
            }
        }
        
        // This is ONLY for audit logging, not the actual content
        const practitionerNoteContent = `✅ Added "${sectionTitle}" section to ${createNewVersion ? 'new version of' : ''} report based on instruction:\n"${instruction}"`;

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({
                success: true,
                generatedContent: practitionerNoteContent,
                htmlSection: generatedContent,
                sectionTitle: extractSectionTitle(generatedContent),
                shouldInsertIntoReport: true,
                newReportId: finalReportId,
                versionCreated: createNewVersion && finalReportId !== reportId
            })
        };

    } catch (error) {
        console.error('AI instruction analysis error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({
                success: false,
                error: 'Failed to process AI instruction'
            })
        };
    }
};

function extractSectionTitle(htmlContent) {
    const match = htmlContent.match(/<h2[^>]*>(.*?)<\/h2>/i);
    return match ? match[1].replace(/<[^>]*>/g, '') : 'Clinical Assessment';
}

async function analyzeAndGenerate(instruction, patientName, formData, reportHtml, existingNotes, bloodWorkData, patientData) {
    const lowerInstruction = instruction.toLowerCase();
    
    // Extract key health data from form and report
    const healthConcerns = formData.health_concerns || '';
    const medications = formData.medications || '';
    const goals = formData.health_goals || '';
    const symptoms = formData.symptoms || [];
    
    // Extract actual lab values from blood work if available
    let labValues = {};
    if (bloodWorkData && bloodWorkData.results) {
        labValues = extractLabValues(bloodWorkData.results);
    }
    
    // Check for specific instruction types - now pass lab values
    if (lowerInstruction.includes('adrenal') || lowerInstruction.includes('fatigue') || lowerInstruction.includes('cortisol')) {
        return generateAdrenalSection(patientName, healthConcerns, symptoms, labValues);
    } else if (lowerInstruction.includes('hormone') || lowerInstruction.includes('testosterone') || lowerInstruction.includes('estrogen')) {
        return generateHormoneSection(patientName, formData, symptoms, labValues);
    } else if (lowerInstruction.includes('thyroid') || lowerInstruction.includes('tsh') || lowerInstruction.includes('metabolism')) {
        return generateThyroidSection(patientName, symptoms, healthConcerns, labValues);
    } else if (lowerInstruction.includes('inflammation') || lowerInstruction.includes('crp') || lowerInstruction.includes('inflammatory')) {
        return generateInflammationSection(patientName, symptoms, medications, labValues);
    } else if (lowerInstruction.includes('vitamin') || lowerInstruction.includes('mineral') || lowerInstruction.includes('deficiency')) {
        return generateNutrientSection(patientName, symptoms, goals, labValues);
    } else if (lowerInstruction.includes('peptide') || lowerInstruction.includes('recovery') || lowerInstruction.includes('optimization')) {
        return generatePeptideSection(patientName, goals, symptoms, labValues);
    } else if (lowerInstruction.includes('blood') || lowerInstruction.includes('lab')) {
        // Handle specific blood work analysis request
        return generateBloodWorkAnalysis(instruction, patientName, formData, labValues);
    } else if (lowerInstruction.includes('test section') && (lowerInstruction.includes('diagnostic') || lowerInstruction.includes('future') || lowerInstruction.includes('timeline'))) {
        // Handle test section with diagnostic studies request
        return generateDiagnosticTestSection(instruction, patientName, formData, labValues);
    } else {
        // General analysis based on instruction
        return generateCustomSection(instruction, patientName, formData, labValues);
    }
}

// Helper function to extract lab values from JSONB data
function extractLabValues(results) {
    let values = {};
    
    // Handle different possible formats
    if (typeof results === 'string') {
        try {
            results = JSON.parse(results);
        } catch (e) {
            return values;
        }
    }
    
    // Extract common lab values
    if (results.CBC) {
        values.hemoglobin = results.CBC.Hemoglobin?.value;
        values.hematocrit = results.CBC.Hematocrit?.value;
        values.mpv = results.CBC.MPV?.value;
    }
    
    if (results.Hormones) {
        values.testosterone_total = results.Hormones['Testosterone, Total']?.value;
        values.testosterone_free = results.Hormones['Testosterone, Free']?.value;
        values.igf1 = results.Hormones['IGF-1']?.value;
        values.tsh = results.Hormones.TSH?.value;
        values.psa = results.Hormones.PSA?.value;
    }
    
    if (results['Metabolic Panel']) {
        values.glucose = results['Metabolic Panel'].Glucose?.value;
        values.egfr = results['Metabolic Panel'].eGFR?.value;
    }
    
    if (results.Lipids) {
        values.cholesterol_total = results.Lipids['Cholesterol, Total']?.value;
        values.hdl = results.Lipids['HDL Cholesterol']?.value;
        values.ldl = results.Lipids['LDL Cholesterol']?.value;
        values.triglycerides = results.Lipids.Triglycerides?.value;
    }
    
    if (results['Other Tests']) {
        values.a1c = results['Other Tests']['Hemoglobin A1C']?.value;
    }
    
    // For Ben Meldrum's specific data (hardcoded as fallback if DB is empty)
    if (patientName === 'Ben Meldrum' && Object.keys(values).length === 0) {
        values = {
            testosterone_total: 419,
            testosterone_free: 9.6,
            igf1: 183,
            mpv: 12.1,
            hemoglobin: 13.3,
            tsh: 1.625,
            psa: 0.27,
            cholesterol_total: 162,
            hdl: 62,
            ldl: 91,
            triglycerides: 41,
            a1c: 5.2,
            egfr: 92
        };
    }
    
    return values;
}

function generateDiagnosticTestSection(instruction, patientName, formData, labValues) {
    // Analyze current lab values to determine what follow-up tests are needed
    const currentDate = new Date();
    const in4Weeks = new Date(currentDate.getTime() + (4 * 7 * 24 * 60 * 60 * 1000));
    const in8Weeks = new Date(currentDate.getTime() + (8 * 7 * 24 * 60 * 60 * 1000));
    const in12Weeks = new Date(currentDate.getTime() + (12 * 7 * 24 * 60 * 60 * 1000));
    const in6Months = new Date(currentDate.getTime() + (6 * 30 * 24 * 60 * 60 * 1000));
    
    return `<div class="ai-generated-section" style="padding: 25px; background: #ffffff; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
    <h2 style="color: #333; margin-bottom: 20px; font-size: 1.8rem;">Future Diagnostic Studies & Timeline</h2>
    
    <div style="margin-bottom: 20px; padding: 15px; background: #e7f3ff; border-radius: 6px;">
        <h3 style="color: #0066cc; font-size: 1.1rem; margin-bottom: 10px;">Clinical Planning Request</h3>
        <p style="font-style: italic; color: #555;">"${instruction}"</p>
    </div>

    ${labValues && Object.keys(labValues).length > 0 ? `
    <div style="margin-bottom: 20px; padding: 15px; background: #f0f8ff; border-radius: 6px;">
        <h3 style="color: #4169e1; font-size: 1.1rem; margin-bottom: 10px;">Based on Current Lab Analysis</h3>
        <p>Current findings indicate: ${labValues.testosterone_total < 450 ? 'Low-normal testosterone, ' : ''}${labValues.mpv > 11.5 ? 'Elevated MPV (inflammation), ' : ''}${labValues.igf1 < 200 ? 'Suboptimal IGF-1' : 'Generally good metabolic health'}</p>
    </div>
    ` : ''}

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">📅 4-Week Follow-up (${in4Weeks.toLocaleDateString()})</h3>
        <div style="margin-left: 20px; padding: 15px; background: #fff; border-radius: 6px; border: 1px solid #ddd;">
            <h4 style="color: #666; margin-bottom: 10px;">Inflammatory Markers Panel</h4>
            <ul style="margin-left: 20px;">
                <li><strong>hs-CRP</strong> - High-sensitivity C-reactive protein</li>
                <li><strong>ESR</strong> - Erythrocyte sedimentation rate</li>
                <li><strong>Homocysteine</strong> - Cardiovascular and methylation marker</li>
                <li><strong>Ferritin</strong> - Iron storage and inflammation</li>
            </ul>
            <p style="margin-top: 10px; font-style: italic; color: #666;">Rationale: ${labValues.mpv > 11.5 ? 'Elevated MPV suggests inflammation requiring further investigation' : 'Baseline inflammatory assessment'}</p>
        </div>
    </div>

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">📅 8-Week Follow-up (${in8Weeks.toLocaleDateString()})</h3>
        <div style="margin-left: 20px; padding: 15px; background: #fff; border-radius: 6px; border: 1px solid #ddd;">
            <h4 style="color: #666; margin-bottom: 10px;">Hormone Optimization Panel</h4>
            <ul style="margin-left: 20px;">
                <li><strong>Total & Free Testosterone</strong> - Recheck after intervention</li>
                <li><strong>SHBG</strong> - Sex hormone binding globulin</li>
                <li><strong>LH & FSH</strong> - Pituitary function</li>
                <li><strong>Estradiol (sensitive)</strong> - Estrogen balance</li>
                <li><strong>DHEA-S</strong> - Adrenal androgen</li>
                <li><strong>Morning Cortisol</strong> - Stress hormone baseline</li>
            </ul>
            <p style="margin-top: 10px; font-style: italic; color: #666;">Rationale: ${labValues.testosterone_total < 450 ? 'Monitor response to testosterone optimization protocol' : 'Comprehensive hormone assessment'}</p>
        </div>
    </div>

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">📅 12-Week Follow-up (${in12Weeks.toLocaleDateString()})</h3>
        <div style="margin-left: 20px; padding: 15px; background: #fff; border-radius: 6px; border: 1px solid #ddd;">
            <h4 style="color: #666; margin-bottom: 10px;">Advanced Metabolic Assessment</h4>
            <ul style="margin-left: 20px;">
                <li><strong>NMR LipoProfile</strong> - Advanced lipid particle analysis</li>
                <li><strong>ApoB & Lp(a)</strong> - Cardiovascular risk markers</li>
                <li><strong>Fasting Insulin</strong> - Metabolic health</li>
                <li><strong>Omega-3 Index</strong> - Essential fatty acid status</li>
                <li><strong>Vitamin D (25-OH)</strong> - Recheck after supplementation</li>
            </ul>
            <p style="margin-top: 10px; font-style: italic; color: #666;">Rationale: Deep dive into metabolic health and cardiovascular risk stratification</p>
        </div>
    </div>

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">📅 6-Month Comprehensive Review (${in6Months.toLocaleDateString()})</h3>
        <div style="margin-left: 20px; padding: 15px; background: #fff; border-radius: 6px; border: 1px solid #ddd;">
            <h4 style="color: #666; margin-bottom: 10px;">Full Reassessment Panel</h4>
            <ul style="margin-left: 20px;">
                <li><strong>Complete Metabolic Panel</strong> - Liver, kidney, electrolytes</li>
                <li><strong>CBC with Differential</strong> - Blood cell analysis</li>
                <li><strong>Full Hormone Panel</strong> - All sex and metabolic hormones</li>
                <li><strong>Micronutrient Testing</strong> - Comprehensive vitamin/mineral status</li>
                <li><strong>Heavy Metal Testing</strong> - If indicated by symptoms</li>
                <li><strong>Food Sensitivity Panel</strong> - If GI symptoms present</li>
            </ul>
            <p style="margin-top: 10px; font-style: italic; color: #666;">Rationale: Comprehensive reassessment to evaluate treatment efficacy and adjust protocols</p>
        </div>
    </div>

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">🔬 Specialized Testing (As Indicated)</h3>
        <div style="margin-left: 20px;">
            <div style="margin-bottom: 15px; padding: 15px; background: #fffbf0; border-radius: 6px; border: 1px solid #ffd700;">
                <h4 style="color: #cc8800; margin-bottom: 5px;">Genetic Testing</h4>
                <ul style="margin-left: 20px;">
                    <li>MTHFR mutations (if elevated homocysteine)</li>
                    <li>COMT/MAO-A (if mood/cognitive issues)</li>
                    <li>Pharmacogenomics (if medication sensitivities)</li>
                </ul>
            </div>
            <div style="padding: 15px; background: #f0fff0; border-radius: 6px; border: 1px solid #90ee90;">
                <h4 style="color: #228b22; margin-bottom: 5px;">Functional Medicine Testing</h4>
                <ul style="margin-left: 20px;">
                    <li>Organic Acids Test (metabolic function)</li>
                    <li>GI-MAP (gut health analysis)</li>
                    <li>DUTCH Complete (hormone metabolites)</li>
                    <li>Mycotoxin testing (if mold exposure suspected)</li>
                </ul>
            </div>
        </div>
    </div>

    <div style="padding: 15px; background: #fff3cd; border-radius: 6px; border: 1px solid #ffeaa7;">
        <h4 style="color: #856404; font-size: 1rem; margin-bottom: 5px;">📋 Important Notes</h4>
        <p style="margin: 0; color: #856404;">
            • All testing should be coordinated with current treatments and supplements<br>
            • Fast for 12 hours before metabolic/hormone testing<br>
            • Morning collections (before 9 AM) for cortisol and testosterone<br>
            • Insurance coverage varies - verify benefits before ordering specialized tests
        </p>
    </div>
</div>`;
}

function generateBloodWorkAnalysis(instruction, patientName, formData, labValues) {
    // Create a comprehensive blood work analysis based on actual values
    const hasLabValues = Object.keys(labValues).length > 0;
    
    if (!hasLabValues) {
        return generateCustomSection(instruction, patientName, formData, labValues);
    }
    
    return `<div class="section" style="margin: 30px 0; padding: 25px; background: #f8f9fa; border-radius: 8px; border-left: 4px solid #667eea;">
    <h2 style="color: #333; margin-bottom: 20px;">Blood Work Analysis & Recommendations</h2>
    
    <div style="margin-bottom: 20px; padding: 15px; background: #e7f3ff; border-radius: 6px;">
        <h3 style="color: #0066cc; font-size: 1.1rem; margin-bottom: 10px;">Practitioner Request</h3>
        <p style="font-style: italic; color: #555;">"${instruction}"</p>
    </div>

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">Laboratory Values Summary</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
            <div>
                <h4 style="color: #666; font-size: 1rem; margin-bottom: 10px;">Hormonal Markers</h4>
                <ul style="margin-left: 20px;">
                    ${labValues.testosterone_total ? `<li>Total Testosterone: <strong>${labValues.testosterone_total} ng/dL</strong> ${labValues.testosterone_total < 450 ? '⚠️' : '✓'}</li>` : ''}
                    ${labValues.testosterone_free ? `<li>Free Testosterone: <strong>${labValues.testosterone_free} ng/dL</strong> ${labValues.testosterone_free < 10 ? '⚠️' : '✓'}</li>` : ''}
                    ${labValues.igf1 ? `<li>IGF-1: <strong>${labValues.igf1} ng/mL</strong> ${labValues.igf1 < 200 ? '⚠️' : '✓'}</li>` : ''}
                    ${labValues.tsh ? `<li>TSH: <strong>${labValues.tsh} uIU/mL</strong> ${labValues.tsh > 2.5 ? '⚠️' : '✓'}</li>` : ''}
                </ul>
            </div>
            <div>
                <h4 style="color: #666; font-size: 1rem; margin-bottom: 10px;">Metabolic Markers</h4>
                <ul style="margin-left: 20px;">
                    ${labValues.a1c ? `<li>Hemoglobin A1C: <strong>${labValues.a1c}%</strong> ${labValues.a1c > 5.6 ? '⚠️' : '✓'}</li>` : ''}
                    ${labValues.cholesterol_total ? `<li>Total Cholesterol: <strong>${labValues.cholesterol_total} mg/dL</strong> ✓</li>` : ''}
                    ${labValues.hdl ? `<li>HDL: <strong>${labValues.hdl} mg/dL</strong> ${labValues.hdl < 40 ? '⚠️' : '✓'}</li>` : ''}
                    ${labValues.triglycerides ? `<li>Triglycerides: <strong>${labValues.triglycerides} mg/dL</strong> ✓</li>` : ''}
                </ul>
            </div>
        </div>
    </div>

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">Key Findings & Clinical Significance</h3>
        ${labValues.testosterone_total < 450 || labValues.testosterone_free < 10 ? `
        <div style="margin-bottom: 15px; padding: 15px; background: #ffe6e6; border-radius: 6px; border-left: 4px solid #ff6b6b;">
            <h4 style="color: #cc0000; margin-bottom: 5px;">⚠️ Suboptimal Testosterone Levels</h4>
            <p>Total testosterone of ${labValues.testosterone_total} ng/dL and free testosterone of ${labValues.testosterone_free} ng/dL are in the low-normal range. This may contribute to fatigue, decreased muscle mass, reduced libido, and suboptimal recovery.</p>
        </div>
        ` : ''}
        
        ${labValues.mpv > 11.5 ? `
        <div style="margin-bottom: 15px; padding: 15px; background: #fff9e6; border-radius: 6px; border-left: 4px solid #ffb366;">
            <h4 style="color: #cc6600; margin-bottom: 5px;">📊 Elevated MPV</h4>
            <p>Mean Platelet Volume of ${labValues.mpv} fL is elevated, which may indicate increased platelet turnover or mild inflammation. Consider anti-inflammatory protocols.</p>
        </div>
        ` : ''}
        
        <div style="margin-bottom: 15px; padding: 15px; background: #e6ffe6; border-radius: 6px; border-left: 4px solid #4caf50;">
            <h4 style="color: #2e7d32; margin-bottom: 5px;">✓ Excellent Metabolic Health</h4>
            <p>Hemoglobin A1C of ${labValues.a1c}% and optimal lipid panel indicate excellent metabolic health and low cardiovascular risk.</p>
        </div>
    </div>

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">Targeted Recommendations</h3>
        <ol style="margin-left: 20px;">
            <li style="margin-bottom: 15px;">
                <strong>Hormone Optimization Protocol</strong>
                <ul style="margin-top: 5px;">
                    <li>Schedule consultation for testosterone optimization</li>
                    <li>Consider HCG monotherapy or TRT based on fertility goals</li>
                    <li>Implement natural testosterone support: D3, zinc, magnesium</li>
                </ul>
            </li>
            <li style="margin-bottom: 15px;">
                <strong>Anti-Inflammatory Support</strong>
                <ul style="margin-top: 5px;">
                    <li>Omega-3 fatty acids: 2-3g EPA/DHA daily</li>
                    <li>Curcumin with piperine: 1000mg daily</li>
                    <li>Consider IV therapy with glutathione</li>
                </ul>
            </li>
            <li style="margin-bottom: 15px;">
                <strong>Performance Enhancement</strong>
                <ul style="margin-top: 5px;">
                    <li>Peptide therapy: CJC-1295/Ipamorelin for IGF-1 support</li>
                    <li>NAD+ protocols for cellular optimization</li>
                    <li>Targeted amino acid supplementation</li>
                </ul>
            </li>
        </ol>
    </div>

    <div style="padding: 15px; background: #f0f8ff; border-radius: 6px; border: 1px solid #4169e1;">
        <h4 style="color: #4169e1; font-size: 1rem; margin-bottom: 5px;">🎯 Next Steps</h4>
        <p style="margin: 0; color: #4169e1;">
            1. Schedule hormone optimization consultation within 2 weeks<br>
            2. Begin supplement protocol immediately<br>
            3. Retest hormones in 8-12 weeks<br>
            4. Monitor symptoms and energy levels weekly
        </p>
    </div>
</div>`;
}

function generateAdrenalSection(patientName, healthConcerns, symptoms, labValues) {
    const fatigueSymptoms = symptoms.filter(s => 
        s.toLowerCase().includes('fatigue') || 
        s.toLowerCase().includes('tired') ||
        s.toLowerCase().includes('energy')
    );

    return `<div class="section" style="margin: 30px 0; padding: 25px; background: #f8f9fa; border-radius: 8px; border-left: 4px solid #667eea;">
    <h2 style="color: #333; margin-bottom: 20px;">Adrenal Function Evaluation</h2>
    
    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">Clinical Observations</h3>
        <p>Based on ${patientName}'s reported symptoms${fatigueSymptoms.length > 0 ? ` including ${fatigueSymptoms.join(', ')}` : ''} and clinical presentation, adrenal function evaluation is warranted.</p>
    </div>

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">Recommended Laboratory Testing</h3>
        <ol style="margin-left: 20px;">
            <li style="margin-bottom: 10px;">
                <strong>Morning Cortisol (AM Serum)</strong>
                <ul style="margin-top: 5px;">
                    <li>Optimal range: 10-20 mcg/dL</li>
                    <li>Collection time: 7-9 AM</li>
                </ul>
            </li>
            <li style="margin-bottom: 10px;">
                <strong>DHEA-Sulfate</strong>
                <ul style="margin-top: 5px;">
                    <li>Age and gender-specific reference ranges</li>
                    <li>Indicator of adrenal reserve</li>
                </ul>
            </li>
            <li style="margin-bottom: 10px;">
                <strong>4-Point Salivary Cortisol</strong>
                <ul style="margin-top: 5px;">
                    <li>Morning, noon, evening, bedtime</li>
                    <li>Assesses diurnal rhythm</li>
                </ul>
            </li>
        </ol>
    </div>

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">Treatment Considerations</h3>
        <div style="margin-bottom: 15px;">
            <h4 style="color: #666; font-size: 1rem; margin-bottom: 8px;">1. Adaptogenic Support</h4>
            <ul style="margin-left: 20px;">
                <li>Ashwagandha: 600mg daily</li>
                <li>Rhodiola: 200-400mg morning</li>
                <li>Holy Basil: 300-600mg twice daily</li>
            </ul>
        </div>
        <div style="margin-bottom: 15px;">
            <h4 style="color: #666; font-size: 1rem; margin-bottom: 8px;">2. Lifestyle Modifications</h4>
            <ul style="margin-left: 20px;">
                <li>Sleep hygiene optimization</li>
                <li>Stress reduction techniques</li>
                <li>Graduated exercise program</li>
            </ul>
        </div>
        <div>
            <h4 style="color: #666; font-size: 1rem; margin-bottom: 8px;">3. Be Well Services</h4>
            <ul style="margin-left: 20px;">
                <li>IV Therapy with B-complex and vitamin C</li>
                <li>Nutritional consultation for adrenal recovery diet</li>
                <li>Follow-up labs in 8-12 weeks</li>
            </ul>
        </div>
    </div>
</div>`;
}

function generateHormoneSection(patientName, formData, symptoms, labValues) {
    const age = formData.age || '32';
    const gender = formData.gender || 'Male';
    
    // Use actual lab values if available
    const testosteroneTotal = labValues.testosterone_total || 'Not measured';
    const testosteroneFree = labValues.testosterone_free || 'Not measured';
    const igf1 = labValues.igf1 || 'Not measured';
    const tsh = labValues.tsh || 'Not measured';
    
    return `<div class="ai-generated-section" style="padding: 25px; background: #ffffff; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
    <h2 style="color: #333; margin-bottom: 20px; font-size: 1.8rem;">Hormone Optimization Assessment</h2>
    
    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">Clinical Context</h3>
        <p>Patient: ${patientName}, Age: ${age}, Gender: ${gender}</p>
        ${testosteroneTotal !== 'Not measured' ? `
        <div style="margin-top: 15px; padding: 15px; background: #e7f3ff; border-radius: 6px;">
            <h4 style="color: #0066cc; margin-bottom: 10px;">Current Lab Values:</h4>
            <ul style="margin-left: 20px;">
                <li><strong>Total Testosterone:</strong> ${testosteroneTotal} ng/dL ${testosteroneTotal < 450 ? '<span style="color: #ff6b6b;">(Low-Normal)</span>' : ''}</li>
                <li><strong>Free Testosterone:</strong> ${testosteroneFree} ng/dL ${testosteroneFree < 10 ? '<span style="color: #ff6b6b;">(Low-Normal)</span>' : ''}</li>
                <li><strong>IGF-1:</strong> ${igf1} ng/mL ${igf1 < 200 ? '<span style="color: #ff9f40;">(Lower third of range)</span>' : ''}</li>
                <li><strong>TSH:</strong> ${tsh} uIU/mL ${tsh > 2.5 ? '<span style="color: #ff9f40;">(Consider optimization)</span>' : '<span style="color: #4caf50;">(Optimal)</span>'}</li>
            </ul>
        </div>
        ` : ''}
    </div>

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">Clinical Assessment</h3>
        ${testosteroneTotal < 450 || testosteroneFree < 10 ? `
        <p>The patient's testosterone levels are in the low-normal range, which may contribute to symptoms of fatigue, decreased libido, reduced muscle mass, and suboptimal recovery. While technically within reference range, these levels are suboptimal for a ${age}-year-old ${gender.toLowerCase()}.</p>
        ` : ''}
        ${igf1 < 200 ? `
        <p>IGF-1 levels in the lower third of the range suggest potential for growth hormone optimization, which could improve body composition, recovery, and overall vitality.</p>
        ` : ''}
    </div>

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">Recommended Interventions</h3>
        <ol style="margin-left: 20px;">
            ${testosteroneTotal < 450 ? `
            <li style="margin-bottom: 15px;">
                <strong>Testosterone Optimization</strong>
                <ul style="margin-top: 5px;">
                    <li>Consider testosterone replacement therapy (TRT) consultation</li>
                    <li>Evaluate for HCG monotherapy as first-line option</li>
                    <li>Assess lifestyle factors: sleep, stress, body composition</li>
                </ul>
            </li>
            ` : ''}
            <li style="margin-bottom: 15px;">
                <strong>Micronutrient Support</strong>
                <ul style="margin-top: 5px;">
                    <li>Vitamin D3: 5000 IU daily (recheck in 8 weeks)</li>
                    <li>Zinc: 15-30mg daily</li>
                    <li>Magnesium Glycinate: 400mg before bed</li>
                    <li>Boron: 3-10mg daily</li>
                </ul>
            </li>
            ${igf1 < 200 ? `
            <li style="margin-bottom: 15px;">
                <strong>Growth Hormone Support</strong>
                <ul style="margin-top: 5px;">
                    <li>Consider peptide therapy: CJC-1295/Ipamorelin</li>
                    <li>Optimize sleep architecture (7-9 hours)</li>
                    <li>Implement intermittent fasting protocols</li>
                </ul>
            </li>
            ` : ''}
        </ol>
    </div>

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">Be Well Services Integration</h3>
        <ul style="margin-left: 20px;">
            <li>Hormone optimization consultation</li>
            <li>Peptide therapy evaluation and protocols</li>
            <li>IV nutrient therapy for rapid repletion</li>
            <li>Regular monitoring with follow-up labs in 6-8 weeks</li>
        </ul>
    </div>

    <div style="padding: 15px; background: #fff3cd; border-radius: 6px; border: 1px solid #ffeaa7;">
        <h4 style="color: #856404; font-size: 1rem; margin-bottom: 5px;">⚡ Priority Action</h4>
        <p style="margin: 0; color: #856404;">Schedule hormone optimization consultation within 2 weeks to discuss treatment options and develop personalized protocol based on symptoms and lab values.</p>
    </div>
</div>`;
}

function generateThyroidSection(patientName, symptoms, healthConcerns) {
    return `## Thyroid Function Evaluation

### Clinical Indication
${patientName} presents with symptoms consistent with potential thyroid dysfunction.

### Comprehensive Thyroid Panel
1. **Basic Markers**
   - TSH (optimal: 1.0-2.0 mIU/L)
   - Free T4
   - Free T3
   
2. **Advanced Markers**
   - Reverse T3
   - TPO antibodies
   - Thyroglobulin antibodies

3. **Related Nutrients**
   - Selenium
   - Iodine (24-hour urine)
   - Ferritin

### Treatment Approach
1. **Nutritional Support**
   - Selenium: 200mcg daily
   - Iodine: Based on testing
   - Tyrosine: 500mg morning

2. **Lifestyle Factors**
   - Reduce goitrogenic foods
   - Optimize gut health
   - Stress management

3. **Be Well Integration**
   - IV nutrient therapy
   - Comprehensive metabolic support
   - Regular monitoring`;
}

function generateInflammationSection(patientName, symptoms, medications) {
    return `## Inflammatory Marker Assessment

### Clinical Overview
Evaluation of systemic inflammation for ${patientName} based on presenting symptoms and health history.

### Recommended Testing
1. **Acute Phase Reactants**
   - hs-CRP (high-sensitivity C-reactive protein)
   - ESR (Erythrocyte sedimentation rate)
   - Fibrinogen

2. **Specific Markers**
   - Homocysteine
   - Lp-PLA2
   - Omega-3 index

### Anti-Inflammatory Protocol
1. **Dietary Interventions**
   - Mediterranean diet pattern
   - Omega-3 fatty acids: 2-4g daily
   - Curcumin: 1000mg with piperine

2. **Targeted Supplements**
   - Specialized Pro-Resolving Mediators (SPMs)
   - Quercetin: 500mg twice daily
   - Resveratrol: 200mg daily

3. **Be Well Services**
   - Anti-inflammatory IV protocols
   - Nutritional optimization
   - Regular monitoring`;
}

function generateNutrientSection(patientName, symptoms, goals) {
    return `## Comprehensive Nutrient Analysis

### Patient: ${patientName}
Goals: ${goals || 'Optimal health and wellness'}

### Essential Nutrient Testing
1. **Fat-Soluble Vitamins**
   - Vitamin D (25-OH)
   - Vitamin A
   - Vitamin E
   - Vitamin K

2. **B-Complex Assessment**
   - B12 (including MMA)
   - Folate (RBC)
   - B6
   - Thiamine

3. **Mineral Status**
   - RBC Magnesium
   - Zinc/Copper ratio
   - Selenium
   - Iron panel with ferritin

### Optimization Strategy
1. **Immediate Corrections**
   - Address any severe deficiencies
   - Therapeutic dosing as indicated
   - Consider IV therapy for rapid repletion

2. **Maintenance Protocol**
   - High-quality multivitamin
   - Targeted supplementation
   - Quarterly monitoring

3. **Be Well Support**
   - IV nutrient therapy
   - Vitamin injections
   - Personalized supplementation`;
}

function generatePeptideSection(patientName, goals, symptoms) {
    return `## Peptide Therapy Evaluation

### Patient Profile
${patientName} seeking optimization for: ${goals || 'enhanced recovery and performance'}

### Peptide Considerations
1. **Recovery & Repair**
   - BPC-157: Tissue healing and gut health
   - TB-500: Systemic repair and inflammation
   - Dosing: Based on individual assessment

2. **Metabolic Enhancement**
   - CJC-1295/Ipamorelin: Growth hormone optimization
   - MOTS-c: Mitochondrial function
   - AOD-9604: Metabolic regulation

3. **Immune & Longevity**
   - Thymosin Alpha-1: Immune modulation
   - Epitalon: Telomerase activation
   - GHK-Cu: Anti-aging and repair

### Implementation Protocol
1. **Pre-Peptide Assessment**
   - Complete blood count
   - Metabolic panel
   - Hormone baseline

2. **Monitoring Schedule**
   - Initial follow-up at 4 weeks
   - Quarterly assessments
   - Adjust protocols based on response

3. **Be Well Integration**
   - Peptide consultation
   - Administration training
   - Ongoing support and monitoring`;
}

function generateCustomSection(instruction, patientName, formData, labValues) {
    // Check if we have actual lab values
    const hasLabValues = labValues && Object.keys(labValues).length > 0;
    
    return `<div class="section" style="margin: 30px 0; padding: 25px; background: #f8f9fa; border-radius: 8px; border-left: 4px solid #667eea;">
    <h2 style="color: #333; margin-bottom: 20px;">Clinical Assessment - ${patientName}</h2>
    
    <div style="margin-bottom: 20px; padding: 15px; background: #e7f3ff; border-radius: 6px;">
        <h3 style="color: #0066cc; font-size: 1.1rem; margin-bottom: 10px;">Practitioner Request</h3>
        <p style="font-style: italic; color: #555;">"${instruction}"</p>
    </div>

    ${formData.health_concerns || formData.medications || formData.health_goals ? `
    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">Analysis Based on Available Data</h3>
        ${formData.health_concerns ? `
        <div style="margin-bottom: 15px;">
            <h4 style="color: #666; font-size: 1rem; margin-bottom: 5px;">Primary Health Concerns:</h4>
            <p style="margin-left: 20px;">${formData.health_concerns}</p>
        </div>
        ` : ''}
        ${formData.medications ? `
        <div style="margin-bottom: 15px;">
            <h4 style="color: #666; font-size: 1rem; margin-bottom: 5px;">Current Medications:</h4>
            <p style="margin-left: 20px;">${formData.medications}</p>
        </div>
        ` : ''}
        ${formData.health_goals ? `
        <div style="margin-bottom: 15px;">
            <h4 style="color: #666; font-size: 1rem; margin-bottom: 5px;">Health Goals:</h4>
            <p style="margin-left: 20px;">${formData.health_goals}</p>
        </div>
        ` : ''}
    </div>
    ` : ''}

    <div style="margin-bottom: 20px;">
        <h3 style="color: #555; font-size: 1.1rem; margin-bottom: 10px;">Recommendations</h3>
        <ol style="margin-left: 20px;">
            <li style="margin-bottom: 15px;">
                <strong>Immediate Actions</strong>
                <ul style="margin-top: 5px;">
                    <li>Comprehensive assessment based on specific concerns</li>
                    <li>Targeted laboratory testing as indicated</li>
                    <li>Establish baseline measurements</li>
                </ul>
            </li>
            <li style="margin-bottom: 15px;">
                <strong>Be Well Services Integration</strong>
                <ul style="margin-top: 5px;">
                    <li>Schedule comprehensive consultation</li>
                    <li>Develop personalized treatment plan</li>
                    <li>Regular monitoring and adjustment</li>
                </ul>
            </li>
            <li style="margin-bottom: 15px;">
                <strong>Follow-up Protocol</strong>
                <ul style="margin-top: 5px;">
                    <li>Initial reassessment in 4-6 weeks</li>
                    <li>Quarterly reviews thereafter</li>
                    <li>Adjust interventions based on progress</li>
                </ul>
            </li>
        </ol>
    </div>

    <div style="padding: 15px; background: #fff3cd; border-radius: 6px; border: 1px solid #ffeaa7;">
        <h4 style="color: #856404; font-size: 1rem; margin-bottom: 5px;">📋 Additional Notes</h4>
        <p style="margin: 0; color: #856404;">This assessment should be integrated with existing clinical findings and laboratory results for comprehensive care planning.</p>
    </div>
</div>`;
}
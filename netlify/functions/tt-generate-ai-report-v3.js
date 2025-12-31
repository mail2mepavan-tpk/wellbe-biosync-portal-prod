const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers,
            body: ''
        };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);
    const anthropicApiKey = process.env.ANTHROPIC_API_KEY;

    if (!supabaseUrl || !supabaseServiceKey || !anthropicApiKey) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Missing configuration' })
        };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    try {
        const { intakeId, patientId, formData } = JSON.parse(event.body);
        
        console.log('Generating AI report for intake:', intakeId);

        if (!intakeId || !patientId || !formData) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Missing required data' 
                })
            };
        }

        // Fetch uploaded documents metadata
        let documentsInfo = '';
        let hasBloodWork = false;
        let hasMRI = false;
        let hasOtherImaging = false;
        let documentTypes = [];
        try {
            const { data: documents, error: docError } = await supabase
                .from('tt_documents')
                .select('*')
                .eq('patient_id', patientId)
                .eq('is_active', true)
                .order('uploaded_at', { ascending: false });
            
            if (!docError && documents && documents.length > 0) {
                documentsInfo = '\n\nUploaded Documents:\n';
                
                for (const doc of documents) {
                    documentsInfo += `- ${doc.file_name} (${doc.upload_type || 'General'}, uploaded ${new Date(doc.uploaded_at).toLocaleDateString()})`;
                    if (doc.description) {
                        documentsInfo += ` - Notes: ${doc.description}`;
                    }
                    documentsInfo += '\n';
                    
                    if (doc.upload_type === 'blood_work') {
                        hasBloodWork = true;
                        documentTypes.push('blood_work');
                    } else if (doc.file_name.toLowerCase().includes('mri')) {
                        hasMRI = true;
                        documentTypes.push('mri');
                    } else if (doc.file_name.toLowerCase().includes('xray') || 
                              doc.file_name.toLowerCase().includes('x-ray') ||
                              doc.file_name.toLowerCase().includes('ct scan') ||
                              doc.file_name.toLowerCase().includes('ultrasound')) {
                        hasOtherImaging = true;
                        documentTypes.push('imaging');
                    }
                }
                
                if (hasBloodWork) {
                    documentsInfo += '\n**BLOOD WORK ANALYSIS NEEDED**: The uploaded blood work documents should be manually reviewed to identify:\n';
                    documentsInfo += '- Elevated or deficient markers\n';
                    documentsInfo += '- Patterns suggesting metabolic dysfunction\n';
                    documentsInfo += '- Hormonal imbalances\n';
                    documentsInfo += '- Inflammation markers\n';
                    documentsInfo += '- Nutritional deficiencies\n';
                }
                
                if (hasMRI) {
                    documentsInfo += '\n**MRI IMAGING REVIEW NEEDED**: MRI reports should be reviewed for:\n';
                    documentsInfo += '- Structural abnormalities\n';
                    documentsInfo += '- Disc herniations or bulges\n';
                    documentsInfo += '- Joint degeneration\n';
                    documentsInfo += '- Soft tissue pathology\n';
                    documentsInfo += '- Incidental findings requiring follow-up\n';
                }
                
                if (hasOtherImaging) {
                    documentsInfo += '\n**IMAGING STUDIES REVIEW**: Additional imaging should be evaluated for relevant findings\n';
                }
            }
        } catch (error) {
            console.log('Could not fetch documents:', error);
        }

        // Generate AI analysis using Claude
        const aiPrompt = `You are a health optimization specialist creating a comprehensive assessment for the Total Transformation program.

Patient Information:
Name: ${formData.first_name} ${formData.last_name}
Age: ${formData.age || 'Not specified'}
Sex: ${formData.sex || 'Not specified'}
Weight: ${formData.weight || 'Not specified'} lbs
Height: ${formData.height || 'Not specified'}

Current Medications: ${formData.medications || 'None reported'}
Supplements: ${formData.supplements || 'None reported'}
Medical Conditions: ${formData.medical_conditions || 'None reported'}
Allergies: ${formData.allergies || 'None reported'}

Goals: ${formData.goals || 'General health improvement'}
Activity Level: ${formData.activity_level || 'Not specified'}
Motivation: ${formData.motivation || 'N/A'}/10${documentsInfo}

Create a comprehensive health assessment that includes:
1. Current Health Status Summary
2. Primary Health Optimization Opportunities
3. Recommended Be Well Services (from: Chiropractic, Massage Therapy, Physical Therapy, Nutrition Counseling, Weight Management, Hormone Optimization, Peptide Therapy, IV Therapy, Red Light Therapy)
4. 12-Week Transformation Milestones
5. Lifestyle Recommendations
6. Document Review Section (if documents were uploaded)

${hasBloodWork ? `
CRITICAL: Blood work has been uploaded. Create a comprehensive "Blood Work Analysis & Recommendations" section that includes:

IMPORTANT: Start with a prominent summary box formatted as:
<div style="background: #fef3c7; border: 2px solid #f59e0b; padding: 1rem; border-radius: 8px; margin: 1rem 0;">
<h4 style="color: #d97706; margin-top: 0;">⚠️ Abnormal Lab Values Summary</h4>
<p style="color: #92400e;"><strong>Lab Review Template:</strong> After reviewing the PDF, document findings here:</p>
<ul style="color: #92400e;">
<li><strong>HIGH Values:</strong> (Example: Glucose 115 mg/dL, CRP 4.5 mg/L)</li>
<li><strong>LOW Values:</strong> (Example: Testosterone 280 ng/dL, Vitamin D 22 ng/mL)</li>
<li><strong>ABNORMAL Patterns:</strong> (Example: Metabolic syndrome indicators, inflammation)</li>
</ul>
<p style="color: #92400e; margin-top: 0.5rem; font-style: italic;">Use the AI Assistant to analyze specific values after manual review.</p>
</div>

Then continue with:

1. Initial Review Statement:
   - Confirm blood work documents are available
   - List specific file names uploaded

2. Abnormal Lab Values Summary:
   Create a clear summary box listing any values that would typically be:
   - HIGH: List specific markers (e.g., "Glucose: 115 mg/dL (HIGH - Normal: 70-99)")
   - LOW: List specific markers (e.g., "Testosterone: 280 ng/dL (LOW - Normal: 300-1000)")
   - ABNORMAL: List any other concerning patterns
   
   If unable to see actual values, create a template:
   "⚠️ Manual Review Required: Please review the uploaded blood work and document:
   - Any HIGH values (above reference range)
   - Any LOW values (below reference range)
   - Any values marked as abnormal by the lab"

3. Key Markers to Evaluate (be specific):
   - CBC markers: Look for anemia (low hemoglobin/hematocrit), infection (elevated WBC), clotting issues (platelet count)
   - Metabolic Panel: Check glucose (diabetes risk), kidney function (BUN/creatinine), liver enzymes (ALT/AST)
   - Lipid Panel: Evaluate cholesterol ratios, triglycerides for cardiovascular risk
   - Hormones: Testosterone, estrogen, thyroid (TSH, T3, T4) for energy and metabolism
   - Inflammation: CRP, homocysteine, ferritin
   - Nutrients: Vitamin D, B12, iron, magnesium

4. Common Patterns & Actions:
   - If glucose >100: Consider HbA1c testing, implement carb restriction
   - If testosterone <300 (men): Evaluate for TRT, check free testosterone
   - If vitamin D <30: Aggressive supplementation protocol
   - If CRP >3.0: Anti-inflammatory protocol needed
   - If thyroid abnormal: Full thyroid panel with antibodies

5. Follow-up Testing Recommendations:
   - Based on initial findings, suggest additional tests
   - Timeline for retesting (3-6 months typically)
   - Specialty referrals if needed

6. Immediate Action Items:
   - What supplements to start immediately
   - Dietary changes based on likely findings
   - Which Be Well services address common issues
` : ''}

${hasMRI ? `
CRITICAL: MRI imaging has been uploaded. Create a comprehensive "MRI Findings & Treatment Plan" section that includes:

1. Initial Review Statement:
   - Confirm MRI documents are available
   - List specific file names uploaded

2. Common MRI Findings to Evaluate:
   - Spine: Disc herniation, stenosis, facet arthropathy, spondylolisthesis
   - Brain: White matter changes, atrophy, vascular issues
   - Joints: Meniscal tears, ligament damage, cartilage loss, effusion
   - Soft Tissue: Muscle tears, tendinopathy, bursitis

3. Treatment Recommendations Based on Common Findings:
   - Disc herniation: Chiropractic decompression, physical therapy, anti-inflammatory protocols
   - Stenosis: Specific exercises, possible referral for injections
   - Joint degeneration: Regenerative medicine options (PRP, stem cells)
   - Muscle/tendon issues: Targeted therapy, dry needling

4. Be Well Services for MRI Findings:
   - Chiropractic for spinal issues
   - Physical therapy for rehabilitation
   - Massage for soft tissue problems
   - Red light therapy for healing
   - IV therapy for inflammation

5. Follow-up Recommendations:
   - When to repeat imaging
   - Conservative care timeline
   - Red flags requiring immediate attention
` : ''}

${hasOtherImaging ? `
IMAGING REVIEW: Other imaging studies have been uploaded. Include analysis for X-rays, CT scans, or ultrasound findings with appropriate treatment recommendations.
` : ''}

Format as clean HTML with headers and sections. Use professional medical language while keeping it accessible.`;

        const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': anthropicApiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                model: 'claude-3-haiku-20240307',
                max_tokens: 4000,
                messages: [{
                    role: 'user',
                    content: aiPrompt
                }]
            })
        });

        if (!anthropicResponse.ok) {
            const errorText = await anthropicResponse.text();
            console.error('Anthropic API error:', errorText);
            throw new Error(`AI API error: ${anthropicResponse.status}`);
        }

        const aiResult = await anthropicResponse.json();
        const aiAnalysis = aiResult.content[0].text;

        // Update the intake with AI analysis
        const { error: updateError } = await supabase
            .from('tt_intakes')
            .update({ 
                form_data: {
                    ...formData,
                    _ai_analysis: aiAnalysis,
                    _ai_generated_at: new Date().toISOString()
                }
            })
            .eq('id', intakeId);

        if (updateError) {
            console.error('Error updating intake:', updateError);
            throw updateError;
        }

        // Log the generation
        await supabase
            .from('tt_activity_logs')
            .insert({
                patient_id: patientId,
                action: 'ai_report_generated',
                details: {
                    intake_id: intakeId,
                    has_documents: documentsInfo.length > 0,
                    has_blood_work: hasBloodWork
                }
            });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                success: true,
                message: 'AI report generated successfully'
            })
        };

    } catch (error) {
        console.error('Error generating AI report:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                success: false,
                error: error.message || 'Failed to generate AI report' 
            })
        };
    }
};
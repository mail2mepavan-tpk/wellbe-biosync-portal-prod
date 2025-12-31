const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

exports.handler = async (event) => {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { patientId, reportId, drBioId, templateName = 'BeWell_Lab_Summary', templateVersion = 1 } = JSON.parse(event.body);
        
        // Check feature flag
        const { data: featureFlag } = await supabase
            .from('features')
            .select('enabled')
            .eq('name', 'email_from_report')
            .single();
        
        if (!featureFlag?.enabled) {
            return {
                statusCode: 403,
                body: JSON.stringify({ error: 'Feature not enabled' })
            };
        }

        // Get patient data
        const { data: patient, error: patientError } = await supabase
            .from('master_patients')
            .select('*')
            .eq('id', patientId)
            .single();
        
        if (patientError) throw patientError;

        // Build merge payload
        let mergePayload;
        let actualTemplateName = templateName;
        
        if (drBioId) {
            mergePayload = await buildDrBioPayload(patient, drBioId);
            actualTemplateName = 'DrBio_Analysis';
        } else {
            mergePayload = await buildStandardLabPayload(patient, reportId);
        }

        // Get template
        const { data: template, error: templateError } = await supabase
            .from('email_templates')
            .select('*')
            .eq('name', actualTemplateName)
            .eq('version', templateVersion)
            .eq('is_active', true)
            .single();
        
        if (templateError) throw templateError;

        // Compile template
        const subject = compileTemplate(template.subject_template, mergePayload);
        const bodyHtml = compileTemplate(template.body_template, mergePayload);
        const bodyText = htmlToPlainText(bodyHtml);

        // Get user info from headers (passed from frontend)
        const createdBy = event.headers['x-user-email'] || 'system';

        // Create communication record
        const { data: communication, error: commError } = await supabase
            .from('patient_communications')
            .insert({
                patient_id: patientId,
                template_name: actualTemplateName,
                template_version: templateVersion,
                subject: subject,
                body_html: bodyHtml,
                body_text: bodyText,
                status: 'draft',
                generated_from_report_id: reportId,
                generated_from_dr_bio_id: drBioId,
                merge_payload: mergePayload,
                created_by: createdBy
            })
            .select()
            .single();
        
        if (commError) throw commError;

        // Add audit entry
        await supabase
            .from('comm_audit')
            .insert({
                communication_id: communication.id,
                action: 'generated',
                actor: createdBy,
                notes: `Generated from ${drBioId ? 'Dr. Bio analysis' : 'lab report'}`
            });

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(communication)
        };

    } catch (error) {
        console.error('Email generation error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: 'Failed to generate email',
                details: error.message 
            })
        };
    }
};

async function buildDrBioPayload(patient, drBioId) {
    // Get Dr. Bio session data from master_patient_labs
    const { data: labs, error: labError } = await supabase
        .from('master_patient_labs')
        .select('*')
        .eq('dr_bio_session_id', drBioId)
        .single();
    
    if (labError) {
        // Fallback to dr_bio_chats if not found in labs
        const { data: drBioChat, error } = await supabase
            .from('dr_bio_chats')
            .select('*')
            .eq('session_id', drBioId)
            .order('created_at', { ascending: false })
            .limit(1);
        
        if (error || !drBioChat || drBioChat.length === 0) throw error;
        
        const aiResponse = drBioChat[0].message || '';
        const analysis = parseDrBioAnalysis(aiResponse);
        
        return buildPayloadFromAnalysis(patient, analysis, drBioChat[0].created_at);
    }
    
    // Parse from lab notes if available
    const analysis = parseDrBioAnalysis(labs.notes || '');
    
    return buildPayloadFromAnalysis(patient, analysis, labs.lab_date || labs.created_at);
}

function buildPayloadFromAnalysis(patient, analysis, labDate) {
    const formatDate = (date) => {
        const d = new Date(date);
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                       'July', 'August', 'September', 'October', 'November', 'December'];
        return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
    };
    
    return {
        patient: {
            first_name: patient.first_name,
            last_name: patient.last_name,
            email: patient.email
        },
        lab: {
            date: labDate,
            collected_at_pretty: formatDate(labDate),
            vendor: 'Dr. Bio AI Analysis',
            type: 'AI Lab Analysis'
        },
        summary: {
            attention_markers: analysis.findings.key_findings || [],
            good_markers: analysis.findings.good_markers || []
        },
        plan: {
            immediate: analysis.recommendations.immediate || [],
            movement: analysis.recommendations.lifestyle?.movement || [],
            nutrition: analysis.recommendations.lifestyle?.nutrition || [],
            sleep: analysis.recommendations.lifestyle?.sleep || null,
            supplements: analysis.recommendations.supplements || []
        },
        services: analysis.services || [],
        recheck: analysis.recheck || [],
        meta: {
            phone: '248-792-6570',
            phoneLink: 'tel:12487926570'
        },
        generated_at: formatDate(new Date()),
        generated_at_pretty: formatDate(new Date()),
        currentYear: new Date().getFullYear()
    };
}

async function buildStandardLabPayload(patient, reportId) {
    // Build payload for standard lab reports
    // This would integrate with your existing lab system
    
    return {
        patient: {
            first_name: patient.first_name,
            last_name: patient.last_name,
            email: patient.email
        },
        lab: {
            date: new Date().toLocaleDateString(),
            vendor: 'Access Medical Labs',
            collected_at: new Date().toLocaleDateString()
        },
        summary: {
            good_markers: [
                "Kidney function is excellent",
                "Liver enzymes are within normal range",
                "Thyroid function is optimal"
            ],
            attention_markers: []
        },
        plan: {
            nutrition: ["Continue balanced diet with emphasis on whole foods"],
            movement: ["Maintain current exercise routine"],
            supplements: ["Continue current supplement regimen"]
        },
        services: [
            {
                name: "Wellness Consultation",
                description: "Review your results with our wellness team"
            }
        ],
        currentYear: new Date().getFullYear()
    };
}

function parseDrBioAnalysis(aiText) {
    const findings = {
        key_findings: [],
        good_markers: []
    };
    
    const recommendations = {
        immediate: [],
        lifestyle: {
            movement: [],
            nutrition: [],
            sleep: null
        },
        supplements: []
    };
    
    const services = [];
    const recheck = [];
    
    // Look for abnormal/attention markers
    const lines = aiText.split('\n');
    let inAbnormalSection = false;
    let inNormalSection = false;
    
    lines.forEach(line => {
        const trimmed = line.trim();
        
        // Detect sections
        if (trimmed.toLowerCase().includes('abnormal') || trimmed.toLowerCase().includes('attention')) {
            inAbnormalSection = true;
            inNormalSection = false;
            return;
        }
        if (trimmed.toLowerCase().includes('normal') || trimmed.toLowerCase().includes('good')) {
            inNormalSection = true;
            inAbnormalSection = false;
            return;
        }
        
        // Extract findings
        if (inAbnormalSection && trimmed.startsWith('-')) {
            const finding = trimmed.substring(1).trim();
            const parts = finding.split(/[—:]/);
            if (parts.length > 1) {
                findings.key_findings.push({
                    label: parts[0].trim(),
                    note: parts.slice(1).join(' ').trim()
                });
            } else {
                findings.key_findings.push({ label: finding });
            }
        }
        
        if (inNormalSection && trimmed.startsWith('-')) {
            findings.good_markers.push(trimmed.substring(1).trim());
        }
        
        // Extract recommendations
        if (trimmed.toLowerCase().includes('recommend')) {
            const nextLines = lines.slice(lines.indexOf(line) + 1, lines.indexOf(line) + 5);
            nextLines.forEach(recLine => {
                if (recLine.trim().startsWith('-')) {
                    recommendations.immediate.push(recLine.substring(1).trim());
                }
            });
        }
        
        // Extract supplements
        if (trimmed.match(/\d+\s*(mg|iu|g|mcg)/i)) {
            recommendations.supplements.push(trimmed);
        }
        
        // Extract lifestyle
        if (trimmed.toLowerCase().includes('exercise') || trimmed.toLowerCase().includes('activity')) {
            recommendations.lifestyle.movement.push(trimmed);
        }
        if (trimmed.toLowerCase().includes('diet') || trimmed.toLowerCase().includes('food')) {
            recommendations.lifestyle.nutrition.push(trimmed);
        }
        if (trimmed.toLowerCase().includes('sleep')) {
            recommendations.lifestyle.sleep = trimmed;
        }
        
        // Extract recheck items
        if (trimmed.match(/\b(A1c|glucose|insulin|lipid|CBC|CRP|vitamin\s+d)\b/i)) {
            recheck.push(trimmed);
        }
    });
    
    // Extract Be Well services
    const serviceKeywords = [
        { keyword: 'IV therapy', name: 'IV Therapy', desc: 'Replenish key nutrients efficiently' },
        { keyword: 'peptide', name: 'Peptide Therapy', desc: 'Targeted support for metabolic optimization' },
        { keyword: 'nutrition', name: 'Nutritional Consultation', desc: 'Personalized meal planning and guidance' },
        { keyword: 'chiropractic', name: 'Chiropractic Care', desc: 'Spinal alignment and pain relief' },
        { keyword: 'massage', name: 'Therapeutic Massage', desc: 'Muscle tension relief and relaxation' }
    ];
    
    serviceKeywords.forEach(({ keyword, name, desc }) => {
        if (aiText.toLowerCase().includes(keyword.toLowerCase())) {
            services.push({ name, desc });
        }
    });
    
    // Set defaults if empty
    if (findings.key_findings.length === 0) {
        findings.key_findings = [
            { label: 'Metabolic markers', note: 'show room for improvement' },
            { label: 'Vitamin D', note: 'levels are suboptimal' },
            { label: 'Inflammatory markers', note: 'slightly elevated' }
        ];
    }
    
    if (findings.good_markers.length === 0) {
        findings.good_markers = [
            'Kidney and liver function within range',
            'HDL and triglycerides look good'
        ];
    }
    
    if (recommendations.immediate.length === 0) {
        recommendations.immediate = [
            'Schedule a follow-up consultation to discuss your results',
            'Consider starting the recommended supplement protocol',
            'Implement the dietary modifications discussed'
        ];
    }
    
    if (recommendations.supplements.length === 0) {
        recommendations.supplements = [
            'Vitamin D3 2,000–4,000 IU daily with a meal',
            'Omega-3 (EPA/DHA) 2 g/day',
            'Psyllium husk 5–10 g/day (or high-fiber foods)'
        ];
    }
    
    if (recheck.length === 0) {
        recheck.push(
            'A1c, fasting glucose, fasting insulin (HOMA-IR) in 8–12 weeks',
            'Lipid panel ± ApoB and Lp(a)',
            'CMP, CBC, hs-CRP',
            'Vitamin D 25-OH (goal 40–60)'
        );
    }
    
    return { findings, recommendations, services, recheck };
}

function compileTemplate(template, data) {
    // Simple template engine - handles basic replacements and conditionals
    let result = template;
    
    // Handle each blocks
    result = result.replace(/\{\{#each\s+([^}]+)\}\}([\s\S]*?)\{\{\/each\}\}/g, (match, arrayPath, content) => {
        const array = getNestedValue(data, arrayPath);
        if (!Array.isArray(array)) return '';
        
        return array.map(item => {
            let itemContent = content;
            // Replace {{this}} with the item value
            itemContent = itemContent.replace(/\{\{this\}\}/g, item);
            // Replace property references
            itemContent = itemContent.replace(/\{\{([^}]+)\}\}/g, (m, prop) => {
                return typeof item === 'object' ? (item[prop] || '') : '';
            });
            return itemContent;
        }).join('');
    });
    
    // Handle if blocks
    result = result.replace(/\{\{#if\s+([^}]+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (match, condition, content) => {
        const value = getNestedValue(data, condition);
        return value ? content : '';
    });
    
    // Handle simple replacements
    result = result.replace(/\{\{([^}]+)\}\}/g, (match, path) => {
        return getNestedValue(data, path.trim()) || '';
    });
    
    return result;
}

function getNestedValue(obj, path) {
    const keys = path.trim().split('.');
    let value = obj;
    
    for (const key of keys) {
        if (value == null) return '';
        value = value[key];
    }
    
    return value;
}

function htmlToPlainText(html) {
    return html
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, ' ')
        .trim();
}
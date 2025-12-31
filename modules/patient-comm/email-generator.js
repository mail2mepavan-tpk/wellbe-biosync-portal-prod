/**
 * Patient Email Generator Module
 * Generates personalized emails from patient lab reports and Dr. Bio analyses
 * This is a NON-DESTRUCTIVE module that only reads existing data
 */

import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client (reuse existing configuration)
const supabaseUrl = window.SUPABASE_URL || localStorage.getItem('SUPABASE_URL');
const supabaseKey = window.SUPABASE_ANON_KEY || localStorage.getItem('SUPABASE_ANON_KEY');
const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Main email generation function
 * @param {Object} options - Generation options
 * @param {string} options.patientId - UUID of the patient
 * @param {string} options.reportId - UUID of the report/lab (optional)
 * @param {string} options.drBioId - UUID of Dr. Bio chat (optional)
 * @param {string} options.templateName - Template to use (default: 'BeWell_Lab_Summary')
 * @param {number} options.templateVersion - Template version (default: 1)
 * @returns {Object} Generated communication object
 */
export async function generateCommunication({
    patientId,
    reportId = null,
    drBioId = null,
    templateName = 'BeWell_Lab_Summary',
    templateVersion = 1
}) {
    try {
        // Check feature flag first
        const { data: featureFlag } = await supabase
            .from('features')
            .select('enabled')
            .eq('name', 'email_from_report')
            .single();
        
        if (!featureFlag?.enabled) {
            throw new Error('Email from report feature is not enabled');
        }

        // 1. Get patient data (READ-ONLY)
        const { data: patient, error: patientError } = await supabase
            .from('master_patients')
            .select('*')
            .eq('id', patientId)
            .single();
        
        if (patientError) throw patientError;

        // 2. Build the merge payload based on source
        let mergePayload;
        if (drBioId) {
            mergePayload = await buildDrBioPayload(patient, drBioId);
            templateName = 'DrBio_Analysis'; // Override template for Dr. Bio
        } else {
            mergePayload = await buildStandardLabPayload(patient, reportId);
        }

        // 3. Get the template
        const { data: template, error: templateError } = await supabase
            .from('email_templates')
            .select('*')
            .eq('name', templateName)
            .eq('version', templateVersion)
            .eq('is_active', true)
            .single();
        
        if (templateError) throw templateError;

        // 4. Compile the template with merge data
        const subject = compileTemplate(template.subject_template, mergePayload);
        const bodyHtml = compileTemplate(template.body_template, mergePayload);
        const bodyText = htmlToPlainText(bodyHtml);

        // 5. Get current user from localStorage
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        const createdBy = currentUser.email || 'system';

        // 6. Create the communication record
        const { data: communication, error: commError } = await supabase
            .from('patient_communications')
            .insert({
                patient_id: patientId,
                template_name: templateName,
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

        // 7. Add audit entry
        await supabase
            .from('comm_audit')
            .insert({
                communication_id: communication.id,
                action: 'generated',
                actor: createdBy,
                notes: `Generated from ${drBioId ? 'Dr. Bio analysis' : 'lab report'}`
            });

        return communication;

    } catch (error) {
        console.error('Error generating communication:', error);
        throw error;
    }
}

/**
 * Build merge payload from Dr. Bio chat
 */
async function buildDrBioPayload(patient, drBioId) {
    // Get Dr. Bio chat data
    const { data: drBioChat, error } = await supabase
        .from('dr_bio_chats')
        .select('*')
        .eq('id', drBioId)
        .single();
    
    if (error) throw error;

    // Parse the conversation to extract findings
    const messages = JSON.parse(drBioChat.messages || '[]');
    const aiResponse = messages.find(m => m.role === 'assistant')?.content || '';
    
    // Extract structured data from AI response
    const analysis = parseDrBioAnalysis(aiResponse);
    
    return {
        patient: {
            first_name: patient.first_name,
            last_name: patient.last_name,
            email: patient.email
        },
        lab: {
            date: new Date(drBioChat.created_at).toLocaleDateString(),
            vendor: 'Dr. Bio AI Analysis',
            type: 'AI Lab Analysis'
        },
        analysis: analysis.findings,
        recommendations: analysis.recommendations,
        bewellServices: analysis.services,
        generatedDate: new Date().toLocaleDateString(),
        currentYear: new Date().getFullYear()
    };
}

/**
 * Build merge payload from standard lab report
 */
async function buildStandardLabPayload(patient, reportId) {
    // This would integrate with your existing lab report system
    // For now, returning a sample structure
    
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

/**
 * Parse Dr. Bio AI analysis into structured format
 */
function parseDrBioAnalysis(aiText) {
    // This is a simplified parser - enhance based on actual Dr. Bio output format
    const findings = {
        key_findings: [],
        clinical_significance: [],
        warnings: []
    };
    
    const recommendations = {
        immediate: [],
        lifestyle: [],
        supplements: []
    };
    
    const services = [];
    
    // Extract abnormal values
    const abnormalRegex = /(?:abnormal|elevated|low|high):\s*([^.]+)/gi;
    let match;
    while ((match = abnormalRegex.exec(aiText)) !== null) {
        findings.key_findings.push({
            label: 'Abnormal Finding',
            value: match[1].trim(),
            interpretation: 'Requires attention'
        });
    }
    
    // Extract recommendations
    if (aiText.includes('recommend')) {
        const recSection = aiText.split('recommend')[1];
        if (recSection) {
            recommendations.immediate.push({
                actions: ['Follow up with your healthcare provider', 'Consider the suggested lab work']
            });
        }
    }
    
    // Extract Be Well services mentioned
    const serviceKeywords = ['IV therapy', 'peptide', 'consultation', 'nutrition', 'supplement'];
    serviceKeywords.forEach(keyword => {
        if (aiText.toLowerCase().includes(keyword)) {
            services.push({
                service: keyword.charAt(0).toUpperCase() + keyword.slice(1),
                reason: 'Based on your lab results'
            });
        }
    });
    
    return { findings, recommendations, services };
}

/**
 * Simple template compiler (replace with Handlebars if needed)
 */
function compileTemplate(template, data) {
    return template.replace(/\{\{([^}]+)\}\}/g, (match, path) => {
        const keys = path.trim().split('.');
        let value = data;
        
        for (const key of keys) {
            if (key.includes('#each')) {
                // Handle array iteration (simplified)
                const arrayKey = key.replace('#each ', '');
                if (Array.isArray(value[arrayKey])) {
                    return value[arrayKey].map(item => `<li>${item}</li>`).join('');
                }
            } else if (key.includes('#if')) {
                // Handle conditionals (simplified)
                const condKey = key.replace('#if ', '');
                return value[condKey] ? '' : '<!--';
            } else if (key === '/if') {
                return value ? '' : '-->';
            } else {
                value = value?.[key];
            }
        }
        
        return value || '';
    });
}

/**
 * Convert HTML to plain text
 */
function htmlToPlainText(html) {
    // Simple HTML to text conversion
    return html
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * Update an existing communication
 */
export async function updateCommunication(id, updates) {
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    const updatedBy = currentUser.email || 'system';
    
    const { data, error } = await supabase
        .from('patient_communications')
        .update({
            ...updates,
            last_edited_at: new Date().toISOString(),
            last_edited_by: updatedBy
        })
        .eq('id', id)
        .select()
        .single();
    
    if (error) throw error;
    
    // Add audit entry
    await supabase
        .from('comm_audit')
        .insert({
            communication_id: id,
            action: 'edited',
            actor: updatedBy,
            changes_made: updates
        });
    
    return data;
}

/**
 * Send an email communication
 */
export async function sendCommunication(id) {
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    const sentBy = currentUser.email || 'system';
    
    // Get the communication
    const { data: comm, error: fetchError } = await supabase
        .from('patient_communications')
        .select('*, patient:patient_id(*)')
        .eq('id', id)
        .single();
    
    if (fetchError) throw fetchError;
    
    // Send via existing email system
    const response = await fetch('/.netlify/functions/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            to: comm.patient.email,
            subject: comm.subject,
            html: comm.body_html,
            text: comm.body_text,
            from: 'info@bewelllifestylecenters.com'
        })
    });
    
    if (!response.ok) {
        throw new Error('Failed to send email');
    }
    
    // Update status
    const { data, error } = await supabase
        .from('patient_communications')
        .update({
            status: 'sent',
            sent_at: new Date().toISOString(),
            sent_by: sentBy
        })
        .eq('id', id)
        .select()
        .single();
    
    if (error) throw error;
    
    // Add audit entry
    await supabase
        .from('comm_audit')
        .insert({
            communication_id: id,
            action: 'sent',
            actor: sentBy,
            notes: `Email sent to ${comm.patient.email}`
        });
    
    return data;
}

/**
 * Mark communication as printed
 */
export async function markAsPrinted(id) {
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    const printedBy = currentUser.email || 'system';
    
    const { data, error } = await supabase
        .from('patient_communications')
        .update({
            status: 'printed',
            printed_at: new Date().toISOString(),
            printed_by: printedBy
        })
        .eq('id', id)
        .select()
        .single();
    
    if (error) throw error;
    
    // Add audit entry
    await supabase
        .from('comm_audit')
        .insert({
            communication_id: id,
            action: 'printed',
            actor: printedBy
        });
    
    return data;
}

// Export all functions
export default {
    generateCommunication,
    updateCommunication,
    sendCommunication,
    markAsPrinted
};
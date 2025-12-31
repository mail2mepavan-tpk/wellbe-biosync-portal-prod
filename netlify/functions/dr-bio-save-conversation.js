/**
 * Dr. Bio Save Conversation
 * Simplified function to save Dr. Bio conversations directly to master patient labs
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// Helper function to extract abnormal findings from the analysis
function extractAbnormalFindings(analysisText) {
    const findings = [];
    
    // Look for common abnormal indicators
    const lines = analysisText.split('\n');
    for (const line of lines) {
        if (line.match(/\b(high|low|abnormal|elevated|decreased|deficient)\b/i)) {
            // Clean up the line and add it
            const finding = line.replace(/^[-•*]\s*/, '').trim();
            if (finding && finding.length < 200) { // Reasonable length
                findings.push(finding);
            }
        }
    }
    
    // Return unique findings, max 10
    return [...new Set(findings)].slice(0, 10);
}

exports.handler = async (event, context) => {
    // Handle CORS preflight
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'POST, OPTIONS'
            },
            body: ''
        };
    }
    
    // Only accept POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Handle base64 encoded body from Netlify
        const body = event.isBase64Encoded 
            ? Buffer.from(event.body, 'base64').toString('utf-8')
            : event.body;
            
        const { 
            sessionId, 
            patientId,
            patientName,
            patientEmail,
            patientPhone,
            patientDOB,
            labName,
            labDate,
            labProvider,
            createPatient,
            conversationHistory 
        } = JSON.parse(body);

        // Validate required fields
        if (!conversationHistory || conversationHistory.length === 0) {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                },
                body: JSON.stringify({ error: 'No conversation history provided' })
            };
        }

        let finalPatientId = patientId;

        // Create patient if needed
        if (createPatient && !patientId) {
            // Parse patient name
            const nameParts = (patientName || '').trim().split(' ');
            const firstName = nameParts[0] || '';
            const lastName = nameParts.slice(1).join(' ') || '';
            
            // Validate email is provided for new patients
            if (!patientEmail) {
                return {
                    statusCode: 400,
                    headers: {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*',
                    },
                    body: JSON.stringify({ error: 'Email is required for new patients' })
                };
            }
            
            // Check if patient already exists by email (always use lowercase)
            const normalizedEmail = patientEmail.toLowerCase().trim();
            console.log('Checking for existing patient with email:', normalizedEmail);
            
            const { data: existingPatients, error: searchError } = await supabase
                .from('master_patients')
                .select('*')
                .eq('email', normalizedEmail);
                
            // Handle the search results
            let existingPatient = null;
            if (!searchError && existingPatients && existingPatients.length > 0) {
                existingPatient = existingPatients[0];
                console.log('Found existing patient:', existingPatient.patient_id, existingPatient.email);
            } else {
                console.log('No existing patient found with email:', normalizedEmail);
            }
                
            if (existingPatient) {
                // Use existing patient
                finalPatientId = existingPatient.id;
                console.log('Found existing patient with email:', patientEmail);
            } else {
                // Generate new patient ID - get the highest existing number
                const year = new Date().getFullYear();
                const { data: existingPatients } = await supabase
                    .from('master_patients')
                    .select('patient_id')
                    .like('patient_id', `BW-${year}-%`)
                    .order('patient_id', { ascending: false })
                    .limit(1);
                
                let nextNumber = 1;
                if (existingPatients && existingPatients.length > 0) {
                    // Extract the number from the last patient ID
                    const lastId = existingPatients[0].patient_id;
                    const matches = lastId.match(/BW-\d{4}-(\d+)/);
                    if (matches && matches[1]) {
                        nextNumber = parseInt(matches[1]) + 1;
                    }
                }
                
                const newPatientId = `BW-${year}-${String(nextNumber).padStart(5, '0')}`;
                console.log('Generated new patient ID:', newPatientId);
                
                // Format phone number - remove all non-digits and format
                let formattedPhone = (patientPhone || '').replace(/\D/g, '');
                if (formattedPhone.length === 0) {
                    formattedPhone = '0000000000';
                } else if (formattedPhone.length === 11 && formattedPhone.startsWith('1')) {
                    formattedPhone = formattedPhone.substring(1); // Remove country code
                }
                
                // Ensure phone is exactly 10 digits
                if (formattedPhone.length !== 10) {
                    console.warn('Phone number not 10 digits, padding/truncating:', formattedPhone);
                    formattedPhone = formattedPhone.padEnd(10, '0').substring(0, 10);
                }
                
                // Create patient record (email must be lowercase, phone is required)
                const { data: newPatient, error: patientError } = await supabase
                    .from('master_patients')
                    .insert({
                        patient_id: newPatientId,
                        first_name: firstName,
                        last_name: lastName,
                        email: patientEmail.toLowerCase().trim(), // Convert to lowercase and trim
                        phone: formattedPhone, // Formatted phone number
                        date_of_birth: patientDOB || null,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString()
                    })
                    .select()
                    .single();
                
                if (patientError) {
                    console.error('Error creating patient:', patientError);
                    return {
                        statusCode: 500,
                        headers: {
                            'Content-Type': 'application/json',
                            'Access-Control-Allow-Origin': '*',
                        },
                        body: JSON.stringify({ error: 'Failed to create patient', details: patientError })
                    };
                }
                
                finalPatientId = newPatient.id;
            }
        }

        if (!finalPatientId) {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                },
                body: JSON.stringify({ error: 'Patient ID required' })
            };
        }

        // Format conversation as HTML report
        let conversationHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto;">
                <h2>Dr. Bio Lab Analysis</h2>
                <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
                <p><strong>Lab Provider:</strong> ${labProvider || 'Not specified'}</p>
                <hr>
        `;

        // Add conversation messages
        conversationHistory.forEach(msg => {
            if (msg.type === 'user') {
                conversationHtml += `
                    <div style="margin: 15px 0; padding: 10px; background: #f0f9ff; border-radius: 8px;">
                        <strong>Patient:</strong><br>
                        ${msg.content}
                    </div>
                `;
            } else {
                conversationHtml += `
                    <div style="margin: 15px 0; padding: 10px; background: #f3f4f6; border-radius: 8px;">
                        <strong>Dr. Bio Analysis:</strong><br>
                        ${msg.content.replace(/\n/g, '<br>')}
                    </div>
                `;
            }
        });

        conversationHtml += `</div>`;

        // Extract key findings from the conversation
        const analysisContent = conversationHistory
            .filter(msg => msg.type === 'assistant')
            .map(msg => msg.content)
            .join('\n');

        // Extract abnormal findings from the analysis
        const abnormalFindings = extractAbnormalFindings(analysisContent);
        
        // Create lab record matching the actual schema from add-master-patient-labs.sql
        const labRecord = {
            patient_id: finalPatientId,
            lab_name: labName || `Dr. Bio Analysis - ${new Date().toLocaleDateString()}`,
            lab_date: labDate || new Date().toISOString().split('T')[0],
            lab_type: 'blood_work',
            lab_provider: labProvider || 'Dr. Bio AI Assistant',
            // File fields (not used for Dr. Bio conversations)
            file_url: null,
            file_name: null,
            file_size: null,
            storage_path: null,
            // Dr. Bio specific fields
            dr_bio_session_id: sessionId,
            dr_bio_analysis: {
                conversation: conversationHistory,
                analysisDate: new Date().toISOString(),
                analysisContent: analysisContent
            },
            abnormal_findings: abnormalFindings,
            key_values: null, // Could extract key values in future
            // Metadata
            uploaded_by: 'Dr. Bio Chat',
            uploaded_at: new Date().toISOString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            notes: conversationHtml
        };

        // Debug: Log the exact data we're sending
        console.log('Attempting to save lab record with data:');
        console.log('patient_id:', finalPatientId, 'type:', typeof finalPatientId);
        console.log('abnormal_findings:', labRecord.abnormal_findings, 'type:', typeof labRecord.abnormal_findings, 'is array:', Array.isArray(labRecord.abnormal_findings));
        console.log('dr_bio_analysis:', typeof labRecord.dr_bio_analysis);
        console.log('Full record:', JSON.stringify(labRecord, null, 2));
        
        // Ensure abnormal_findings is properly formatted as PostgreSQL array
        const cleanLabRecord = {
            ...labRecord,
            // Ensure abnormal_findings is an array or null
            abnormal_findings: Array.isArray(labRecord.abnormal_findings) && labRecord.abnormal_findings.length > 0 
                ? labRecord.abnormal_findings 
                : null,
            // Ensure dr_bio_analysis is properly formatted JSON
            dr_bio_analysis: labRecord.dr_bio_analysis ? JSON.parse(JSON.stringify(labRecord.dr_bio_analysis)) : null
        };
        
        // Try to save the lab record with better error handling
        let lab, labError;
        
        try {
            const result = await supabase
                .from('master_patient_labs')
                .insert(cleanLabRecord)
                .select()
                .single();
                
            lab = result.data;
            labError = result.error;
        } catch (err) {
            // Catch any unexpected errors
            console.error('Caught error during lab save:', err);
            labError = err;
        }

        if (labError) {
            console.error('Error saving lab - Full error object:', labError);
            console.error('Error type:', typeof labError);
            console.error('Error keys:', Object.keys(labError || {}));
            console.error('Error stringify:', JSON.stringify(labError, null, 2));
            console.error('Clean lab record that failed:', JSON.stringify(cleanLabRecord, null, 2));
            
            // Try multiple ways to extract error info
            let errorMessage = 'Unknown error';
            let errorCode = 'UNKNOWN';
            let errorDetails = '';
            let errorHint = '';
            
            if (labError) {
                if (typeof labError === 'string') {
                    errorMessage = labError;
                } else if (labError.message) {
                    errorMessage = labError.message;
                } else if (labError.error) {
                    errorMessage = labError.error;
                } else {
                    errorMessage = JSON.stringify(labError);
                }
                
                errorCode = labError?.code || 'UNKNOWN';
                errorDetails = labError?.details || labError?.detail || '';
                errorHint = labError?.hint || '';
            }
            
            // Check for specific database errors
            let userFriendlyError = 'Failed to save lab record';
            if (errorMessage.includes('null value') || errorCode === '23502') {
                userFriendlyError = 'Missing required fields for lab record';
            } else if (errorMessage.includes('foreign key') || errorCode === '23503') {
                userFriendlyError = 'Invalid patient reference';
            } else if (errorMessage.includes('unique constraint') || errorCode === '23505') {
                userFriendlyError = 'Duplicate lab record';
            }
            
            return {
                statusCode: 500,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                },
                body: JSON.stringify({ 
                    error: userFriendlyError, 
                    details: {
                        message: errorMessage,
                        code: errorCode,
                        details: errorDetails,
                        hint: errorHint,
                        patientId: finalPatientId,
                        recordSize: JSON.stringify(cleanLabRecord).length
                    }
                })
            };
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ 
                success: true,
                labsCreated: 1,
                patientId: finalPatientId,
                labId: lab.id
            })
        };

    } catch (error) {
        console.error('Handler error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ 
                error: 'Internal server error', 
                message: error.message 
            })
        };
    }
};
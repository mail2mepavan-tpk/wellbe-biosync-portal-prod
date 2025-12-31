/**
 * Dr. Bio Save to Patient
 * Serverless function to save Dr. Bio analysis to master patient labs
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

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
            patientPhone,
            patientDOB,
            labName,
            labDate,
            labProvider,
            createPatient 
        } = JSON.parse(body);

        // Validate required fields
        if (!sessionId) {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                },
                body: JSON.stringify({ error: 'Session ID required' })
            };
        }

        // Get Dr. Bio session data
        const { data: chats, error: chatError } = await supabase
            .from('dr_bio_chats')
            .select('*')
            .eq('session_id', sessionId)
            .order('created_at');
        
        if (chatError || !chats || chats.length === 0) {
            return {
                statusCode: 404,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                },
                body: JSON.stringify({ error: 'Dr. Bio session not found' })
            };
        }

        // Get uploaded files
        const { data: uploads, error: uploadError } = await supabase
            .from('dr_bio_uploads')
            .select('*')
            .eq('session_id', sessionId);
        
        if (uploadError || !uploads || uploads.length === 0) {
            return {
                statusCode: 404,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                },
                body: JSON.stringify({ error: 'No lab files found in session' })
            };
        }

        let finalPatientId = patientId;

        // Create patient if needed
        if (createPatient && !patientId) {
            // Check if patient already exists by phone or name
            let existingPatient = null;
            
            if (patientPhone) {
                const { data: phoneMatch } = await supabase
                    .from('master_patients')
                    .select('id')
                    .eq('phone', patientPhone)
                    .single();
                    
                if (phoneMatch) {
                    existingPatient = phoneMatch;
                }
            }
            
            if (!existingPatient && patientName) {
                const nameParts = patientName.trim().split(' ');
                const firstName = nameParts[0];
                const lastName = nameParts.slice(1).join(' ');
                
                const { data: nameMatch } = await supabase
                    .from('master_patients')
                    .select('id')
                    .eq('first_name', firstName)
                    .eq('last_name', lastName)
                    .single();
                    
                if (nameMatch) {
                    existingPatient = nameMatch;
                }
            }
            
            if (existingPatient) {
                finalPatientId = existingPatient.id;
            } else {
                // Create new patient
                const nameParts = patientName.trim().split(' ');
                const firstName = nameParts[0];
                const lastName = nameParts.slice(1).join(' ') || '';
                
                // Generate patient ID
                const year = new Date().getFullYear();
                const { data: lastPatient } = await supabase
                    .from('master_patients')
                    .select('patient_id')
                    .like('patient_id', `BW-${year}-%`)
                    .order('patient_id', { ascending: false })
                    .limit(1);
                
                let nextNumber = 1;
                if (lastPatient && lastPatient.length > 0) {
                    const lastId = lastPatient[0].patient_id;
                    const lastNumber = parseInt(lastId.split('-')[2]);
                    nextNumber = lastNumber + 1;
                }
                
                const newPatientId = `BW-${year}-${nextNumber.toString().padStart(5, '0')}`;
                
                const { data: newPatient, error: createError } = await supabase
                    .from('master_patients')
                    .insert({
                        patient_id: newPatientId,
                        first_name: firstName,
                        last_name: lastName,
                        phone: patientPhone || null,
                        date_of_birth: patientDOB || null,
                        status: 'active',
                        notes: 'Created from Dr. Bio lab analysis'
                    })
                    .select()
                    .single();
                
                if (createError) {
                    console.error('Error creating patient:', createError);
                    return {
                        statusCode: 500,
                        headers: {
                            'Content-Type': 'application/json',
                            'Access-Control-Allow-Origin': '*',
                        },
                        body: JSON.stringify({ error: 'Failed to create patient' })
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

        // Extract analysis from AI responses
        const aiResponses = chats.filter(c => c.message_type === 'assistant');
        const lastAnalysis = aiResponses[aiResponses.length - 1];
        
        // Extract abnormal findings
        const abnormalFindings = [];
        const keyValues = {};
        
        if (lastAnalysis) {
            const text = lastAnalysis.message;
            
            // Extract abnormal findings
            const abnormalSection = text.match(/ABNORMAL FINDINGS:(.*?)(?=\n\n|$)/s);
            if (abnormalSection) {
                const findings = abnormalSection[1].match(/\d+\.\s*([^:]+):\s*([^\n]+)/g);
                if (findings) {
                    findings.forEach(finding => {
                        abnormalFindings.push(finding.trim());
                        
                        // Extract key values
                        const valueMatch = finding.match(/([^:]+):\s*([\d.]+)\s*(\w+)?/);
                        if (valueMatch) {
                            keyValues[valueMatch[1].trim()] = {
                                value: valueMatch[2],
                                unit: valueMatch[3] || '',
                                status: 'abnormal'
                            };
                        }
                    });
                }
            }
        }

        // Save each uploaded file as a lab
        const savedLabs = [];
        
        for (const upload of uploads) {
            const labData = {
                patient_id: finalPatientId,
                lab_name: labName || upload.file_name.replace(/\.[^/.]+$/, ''),
                lab_date: labDate || new Date().toISOString().split('T')[0],
                lab_provider: labProvider || 'Unknown',
                file_url: upload.file_url,
                file_name: upload.file_name,
                file_size: upload.file_size,
                storage_path: upload.file_path,
                dr_bio_session_id: sessionId,
                dr_bio_analysis: {
                    chats: chats.map(c => ({
                        type: c.message_type,
                        message: c.message,
                        timestamp: c.created_at
                    })),
                    full_analysis: lastAnalysis ? lastAnalysis.message : null,
                    summary: abnormalFindings.length > 0 ? 
                        `Found ${abnormalFindings.length} abnormal values` : 
                        'All values within normal range'
                },
                abnormal_findings: abnormalFindings,
                key_values: keyValues,
                uploaded_by: 'Dr. Bio Import',
                notes: 'Imported from Dr. Bio AI analysis',
                lab_type: upload.file_type && upload.file_type.includes('image') ? 'imaging' : 'blood_work'
            };
            
            const { data, error } = await supabase
                .from('master_patient_labs')
                .insert(labData)
                .select();
            
            if (error) {
                console.error('Error saving lab:', error);
                continue;
            }
            
            savedLabs.push(data[0]);
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({
                success: true,
                patientId: finalPatientId,
                labsCreated: savedLabs.length,
                labs: savedLabs
            })
        };

    } catch (error) {
        console.error('Dr. Bio save error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ 
                error: 'Internal server error',
                details: error.message
            })
        };
    }
};
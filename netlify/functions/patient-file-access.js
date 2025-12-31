/**
 * Patient File Access Handler
 * Generates signed URLs for patient file access with proper permissions
 * Respects patient-visible flags and audit requirements
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event, context) => {
    // CORS headers
    const allowedOrigins = [
        'https://bewelllifestylecenters.com',
        process.env.STAGING_DOMAIN
    ].filter(Boolean);
    
    const origin = event.headers.origin;
    const headers = {
        'Access-Control-Allow-Origin': allowedOrigins.includes(origin) 
            ? origin 
            : (process.env.NODE_ENV === 'production' ? allowedOrigins[0] : '*'),
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    // Only allow POST with auth
    if (event.httpMethod !== 'POST') {
        return { 
            statusCode: 405, 
            headers,
            body: JSON.stringify({ error: 'Method not allowed' }) 
        };
    }

    try {
        const { fileId, patientId, isPatientAccess } = JSON.parse(event.body);
        
        // Get auth token from header
        const token = event.headers.authorization?.replace('Bearer ', '');
        if (!token) {
            return {
                statusCode: 401,
                body: JSON.stringify({ error: 'Unauthorized' })
            };
        }

        // Verify JWT and get user
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);
        if (authError || !user) {
            return {
                statusCode: 401,
                body: JSON.stringify({ error: 'Invalid token' })
            };
        }

        // Get file metadata
        const { data: file, error: fileError } = await supabase
            .from('master_patient_uploads')
            .select('*')
            .eq('id', fileId)
            .single();

        if (fileError || !file) {
            return {
                statusCode: 404,
                body: JSON.stringify({ error: 'File not found' })
            };
        }

        // Check permissions
        if (isPatientAccess) {
            // Patient accessing their own file
            if (file.patient_id !== patientId) {
                return {
                    statusCode: 403,
                    body: JSON.stringify({ error: 'Access denied' })
                };
            }

            // Check if file is patient-visible
            if (file.visibility === 'private') {
                return {
                    statusCode: 403,
                    body: JSON.stringify({ error: 'This file is not available for patient viewing' })
                };
            }
        } else {
            // Staff access - check role from JWT claims
            const userRole = user.user_metadata?.role || '';
            const userLocation = user.user_metadata?.location || '';

            // Check staff permissions based on role
            if (!['admin', 'doctor', 'clinical', 'front_desk'].includes(userRole)) {
                return {
                    statusCode: 403,
                    body: JSON.stringify({ error: 'Insufficient permissions' })
                };
            }

            // Front desk location check
            if (userRole === 'front_desk') {
                // Get patient location
                const { data: patient } = await supabase
                    .from('master_patients')
                    .select('first_visit_location')
                    .eq('id', file.patient_id)
                    .single();

                if (patient?.first_visit_location !== userLocation) {
                    return {
                        statusCode: 403,
                        body: JSON.stringify({ error: 'Access denied - location mismatch' })
                    };
                }
            }
        }

        // Normalize storage path to prevent traversal
        const normalizedPath = file.storage_path
            .split('/')
            .filter(segment => segment && segment !== '..' && segment !== '.')
            .join('/');

        // Verify path structure
        if (!normalizedPath.startsWith('patients/')) {
            throw new Error('Invalid file path structure');
        }

        // Calculate TTL based on user type and environment variables
        const defaultPatientTTL = 900;  // 15 minutes
        const defaultStaffTTL = 3600;   // 60 minutes
        const maxTTL = parseInt(process.env.FILE_SIGN_TTL_MAX || '7200'); // 2 hours max
        
        let ttl;
        if (isPatientAccess) {
            ttl = parseInt(process.env.FILE_SIGN_TTL_PATIENT || defaultPatientTTL);
        } else {
            ttl = parseInt(process.env.FILE_SIGN_TTL_STAFF || defaultStaffTTL);
        }
        
        // Enforce maximum TTL
        ttl = Math.min(ttl, maxTTL);
        
        // Generate signed URL with calculated TTL
        const { data: signedUrl, error: urlError } = await supabase.storage
            .from('patient-files')
            .createSignedUrl(normalizedPath, ttl);

        if (urlError) {
            throw new Error(`Failed to generate signed URL: ${urlError.message}`);
        }

        // Log access in audit
        await supabase
            .from('audit_log')
            .insert({
                actor: isPatientAccess ? `patient:${patientId}` : user.email,
                action: 'FILE_ACCESS',
                table_name: 'master_patient_uploads',
                row_pk: fileId,
                after_data: {
                    file_name: file.file_name,
                    access_type: isPatientAccess ? 'patient' : 'staff',
                    timestamp: new Date().toISOString()
                },
                ip: event.headers['x-forwarded-for'] || event.headers['client-ip'],
                user_agent: event.headers['user-agent']
            });

        // Return signed URL and metadata
        return {
            statusCode: 200,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: true,
                url: signedUrl.signedUrl,
                file: {
                    name: file.file_name,
                    type: file.file_type,
                    size: file.file_size,
                    uploaded_at: file.created_at,
                    uploaded_by: file.uploaded_by
                },
                expires_in: ttl
            })
        };

    } catch (error) {
        console.error('File access error:', error);
        return {
            statusCode: 500,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                error: 'Internal server error',
                message: error.message 
            })
        };
    }
};

/**
 * Helper function to check if user has access to file
 * Can be extended with more complex logic
 */
async function checkFileAccess(userId, fileId, role) {
    // Add any additional access rules here
    // For example, check if file is part of a shared report
    // or if user has special permissions
    
    return true; // Simplified for now
}
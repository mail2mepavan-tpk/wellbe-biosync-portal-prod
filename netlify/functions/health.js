/**
 * Health Check Endpoint
 * Validates all critical integrations and returns pass/fail status
 * 
 * GET /.netlify/functions/health
 * Returns: { status: "healthy|degraded|unhealthy", checks: {...}, timestamp: "..." }
 * 
 * Deployed: January 2025
 */

const { createClient } = require('@supabase/supabase-js');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event, context) => {
    // Only allow GET
    if (event.httpMethod !== 'GET') {
        return { 
            statusCode: 405, 
            body: JSON.stringify({ error: 'Method not allowed' }) 
        };
    }

    // Check authentication
    const authHeader = event.headers.authorization;
    const healthToken = process.env.HEALTH_TOKEN;
    const isPublicMode = event.queryStringParameters?.public === '1';

    // Require auth for non-public mode
    if (!isPublicMode) {
        if (!healthToken || !authHeader) {
            return {
                statusCode: 401,
                body: JSON.stringify({ error: 'Unauthorized' })
            };
        }

        // Check static token or JWT
        const token = authHeader.replace('Bearer ', '');
        
        // First try static token
        if (token !== healthToken) {
            // Try JWT validation
            try {
                const { data: { user }, error } = await supabase.auth.getUser(token);
                if (error || !user || user.user_metadata?.role !== 'admin') {
                    return {
                        statusCode: 401,
                        body: JSON.stringify({ error: 'Unauthorized - admin access required' })
                    };
                }
            } catch {
                return {
                    statusCode: 401,
                    body: JSON.stringify({ error: 'Invalid authorization' })
                };
            }
        }
    }

    const checks = {
        database: false,
        storage: false,
        stripe: false,
        webhookSecret: false,
        rls: false,
        envVars: false,
        clockDrift: false
    };

    const details = {};
    let overallStatus = 'healthy';

    try {
        // Audit private health checks only
        if (!isPublicMode) {
            try {
                await supabase
                    .from('audit_log')
                    .insert({
                        actor: authHeader ? 'Health Monitor' : 'Unknown',
                        action: 'HEALTH_CHECK',
                        table_name: 'system',
                        after_data: {
                            mode: 'private',
                            ip: event.headers['x-forwarded-for'] || event.headers['client-ip'],
                            user_agent: event.headers['user-agent'],
                            timestamp: new Date().toISOString()
                        }
                    });
            } catch (auditError) {
                // Don't fail health check if audit fails
                console.error('Failed to audit health check:', auditError);
            }
        }
        // 1. Check environment variables
        const requiredEnvVars = [
            'SUPABASE_URL',
            'SUPABASE_SERVICE_ROLE_KEY',
            'SUPABASE_ANON_KEY',
            'STRIPE_SECRET_KEY',
            'STRIPE_WEBHOOK_SECRET',
            'ANTHROPIC_API_KEY',
            'EMAIL_USER',
            'EMAIL_PASS'
        ];

        const missingVars = requiredEnvVars.filter(v => !process.env[v]);
        checks.envVars = missingVars.length === 0;
        
        if (!checks.envVars) {
            details.envVars = `Missing: ${missingVars.join(', ')}`;
            overallStatus = 'unhealthy';
        } else {
            details.envVars = 'All required environment variables present';
        }
        
        // Check BioSync async mode
        details.biosyncAsyncMode = process.env.BIOSYNC_ASYNC === 'true' ? 'Enabled (recommended)' : 'Disabled (synchronous)';

        // 2. Database connectivity and RLS check
        try {
            // Test basic query
            const { data: tableCheck, error: tableError } = await supabase
                .from('master_patients')
                .select('id')
                .limit(1);

            if (tableError) throw tableError;
            checks.database = true;
            details.database = 'Connected and responsive';

            // Check clock drift
            const { data: timeCheck, error: timeError } = await supabase
                .rpc('get_server_time');
            
            if (!timeError && timeCheck) {
                const serverTime = new Date(timeCheck).getTime();
                const localTime = Date.now();
                const drift = Math.abs(serverTime - localTime);
                
                checks.clockDrift = drift < 60000; // Less than 60 seconds
                details.clockDrift = `${Math.round(drift / 1000)}s drift`;
                
                if (drift > 60000) {
                    overallStatus = 'degraded';
                }
            }

            // Check RLS policies on critical tables
            const { data: rlsPolicies, error: rlsError } = await supabase
                .from('pg_policies')
                .select('schemaname, tablename, policyname, cmd')
                .or('tablename.like.master_%,tablename.like.biosync_%')
                .eq('schemaname', 'public');

            if (!rlsError && rlsPolicies) {
                const criticalTables = [
                    'master_patients', 'master_patient_payments', 'master_patient_notes',
                    'master_patient_uploads', 'master_patient_services', 'master_patient_tags',
                    'biosync_reports', 'biosync_patients', 'biosync_uploaded_files'
                ];
                
                const tablesWithPolicies = [...new Set(rlsPolicies.map(p => p.tablename))];
                const missingPolicies = criticalTables.filter(t => !tablesWithPolicies.includes(t));
                
                checks.rls = missingPolicies.length === 0;
                
                if (!isPublicMode) {
                    details.rls = missingPolicies.length === 0 
                        ? `RLS active on ${tablesWithPolicies.length} tables`
                        : `Missing RLS on: ${missingPolicies.join(', ')}`;
                } else {
                    details.rls = checks.rls ? 'Active' : 'Issues detected';
                }
                
                if (missingPolicies.length > 0) {
                    overallStatus = 'unhealthy';
                }
            }

        } catch (dbError) {
            checks.database = false;
            checks.rls = false;
            details.database = isPublicMode ? 'Connection failed' : `Connection failed: ${dbError.message}`;
            details.rls = 'Unable to verify';
            overallStatus = 'unhealthy';
        }

        // 3. Storage bucket check
        try {
            const { data: buckets, error: bucketError } = await supabase.storage
                .listBuckets();

            const patientFilesBucket = buckets?.find(b => b.id === 'patient-files');
            
            if (bucketError || !patientFilesBucket) {
                throw new Error('Patient files bucket not found');
            }

            // Verify it's private
            if (patientFilesBucket.public) {
                throw new Error('Patient files bucket is PUBLIC - should be private!');
            }

            // Test storage signing works (without exposing PHI)
            const testPath = `health-check/test-${Date.now()}.txt`;
            
            // Try to create a signed URL for non-existent file
            const { data: signedUrl, error: signError } = await supabase.storage
                .from('patient-files')
                .createSignedUrl(testPath, 60);

            if (signError) {
                throw new Error(`Storage signing failed: ${signError.message}`);
            }

            checks.storage = true;
            details.storage = isPublicMode ? 'Configured' : 'Bucket private, signing works';

        } catch (storageError) {
            checks.storage = false;
            details.storage = isPublicMode ? 'Storage error' : `Storage error: ${storageError.message}`;
            overallStatus = overallStatus === 'healthy' ? 'degraded' : overallStatus;
        }

        // 4. Stripe connectivity
        try {
            // Simple API call to verify key works
            const paymentMethods = await stripe.paymentMethods.list({ limit: 1 });
            checks.stripe = true;
            details.stripe = 'API key valid and connected';

        } catch (stripeError) {
            checks.stripe = false;
            details.stripe = `Stripe error: ${stripeError.message}`;
            overallStatus = overallStatus === 'healthy' ? 'degraded' : overallStatus;
        }

        // 5. Webhook secret format check
        try {
            const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
            
            // Basic validation - webhook secrets start with 'whsec_'
            if (webhookSecret && webhookSecret.startsWith('whsec_')) {
                checks.webhookSecret = true;
                details.webhookSecret = 'Webhook secret format valid';
            } else {
                throw new Error('Invalid webhook secret format');
            }

        } catch (webhookError) {
            checks.webhookSecret = false;
            details.webhookSecret = 'Webhook secret missing or invalid format';
            overallStatus = overallStatus === 'healthy' ? 'degraded' : overallStatus;
        }

        // 6. Recent activity check (only in non-public mode)
        if (!isPublicMode) {
            try {
                const twentyFourHoursAgo = new Date();
                twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

                const { data: recentActivity, error: activityError } = await supabase
                    .from('audit_log')
                    .select('action, at')
                    .gte('at', twentyFourHoursAgo.toISOString())
                    .limit(5)
                    .order('at', { ascending: false });

                if (!activityError && recentActivity) {
                    details.recentActivity = `${recentActivity.length} audit entries in last 24h`;
                }

            } catch (activityError) {
                // Non-critical, don't affect health status
                details.recentActivity = 'Unable to check recent activity';
            }
        }

        // Return health status
        const response = {
            status: overallStatus,
            timestamp: new Date().toISOString()
        };

        // In public mode, return minimal information
        if (isPublicMode) {
            response.checks = Object.keys(checks).reduce((acc, key) => {
                acc[key] = checks[key];
                return acc;
            }, {});
            // Only include minimal details
            response.summary = overallStatus === 'healthy' 
                ? 'All systems operational' 
                : 'Some systems experiencing issues';
        } else {
            // Full details for authenticated requests
            response.checks = checks;
            response.details = details;
            response.environment = process.env.NODE_ENV || 'unknown';
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Cache-Control': 'no-store',
                'Pragma': 'no-cache',
                'Expires': '0'
            },
            body: JSON.stringify(response, null, 2)
        };

    } catch (error) {
        // Catastrophic failure
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: 'unhealthy',
                error: 'Health check failed',
                message: error.message,
                timestamp: new Date().toISOString()
            })
        };
    }
};

/**
 * Required Supabase functions:
 * 
 * -- Get server time for clock drift check
 * CREATE OR REPLACE FUNCTION get_server_time()
 * RETURNS timestamptz AS $$
 * BEGIN
 *   RETURN NOW();
 * END;
 * $$ LANGUAGE plpgsql SECURITY DEFINER;
 * 
 * -- Optional: Check RLS status
 * CREATE OR REPLACE FUNCTION check_rls_status()
 * RETURNS TABLE(table_name text, rls_enabled boolean) AS $$
 * BEGIN
 *   RETURN QUERY
 *   SELECT 
 *     t.tablename::text,
 *     c.relrowsecurity as rls_enabled
 *   FROM pg_tables t
 *   JOIN pg_class c ON c.relname = t.tablename
 *   WHERE t.schemaname = 'public'
 *   AND t.tablename LIKE 'master_%'
 *   ORDER BY t.tablename;
 * END;
 * $$ LANGUAGE plpgsql SECURITY DEFINER;
 */
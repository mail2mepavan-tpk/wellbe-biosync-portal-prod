/**
 * CSP Report Collector
 * Receives Content Security Policy violation reports
 * Logs them for analysis before enforcing strict CSP
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client with error handling
let supabase;
try {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
        console.error('Missing required environment variables: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    } else {
        supabase = createClient(
            process.env.SUPABASE_URL,
            process.env.SUPABASE_SERVICE_ROLE_KEY
        );
    }
} catch (error) {
    console.error('Failed to initialize Supabase:', error);
}

// Simple rate limiter
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW = 5000; // 5 seconds
const MAX_BODY_SIZE = 50 * 1024; // 50KB

exports.handler = async (event, context) => {
    // CSP reports are sent as POST with JSON body
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: 'Method not allowed'
        };
    }
    
    // Sample only 10% of reports to reduce load
    if (Math.random() > 0.1) {
        return { statusCode: 204, body: '' }; // drop 90% to avoid 429
    }

    // Check body size
    const bodySize = event.body ? event.body.length : 0;
    if (bodySize > MAX_BODY_SIZE) {
        console.warn(`CSP report too large: ${bodySize} bytes`);
        return {
            statusCode: 400,
            body: 'Request body too large'
        };
    }

    // Rate limiting
    const clientIp = event.headers['x-forwarded-for']?.split(',')[0] || 
                    event.headers['client-ip'] || 
                    'unknown';
    const now = Date.now();
    const lastRequest = rateLimitMap.get(clientIp);

    if (lastRequest && (now - lastRequest) < RATE_LIMIT_WINDOW) {
        return {
            statusCode: 429,
            headers: {
                'Retry-After': Math.ceil(RATE_LIMIT_WINDOW / 1000)
            },
            body: 'Too many requests'
        };
    }

    rateLimitMap.set(clientIp, now);

    // Clean up old entries periodically
    if (rateLimitMap.size > 1000) {
        for (const [ip, timestamp] of rateLimitMap.entries()) {
            if (now - timestamp > RATE_LIMIT_WINDOW * 2) {
                rateLimitMap.delete(ip);
            }
        }
    }

    try {
        // Parse CSP report
        const report = JSON.parse(event.body);
        const cspReport = report['csp-report'] || report;

        // Extract key information and sanitize URLs (remove query params that might have PII)
        const sanitizeUrl = (url) => {
            if (!url) return '';
            try {
                const parsed = new URL(url);
                return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
            } catch {
                // If not a valid URL, just return the domain portion
                return url.split('?')[0];
            }
        };

        const violation = {
            document_uri: sanitizeUrl(cspReport['document-uri'] || cspReport.documentURI),
            referrer: sanitizeUrl(cspReport.referrer || ''),
            blocked_uri: sanitizeUrl(cspReport['blocked-uri'] || cspReport.blockedURI),
            violated_directive: cspReport['violated-directive'] || cspReport.violatedDirective,
            effective_directive: cspReport['effective-directive'] || cspReport.effectiveDirective,
            original_policy: (cspReport['original-policy'] || cspReport.originalPolicy || '').substring(0, 500), // Truncate long policies
            disposition: cspReport.disposition || 'report',
            status_code: cspReport['status-code'] || cspReport.statusCode || 0,
            source_file: sanitizeUrl(cspReport['source-file'] || cspReport.sourceFile),
            line_number: cspReport['line-number'] || cspReport.lineNumber,
            column_number: cspReport['column-number'] || cspReport.columnNumber,
            sample: (cspReport['script-sample'] || cspReport.sample || '').substring(0, 100) // Limit sample size
        };

        // Log to console for immediate visibility
        console.log('CSP Violation:', {
            blocked: violation.blocked_uri,
            directive: violation.violated_directive,
            page: violation.document_uri,
            source: violation.source_file
        });

        // Store in dedicated CSP reports table (if it exists)
        if (!supabase) {
            console.warn('Supabase not initialized, skipping CSP report storage');
        } else {
            try {
                await supabase
                    .from('csp_reports')
                    .insert({
                    ua: event.headers['user-agent'],
                    violated_directive: violation.violated_directive,
                    blocked_uri: violation.blocked_uri,
                    document_uri: violation.document_uri,
                    referrer: violation.referrer,
                    disposition: violation.disposition,
                    source_file: violation.source_file,
                    line_number: violation.line_number,
                    column_number: violation.column_number,
                    sample: violation.sample,
                    status_code: violation.status_code,
                    raw_report: cspReport,
                    ip_address: clientIp
                });
        } catch (tableError) {
            // If table doesn't exist, fall back to audit log
            console.log('CSP reports table not found, using audit_log');
            
            await supabase
                .from('audit_log')
                .insert({
                    actor: 'CSP Reporter',
                    action: 'CSP_VIOLATION',
                    table_name: 'security',
                    after_data: {
                        ...violation,
                        user_agent: event.headers['user-agent'],
                        ip: clientIp,
                        timestamp: new Date().toISOString()
                    }
                });
            }
        }

        // Check for critical violations that need immediate attention
        const criticalPatterns = [
            'unsafe-inline',
            'unsafe-eval',
            'data:',
            'blob:',
            'filesystem:'
        ];

        const isCritical = criticalPatterns.some(pattern => 
            violation.blocked_uri?.includes(pattern) || 
            violation.violated_directive?.includes(pattern)
        );

        if (isCritical) {
            console.error('CRITICAL CSP VIOLATION:', violation);
            
            // Could send Slack alert here for critical violations
            // await sendSlackAlert(violation);
        }

        // Return 204 No Content (standard for report endpoints)
        return {
            statusCode: 204,
            body: ''
        };

    } catch (error) {
        console.error('CSP report error:', error);
        
        // Still return 204 to prevent browser from retrying
        return {
            statusCode: 204,
            body: ''
        };
    }
};

/**
 * To analyze CSP reports:
 * 
 * -- Get recent violations
 * SELECT 
 *   (after_data->>'blocked_uri') as blocked,
 *   (after_data->>'violated_directive') as directive,
 *   COUNT(*) as count
 * FROM audit_log
 * WHERE action = 'CSP_VIOLATION'
 * AND at > NOW() - INTERVAL '24 hours'
 * GROUP BY blocked, directive
 * ORDER BY count DESC;
 * 
 * -- Find pages with most violations
 * SELECT 
 *   (after_data->>'document_uri') as page,
 *   COUNT(*) as violations
 * FROM audit_log
 * WHERE action = 'CSP_VIOLATION'
 * AND at > NOW() - INTERVAL '24 hours'
 * GROUP BY page
 * ORDER BY violations DESC;
 */
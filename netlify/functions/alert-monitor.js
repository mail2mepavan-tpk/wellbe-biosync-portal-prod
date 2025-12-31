/**
 * Alert Monitor Function
 * Monitors audit logs for critical events and sends Slack notifications
 * 
 * Schedule this to run every 5-10 minutes via cron-job.org or similar
 * GET /.netlify/functions/alert-monitor
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Alert thresholds
const ALERT_CONFIGS = {
    WEBHOOK_ERROR: {
        threshold: 3,        // Alert after 3 errors
        timeWindow: 300000,  // in 5 minutes
        severity: 'high'
    },
    FILE_ACCESS_DENIED: {
        threshold: 10,       // Alert after 10 denials
        timeWindow: 600000,  // in 10 minutes
        severity: 'medium'
    },
    HEALTH_CHECK_FAILED: {
        threshold: 2,        // Alert after 2 failures
        timeWindow: 300000,  // in 5 minutes
        severity: 'critical'
    },
    PAYMENT_FAILED: {
        threshold: 5,        // Alert after 5 failures
        timeWindow: 3600000, // in 1 hour
        severity: 'high'
    }
};

exports.handler = async (event, context) => {
    // Only allow authorized requests
    const authToken = event.headers.authorization?.replace('Bearer ', '');
    const alertToken = process.env.ALERT_TOKEN || process.env.HEALTH_TOKEN; // Separate token or fallback
    
    if (!authToken || authToken !== alertToken) {
        return {
            statusCode: 401,
            body: JSON.stringify({ error: 'Unauthorized' })
        };
    }
    
    // Additional IP allowlist check (optional)
    const clientIp = event.headers['x-forwarded-for']?.split(',')[0] || 
                    event.headers['client-ip'] || 
                    'unknown';
    const allowedIps = process.env.ALERT_ALLOWED_IPS?.split(',') || [];
    
    // If IP allowlist is configured, enforce it
    if (allowedIps.length > 0 && !allowedIps.includes(clientIp)) {
        console.log(`Alert monitor access denied from IP: ${clientIp}`);
        return {
            statusCode: 403,
            body: JSON.stringify({ error: 'Access denied' })
        };
    }

    // Rate limiting
    const rateLimitWindow = parseInt(process.env.ALERT_RATE_WINDOW || '600000'); // 10 minutes
    const rateLimitMax = parseInt(process.env.ALERT_RATE_MAX || '30'); // 30 requests
    
    // Simple in-memory rate limiter (resets on function cold start)
    if (!global.alertRateLimiter) {
        global.alertRateLimiter = new Map();
    }
    
    const now = Date.now();
    const rateLimitKey = clientIp || 'unknown';
    const userRequests = global.alertRateLimiter.get(rateLimitKey) || [];
    
    // Clean old entries
    const recentRequests = userRequests.filter(timestamp => now - timestamp < rateLimitWindow);
    
    if (recentRequests.length >= rateLimitMax) {
        console.log(`Rate limit exceeded for ${rateLimitKey}: ${recentRequests.length} requests in window`);
        return {
            statusCode: 429,
            body: JSON.stringify({ 
                error: 'Too many requests',
                retry_after: Math.ceil(rateLimitWindow / 1000)
            })
        };
    }
    
    // Record this request
    recentRequests.push(now);
    global.alertRateLimiter.set(rateLimitKey, recentRequests);
    
    // Clean up old IPs periodically
    if (global.alertRateLimiter.size > 100) {
        for (const [key, timestamps] of global.alertRateLimiter.entries()) {
            if (timestamps.every(t => now - t > rateLimitWindow)) {
                global.alertRateLimiter.delete(key);
            }
        }
    }

    const alerts = [];

    try {
        // Check each alert condition
        for (const [eventType, config] of Object.entries(ALERT_CONFIGS)) {
            const startTime = new Date(now - config.timeWindow).toISOString();
            
            // Query recent events
            const { data: events, error } = await supabase
                .from('audit_log')
                .select('*')
                .eq('action', eventType)
                .gte('at', startTime)
                .order('at', { ascending: false });

            if (error) {
                console.error(`Failed to query ${eventType}:`, error);
                continue;
            }

            // Check if threshold exceeded
            if (events && events.length >= config.threshold) {
                alerts.push({
                    type: eventType,
                    count: events.length,
                    threshold: config.threshold,
                    timeWindow: config.timeWindow / 60000, // Convert to minutes
                    severity: config.severity,
                    recentEvents: events.slice(0, 5), // Last 5 events
                    firstEvent: events[events.length - 1],
                    lastEvent: events[0]
                });
            }
        }

        // Check for degraded health status
        const { data: lastHealthCheck } = await supabase
            .from('audit_log')
            .select('after_data')
            .eq('action', 'HEALTH_CHECK')
            .order('at', { ascending: false })
            .limit(1)
            .single();

        if (lastHealthCheck?.after_data?.status && 
            lastHealthCheck.after_data.status !== 'healthy') {
            alerts.push({
                type: 'HEALTH_STATUS_DEGRADED',
                severity: 'high',
                status: lastHealthCheck.after_data.status,
                details: lastHealthCheck.after_data
            });
        }

        // Send alerts if any
        if (alerts.length > 0) {
            await sendSlackAlerts(alerts);
            
            // Log that alerts were sent
            await supabase
                .from('audit_log')
                .insert({
                    actor: 'Alert Monitor',
                    action: 'ALERTS_SENT',
                    table_name: 'monitoring',
                    after_data: {
                        alert_count: alerts.length,
                        alert_types: alerts.map(a => a.type),
                        timestamp: new Date().toISOString()
                    }
                });
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Cache-Control': 'no-store',
                'Pragma': 'no-cache'
            },
            body: JSON.stringify({
                checked: true,
                alerts_sent: alerts.length,
                timestamp: new Date().toISOString()
            })
        };

    } catch (error) {
        console.error('Alert monitor error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({
                error: 'Alert monitor failed',
                message: error.message
            })
        };
    }
};

async function sendSlackAlerts(alerts) {
    const webhookUrl = process.env.SLACK_WEBHOOK;
    if (!webhookUrl) {
        console.error('SLACK_WEBHOOK not configured');
        return;
    }

    const blocks = [
        {
            type: "header",
            text: {
                type: "plain_text",
                text: "🚨 Be Well System Alerts"
            }
        },
        {
            type: "section",
            text: {
                type: "mrkdwn",
                text: `*${alerts.length} alert${alerts.length > 1 ? 's' : ''} triggered*`
            }
        }
    ];

    // Add details for each alert
    for (const alert of alerts) {
        const emoji = alert.severity === 'critical' ? '🔴' : 
                      alert.severity === 'high' ? '🟠' : '🟡';

        blocks.push({
            type: "divider"
        });

        if (alert.type === 'HEALTH_STATUS_DEGRADED') {
            blocks.push({
                type: "section",
                text: {
                    type: "mrkdwn",
                    text: `${emoji} *Health Check Degraded*\nStatus: \`${alert.status}\`\nDetails: ${JSON.stringify(alert.details)}`
                }
            });
        } else {
            blocks.push({
                type: "section",
                fields: [
                    {
                        type: "mrkdwn",
                        text: `*Alert Type:*\n${emoji} ${alert.type}`
                    },
                    {
                        type: "mrkdwn",
                        text: `*Threshold:*\n${alert.count} events (>${alert.threshold} in ${alert.timeWindow}min)`
                    }
                ]
            });

            // Add sample error for webhook errors
            if (alert.type === 'WEBHOOK_ERROR' && alert.lastEvent?.after_data?.error) {
                blocks.push({
                    type: "section",
                    text: {
                        type: "mrkdwn",
                        text: `*Last Error:*\n\`\`\`${alert.lastEvent.after_data.error}\`\`\``
                    }
                });
            }
        }
    }

    // Add action buttons
    blocks.push(
        {
            type: "divider"
        },
        {
            type: "actions",
            elements: [
                {
                    type: "button",
                    text: {
                        type: "plain_text",
                        text: "View Health Dashboard"
                    },
                    url: `${process.env.PROD_URL || 'https://bewelllifestylecenters.com'}/testing/health-check-dashboard.html`,
                    style: "primary"
                },
                {
                    type: "button",
                    text: {
                        type: "plain_text",
                        text: "View Audit Logs"
                    },
                    url: `${process.env.SUPABASE_URL}/project/default/editor`,
                    style: "danger"
                }
            ]
        }
    );

    // Send to Slack
    try {
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ blocks })
        });

        if (!response.ok) {
            throw new Error(`Slack webhook failed: ${response.status}`);
        }
    } catch (error) {
        console.error('Failed to send Slack alert:', error);
        throw error;
    }
}

/**
 * To schedule this monitor:
 * 1. Use cron-job.org or similar service
 * 2. Set URL: https://your-domain/.netlify/functions/alert-monitor
 * 3. Add header: Authorization: Bearer YOUR_HEALTH_TOKEN
 * 4. Schedule: Every 5-10 minutes
 * 
 * Or use GitHub Actions:
 * - Add to existing workflow
 * - Run on schedule (cron)
 */
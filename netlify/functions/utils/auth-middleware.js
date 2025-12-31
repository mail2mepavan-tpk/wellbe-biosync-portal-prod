/**
 * Authentication Middleware for Netlify Functions
 * Provides secure authentication and authorization for Reserve system
 */

const { createClient } = require('@supabase/supabase-js');
const jwt = require('jsonwebtoken');

// Initialize Supabase client
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Rate limiting configuration
const rateLimits = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const DEFAULT_RATE_LIMIT = 20; // requests per minute

class AuthMiddleware {
    /**
     * Verify authentication and authorization
     */
    static async verify(event, requiredRoles = []) {
        const headers = {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'Content-Type': 'application/json'
        };

        try {
            // Extract auth header
            const authHeader = event.headers.authorization || event.headers.Authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                return {
                    authorized: false,
                    response: {
                        statusCode: 401,
                        headers,
                        body: JSON.stringify({
                            success: false,
                            error: 'Missing authentication token',
                            code: 'UNAUTHORIZED'
                        })
                    }
                };
            }

            // Extract token
            const token = authHeader.substring(7);
            
            // Verify JWT token
            let decoded;
            try {
                decoded = jwt.verify(token, process.env.SUPABASE_JWT_SECRET);
            } catch (jwtError) {
                return {
                    authorized: false,
                    response: {
                        statusCode: 401,
                        headers,
                        body: JSON.stringify({
                            success: false,
                            error: 'Invalid authentication token',
                            code: 'INVALID_TOKEN'
                        })
                    }
                };
            }

            // Get user from Supabase
            const { data: userData, error: userError } = await supabase.auth.getUser(token);
            
            if (userError || !userData.user) {
                return {
                    authorized: false,
                    response: {
                        statusCode: 401,
                        headers,
                        body: JSON.stringify({
                            success: false,
                            error: 'Token validation failed',
                            code: 'TOKEN_INVALID'
                        })
                    }
                };
            }

            const user = userData.user;

            // Get staff details
            const { data: staffData, error: staffError } = await supabase
                .from('staff')
                .select('id, role, name, permissions')
                .eq('email', user.email)
                .single();

            if (staffError || !staffData) {
                return {
                    authorized: false,
                    response: {
                        statusCode: 403,
                        headers,
                        body: JSON.stringify({
                            success: false,
                            error: 'User is not authorized staff',
                            code: 'NOT_STAFF'
                        })
                    }
                };
            }

            // Check role permissions
            if (requiredRoles.length > 0 && !requiredRoles.includes(staffData.role)) {
                return {
                    authorized: false,
                    response: {
                        statusCode: 403,
                        headers,
                        body: JSON.stringify({
                            success: false,
                            error: `Insufficient permissions. Required role: ${requiredRoles.join(' or ')}`,
                            code: 'INSUFFICIENT_PERMISSIONS'
                        })
                    }
                };
            }

            // Check rate limit
            const clientIp = event.headers['x-forwarded-for'] || 
                           event.headers['x-real-ip'] || 
                           'unknown';
            const rateLimitKey = `${clientIp}:${user.email}`;
            
            if (!this.checkRateLimit(rateLimitKey)) {
                return {
                    authorized: false,
                    response: {
                        statusCode: 429,
                        headers,
                        body: JSON.stringify({
                            success: false,
                            error: 'Rate limit exceeded. Please try again later.',
                            code: 'RATE_LIMITED'
                        })
                    }
                };
            }

            // Return authorized user data
            return {
                authorized: true,
                user: {
                    id: staffData.id,
                    email: user.email,
                    name: staffData.name,
                    role: staffData.role,
                    permissions: staffData.permissions || {},
                    authId: user.id
                },
                headers
            };

        } catch (error) {
            console.error('Auth middleware error:', error);
            return {
                authorized: false,
                response: {
                    statusCode: 500,
                    headers,
                    body: JSON.stringify({
                        success: false,
                        error: 'Authentication error',
                        code: 'AUTH_ERROR'
                    })
                }
            };
        }
    }

    /**
     * Check rate limiting
     */
    static checkRateLimit(key, limit = DEFAULT_RATE_LIMIT) {
        const now = Date.now();
        
        // Clean old entries
        for (const [k, data] of rateLimits.entries()) {
            if (now - data.windowStart > RATE_LIMIT_WINDOW) {
                rateLimits.delete(k);
            }
        }
        
        // Check current rate
        const data = rateLimits.get(key) || { count: 0, windowStart: now };
        
        if (now - data.windowStart <= RATE_LIMIT_WINDOW && data.count >= limit) {
            return false;
        }
        
        // Update count
        data.count++;
        rateLimits.set(key, data);
        
        return true;
    }

    /**
     * Log activity for audit trail
     */
    static async logActivity(user, activity, metadata = {}) {
        try {
            await supabase
                .from('activity_logs')
                .insert({
                    user_id: user.id,
                    user_type: 'staff',
                    activity_type: activity.type,
                    activity_description: activity.description,
                    metadata: {
                        ...metadata,
                        staff_role: user.role,
                        staff_name: user.name,
                        timestamp: new Date().toISOString()
                    },
                    ip_address: metadata.ip_address || 'unknown',
                    user_agent: metadata.user_agent || 'unknown'
                });
        } catch (error) {
            console.error('Failed to log activity:', error);
        }
    }

    /**
     * Create response with CORS headers
     */
    static createResponse(statusCode, body, additionalHeaders = {}) {
        return {
            statusCode,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Content-Type': 'application/json',
                ...additionalHeaders
            },
            body: JSON.stringify(body)
        };
    }
}

module.exports = AuthMiddleware;
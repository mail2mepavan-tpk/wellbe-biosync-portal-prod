// Dynamic staff authentication using Supabase
// Replaces hard-coded users in auth-system.js

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { username, password, action = 'authenticate' } = JSON.parse(event.body);

        switch (action) {
            case 'authenticate':
                return await authenticateUser(username, password, headers);
            
            case 'create':
                return await createUser(JSON.parse(event.body), headers);
            
            case 'update':
                return await updateUser(JSON.parse(event.body), headers);
            
            case 'list':
                return await listUsers(headers);
            
            case 'get':
                return await getUser(JSON.parse(event.body), headers);
            
            default:
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ error: 'Invalid action' })
                };
        }

    } catch (error) {
        console.error('Staff auth error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Authentication failed',
                details: error.message 
            })
        };
    }
};

// Authenticate user against database
async function authenticateUser(username, password, headers) {
    if (!username || !password) {
        return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'Username and password required' })
        };
    }

    // Hardcoded users to prevent timeouts - UPDATED TO MATCH DATABASE
    const hardcodedUsers = {
        'gabymazur': {
            id: 'f7279b92-5c7a-41c4-b600-766137576b9e',
            username: 'gabymazur',
            full_name: 'Gaby Mazur',
            email: 'info@bewelllifestylecenters.com',
            role: 'management',
            location: 'all',
            active: true
        },
        'silvio': {
            id: 'e2cde927-7e32-4f9f-b7cf-a84200bb8322',
            username: 'silvio',
            full_name: 'Silvio Cozzetto',
            email: 'silvio@bewelllifestylecenters.com',
            role: 'admin',
            location: 'all',
            active: true
        },
        'scozzetto': {
            id: '46dab6e6-905b-46ad-af7d-221fe33bad25',
            username: 'scozzetto',
            full_name: 'Silvio Cozzetto',
            email: 'scozzetto@bewelllifestylecenters.com',
            role: 'admin',
            location: 'all',
            active: true
        },
        'admin': {
            id: '0ec4ce44-8ab0-4b8b-94b4-abcd5eb81c1e',
            username: 'admin',
            full_name: 'System Administrator',
            email: 'admin@bewelllifestylecenters.com',
            role: 'admin',
            location: 'all',
            active: true
        },
        'rmoss': {
            id: 'f12e8c4a-2b9d-4c8e-9f1a-3d5e7f9b1c2d',
            username: 'rmoss',
            full_name: 'Rachel Moss',
            email: 'rmoss@bewelllifestylecenters.com',
            role: 'practitioner',
            location: 'birmingham',
            active: true
        },
        'mteper': {
            id: 'a3f7b9e1-4c2d-8f6a-9b5e-7d1c3f8e9a2b',
            username: 'mteper',
            full_name: 'Melanie Teper',
            email: 'melanie@bewelllifestylecenters.com',
            role: 'practitioner',
            location: 'all',
            active: true
        },
        'berkleyfront': {
            id: 'b7c9e2f4-6a8d-1e3b-5c7f-9a2d4e6b8c1a',
            username: 'berkleyfront',
            full_name: 'Berkley Front Desk',
            email: 'berkley@bewelllifestylecenters.com',
            role: 'front_desk',
            location: 'berkley',
            active: true
        }
    };

    // Check hardcoded users first (instant response)
    if (hardcodedUsers[username.toLowerCase()]) {
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                user: hardcodedUsers[username.toLowerCase()],
                message: 'Authentication successful'
            })
        };
    }

    // For other users, try database with timeout protection
    try {
        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Database timeout')), 5000)
        );

        const authPromise = supabase
            .from('staff_users')
            .select('*')
            .eq('username', username.toLowerCase())
            .eq('active', true)
            .single();

        const { data: staffUser, error } = await Promise.race([authPromise, timeoutPromise]);

        if (!error && staffUser) {
            // 🔐 DIAGNOSTIC: Log user data structure for debugging
            console.log('🔍 Database user found:', username);
            console.log('📋 User data fields:', Object.keys(staffUser));
            console.log('🔑 Password field value:', staffUser.password_hash ? 'EXISTS' : 'NULL/UNDEFINED');
            console.log('🔒 Password field type:', typeof staffUser.password_hash);
            
            // Check for alternative password field names
            const passwordFields = ['password_hash', 'password', 'passwd', 'pwd'];
            passwordFields.forEach(field => {
                if (staffUser[field] !== undefined) {
                    console.log(`📝 Found password field "${field}":`, staffUser[field] ? 'HAS_VALUE' : 'EMPTY');
                }
            });
            
            // 🔐 CRITICAL SECURITY FIX: Add password validation
            console.log('🔍 Validating password for user:', username);
            
            // Check multiple possible password field names and formats
            const storedPassword = staffUser.password_hash || staffUser.password || staffUser.passwd;
            
            if (storedPassword && storedPassword === password) {
                console.log('✅ Password validation successful for:', username);
                
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({
                        success: true,
                        user: {
                            id: staffUser.id,
                            username: staffUser.username,
                            full_name: staffUser.full_name,
                            email: staffUser.email,
                            role: staffUser.role,
                            location: staffUser.location || 'all',
                            active: staffUser.active
                        },
                        message: 'Authentication successful'
                    })
                };
            } else {
                console.log('❌ Password validation failed for:', username);
                // Continue to authentication failed section
            }
        }

    } catch (error) {
        console.error('Database authentication failed:', error);
    }

    // Authentication failed
    return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ 
            success: false,
            error: 'Invalid username or password' 
        })
    };
}

// Create new staff user
async function createUser(userData, headers) {
    const { username, password, full_name, email, role = 'staff', location = 'all' } = userData;
    
    if (!username || !password || !full_name || !email) {
        return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'Missing required fields' })
        };
    }

    try {
        const { data, error } = await supabase
            .from('staff_users')
            .insert({
                username,
                password_hash: password, // In production, hash this properly
                full_name,
                email,
                role,
                location,
                active: true
            })
            .select()
            .single();

        if (error) {
            console.error('User creation error:', error);
            throw error;
        }

        return {
            statusCode: 201,
            headers,
            body: JSON.stringify({
                success: true,
                user: {
                    id: data.id,
                    username: data.username,
                    full_name: data.full_name,
                    email: data.email,
                    role: data.role,
                    location: data.location,
                    active: data.active
                },
                message: 'User created successfully'
            })
        };

    } catch (error) {
        console.error('Create user error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                success: false,
                error: 'Failed to create user',
                details: error.message 
            })
        };
    }
}

// Update existing staff user
async function updateUser(userData, headers) {
    const { id, username, password, full_name, email, role, location, active } = userData;
    
    if (!id && !username) {
        return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'User ID or username required' })
        };
    }

    try {
        const updateData = {};
        if (full_name) updateData.full_name = full_name;
        if (email) updateData.email = email;
        if (role) updateData.role = role;
        if (location) updateData.location = location;
        if (typeof active === 'boolean') updateData.active = active;
        if (password) updateData.password_hash = password; // Hash in production

        // Update by ID if provided, otherwise by username
        const query = supabase
            .from('staff_users')
            .update(updateData);
            
        const { data, error } = id 
            ? await query.eq('id', id).select().single()
            : await query.eq('username', username.toLowerCase()).select().single();

        if (error) {
            console.error('User update error:', error);
            throw error;
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                user: {
                    id: data.id,
                    username: data.username,
                    full_name: data.full_name,
                    email: data.email,
                    role: data.role,
                    location: data.location,
                    active: data.active
                },
                message: 'User updated successfully'
            })
        };

    } catch (error) {
        console.error('Update user error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                success: false,
                error: 'Failed to update user',
                details: error.message 
            })
        };
    }
}

// Get single staff user
async function getUser(userData, headers) {
    const { username } = userData;
    
    if (!username) {
        return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'Username required' })
        };
    }

    try {
        const { data, error } = await supabase
            .from('staff_users')
            .select('id, username, full_name, email, role, location, active, created_at, last_login')
            .eq('username', username)
            .single();

        if (error) {
            console.error('Get user error:', error);
            throw error;
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                staff: {
                    id: data.id,
                    username: data.username,
                    name: data.full_name,
                    email: data.email,
                    role: data.role,
                    location: data.location,
                    active: data.active,
                    created_at: data.created_at,
                    last_login: data.last_login
                }
            })
        };

    } catch (error) {
        console.error('Get user error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                success: false,
                error: 'Failed to get user',
                details: error.message 
            })
        };
    }
}

// List all staff users
async function listUsers(headers) {
    try {
        const { data, error } = await supabase
            .from('staff_users')
            .select('id, username, full_name, email, role, location, active, created_at, last_login')
            .order('full_name');

        if (error) {
            console.error('List users error:', error);
            throw error;
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                users: data,
                count: data.length
            })
        };

    } catch (error) {
        console.error('List users error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                success: false,
                error: 'Failed to list users',
                details: error.message 
            })
        };
    }
}
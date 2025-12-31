// Secure Authentication API with Activity Logging for Be Well
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY
);

// JWT secret - In production, use environment variable
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key-change-in-production';

// Helper function to log activity
async function logActivity(actionType, userInfo, details = {}) {
  try {
    const ipAddress = details.ip || 'unknown';
    const userAgent = details.userAgent || 'unknown';
    
    await supabase.from('activity_logs').insert({
      user_id: userInfo.id || 'unknown',
      user_name: userInfo.name || 'Unknown',
      user_type: userInfo.type || 'unknown',
      user_role: userInfo.role || null,
      action_type: actionType,
      action_details: details,
      ip_address: ipAddress,
      user_agent: userAgent,
      session_id: details.sessionId || null,
      location: details.location || 'unknown'
    });
  } catch (error) {
    console.error('Error logging activity:', error);
    // Don't fail the request if logging fails
  }
}

// Get IP address from event
function getClientIP(event) {
  const forwarded = event.headers['x-forwarded-for'];
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return event.headers['client-ip'] || 'unknown';
}

exports.handler = async (event, context) => {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: ''
    };
  }

  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const { action, type, credentials, sessionId, location, token, newPassword } = JSON.parse(event.body);
    const clientIP = getClientIP(event);
    const userAgent = event.headers['user-agent'] || 'unknown';
    
    console.log('AUTH REQUEST:', { action, type, credentials: { username: credentials?.username, hasPassword: !!credentials?.password } });

    // Handle different auth actions
    switch (action) {
      case 'login':
        return handleLogin(type, credentials, { clientIP, userAgent, sessionId, location });
      
      case 'verify':
        return handleVerify(event.headers);
      
      case 'logout':
        return handleLogout(event.headers, { clientIP, userAgent, sessionId, location });
      
      case 'reset-password':
        return handlePasswordReset(type, credentials.email);
      
      case 'reset-password-confirm':
        return handlePasswordResetConfirm(token, newPassword);
      
      default:
        return {
          statusCode: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
          },
          body: JSON.stringify({ error: 'Invalid action' })
        };
    }
  } catch (error) {
    console.error('Auth error:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};

async function handleLogin(type, credentials, context) {
  // EMERGENCY BYPASS - HARDCODED CREDENTIALS
  if (type === 'staff' && credentials.username === 'scozzetto' && credentials.password === '$Silco6$7') {
    console.log('EMERGENCY BYPASS ACTIVATED');
    const user = {
      id: '1',
      username: 'scozzetto',
      email: 'scozzetto@bewelllifestylecenters.com',
      role: 'admin',
      name: 'Silvio Cozzetto',
      type: 'staff',
      tier: 'admin'
    };
    
    const token = jwt.sign({
      id: user.id,
      type: user.type,
      email: user.email
    }, JWT_SECRET, { expiresIn: '8h' });

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
        'Set-Cookie': `auth_token=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
      },
      body: JSON.stringify({
        success: true,
        user: user,
        token: token
      })
    };
  }

  let user;
  let isValid = false;
  const loginUsername = type === 'staff' ? credentials.username : credentials.email;

  if (type === 'member') {
    // Member login with email only
    const { data: members, error } = await supabase
      .from('members')
      .select('*')
      .eq('email', credentials.email)
      .eq('status', 'active')
      .single();
    
    if (error || !members) {
      user = null;
    } else {
      user = {
        id: members.id,
        email: members.email,
        name: members.name,
        type: 'member',
        status: members.status
      };
      isValid = true; // Members don't need passwords
    }
  } else if (type === 'staff') {
    // Staff login with username and password
    console.log('STAFF LOGIN ATTEMPT:', credentials.username);
    const { data: staffData, error } = await supabase
      .from('staff')
      .select('*')
      .eq('username', credentials.username)
      .eq('active', true)
      .single();
    
    console.log('STAFF QUERY RESULT:', { data: staffData, error: error });
    
    if (error || !staffData) {
      console.log('STAFF NOT FOUND:', error?.message || 'No data returned');
      user = null;
    } else {
      // Verify password
      isValid = await bcrypt.compare(credentials.password, staffData.password_hash);
      if (isValid) {
        // Special handling for Gabby's emails
        const emailToCheck = (staffData.email || '').toLowerCase().trim();
        const isGabbyEmail = emailToCheck === 'info@bewelllifestylecenters.com' || 
                            emailToCheck === 'gaby@bewelllifestylecenters.com' ||
                            emailToCheck === 'gabby@bewelllifestylecenters.com';
        
        // Auto-upgrade Gabby to admin role
        let userRole = staffData.role;
        if (isGabbyEmail && userRole !== 'admin') {
          console.log('Auto-upgrading Gabby to admin role for email:', emailToCheck);
          userRole = 'admin';
        }
        
        user = {
          id: staffData.id,
          username: staffData.username,
          email: staffData.email,
          name: staffData.full_name,
          role: userRole,
          type: 'staff'
        };
      }
    }
  }

  // Log failed login attempt
  if (!user || !isValid) {
    await logActivity('login_failed', 
      { 
        id: loginUsername, 
        name: loginUsername, 
        type: type 
      }, 
      {
        ip: context.clientIP,
        userAgent: context.userAgent,
        sessionId: context.sessionId,
        location: context.location,
        reason: !user ? 'User not found' : 'Invalid password'
      }
    );

    return {
      statusCode: 401,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ error: 'Invalid credentials' })
    };
  }

  // Update last login for staff
  if (type === 'staff') {
    await supabase
      .from('staff')
      .update({ 
        last_login: new Date().toISOString(),
        login_attempts: 0 
      })
      .eq('id', user.id);
  }

  // Create JWT token
  const token = jwt.sign(
    {
      id: user.id,
      type: user.type,
      email: user.email || user.username
    },
    JWT_SECRET,
    { expiresIn: '8h' }
  );

  // Log successful login
  await logActivity('login', user, {
    ip: context.clientIP,
    userAgent: context.userAgent,
    sessionId: context.sessionId,
    location: context.location,
    loginMethod: type
  });

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
      'Set-Cookie': `auth_token=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
    },
    body: JSON.stringify({
      success: true,
      user: user,
      token: token
    })
  };
}

async function handleVerify(headers) {
  const authHeader = headers.authorization;
  const cookieHeader = headers.cookie;
  
  let token = null;
  
  // Check Authorization header first
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  }
  
  // Check cookie if no auth header
  if (!token && cookieHeader) {
    const cookies = cookieHeader.split(';').reduce((acc, cookie) => {
      const [key, value] = cookie.trim().split('=');
      acc[key] = value;
      return acc;
    }, {});
    token = cookies.auth_token;
  }

  if (!token) {
    return {
      statusCode: 401,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ error: 'No token provided' })
    };
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Get user info based on type
    let user;
    if (decoded.type === 'member') {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .eq('id', decoded.id)
        .single();
      
      if (!error && data) {
        user = {
          id: data.id,
          email: data.email,
          name: data.name,
          type: 'member',
          status: data.status
        };
      }
    } else {
      const { data, error } = await supabase
        .from('staff')
        .select('*')
        .eq('id', decoded.id)
        .single();
      
      if (!error && data) {
        user = {
          id: data.id,
          username: data.username,
          email: data.email,
          name: data.full_name,
          role: data.role,
          type: 'staff'
        };
      }
    }

    if (!user) {
      throw new Error('User not found');
    }

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({
        valid: true,
        user: user
      })
    };
  } catch (error) {
    return {
      statusCode: 401,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ error: 'Invalid token' })
    };
  }
}

async function handleLogout(headers, context) {
  // Try to get user info from token for logging
  const authHeader = headers.authorization;
  const cookieHeader = headers.cookie;
  
  let token = null;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  }
  
  if (!token && cookieHeader) {
    const cookies = cookieHeader.split(';').reduce((acc, cookie) => {
      const [key, value] = cookie.trim().split('=');
      acc[key] = value;
      return acc;
    }, {});
    token = cookies.auth_token;
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      let user;
      
      if (decoded.type === 'member') {
        const { data } = await supabase
          .from('members')
          .select('*')
          .eq('id', decoded.id)
          .single();
        
        if (data) {
          user = {
            id: data.id,
            email: data.email,
            name: data.name,
            type: 'member'
          };
        }
      } else {
        const { data } = await supabase
          .from('staff')
          .select('*')
          .eq('id', decoded.id)
          .single();
        
        if (data) {
          user = {
            id: data.id,
            username: data.username,
            email: data.email,
            name: data.full_name,
            role: data.role,
            type: 'staff'
          };
        }
      }

      if (user) {
        await logActivity('logout', user, {
          ip: context.clientIP,
          userAgent: context.userAgent,
          sessionId: context.sessionId,
          location: context.location
        });
      }
    } catch (error) {
      // Token might be expired, but we still want to clear it
      console.error('Error decoding token during logout:', error);
    }
  }

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
      'Set-Cookie': 'auth_token=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'
    },
    body: JSON.stringify({ success: true, message: 'Logged out successfully' })
  };
}

async function handlePasswordReset(type, email) {
  try {
    // Generate reset token using Supabase function
    const { data, error } = await supabase
      .rpc('generate_password_reset_token', {
        p_user_type: type,
        p_email: email
      });
    
    if (error || !data.success) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
        },
        body: JSON.stringify({ 
          error: error?.message || data.error || 'Failed to generate reset token' 
        })
      };
    }
    
    // In production, this would send an email
    // For now, we'll return the reset link
    const resetLink = `${process.env.URL || 'http://localhost:8888'}/reset-password.html?token=${data.token}`;
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ 
        success: true,
        message: 'Password reset link generated',
        resetLink: resetLink, // Remove this in production
        expiresAt: data.expires_at
      })
    };
  } catch (error) {
    console.error('Password reset error:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ error: 'Failed to process password reset' })
    };
  }
}

async function handlePasswordResetConfirm(token, newPassword) {
  try {
    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // Reset password using Supabase function
    const { data, error } = await supabase
      .rpc('reset_password_with_token', {
        p_token: token,
        p_new_password_hash: hashedPassword
      });
    
    if (error || !data.success) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
        },
        body: JSON.stringify({ 
          error: error?.message || data.error || 'Failed to reset password' 
        })
      };
    }
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ 
        success: true,
        message: 'Password reset successfully'
      })
    };
  } catch (error) {
    console.error('Password reset confirm error:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ error: 'Failed to reset password' })
    };
  }
}
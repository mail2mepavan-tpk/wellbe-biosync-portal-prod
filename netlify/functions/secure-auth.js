// Secure Authentication API for Be Well
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Production credentials - matching existing portal credentials
const USERS = {
  members: {
    'test@bewell.com': {
      id: 'member-001',
      email: 'test@bewell.com',
      name: 'Demo Member',
      type: 'member',
      status: 'active'
    },
    'silvio@bewelllifestylecenters.com': {
      id: 'member-002',
      email: 'silvio@bewelllifestylecenters.com',
      name: 'Silvio Cozzetto',
      type: 'member',
      status: 'active'
    },
    'cozzetto@infinitymgtsys.com': {
      id: 'member-003',
      email: 'cozzetto@infinitymgtsys.com',
      name: 'Silvio Cozzetto',
      type: 'member',
      status: 'cancelled'
    },
    'test321@stripetest.ca': {
      id: 'member-004',
      email: 'test321@stripetest.ca',
      name: 'Test Client',
      type: 'member',
      status: 'active'
    }
  },
  staff: {
    'admin': {
      id: 'staff-001',
      username: 'admin',
      password: bcrypt.hashSync('750Shelby', 10),
      name: 'Admin User',
      role: 'management',
      type: 'staff'
    },
    'silvio': {
      id: 'staff-002',
      username: 'silvio',
      password: bcrypt.hashSync('$Be7926570', 10),
      name: 'Silvio Cozzetto',
      role: 'management',
      type: 'staff'
    },
    'bhamfront': {
      id: 'staff-003',
      username: 'bhamfront',
      password: bcrypt.hashSync('$Be7926570', 10),
      name: 'Front Desk',
      role: 'admin',
      type: 'staff'
    }
  }
};

// JWT secret - In production, use environment variable
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key-change-in-production';

exports.handler = async (event, context) => {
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
    const { action, type, credentials } = JSON.parse(event.body);

    // Handle different auth actions
    switch (action) {
      case 'login':
        return handleLogin(type, credentials);
      
      case 'verify':
        return handleVerify(event.headers);
      
      case 'logout':
        return handleLogout();
      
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

async function handleLogin(type, credentials) {
  let user;
  let isValid = false;

  if (type === 'member') {
    // Member login with email only (like original portal)
    user = USERS.members[credentials.email];
    if (user && user.status === 'active') {
      isValid = true; // Members don't need passwords, just valid email
    }
  } else if (type === 'staff') {
    // Staff login with username and password
    user = USERS.staff[credentials.username];
    if (user) {
      isValid = await bcrypt.compare(credentials.password, user.password);
    }
  }

  if (!user || !isValid) {
    return {
      statusCode: 401,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ error: 'Invalid credentials' })
    };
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

  // Remove password from response
  const { password, ...userWithoutPassword } = user;

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
      'Set-Cookie': `auth_token=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
    },
    body: JSON.stringify({
      success: true,
      user: userWithoutPassword,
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
      user = USERS.members[decoded.email];
    } else {
      user = USERS.staff[decoded.email];
    }

    if (!user) {
      throw new Error('User not found');
    }

    const { password, ...userWithoutPassword } = user;

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({
        valid: true,
        user: userWithoutPassword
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

async function handleLogout() {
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
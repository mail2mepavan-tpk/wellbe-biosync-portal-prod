// Emergency authentication that doesn't touch Supabase
const bcrypt = require('bcryptjs');

exports.handler = async (event, context) => {
  // Handle CORS
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: ''
    };
  }

  try {
    const { username, password } = JSON.parse(event.body || '{}');
    
    console.log('🚨 Emergency authentication attempt for:', username);
    
    // Emergency users - hardcoded for immediate access
    const emergencyUsers = {
      'scozzetto': {
        password: '$Silco6$7',
        user: {
          id: 'emergency-scozzetto',
          username: 'scozzetto',
          full_name: 'Silvio Cozzetto',
          email: 'scozzetto@bewelllifestylecenters.com',
          role: 'admin',
          active: true
        }
      },
      'gabymazur': {
        password: '$Be7926570!',
        user: {
          id: 'emergency-gaby',
          username: 'gabymazur',
          full_name: 'Gaby Mazur',
          email: 'info@bewelllifestylecenters.com',
          role: 'admin',
          active: true
        }
      },
      'admin': {
        password: '750Shelby',
        user: {
          id: 'emergency-admin',
          username: 'admin',
          full_name: 'Admin User',
          email: 'admin@bewelllifestylecenters.com',
          role: 'admin',
          active: true
        }
      },
      'silvio': {
        password: '$Be7926570',
        user: {
          id: 'emergency-silvio',
          username: 'silvio',
          full_name: 'Silvio Cozzetto',
          email: 'silvio@bewelllifestylecenters.com',
          role: 'admin',
          active: true
        }
      }
    };
    
    const emergencyUser = emergencyUsers[username?.toLowerCase()];
    
    if (emergencyUser && password === emergencyUser.password) {
      console.log('✅ Emergency authentication successful for:', username);
      
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({
          success: true,
          user: emergencyUser.user,
          message: 'Emergency authentication successful',
          emergency: true
        })
      };
    }
    
    console.log('❌ Emergency authentication failed for:', username);
    
    return {
      statusCode: 401,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        success: false,
        error: 'Invalid emergency credentials'
      })
    };

  } catch (error) {
    console.error('Emergency auth error:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        success: false,
        error: error.message
      })
    };
  }
};
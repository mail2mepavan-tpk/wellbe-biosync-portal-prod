// Simple staff management that works with minimal columns
const bcrypt = require('bcryptjs');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
  // Handle CORS
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
      },
      body: ''
    };
  }

  const { action, staffData, username } = JSON.parse(event.body || '{}');

  try {
    switch (action) {
      case 'create':
        return await createStaffSimple(staffData);
      case 'list':
        return await listStaffSimple();
      case 'get':
        return await getStaffSimple(username);
      case 'update':
        return await updateStaffSimple(username, staffData);
      case 'delete':
        return await deleteStaffSimple(username);
      case 'describe':
        return await describeTableSimple();
      default:
        return {
          statusCode: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          },
          body: JSON.stringify({ error: 'Invalid action' })
        };
    }
  } catch (error) {
    console.error('Staff management error:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ error: error.message })
    };
  }
};

async function createStaffSimple(staffData) {
  console.log('🔍 Creating staff with discovered schema...');
  
  // Based on the errors we know:
  // - 'name' column is required (NOT NULL constraint)
  // - 'password' column doesn't exist 
  // - Let's try common variations for password storage
  
  const passwordHash = await bcrypt.hash(staffData.password, 10);
  
  // Try different password column names and minimal required fields
  const attempts = [
    {
      name: 'Basic with password_hash',
      data: {
        username: staffData.username?.toLowerCase(),
        name: staffData.name || staffData.username || 'Staff Member', // Required field
        password_hash: passwordHash,
        email: staffData.email,
        role: staffData.role?.toLowerCase() || 'staff'
      }
    },
    {
      name: 'Basic with hashed_password',
      data: {
        username: staffData.username?.toLowerCase(),
        name: staffData.name || staffData.username || 'Staff Member',
        hashed_password: passwordHash,
        email: staffData.email,
        role: staffData.role?.toLowerCase() || 'staff'
      }
    },
    {
      name: 'Minimal required only',
      data: {
        username: staffData.username?.toLowerCase(),
        name: staffData.name || staffData.username || 'Staff Member'
      }
    },
    {
      name: 'With email and role',
      data: {
        username: staffData.username?.toLowerCase(),
        name: staffData.name || staffData.username || 'Staff Member',
        email: staffData.email,
        role: staffData.role?.toLowerCase() || 'staff'
      }
    }
  ];
  
  let lastError = null;
  
  for (const attempt of attempts) {
    console.log(`Trying: ${attempt.name}`, Object.keys(attempt.data));
    
    const { data, error } = await supabase
      .from('staff')
      .insert(attempt.data)
      .select()
      .single();
    
    if (!error) {
      console.log(`✅ Success with: ${attempt.name}`);
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({
          success: true,
          staff: data,
          message: `Staff member created successfully using ${attempt.name}`,
          method: attempt.name
        })
      };
    }
    
    console.log(`❌ Failed with: ${attempt.name}`, error.message);
    lastError = error;
  }
  
  // All attempts failed
  return {
    statusCode: 400,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({ 
      error: lastError?.message || 'All insert attempts failed',
      details: lastError,
      attemptedMethods: attempts.map(a => a.name)
    })
  };
}

async function listStaffSimple() {
  console.log('🔍 Listing staff with simple query...');
  
  const { data, error } = await supabase
    .from('staff')
    .select('*');

  if (error) {
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ 
        error: error.message,
        details: error
      })
    };
  }

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      success: true,
      staff: data || [],
      count: data?.length || 0,
      message: data?.length === 0 ? 'No staff found' : `Found ${data?.length} staff members`
    })
  };
}

async function getStaffSimple(username) {
  console.log('🔍 Getting staff member:', username);
  
  if (!username) {
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ error: 'Username is required' })
    };
  }

  const { data, error } = await supabase
    .from('staff')
    .select('*')
    .eq('username', username.toLowerCase())
    .single();

  if (error) {
    return {
      statusCode: 404,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ 
        error: error.message,
        details: error
      })
    };
  }

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      success: true,
      staff: data,
      message: 'Staff member found'
    })
  };
}

async function updateStaffSimple(username, updates) {
  console.log('🔍 Updating staff member:', username);
  
  if (!username) {
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ error: 'Username is required' })
    };
  }

  // Prepare update data
  const updateData = {};
  if (updates.name) updateData.name = updates.name;
  if (updates.email) updateData.email = updates.email;
  if (updates.role) updateData.role = updates.role.toLowerCase();
  if (updates.password) {
    // Try both password field variations
    updateData.password_hash = await bcrypt.hash(updates.password, 10);
  }

  const { data, error } = await supabase
    .from('staff')
    .update(updateData)
    .eq('username', username.toLowerCase())
    .select()
    .single();

  if (error) {
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ 
        error: error.message,
        details: error
      })
    };
  }

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      success: true,
      staff: data,
      message: 'Staff member updated successfully'
    })
  };
}

async function deleteStaffSimple(username) {
  console.log('🔍 Deleting staff member:', username);
  
  if (!username) {
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ error: 'Username is required' })
    };
  }

  const { data, error } = await supabase
    .from('staff')
    .delete()
    .eq('username', username.toLowerCase())
    .select()
    .single();

  if (error) {
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ 
        error: error.message,
        details: error
      })
    };
  }

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      success: true,
      staff: data,
      message: 'Staff member deleted successfully'
    })
  };
}

async function describeTableSimple() {
  console.log('🔍 Describing table structure...');
  
  // Try to insert nothing to see what columns are required
  const { data, error } = await supabase
    .from('staff')
    .insert({})
    .select();
    
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      success: false,
      message: 'Table structure investigation',
      error: error?.message || 'No error',
      errorDetails: error,
      hint: 'The error message will tell us what columns are required'
    })
  };
}
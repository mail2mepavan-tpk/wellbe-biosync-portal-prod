// Unified Staff Management API for Be Well
const bcrypt = require('bcryptjs');
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client with detailed logging
console.log('Initializing Supabase client...');
console.log('SUPABASE_URL:', process.env.SUPABASE_URL ? 'SET' : 'NOT SET');
console.log('SUPABASE_SERVICE_KEY:', (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) ? 'SET' : 'NOT SET');
console.log('SUPABASE_ANON_KEY:', process.env.SUPABASE_ANON_KEY ? 'SET' : 'NOT SET');

const supabase = createClient(
  process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY
);

console.log('Supabase client created');

exports.handler = async (event, context) => {
  // Handle CORS
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
      },
      body: ''
    };
  }

  // Parse request
  const { action, staffData, username } = JSON.parse(event.body || '{}');

  try {
    switch (action) {
      case 'create':
        return await createStaff(staffData);
      
      case 'update':
        return await updateStaff(username, staffData);
      
      case 'delete':
        return await deleteStaff(username);
      
      case 'list':
        return await listStaff();
      
      case 'get':
        return await getStaff(username);
        
      case 'migrate':
        return await migrateLocalStorageStaff(staffData);
      
      case 'describe':
        return await describeStaffTable();
      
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
    console.error('Staff management error:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ error: error.message })
    };
  }
};

async function createStaff(staffData) {
  // Validate required fields
  if (!staffData.username || !staffData.password || !staffData.role) {
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ error: 'Missing required fields' })
    };
  }

  // Hash the password using bcrypt
  const hashedPassword = await bcrypt.hash(staffData.password, 10);

  // Use the actual database schema from the SQL files
  console.log('Using production staff table schema...');
  
  // Based on the SQL files, the staff table has these columns:
  // From 02_CREATE_STAFF_USERS.sql line 18: password_hash text NOT NULL
  // From 02_CREATE_STAFF_USERS.sql line 17: full_name text NOT NULL
  const insertData = {};
  
  // Map to actual database column names
  insertData.username = staffData.username.toLowerCase();
  insertData.password_hash = hashedPassword; // Correct column name from schema
  insertData.name = staffData.name || staffData.username || 'Staff Member'; // Use 'name' column (not 'full_name')
  
  if (staffData.email) {
    insertData.email = staffData.email;
  }
  
  if (staffData.role) {
    insertData.role = staffData.role.toLowerCase();
  }
  
  // Add required fields based on schema
  insertData.is_active = true;
  insertData.requires_password_change = false;
  insertData.failed_login_attempts = 0;
  insertData.created_at = new Date().toISOString();
  insertData.updated_at = new Date().toISOString();
  insertData.password_changed_at = new Date().toISOString();
  insertData.session_timeout_minutes = 30;
  
  console.log('✅ Insert data prepared:');
  console.log('✅ username:', insertData.username);
  console.log('✅ password_hash column used');
  console.log('✅ name:', insertData.name);
  console.log('✅ email:', insertData.email);
  console.log('✅ role:', insertData.role);

  console.log('Attempting to insert:', insertData);

  // Insert into database
  const { data, error } = await supabase
    .from('staff')
    .insert(insertData)
    .select()
    .single();

  if (error) {
    console.error('Create staff error:', error);
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ 
        error: error.message,
        details: error.details 
      })
    };
  }

  // Return success without exposing password hash
  console.log('Staff created successfully:', data);
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
    },
    body: JSON.stringify({
      success: true,
      staff: {
        username: data.username,
        email: data.email,
        name: data.name,
        role: data.role,
        active: data.is_active !== false,
        id: data.id,
        created: data.created_at,
        rawData: data // Include raw data for debugging
      },
      message: 'Staff member created successfully'
    })
  };
}

async function updateStaff(username, updates) {
  const updateData = {
    updated_at: new Date().toISOString()
  };

  // Handle password update
  if (updates.password) {
    updateData.password_hash = await bcrypt.hash(updates.password, 10);
  }

  // Handle other updates
  if (updates.email) updateData.email = updates.email;
  if (updates.name) updateData.name = updates.name;
  if (updates.role) updateData.role = updates.role.toLowerCase();
  if (typeof updates.active !== 'undefined') updateData.active = updates.active;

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
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ error: error.message })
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
      staff: {
        username: data.username,
        email: data.email,
        name: data.name,
        role: data.role,
        active: data.active
      }
    })
  };
}

async function deleteStaff(username) {
  // Hard delete - completely remove from database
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
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ error: error.message })
    };
  }

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
    },
    body: JSON.stringify({ success: true })
  };
}

async function listStaff() {
  console.log('=== LISTING STAFF ===');
  
  // Try multiple possible table names
  const possibleTables = ['staff', 'users', 'team_members', 'employees', 'admins'];
  let workingTable = null;
  let workingData = null;
  
  for (const tableName of possibleTables) {
    console.log(`Trying table: ${tableName}`);
    try {
      const { data: testData, error: testError } = await supabase
        .from(tableName)
        .select('*')
        .limit(5);
      
      if (!testError && testData) {
        console.log(`✅ Found data in table: ${tableName}`, testData.length, 'records');
        console.log(`✅ Sample record:`, testData[0]);
        workingTable = tableName;
        workingData = testData;
        break;
      } else {
        console.log(`❌ Table ${tableName} error:`, testError?.message);
      }
    } catch (e) {
      console.log(`❌ Table ${tableName} exception:`, e.message);
    }
  }
  
  if (!workingTable) {
    console.log('❌ No working staff tables found');
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ 
        error: 'No staff tables found',
        tablesChecked: possibleTables
      })
    };
  }
  
  // Get all data from working table
  const { data, error } = await supabase
    .from(workingTable)
    .select('*');

  console.log('Staff query results:', { data, error, dataLength: data?.length });

  if (error) {
    console.error('Staff list error details:', error);
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ 
        error: error.message,
        errorDetails: error,
        queryAttempted: 'SELECT * FROM staff',
        supabaseUrl: process.env.SUPABASE_URL ? 'SET' : 'NOT SET'
      })
    };
  }

  console.log('Final response data:', {
    hasData: !!data,
    dataLength: data?.length,
    firstRecord: data?.[0],
    allRecords: data
  });

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
    },
    body: JSON.stringify({
      success: true,
      debug: {
        workingTable: workingTable,
        columnsFound: data?.[0] ? Object.keys(data[0]) : [],
        recordCount: data?.length || 0,
        hasData: !!data,
        timestamp: new Date().toISOString(),
        supabaseConnected: true,
        sampleRecord: data?.[0]
      },
      staff: data?.map(s => ({
        username: s.username || s.user_name || s.name || s.id || 'Unknown',
        email: s.email || 'No email',
        name: s.name || s.username || 'No name',
        role: s.role || 'No role',
        active: s.active !== false,
        lastLogin: s.last_login || s.lastLogin || 'Never',
        rawData: s // Include raw data for debugging
      })) || [],
      message: data?.length === 0 ? `Table '${workingTable}' exists but no records found` : `Found ${data?.length || 0} records in table '${workingTable}'`
    })
  };
}

async function getStaff(username) {
  const { data, error } = await supabase
    .from('staff')
    .select('username, email, name, role, active, created_at, last_login')
    .eq('username', username.toLowerCase())
    .single();

  if (error) {
    return {
      statusCode: 404,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({ error: 'Staff member not found' })
    };
  }

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
    },
    body: JSON.stringify({
      staff: {
        username: data.username,
        email: data.email,
        name: data.name,
        role: data.role,
        active: data.active,
        lastLogin: data.last_login
      }
    })
  };
}

async function migrateLocalStorageStaff(staffArray) {
  const results = {
    success: [],
    failed: []
  };

  for (const staff of staffArray) {
    try {
      // Skip if user already exists
      const { data: existing } = await supabase
        .from('staff')
        .select('username')
        .eq('username', staff.username.toLowerCase())
        .single();

      if (existing) {
        results.failed.push({
          username: staff.username,
          reason: 'User already exists'
        });
        continue;
      }

      // Create new user
      const hashedPassword = await bcrypt.hash(staff.password, 10);
      
      const { error } = await supabase
        .from('staff')
        .insert({
          username: staff.username.toLowerCase(),
          password_hash: hashedPassword,
          email: staff.email || `${staff.username}@bewelllifestylecenters.com`,
          name: staff.name || staff.username,
          role: staff.role.toLowerCase(),
          active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (error) {
        results.failed.push({
          username: staff.username,
          reason: error.message
        });
      } else {
        results.success.push(staff.username);
      }
    } catch (error) {
      results.failed.push({
        username: staff.username,
        reason: error.message
      });
    }
  }

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
    },
    body: JSON.stringify({
      migrated: results.success.length,
      failed: results.failed.length,
      results
    })
  };
}

async function describeStaffTable() {
  try {
    // Try to insert a dummy record to see what columns are actually expected
    const testData = {
      test: 'test'
    };
    
    const { data, error } = await supabase
      .from('staff')
      .insert(testData)
      .select();
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({
        success: false,
        message: 'This was a test to see column requirements',
        error: error?.message || 'No error',
        errorDetails: error
      })
    };
  } catch (e) {
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
      },
      body: JSON.stringify({
        success: false,
        message: 'Table structure discovery',
        error: e.message,
        errorDetails: e
      })
    };
  }
}
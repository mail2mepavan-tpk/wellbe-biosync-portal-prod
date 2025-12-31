// Staff Table Diagnostic Tool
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
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
      },
      body: ''
    };
  }

  try {
    const diagnostics = {};

    // Test 1: Check if staff table exists
    try {
      const { data: staffData, error: staffError } = await supabase
        .from('staff')
        .select('*')
        .limit(1);
      
      diagnostics.staffTable = {
        exists: !staffError,
        error: staffError?.message,
        sampleData: staffData?.[0],
        columns: staffData?.[0] ? Object.keys(staffData[0]) : [],
        count: staffData?.length || 0
      };
    } catch (e) {
      diagnostics.staffTable = {
        exists: false,
        error: e.message
      };
    }

    // Test 2: Get all staff records if any
    try {
      const { data: allStaff, error: allError } = await supabase
        .from('staff')
        .select('*');
      
      diagnostics.allStaffRecords = {
        count: allStaff?.length || 0,
        records: allStaff || [],
        error: allError?.message
      };
    } catch (e) {
      diagnostics.allStaffRecords = {
        error: e.message
      };
    }

    // Test 3: Check for other possible staff-related tables
    const possibleTables = ['users', 'employees', 'team_members', 'admins'];
    diagnostics.otherTables = {};

    for (const tableName of possibleTables) {
      try {
        const { data, error } = await supabase
          .from(tableName)
          .select('*')
          .limit(1);
        
        diagnostics.otherTables[tableName] = {
          exists: !error,
          error: error?.message,
          sampleData: data?.[0],
          columns: data?.[0] ? Object.keys(data[0]) : []
        };
      } catch (e) {
        diagnostics.otherTables[tableName] = {
          exists: false,
          error: e.message
        };
      }
    }

    // Test 4: Get database schema info
    try {
      const { data: tables } = await supabase
        .rpc('get_table_list')
        .select('*');
      
      diagnostics.availableTables = tables;
    } catch (e) {
      diagnostics.availableTables = {
        error: 'Could not get table list: ' + e.message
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
        diagnostics,
        timestamp: new Date().toISOString()
      })
    };

  } catch (error) {
    console.error('Diagnostic error:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        error: error.message,
        timestamp: new Date().toISOString()
      })
    };
  }
};
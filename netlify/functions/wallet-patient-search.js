// wallet-patient-search.js - Search patients for wallet access
// GET /.netlify/functions/wallet-patient-search?q={searchTerm}&limit={n}
// Part of Be Well Wallet Foundation - DEV LAYER

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Helper function to validate query parameters
function validateQueryParams(query) {
  const errors = [];
  const params = {
    q: '',
    limit: 10
  };
  
  // Validate search term
  if (!query.q || typeof query.q !== 'string') {
    errors.push('q parameter is required and must be a string');
  } else if (query.q.trim().length < 2) {
    errors.push('Search term must be at least 2 characters');
  } else if (query.q.trim().length > 100) {
    errors.push('Search term must be 100 characters or less');
  } else {
    params.q = query.q.trim();
  }
  
  // Validate limit
  if (query.limit !== undefined) {
    const limit = parseInt(query.limit);
    if (isNaN(limit)) {
      errors.push('limit must be a number');
    } else if (limit < 1) {
      errors.push('limit must be at least 1');
    } else if (limit > 50) {
      errors.push('limit must be at most 50');
    } else {
      params.limit = limit;
    }
  }
  
  return { errors, params };
}

// Helper function to search patients
async function searchPatients(searchTerm, limit) {
  console.log(`🔍 Searching patients for: "${searchTerm}" (limit: ${limit})`);
  
  // Build search query - using OR conditions for multiple fields
  let query = supabase
    .from('master_patients')
    .select('id, patient_id, first_name, last_name, email, phone')
    .limit(limit);

  // Search across multiple fields with ILIKE (case-insensitive)
  const searchPattern = `%${searchTerm}%`;
  
  query = query.or(
    `first_name.ilike.${searchPattern},` +
    `last_name.ilike.${searchPattern},` +
    `email.ilike.${searchPattern},` +
    `phone.ilike.${searchPattern},` +
    `patient_id.ilike.${searchPattern}`
  );
  
  // Order by relevance - exact matches first, then partial
  query = query.order('first_name', { ascending: true });
  
  const { data: patients, error } = await query;
  
  if (error) {
    throw new Error(`Failed to search patients: ${error.message}`);
  }
  
  console.log(`✅ Found ${patients?.length || 0} matching patients`);
  
  return patients || [];
}

// Helper function to format patient for response
function formatPatient(patient) {
  return {
    id: patient.id,
    patient_id: patient.patient_id || 'N/A',
    first_name: patient.first_name || '',
    last_name: patient.last_name || '',
    email: patient.email || '',
    phone: patient.phone || '',
    display_name: `${patient.first_name || ''} ${patient.last_name || ''}`.trim() || 'Unnamed Patient'
  };
}

exports.handler = async (event, context) => {
  // CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, OPTIONS'
  };

  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: corsHeaders,
      body: ''
    };
  }

  // Only allow GET requests
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: false,
        error: {
          code: 'METHOD_NOT_ALLOWED',
          message: 'Only GET requests are allowed for this endpoint'
        }
      })
    };
  }

  try {
    // Parse and validate query parameters
    const queryString = event.queryStringParameters || {};
    const { errors: validationErrors, params } = validateQueryParams(queryString);
    
    if (validationErrors.length > 0) {
      return {
        statusCode: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Query parameter validation failed',
            details: { errors: validationErrors }
          }
        })
      };
    }

    console.log(`📝 Patient search request:`, params);

    // Search patients
    const patients = await searchPatients(params.q, params.limit);

    // Format patients for response
    const formattedPatients = patients.map(formatPatient);

    return {
      statusCode: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        data: formattedPatients,
        meta: {
          search_term: params.q,
          limit: params.limit,
          count: formattedPatients.length
        },
        _debug: {
          function: 'wallet-patient-search',
          search_term: params.q,
          limit: params.limit,
          results_count: formattedPatients.length,
          timestamp: new Date().toISOString()
        }
      })
    };

  } catch (error) {
    console.error('❌ Patient search error:', error);
    
    // Determine appropriate error status
    let statusCode = 500;
    let errorCode = 'PATIENT_SEARCH_ERROR';
    
    if (error.message.includes('Database error') || error.message.includes('Failed to search')) {
      statusCode = 503;
      errorCode = 'DATABASE_ERROR';
    }

    return {
      statusCode: statusCode,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: false,
        error: {
          code: errorCode,
          message: error.message,
          details: {
            function: 'wallet-patient-search',
            timestamp: new Date().toISOString()
          }
        },
        _debug: {
          stack: error.stack,
          query_params: event.queryStringParameters
        }
      })
    };
  }
};
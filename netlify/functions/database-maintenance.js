const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

exports.handler = async (event, context) => {
  // Set CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  // Handle preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const { action, dryRun = true } = JSON.parse(event.body);
    
    let result = {};
    
    switch (action) {
      case 'cleanup-old-prospects':
        result = await cleanupOldProspects(dryRun);
        break;
        
      case 'remove-duplicate-checkins':
        result = await removeDuplicateCheckins(dryRun);
        break;
        
      case 'archive-old-forms':
        result = await archiveOldForms(dryRun);
        break;
        
      case 'database-stats':
        result = await getDatabaseStats();
        break;
        
      default:
        throw new Error('Invalid action');
    }
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        action,
        dryRun,
        result
      })
    };
    
  } catch (error) {
    console.error('Database maintenance error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Maintenance operation failed',
        details: error.message
      })
    };
  }
};

// Clean up prospective patients older than 6 months with no activity
async function cleanupOldProspects(dryRun) {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  
  // Find old prospects with no forms submitted
  const { data: prospects, error } = await supabase
    .from('master_patients')
    .select('id, first_name, last_name, created_at')
    .eq('patient_type', 'prospective')
    .lt('created_at', sixMonthsAgo.toISOString())
    .limit(100);
    
  if (error) throw error;
  
  // Check each prospect for form submissions
  const toDelete = [];
  for (const prospect of prospects) {
    const { count } = await supabase
      .from('patient_forms')
      .select('*', { count: 'exact', head: true })
      .eq('patient_id', prospect.id);
      
    if (count === 0) {
      toDelete.push(prospect);
    }
  }
  
  if (!dryRun && toDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from('master_patients')
      .delete()
      .in('id', toDelete.map(p => p.id));
      
    if (deleteError) throw deleteError;
  }
  
  return {
    found: toDelete.length,
    details: dryRun ? toDelete.slice(0, 10) : [], // Show sample in dry run
    message: dryRun 
      ? `Would delete ${toDelete.length} old prospects with no forms`
      : `Deleted ${toDelete.length} old prospects with no forms`
  };
}

// Remove duplicate check-ins (same person, same day, keep latest)
async function removeDuplicateCheckins(dryRun) {
  // Get check-ins from last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const { data: checkins, error } = await supabase
    .from('patient_checkins')
    .select('*')
    .gte('created_at', thirtyDaysAgo.toISOString())
    .order('created_at', { ascending: false });
    
  if (error) throw error;
  
  // Find duplicates (same name, same date)
  const seen = new Map();
  const duplicates = [];
  
  for (const checkin of checkins) {
    const date = new Date(checkin.created_at).toDateString();
    const key = `${checkin.name}-${date}`;
    
    if (seen.has(key)) {
      duplicates.push(checkin.id);
    } else {
      seen.set(key, checkin);
    }
  }
  
  if (!dryRun && duplicates.length > 0) {
    const { error: deleteError } = await supabase
      .from('patient_checkins')
      .delete()
      .in('id', duplicates);
      
    if (deleteError) throw deleteError;
  }
  
  return {
    found: duplicates.length,
    message: dryRun
      ? `Would remove ${duplicates.length} duplicate check-ins`
      : `Removed ${duplicates.length} duplicate check-ins`
  };
}

// Archive forms older than 2 years
async function archiveOldForms(dryRun) {
  const twoYearsAgo = new Date();
  twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
  
  // First check if archive table exists
  const { data: tables } = await supabase
    .from('patient_forms')
    .select('id')
    .limit(1);
    
  // Count old forms
  const { count, error } = await supabase
    .from('patient_forms')
    .select('*', { count: 'exact', head: true })
    .lt('submitted_at', twoYearsAgo.toISOString());
    
  if (error) throw error;
  
  return {
    found: count,
    message: `Found ${count} forms older than 2 years. Archive feature coming soon.`,
    note: 'Archive table creation requires database admin access'
  };
}

// Get database statistics
async function getDatabaseStats() {
  const stats = {};
  
  // Count patients by type
  const { data: patientStats } = await supabase
    .from('master_patients')
    .select('patient_type')
    .select('*', { count: 'exact' });
    
  // Count forms
  const { count: formCount } = await supabase
    .from('patient_forms')
    .select('*', { count: 'exact', head: true });
    
  // Count check-ins last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const { count: recentCheckins } = await supabase
    .from('patient_checkins')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', thirtyDaysAgo.toISOString());
    
  // Get form submissions by month
  const { data: monthlyForms } = await supabase
    .rpc('get_monthly_form_count', {
      months_back: 6
    }).catch(() => ({ data: null }));
    
  return {
    patients: {
      total: patientStats?.length || 0,
      byType: patientStats?.reduce((acc, p) => {
        acc[p.patient_type] = (acc[p.patient_type] || 0) + 1;
        return acc;
      }, {}) || {}
    },
    forms: {
      total: formCount || 0
    },
    checkins: {
      last30Days: recentCheckins || 0
    },
    monthlyTrend: monthlyForms || 'Not available'
  };
}
/**
 * Test version of BioSync AI Analysis
 * Simplified to debug 502 errors
 */

const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
  console.log('[TEST] Function started');
  
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  try {
    // Check environment variables
    if (!process.env.ANTHROPIC_API_KEY) {
      return { 
        statusCode: 503, 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'ANTHROPIC_API_KEY not configured' })
      };
    }

    const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || 
                       process.env.SUPABASE_SERVICE_ROLE_KEY || 
                       process.env.SUPABASE_ANON_KEY;

    if (!process.env.SUPABASE_URL || !supabaseKey) {
      return { 
        statusCode: 503, 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Supabase not configured' })
      };
    }

    // Initialize Supabase
    const supabase = createClient(process.env.SUPABASE_URL, supabaseKey);

    // Parse request
    const payload = JSON.parse(event.body);
    const id = payload.reportId || payload.report_id;
    
    console.log('[TEST] Report ID:', id);
    
    if (!id) {
      return { 
        statusCode: 400, 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'reportId is required' })
      };
    }
    
    // Fetch report
    const { data: report, error: fetchError } = await supabase
      .from('biosync_reports')
      .select('id, submission_id, form_data')
      .eq('id', id)
      .single();
      
    if (fetchError || !report) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Report not found' })
      };
    }
    
    console.log('[TEST] Report found:', report.submission_id);
    
    // Fetch uploaded files
    const { data: uploadedFiles, error: filesError } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', id);
    
    console.log('[TEST] Files found:', uploadedFiles?.length || 0);
    
    // For now, just return a simple response
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        success: true,
        message: 'Test successful',
        report_id: id,
        files_count: uploadedFiles?.length || 0,
        files: uploadedFiles?.map(f => ({
          name: f.file_name,
          url: f.file_url,
          type: f.file_type
        }))
      })
    };

  } catch (error) {
    console.error('[TEST] Error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        error: 'Test failed',
        details: error.message
      })
    };
  }
};
const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  const supabase = createClient(
    process.env.SUPABASE_URL, 
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  try {
    const { reportId } = JSON.parse(event.body);
    
    // Fetch report
    const { data: report, error: reportError } = await supabase
      .from('biosync_reports')
      .select('*')
      .eq('id', reportId)
      .single();
      
    if (reportError) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Report not found', details: reportError })
      };
    }
    
    // Fetch files
    const { data: files, error: filesError } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', reportId);
      
    if (filesError) {
      return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Failed to fetch files', details: filesError })
      };
    }
    
    const results = [];
    
    for (const file of files || []) {
      const result = {
        file_name: file.file_name,
        file_url: file.file_url,
        file_path: file.file_path,
        has_url: !!file.file_url,
        url_is_http: file.file_url?.startsWith('http'),
        fetch_attempt: false,
        fetch_success: false,
        fetch_error: null,
        pdf_size: null
      };
      
      if (file.file_url && file.file_url.startsWith('http')) {
        try {
          result.fetch_attempt = true;
          console.log(`Fetching: ${file.file_url}`);
          
          const response = await fetch(file.file_url);
          result.fetch_status = response.status;
          result.fetch_ok = response.ok;
          
          if (response.ok) {
            const arrayBuffer = await response.arrayBuffer();
            result.pdf_size = arrayBuffer.byteLength;
            result.fetch_success = true;
            
            // Try to convert to base64
            const buffer = Buffer.from(arrayBuffer);
            const base64 = buffer.toString('base64');
            result.base64_length = base64.length;
          } else {
            result.fetch_error = `HTTP ${response.status}`;
          }
        } catch (error) {
          result.fetch_error = error.message;
        }
      }
      
      results.push(result);
    }
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        report_id: reportId,
        patient_name: report.patient_name,
        files_found: files?.length || 0,
        results: results
      })
    };
    
  } catch (error) {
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
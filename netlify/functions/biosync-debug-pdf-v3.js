const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
  console.log('[DEBUG-V3] Starting PDF debug');
  
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  
  try {
    // Get Amanda's files
    const { data: files, error } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', '1b19c0d1-785c-4c84-b92a-355f75fdddb3');
      
    console.log('[DEBUG-V3] Files found:', files?.length);
    
    const results = [];
    
    for (const file of files || []) {
      console.log('[DEBUG-V3] Processing:', file.file_name);
      console.log('[DEBUG-V3] URL:', file.file_url);
      
      const result = {
        file_name: file.file_name,
        file_url: file.file_url,
        url_valid: false,
        fetch_attempted: false,
        fetch_success: false,
        error: null,
        pdf_size: 0,
        base64_sample: null
      };
      
      if (file.file_url && file.file_url.startsWith('http')) {
        result.url_valid = true;
        
        try {
          result.fetch_attempted = true;
          console.log('[DEBUG-V3] Fetching:', file.file_url);
          
          const response = await fetch(file.file_url);
          console.log('[DEBUG-V3] Response status:', response.status);
          
          if (response.ok) {
            const arrayBuffer = await response.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            result.pdf_size = buffer.length;
            
            // Get first 100 chars of base64
            const base64 = buffer.toString('base64');
            result.base64_sample = base64.substring(0, 100) + '...';
            result.fetch_success = true;
            
            console.log('[DEBUG-V3] Success! Size:', result.pdf_size);
          } else {
            result.error = `HTTP ${response.status}`;
          }
        } catch (err) {
          result.error = err.message;
          console.error('[DEBUG-V3] Fetch error:', err);
        }
      }
      
      results.push(result);
    }
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        files_found: files?.length || 0,
        results: results,
        env_check: {
          has_supabase_url: !!process.env.SUPABASE_URL,
          has_service_key: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
          has_anthropic_key: !!process.env.ANTHROPIC_API_KEY
        }
      })
    };
    
  } catch (error) {
    console.error('[DEBUG-V3] Fatal error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        success: false,
        error: error.message
      })
    };
  }
};
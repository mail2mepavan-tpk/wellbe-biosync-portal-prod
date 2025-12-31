const { createClient } = require('@supabase/supabase-js');
const pdf = require('pdf-parse');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const REPORT_ID = '1b19c0d1-785c-4c84-b92a-355f75fdddb3'; // Amanda's report
  
  const debug = {
    report_id: REPORT_ID,
    steps: [],
    error: null,
    success: false
  };

  try {
    // Step 1: Check environment
    debug.steps.push({
      step: 'check_env',
      has_supabase_url: !!process.env.SUPABASE_URL,
      has_supabase_key: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      has_anthropic_key: !!process.env.ANTHROPIC_API_KEY
    });

    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Missing Supabase credentials');
    }

    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // Step 2: Get uploaded files
    debug.steps.push({ step: 'fetching_files' });
    
    const { data: files, error: filesError } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', REPORT_ID)
      .order('created_at', { ascending: false });

    if (filesError) {
      debug.steps.push({ 
        step: 'files_error', 
        error: filesError.message,
        code: filesError.code 
      });
      throw new Error(`Files query error: ${filesError.message}`);
    }

    debug.steps.push({ 
      step: 'files_found', 
      count: files?.length || 0,
      files: files?.map(f => ({
        name: f.file_name,
        url: f.file_url,
        path: f.file_path,
        has_metadata: !!f.metadata
      }))
    });

    // Step 3: Find PDF
    const pdfFile = files?.find(f => (f.file_name || '').toLowerCase().endsWith('.pdf'));
    
    if (!pdfFile) {
      throw new Error('No PDF file found');
    }

    debug.steps.push({ 
      step: 'pdf_found', 
      file_name: pdfFile.file_name,
      file_url: pdfFile.file_url,
      file_path: pdfFile.file_path,
      metadata: pdfFile.metadata
    });

    // Step 4: Build URL
    const url = 
      (pdfFile.file_url && pdfFile.file_url.startsWith('http')) ? pdfFile.file_url :
      (pdfFile.metadata?.public_url && pdfFile.metadata.public_url.startsWith('http')) ? pdfFile.metadata.public_url :
      (pdfFile.file_path ? `${process.env.SUPABASE_URL}/storage/v1/object/public/biosync-uploads/${encodeURI(pdfFile.file_path)}` : null);

    debug.steps.push({ 
      step: 'url_built', 
      url: url,
      method_used: pdfFile.file_url ? 'file_url' : 
                   pdfFile.metadata?.public_url ? 'metadata.public_url' :
                   pdfFile.file_path ? 'constructed_from_path' : 'none'
    });

    if (!url) {
      throw new Error('Could not build valid URL for PDF');
    }

    // Step 5: Fetch PDF
    debug.steps.push({ step: 'fetching_pdf', url: url });
    
    const fetchResponse = await fetch(url);
    
    debug.steps.push({ 
      step: 'fetch_response', 
      status: fetchResponse.status,
      ok: fetchResponse.ok,
      headers: {
        'content-type': fetchResponse.headers.get('content-type'),
        'content-length': fetchResponse.headers.get('content-length')
      }
    });

    if (!fetchResponse.ok) {
      throw new Error(`PDF fetch failed: ${fetchResponse.status} ${fetchResponse.statusText}`);
    }

    // Step 6: Get PDF content
    const arrayBuffer = await fetchResponse.arrayBuffer();
    
    debug.steps.push({ 
      step: 'pdf_downloaded', 
      size_bytes: arrayBuffer.byteLength
    });

    // Step 7: Parse PDF
    debug.steps.push({ step: 'parsing_pdf' });
    
    const parsed = await pdf(Buffer.from(arrayBuffer));
    
    debug.steps.push({ 
      step: 'pdf_parsed', 
      num_pages: parsed.numpages,
      text_length: parsed.text?.length || 0,
      text_preview: parsed.text?.substring(0, 200) + '...'
    });

    debug.success = true;
    debug.pdf_content = {
      pages: parsed.numpages,
      text_length: parsed.text?.length || 0,
      has_text: !!parsed.text && parsed.text.trim().length > 40
    };

  } catch (error) {
    debug.error = error.message;
    debug.stack = error.stack;
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(debug, null, 2)
  };
};
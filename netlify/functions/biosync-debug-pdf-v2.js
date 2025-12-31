/**
 * Debug version of BioSync V2 to diagnose PDF reading issues
 */

const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  const debugLog = [];
  const log = (msg, data = null) => {
    console.log(`[DEBUG] ${msg}`, data || '');
    debugLog.push({ msg, data, time: new Date().toISOString() });
  };

  try {
    const { report_id } = JSON.parse(event.body);
    log('Starting debug for report:', report_id);

    // Initialize Supabase
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
    );

    // Get report
    const { data: report, error: reportError } = await supabase
      .from('biosync_reports')
      .select('id, submission_id')
      .eq('id', report_id)
      .single();

    if (reportError) {
      log('Report fetch error:', reportError);
      return {
        statusCode: 404,
        body: JSON.stringify({ error: 'Report not found', debugLog })
      };
    }

    log('Report found:', { id: report.id, submission_id: report.submission_id });

    // Get uploaded files
    const { data: files, error: filesError } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id);

    if (filesError) {
      log('Files fetch error:', filesError);
    }

    log('Files found:', files?.length || 0);

    if (files && files.length > 0) {
      for (const file of files) {
        log('File details:', {
          name: file.file_name,
          url: file.file_url,
          metadata_url: file.metadata?.public_url,
          bucket_path: file.bucket_path,
          file_path: file.file_path
        });

        // Try to determine URL
        let fileUrl = file.file_url;
        
        if (!fileUrl || !fileUrl.startsWith('http')) {
          if (file.metadata && file.metadata.public_url) {
            fileUrl = file.metadata.public_url;
            log('Using metadata URL');
          }
        }

        if (!fileUrl || !fileUrl.startsWith('http')) {
          log('No valid URL found for file');
          continue;
        }

        log('Attempting to fetch from:', fileUrl);

        // Try to fetch
        try {
          const response = await fetch(fileUrl);
          log('Fetch response:', {
            status: response.status,
            statusText: response.statusText,
            contentType: response.headers.get('content-type')
          });

          if (response.ok) {
            const arrayBuffer = await response.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            log('Downloaded successfully:', {
              size: buffer.length,
              canConvertToBase64: true
            });

            // Try base64 conversion
            const base64 = buffer.toString('base64');
            log('Base64 conversion:', {
              success: true,
              length: base64.length,
              preview: base64.substring(0, 50) + '...'
            });
          } else {
            const errorText = await response.text();
            log('Fetch failed with error:', errorText.substring(0, 200));
          }
        } catch (fetchError) {
          log('Fetch exception:', {
            message: fetchError.message,
            stack: fetchError.stack
          });
        }
      }
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        filesFound: files?.length || 0,
        debugLog
      })
    };

  } catch (error) {
    log('Fatal error:', {
      message: error.message,
      stack: error.stack
    });

    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: 'Debug failed',
        details: error.message,
        debugLog
      })
    };
  }
};
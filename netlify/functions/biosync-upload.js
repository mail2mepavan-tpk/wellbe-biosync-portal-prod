const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  try {
    if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };
    
    const { submission_id, category, filename } = JSON.parse(event.body || '{}');
    
    if (!submission_id || !category || !filename) {
      return { 
        statusCode: 400, 
        body: JSON.stringify({ 
          ok: false, 
          error: 'submission_id, category, filename required' 
        }) 
      };
    }

    const supabase = createClient(
      process.env.SUPABASE_URL, 
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
    
    const path = `${category}/${submission_id}/${Date.now()}-${filename}`;
    const { data, error } = await supabase.storage
      .from('biosync')
      .createSignedUploadUrl(path);
      
    if (error) throw error;

    // Compute public URL
    const publicUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/biosync/${path}`;
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        ok: true, 
        path, 
        signedUrl: data.signedUrl, 
        token: data.token,
        publicUrl 
      })
    };
  } catch (e) {
    console.error('upload sign error', e);
    return { 
      statusCode: 500, 
      body: JSON.stringify({ 
        ok: false, 
        error: e.message 
      }) 
    };
  }
};
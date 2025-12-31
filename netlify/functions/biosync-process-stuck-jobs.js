const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  try {
    // Find stuck jobs (queued for more than 5 minutes)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    
    const { data: stuckJobs, error: fetchError } = await supabase
      .from('biosync_ai_jobs')
      .select('*')
      .eq('status', 'queued')
      .lt('created_at', fiveMinutesAgo)
      .order('created_at', { ascending: true })
      .limit(10); // Process up to 10 stuck jobs at a time

    if (fetchError) {
      console.error('Error fetching stuck jobs:', fetchError);
      return {
        statusCode: 500,
        body: JSON.stringify({ error: fetchError.message })
      };
    }

    if (!stuckJobs || stuckJobs.length === 0) {
      return {
        statusCode: 200,
        body: JSON.stringify({ 
          message: 'No stuck jobs found',
          processed: 0 
        })
      };
    }

    console.log(`Found ${stuckJobs.length} stuck jobs to process`);

    // Process each stuck job
    const results = [];
    for (const job of stuckJobs) {
      try {
        console.log(`Processing stuck job ${job.id} for report ${job.report_id}`);
        
        // Call the run-background function directly
        const response = await fetch(`${process.env.URL || 'https://bewelllifestylecenters.com'}/.netlify/functions/biosync-ai-run-background`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            report_id: job.report_id,
            job_id: job.id 
          })
        });

        const result = await response.json();
        
        results.push({
          job_id: job.id,
          report_id: job.report_id,
          success: response.ok,
          status: response.status,
          result: result
        });

        // Add a small delay between jobs to avoid overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (error) {
        console.error(`Error processing job ${job.id}:`, error);
        
        // Mark job as error if processing fails
        await supabase
          .from('biosync_ai_jobs')
          .update({
            status: 'error',
            error_detail: `Failed to process stuck job: ${error.message}`,
            finished_at: new Date().toISOString()
          })
          .eq('id', job.id);

        results.push({
          job_id: job.id,
          report_id: job.report_id,
          success: false,
          error: error.message
        });
      }
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: `Processed ${results.length} stuck jobs`,
        processed: results.length,
        results: results
      })
    };

  } catch (error) {
    console.error('Error in process-stuck-jobs:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
};
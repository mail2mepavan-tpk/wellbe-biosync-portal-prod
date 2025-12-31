const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');

// This function runs every 5 minutes to check for stuck jobs
const handler = async (event) => {
  console.log('[BIOSYNC-MONITOR] Starting job monitor check');
  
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
      .limit(5); // Process up to 5 stuck jobs per run

    if (fetchError) {
      console.error('[BIOSYNC-MONITOR] Error fetching stuck jobs:', fetchError);
      return {
        statusCode: 500,
        body: JSON.stringify({ error: fetchError.message })
      };
    }

    if (!stuckJobs || stuckJobs.length === 0) {
      console.log('[BIOSYNC-MONITOR] No stuck jobs found');
      return {
        statusCode: 200,
        body: JSON.stringify({ message: 'No stuck jobs found' })
      };
    }

    console.log(`[BIOSYNC-MONITOR] Found ${stuckJobs.length} stuck jobs`);

    // Process each stuck job
    let processed = 0;
    for (const job of stuckJobs) {
      try {
        console.log(`[BIOSYNC-MONITOR] Processing stuck job ${job.id}`);
        
        // Call the background worker
        const response = await fetch(`${process.env.URL || 'https://bewelllifestylecenters.com'}/.netlify/functions/biosync-ai-run-background`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            report_id: job.report_id,
            job_id: job.id 
          })
        });

        if (response.ok) {
          console.log(`[BIOSYNC-MONITOR] Successfully triggered job ${job.id}`);
          processed++;
        } else {
          console.error(`[BIOSYNC-MONITOR] Failed to trigger job ${job.id}: ${response.status}`);
        }

      } catch (error) {
        console.error(`[BIOSYNC-MONITOR] Error processing job ${job.id}:`, error);
      }
    }

    // Also clean up very old error jobs (older than 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    await supabase
      .from('biosync_ai_jobs')
      .delete()
      .eq('status', 'error')
      .lt('created_at', thirtyDaysAgo);

    console.log(`[BIOSYNC-MONITOR] Processed ${processed} stuck jobs`);

    return {
      statusCode: 200,
      body: JSON.stringify({ 
        message: `Processed ${processed} stuck jobs`,
        total_stuck: stuckJobs.length,
        processed: processed
      })
    };

  } catch (error) {
    console.error('[BIOSYNC-MONITOR] Unexpected error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
};

// Schedule to run every 5 minutes
module.exports.handler = schedule('*/5 * * * *', handler);
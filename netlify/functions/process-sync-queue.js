const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');

const supabase = createClient(process.env.SUPABASE_URL, (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY));

// Process sync queue - called by scheduled function or webhook
exports.handler = async (event, context) => {
  try {
    // Get pending items from queue
    const { data: queueItems, error: queueError } = await supabase
      .from('salesforce_sync_queue')
      .select(`
        *,
        patient_checkins!inner(*)
      `)
      .eq('status', 'pending')
      .lte('next_retry_at', new Date().toISOString())
      .order('priority', { ascending: false })
      .order('created_at', { ascending: true })
      .limit(10); // Process 10 at a time to avoid timeouts

    if (queueError) {
      console.error('Queue fetch error:', queueError);
      return { statusCode: 500, body: 'Queue fetch failed' };
    }

    if (!queueItems || queueItems.length === 0) {
      return { statusCode: 200, body: 'No items to process' };
    }

    // Process each item
    const results = await Promise.allSettled(
      queueItems.map(async (item) => {
        // Mark as processing
        await supabase
          .from('salesforce_sync_queue')
          .update({ status: 'processing' })
          .eq('id', item.id);

        try {
          // Call the sync function
          const response = await fetch(`${process.env.URL}/.netlify/functions/checkin-salesforce-sync`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              checkInId: item.checkin_id,
              retryCount: item.retry_count
            })
          });

          const result = await response.json();

          if (response.ok && result.status === 'success') {
            // Mark as completed
            await supabase
              .from('salesforce_sync_queue')
              .update({ status: 'completed' })
              .eq('id', item.id);

            return { success: true, itemId: item.id };
          } else if (result.status === 'needs_disambiguation') {
            // Keep in queue but don't retry automatically
            await supabase
              .from('salesforce_sync_queue')
              .update({ 
                status: 'pending',
                next_retry_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // Try again tomorrow
              })
              .eq('id', item.id);

            return { success: false, itemId: item.id, needsReview: true };
          } else {
            throw new Error(result.message || 'Sync failed');
          }
        } catch (error) {
          // Handle retry logic
          const newRetryCount = item.retry_count + 1;
          
          if (newRetryCount >= item.max_retries) {
            // Max retries reached, mark as failed
            await supabase
              .from('salesforce_sync_queue')
              .update({ 
                status: 'failed',
                retry_count: newRetryCount
              })
              .eq('id', item.id);

            return { success: false, itemId: item.id, error: error.message };
          } else {
            // Calculate next retry time with exponential backoff
            const backoffMinutes = Math.pow(2, newRetryCount) * 5; // 5, 10, 20, 40, 80 minutes
            const nextRetry = new Date(Date.now() + backoffMinutes * 60 * 1000);

            await supabase
              .from('salesforce_sync_queue')
              .update({ 
                status: 'pending',
                retry_count: newRetryCount,
                next_retry_at: nextRetry.toISOString()
              })
              .eq('id', item.id);

            return { success: false, itemId: item.id, willRetry: true };
          }
        }
      })
    );

    // Summary of results
    const summary = {
      processed: results.length,
      successful: results.filter(r => r.value?.success).length,
      failed: results.filter(r => r.value?.success === false).length,
      needsReview: results.filter(r => r.value?.needsReview).length,
      willRetry: results.filter(r => r.value?.willRetry).length
    };

    console.log('Sync queue processing complete:', summary);

    return {
      statusCode: 200,
      body: JSON.stringify(summary)
    };

  } catch (error) {
    console.error('Queue processing error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
};
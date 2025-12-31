/**
 * Centralized Supabase client singleton
 * Prevents multiple instances and reduces cold-start overhead
 */

const { createClient } = require('@supabase/supabase-js');

let cached;

module.exports = function getSupabase() {
  if (cached) return cached;
  
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  if (!url || !key) {
    throw new Error('Missing Supabase environment variables');
  }
  
  cached = createClient(url, key, { 
    auth: { 
      persistSession: false,
      autoRefreshToken: false
    },
    global: {
      headers: {
        'X-Client-Info': 'bewell-tt-system'
      }
    }
  });
  
  return cached;
};
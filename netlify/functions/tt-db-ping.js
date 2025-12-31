// netlify/functions/tt-db-ping.js
const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  const started = Date.now();
  const json = (status, body) => ({
    statusCode: status,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);

    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
      return json(500, {
        ok: false,
        step: 'env_check',
        url_set: !!SUPABASE_URL,
        key_set: !!SUPABASE_SERVICE_KEY,
        elapsed_ms: Date.now() - started,
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    const PATIENT_ID = '55c3850c-8f71-4ecb-b860-697d2bdd8054';

    // 5s timeout guard so we don't hit Netlify's 30s limit
    const timeoutMs = 5000;
    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('db_timeout')), timeoutMs)
    );

    const queryPromise = supabase
      .from('tt_intakes')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', PATIENT_ID);

    try {
      const { error, count } = await Promise.race([queryPromise, timeout]);
      if (error) {
        return json(500, {
          ok: false,
          step: 'query_error',
          error: error.message || String(error),
          elapsed_ms: Date.now() - started,
        });
      }
      return json(200, {
        ok: true,
        step: 'query_ok',
        count,
        elapsed_ms: Date.now() - started,
      });
    } catch (e) {
      return json(504, {
        ok: false,
        step: 'timeout',
        error: String(e),
        elapsed_ms: Date.now() - started,
      });
    }
  } catch (e) {
    return json(500, { ok: false, step: 'handler_crash', error: String(e), elapsed_ms: Date.now() - started });
  }
};
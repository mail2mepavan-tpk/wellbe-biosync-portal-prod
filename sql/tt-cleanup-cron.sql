-- Daily cleanup job for Total Transformation
-- Run this as a scheduled job (cron) in Supabase or via Netlify Scheduled Function

-- Create cleanup function
CREATE OR REPLACE FUNCTION cleanup_tt_expired_data()
RETURNS TABLE(
    tokens_deleted INTEGER,
    old_logs_deleted INTEGER
) AS $$
DECLARE
    v_tokens_deleted INTEGER;
    v_logs_deleted INTEGER;
BEGIN
    -- Delete expired or used tokens older than 7 days
    DELETE FROM tt_followup_tokens 
    WHERE expires_at < NOW() 
       OR (used_at IS NOT NULL AND used_at < NOW() - INTERVAL '7 days');
    GET DIAGNOSTICS v_tokens_deleted = ROW_COUNT;
    
    -- Delete old audit logs (keep 90 days)
    DELETE FROM tt_audit_log
    WHERE performed_at < NOW() - INTERVAL '90 days'
      AND action NOT IN ('enrollment_completed', 'plan_generation_failed');
    GET DIAGNOSTICS v_logs_deleted = ROW_COUNT;
    
    -- Log cleanup action
    INSERT INTO tt_audit_log (action, details, performed_by)
    VALUES (
        'cleanup_completed',
        jsonb_build_object(
            'tokens_deleted', v_tokens_deleted,
            'logs_deleted', v_logs_deleted,
            'timestamp', NOW()
        ),
        'system_cron'
    );
    
    RETURN QUERY SELECT v_tokens_deleted, v_logs_deleted;
END;
$$ LANGUAGE plpgsql;

-- Example cron job setup (if using pg_cron extension):
-- SELECT cron.schedule(
--     'cleanup-tt-expired',
--     '0 3 * * *', -- Run at 3 AM daily
--     'SELECT cleanup_tt_expired_data();'
-- );

COMMENT ON FUNCTION cleanup_tt_expired_data() IS 'Daily cleanup of expired TT tokens and old audit logs';
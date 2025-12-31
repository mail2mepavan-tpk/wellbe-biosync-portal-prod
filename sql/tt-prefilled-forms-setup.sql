-- ==========================================
-- Total Transformation Pre-filled Forms Setup
-- Version: 1.0
-- Date: 2025-01-18
-- ==========================================
-- This script sets up the infrastructure for sending
-- pre-filled TT intake forms to patients

-- ==========================================
-- PART 1: TOKEN STORAGE TABLE
-- ==========================================
-- Stores secure tokens for pre-filled form access
CREATE TABLE IF NOT EXISTS public.tt_prefill_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  token_hash VARCHAR(255) UNIQUE NOT NULL, -- SHA256 hash of the actual token
  patient_id UUID REFERENCES public.master_patients(id) ON DELETE CASCADE,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_by VARCHAR(255),
  used_at TIMESTAMP WITH TIME ZONE,
  CONSTRAINT token_not_expired CHECK (expires_at > NOW())
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_tt_prefill_tokens_hash ON public.tt_prefill_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_tt_prefill_tokens_expires ON public.tt_prefill_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_tt_prefill_tokens_patient ON public.tt_prefill_tokens(patient_id);

-- ==========================================
-- PART 2: AUDIT LOG TABLE
-- ==========================================
-- Tracks all token generation and usage
CREATE TABLE IF NOT EXISTS public.tt_prefill_audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  action VARCHAR(50) NOT NULL, -- 'generated', 'accessed', 'failed_validation', 'expired'
  patient_id UUID REFERENCES public.master_patients(id) ON DELETE SET NULL,
  token_hash VARCHAR(255),
  performed_by VARCHAR(255),
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for audit queries
CREATE INDEX IF NOT EXISTS idx_tt_prefill_audit_action ON public.tt_prefill_audit_log(action);
CREATE INDEX IF NOT EXISTS idx_tt_prefill_audit_patient ON public.tt_prefill_audit_log(patient_id);
CREATE INDEX IF NOT EXISTS idx_tt_prefill_audit_date ON public.tt_prefill_audit_log(created_at DESC);

-- ==========================================
-- PART 3: ROW LEVEL SECURITY
-- ==========================================
-- Enable RLS
ALTER TABLE public.tt_prefill_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tt_prefill_audit_log ENABLE ROW LEVEL SECURITY;

-- Tokens: Only service role can access
CREATE POLICY tt_prefill_tokens_service_only ON public.tt_prefill_tokens
FOR ALL USING (false)
WITH CHECK (false);

-- Audit log: Read-only for authenticated users
CREATE POLICY tt_prefill_audit_read ON public.tt_prefill_audit_log
FOR SELECT TO authenticated
USING (true);

-- ==========================================
-- PART 4: CLEANUP FUNCTION
-- ==========================================
-- Function to clean up expired tokens
CREATE OR REPLACE FUNCTION cleanup_expired_tt_tokens()
RETURNS void AS $$
BEGIN
  -- Mark expired tokens in audit log
  INSERT INTO public.tt_prefill_audit_log (action, patient_id, token_hash, performed_by)
  SELECT 'expired', patient_id, token_hash, 'system'
  FROM public.tt_prefill_tokens
  WHERE expires_at < NOW() AND used = false;
  
  -- Delete expired tokens
  DELETE FROM public.tt_prefill_tokens
  WHERE expires_at < NOW() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- PART 5: SCHEDULED CLEANUP (Optional)
-- ==========================================
-- Note: This requires pg_cron extension
-- Uncomment if pg_cron is available

-- CREATE EXTENSION IF NOT EXISTS pg_cron;
-- 
-- SELECT cron.schedule(
--   'cleanup-tt-tokens',
--   '0 2 * * *', -- Run at 2 AM daily
--   'SELECT cleanup_expired_tt_tokens();'
-- );

-- ==========================================
-- PART 6: GRANTS
-- ==========================================
-- Grant permissions to authenticated users
GRANT SELECT ON public.tt_prefill_tokens TO authenticated;
GRANT SELECT ON public.tt_prefill_audit_log TO authenticated;

-- ==========================================
-- PART 7: SAMPLE QUERIES
-- ==========================================
-- Get active tokens for a patient
-- SELECT * FROM tt_prefill_tokens 
-- WHERE patient_id = 'xxx' 
-- AND used = false 
-- AND expires_at > NOW();

-- View recent token usage
-- SELECT 
--   a.action,
--   a.created_at,
--   p.first_name || ' ' || p.last_name as patient_name,
--   a.performed_by
-- FROM tt_prefill_audit_log a
-- LEFT JOIN master_patients p ON p.id = a.patient_id
-- WHERE a.created_at > NOW() - INTERVAL '7 days'
-- ORDER BY a.created_at DESC;

-- ==========================================
-- VERIFICATION
-- ==========================================
SELECT 
  'Tables Created' as status,
  COUNT(*) as count
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('tt_prefill_tokens', 'tt_prefill_audit_log');
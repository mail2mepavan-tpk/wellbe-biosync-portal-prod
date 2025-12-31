-- Create table for async AI job processing
CREATE TABLE IF NOT EXISTS biosync_ai_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES biosync_reports(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'done', 'error')),
  documents_analyzed INTEGER DEFAULT 0,
  error_detail TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_biosync_ai_jobs_report_id ON biosync_ai_jobs(report_id);
CREATE INDEX IF NOT EXISTS idx_biosync_ai_jobs_status ON biosync_ai_jobs(status);
CREATE INDEX IF NOT EXISTS idx_biosync_ai_jobs_created_at ON biosync_ai_jobs(created_at DESC);

-- Add RLS policies
ALTER TABLE biosync_ai_jobs ENABLE ROW LEVEL SECURITY;

-- Staff can view all jobs
CREATE POLICY "Staff can view AI jobs" ON biosync_ai_jobs
  FOR SELECT TO PUBLIC
  USING (true);

-- Only service role can insert/update jobs
CREATE POLICY "Service role manages AI jobs" ON biosync_ai_jobs
  FOR ALL TO service_role
  USING (true);

-- Grant permissions
GRANT SELECT ON biosync_ai_jobs TO anon, authenticated;
GRANT ALL ON biosync_ai_jobs TO service_role;

-- Add comment
COMMENT ON TABLE biosync_ai_jobs IS 'Async job queue for BioSync AI PDF processing to avoid timeouts';
-- ==========================================
-- CSP REPORTS TABLE
-- Version: 1.0
-- Date: 2025-01-17
-- ==========================================
-- Dedicated table for CSP violation reports
-- Faster queries than using audit_log

-- Create CSP reports table
CREATE TABLE IF NOT EXISTS csp_reports (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ua text,                    -- User agent (for browser detection)
    violated_directive text,    -- Which CSP directive was violated
    blocked_uri text,          -- What resource was blocked
    document_uri text,         -- Page where violation occurred
    referrer text,             -- Referrer if available
    disposition text,          -- "report" or "enforce"
    source_file text,          -- JS file that caused violation
    line_number integer,       -- Line number in source
    column_number integer,     -- Column number in source
    sample text,               -- Code sample (truncated)
    status_code integer,       -- HTTP status code
    raw_report jsonb,          -- Full report for debugging
    ip_address text,           -- Client IP (for pattern detection)
    created_at timestamptz DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS csp_reports_created_at_idx 
    ON csp_reports(created_at DESC);

CREATE INDEX IF NOT EXISTS csp_reports_directive_idx 
    ON csp_reports(violated_directive);

CREATE INDEX IF NOT EXISTS csp_reports_blocked_uri_idx 
    ON csp_reports(blocked_uri);

CREATE INDEX IF NOT EXISTS csp_reports_document_uri_idx 
    ON csp_reports(document_uri);

-- Enable RLS
ALTER TABLE csp_reports ENABLE ROW LEVEL SECURITY;

-- Only admins can view CSP reports
CREATE POLICY "Admin view CSP reports" ON csp_reports
    FOR ALL
    USING (auth.jwt() ->> 'role' = 'admin');

-- Service role bypass for webhook
CREATE POLICY "Service role bypass" ON csp_reports
    FOR ALL
    USING (auth.role() = 'service_role');

-- ==========================================
-- USEFUL QUERIES
-- ==========================================

-- Most common violations in last 24 hours
/*
SELECT 
    violated_directive,
    blocked_uri,
    COUNT(*) as count
FROM csp_reports
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY violated_directive, blocked_uri
ORDER BY count DESC
LIMIT 20;
*/

-- Pages with most violations
/*
SELECT 
    document_uri,
    COUNT(*) as violations,
    COUNT(DISTINCT violated_directive) as unique_directives
FROM csp_reports
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY document_uri
ORDER BY violations DESC
LIMIT 20;
*/

-- Violations by browser
/*
SELECT 
    CASE 
        WHEN ua LIKE '%Chrome%' THEN 'Chrome'
        WHEN ua LIKE '%Firefox%' THEN 'Firefox'
        WHEN ua LIKE '%Safari%' AND ua NOT LIKE '%Chrome%' THEN 'Safari'
        WHEN ua LIKE '%Edge%' THEN 'Edge'
        ELSE 'Other'
    END as browser,
    COUNT(*) as violations
FROM csp_reports
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY browser
ORDER BY violations DESC;
*/

-- Clean up old reports (run periodically)
/*
DELETE FROM csp_reports 
WHERE created_at < NOW() - INTERVAL '30 days';
*/

-- Grant permissions
GRANT SELECT ON csp_reports TO authenticated;
GRANT INSERT ON csp_reports TO anon; -- Allow browsers to report
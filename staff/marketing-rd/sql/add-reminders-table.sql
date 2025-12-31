-- Add Reminders Table for Marketing Calendar
-- Version: 1.0.0
-- Date: 2025-08-13

-- ============================================
-- MARKETING REMINDERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS marketing_reminders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    campaign_id UUID NOT NULL REFERENCES marketing_campaigns(id) ON DELETE CASCADE,
    reminder_minutes INTEGER NOT NULL, -- Minutes before event to remind
    reminder_type TEXT NOT NULL DEFAULT 'browser' CHECK (reminder_type IN ('browser', 'email')),
    is_sent BOOLEAN DEFAULT false,
    sent_at TIMESTAMPTZ,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_marketing_reminders_campaign ON marketing_reminders(campaign_id);
CREATE INDEX idx_marketing_reminders_sent ON marketing_reminders(is_sent);
CREATE INDEX idx_marketing_reminders_created_by ON marketing_reminders(created_by);

-- Enable RLS on reminders table
ALTER TABLE marketing_reminders ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Reminders
CREATE POLICY "Users can view their own reminders" ON marketing_reminders
    FOR SELECT USING (created_by = auth.jwt() ->> 'email');

CREATE POLICY "Users can create reminders" ON marketing_reminders
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their own reminders" ON marketing_reminders
    FOR UPDATE USING (created_by = auth.jwt() ->> 'email');

CREATE POLICY "Users can delete their own reminders" ON marketing_reminders
    FOR DELETE USING (created_by = auth.jwt() ->> 'email');

-- Add common reminder options as a reference
COMMENT ON COLUMN marketing_reminders.reminder_minutes IS 'Common values: 0 (at time), 15 (15 min before), 60 (1 hour before), 1440 (1 day before), 10080 (1 week before)';

-- Create a view to get upcoming reminders with event details
CREATE OR REPLACE VIEW upcoming_reminders AS
SELECT 
    r.id AS reminder_id,
    r.campaign_id,
    r.reminder_minutes,
    r.reminder_type,
    r.is_sent,
    r.created_by,
    c.title AS event_title,
    c.description AS event_description,
    c.start_date AS event_start,
    c.end_date AS event_end,
    c.location AS event_location,
    c.event_type,
    (c.start_date - INTERVAL '1 minute' * r.reminder_minutes) AS reminder_time,
    CASE 
        WHEN r.reminder_minutes = 0 THEN 'At time of event'
        WHEN r.reminder_minutes < 60 THEN r.reminder_minutes || ' minutes before'
        WHEN r.reminder_minutes < 1440 THEN (r.reminder_minutes / 60) || ' hours before'
        WHEN r.reminder_minutes < 10080 THEN (r.reminder_minutes / 1440) || ' days before'
        ELSE (r.reminder_minutes / 10080) || ' weeks before'
    END AS reminder_label
FROM marketing_reminders r
JOIN marketing_campaigns c ON r.campaign_id = c.id
WHERE r.is_sent = false
AND c.status != 'cancelled'
AND c.start_date > NOW();

-- Grant access to the view
GRANT SELECT ON upcoming_reminders TO authenticated;

-- Example: To add a reminder 15 minutes before an event
-- INSERT INTO marketing_reminders (campaign_id, reminder_minutes, created_by) 
-- VALUES ('event-uuid-here', 15, 'user@example.com');
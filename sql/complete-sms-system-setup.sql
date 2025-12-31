-- ============================================
-- COMPLETE SMS SYSTEM SETUP FOR BE WELL
-- ============================================
-- Run this entire script in Supabase SQL Editor
-- This creates all tables and functions needed
-- ============================================

-- 1. CREATE SMS MESSAGES TABLE
-- This stores all SMS conversations
CREATE TABLE IF NOT EXISTS sms_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    message TEXT NOT NULL,
    direction TEXT NOT NULL CHECK (direction IN ('incoming', 'outgoing')),
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. CREATE INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_sms_patient_id ON sms_messages(patient_id);
CREATE INDEX IF NOT EXISTS idx_sms_phone_number ON sms_messages(phone_number);
CREATE INDEX IF NOT EXISTS idx_sms_timestamp ON sms_messages(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_sms_direction ON sms_messages(direction);
CREATE INDEX IF NOT EXISTS idx_sms_patient_conversations ON sms_messages(patient_id, timestamp DESC);

-- 3. CREATE UPDATE TRIGGER
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_sms_messages_updated_at ON sms_messages;
CREATE TRIGGER update_sms_messages_updated_at 
    BEFORE UPDATE ON sms_messages 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- 4. GRANT PERMISSIONS
GRANT ALL ON sms_messages TO authenticated;
GRANT ALL ON sms_messages TO service_role;
GRANT ALL ON sms_messages TO anon;

-- 5. CREATE SMS TEMPLATES TABLE (for future use)
CREATE TABLE IF NOT EXISTS sms_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    message_template TEXT NOT NULL,
    category TEXT,
    created_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. CREATE SMS SCHEDULED TABLE (for future scheduled messages)
CREATE TABLE IF NOT EXISTS sms_scheduled (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    message TEXT NOT NULL,
    scheduled_for TIMESTAMPTZ NOT NULL,
    sent BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMPTZ,
    error TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. ADD SOME TEST DATA TO VERIFY EVERYTHING WORKS
-- This creates a test conversation for Silvio
INSERT INTO sms_messages (patient_id, phone_number, message, direction, timestamp)
VALUES 
    ('221ca795-d1f6-469c-a58e-7dfe69e9ec99', '+12487222005', 'Hi Silvio, this is Be Well. How can we help you today?', 'outgoing', NOW() - INTERVAL '1 hour'),
    ('221ca795-d1f6-469c-a58e-7dfe69e9ec99', '+12487222005', 'I need to schedule an appointment', 'incoming', NOW() - INTERVAL '45 minutes'),
    ('221ca795-d1f6-469c-a58e-7dfe69e9ec99', '+12487222005', 'Of course! What service are you looking for?', 'outgoing', NOW() - INTERVAL '40 minutes'),
    ('221ca795-d1f6-469c-a58e-7dfe69e9ec99', '+12487222005', 'Chiropractic adjustment please', 'incoming', NOW() - INTERVAL '35 minutes'),
    ('221ca795-d1f6-469c-a58e-7dfe69e9ec99', '+12487222005', 'Perfect! Dr. Webb has availability tomorrow at 2 PM or Thursday at 10 AM. Which works better for you?', 'outgoing', NOW() - INTERVAL '30 minutes')
ON CONFLICT DO NOTHING;

-- 8. CREATE A VIEW FOR LATEST CONVERSATIONS
CREATE OR REPLACE VIEW sms_latest_conversations AS
SELECT DISTINCT ON (patient_id)
    patient_id,
    phone_number,
    message as last_message,
    direction,
    timestamp
FROM sms_messages
ORDER BY patient_id, timestamp DESC;

-- 9. GRANT PERMISSIONS ON THE VIEW
GRANT SELECT ON sms_latest_conversations TO authenticated;
GRANT SELECT ON sms_latest_conversations TO service_role;
GRANT SELECT ON sms_latest_conversations TO anon;

-- 10. CREATE FUNCTION TO GET CONVERSATION COUNT
CREATE OR REPLACE FUNCTION get_sms_conversation_count()
RETURNS INTEGER AS $$
BEGIN
    RETURN (SELECT COUNT(DISTINCT patient_id) FROM sms_messages);
END;
$$ LANGUAGE plpgsql;

-- 11. VERIFY EVERYTHING IS SET UP
SELECT 
    'SMS System Setup Complete!' as status,
    (SELECT COUNT(*) FROM sms_messages) as total_messages,
    (SELECT COUNT(DISTINCT patient_id) FROM sms_messages) as total_conversations;
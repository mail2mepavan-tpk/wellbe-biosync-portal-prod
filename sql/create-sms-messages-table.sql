-- Create SMS messages table for Be Well Communications Hub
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

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_sms_patient_id ON sms_messages(patient_id);
CREATE INDEX IF NOT EXISTS idx_sms_phone_number ON sms_messages(phone_number);
CREATE INDEX IF NOT EXISTS idx_sms_timestamp ON sms_messages(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_sms_direction ON sms_messages(direction);
CREATE INDEX IF NOT EXISTS idx_sms_patient_conversations ON sms_messages(patient_id, timestamp DESC);

-- Add updated_at trigger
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

-- Grant permissions (adjust based on your needs)
GRANT ALL ON sms_messages TO authenticated;
GRANT ALL ON sms_messages TO service_role;

-- Add some test data (optional - remove in production)
INSERT INTO sms_messages (patient_id, phone_number, message, direction, timestamp)
VALUES 
    ('test_123', '+12487222005', 'Hi, this is a test message', 'outgoing', NOW() - INTERVAL '5 minutes'),
    ('test_123', '+12487222005', 'Thanks for the message!', 'incoming', NOW() - INTERVAL '3 minutes')
ON CONFLICT DO NOTHING;
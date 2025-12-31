-- Create SMS messages table in Supabase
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

-- Create indexes for better query performance
CREATE INDEX idx_sms_patient_id ON sms_messages(patient_id);
CREATE INDEX idx_sms_phone_number ON sms_messages(phone_number);
CREATE INDEX idx_sms_timestamp ON sms_messages(timestamp DESC);
CREATE INDEX idx_sms_direction ON sms_messages(direction);

-- Create a composite index for patient conversations
CREATE INDEX idx_sms_patient_conversations ON sms_messages(patient_id, timestamp DESC);

-- Enable Row Level Security (optional, based on your needs)
ALTER TABLE sms_messages ENABLE ROW LEVEL SECURITY;

-- Create a policy that allows authenticated users to read all messages
CREATE POLICY "Allow authenticated read access" ON sms_messages
    FOR SELECT
    USING (true);

-- Create a policy that allows authenticated users to insert messages
CREATE POLICY "Allow authenticated insert access" ON sms_messages
    FOR INSERT
    WITH CHECK (true);

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_sms_messages_updated_at 
    BEFORE UPDATE ON sms_messages 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();
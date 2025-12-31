-- Waitlist Database Schema for Be Well LifeStyle Centers
-- This schema supports multiple date/time preferences per client

-- Create waitlist entries table
CREATE TABLE IF NOT EXISTS appointment_waitlist (
    id BIGSERIAL PRIMARY KEY,
    waitlist_id TEXT UNIQUE DEFAULT ('WL-' || LPAD(FLOOR(RANDOM() * 1000000)::TEXT, 6, '0')),
    
    -- Patient Information
    patient_id BIGINT REFERENCES master_patients(id),
    patient_name TEXT NOT NULL,
    patient_email TEXT NOT NULL,
    patient_phone TEXT NOT NULL,
    
    -- Service Information
    service_id TEXT,
    service_name TEXT NOT NULL,
    service_duration INTEGER DEFAULT 60, -- in minutes
    
    -- Staff Preferences
    staff_preference TEXT DEFAULT 'any', -- 'any' or specific staff ID
    staff_name TEXT, -- for display purposes
    
    -- Location
    location TEXT NOT NULL CHECK (location IN ('Birmingham', 'Berkley', 'UWM')),
    
    -- Status
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'fulfilled', 'cancelled', 'expired')),
    
    -- Priority
    priority INTEGER DEFAULT 0, -- higher number = higher priority
    
    -- Notes
    client_notes TEXT, -- client's additional preferences
    staff_notes TEXT, -- internal notes
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('UTC', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('UTC', NOW()),
    fulfilled_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (TIMEZONE('UTC', NOW()) + INTERVAL '90 days'),
    
    -- Tracking
    created_by TEXT,
    notification_count INTEGER DEFAULT 0,
    last_notified_at TIMESTAMP WITH TIME ZONE
);

-- Create waitlist preferences table (multiple date/time preferences per entry)
CREATE TABLE IF NOT EXISTS waitlist_preferences (
    id BIGSERIAL PRIMARY KEY,
    waitlist_id TEXT REFERENCES appointment_waitlist(waitlist_id) ON DELETE CASCADE,
    
    -- Date Preferences
    date_preference_type TEXT CHECK (date_preference_type IN ('specific_date', 'date_range', 'any_date')),
    specific_date DATE,
    date_range_start DATE,
    date_range_end DATE,
    
    -- Time Preferences
    time_preference_type TEXT CHECK (time_preference_type IN ('any_time', 'morning', 'afternoon', 'evening', 'time_range', 'before_time', 'after_time')),
    time_range_start TIME,
    time_range_end TIME,
    specific_time TIME,
    
    -- Days of Week Preferences (array of integers: 0=Sunday, 6=Saturday)
    preferred_days INTEGER[] DEFAULT '{0,1,2,3,4,5,6}',
    
    -- Priority for this specific preference
    preference_priority INTEGER DEFAULT 1,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('UTC', NOW())
);

-- Create notification log for audit trail
CREATE TABLE IF NOT EXISTS waitlist_notifications (
    id BIGSERIAL PRIMARY KEY,
    waitlist_id TEXT REFERENCES appointment_waitlist(waitlist_id),
    
    notification_type TEXT CHECK (notification_type IN ('email', 'sms', 'phone', 'in_app')),
    notification_status TEXT CHECK (notification_status IN ('sent', 'failed', 'opened', 'clicked', 'appointment_booked')),
    
    -- Available slot that triggered notification
    available_date DATE,
    available_time TIME,
    available_staff TEXT,
    
    -- Response tracking
    response_received BOOLEAN DEFAULT FALSE,
    response_timestamp TIMESTAMP WITH TIME ZONE,
    response_action TEXT, -- 'booked', 'declined', 'no_response'
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('UTC', NOW()),
    
    metadata JSONB -- Additional data like email open tracking, etc.
);

-- Create indexes for performance
CREATE INDEX idx_waitlist_location ON appointment_waitlist(location);
CREATE INDEX idx_waitlist_service ON appointment_waitlist(service_id);
CREATE INDEX idx_waitlist_status ON appointment_waitlist(status);
CREATE INDEX idx_waitlist_patient ON appointment_waitlist(patient_id);
CREATE INDEX idx_waitlist_created ON appointment_waitlist(created_at);
CREATE INDEX idx_waitlist_expires ON appointment_waitlist(expires_at);

CREATE INDEX idx_preferences_waitlist ON waitlist_preferences(waitlist_id);
CREATE INDEX idx_preferences_dates ON waitlist_preferences(specific_date, date_range_start, date_range_end);

-- Create view for active waitlist with preferences
CREATE OR REPLACE VIEW active_waitlist_view AS
SELECT 
    w.*,
    COALESCE(
        ARRAY_AGG(
            JSONB_BUILD_OBJECT(
                'preference_id', p.id,
                'date_type', p.date_preference_type,
                'specific_date', p.specific_date,
                'date_range', CASE 
                    WHEN p.date_range_start IS NOT NULL 
                    THEN p.date_range_start || ' to ' || p.date_range_end 
                    ELSE NULL 
                END,
                'time_type', p.time_preference_type,
                'time_range', CASE 
                    WHEN p.time_range_start IS NOT NULL 
                    THEN p.time_range_start || ' - ' || p.time_range_end 
                    ELSE NULL 
                END,
                'specific_time', p.specific_time,
                'preferred_days', p.preferred_days,
                'priority', p.preference_priority
            ) ORDER BY p.preference_priority
        ) FILTER (WHERE p.id IS NOT NULL),
        '{}'::JSONB[]
    ) AS preferences
FROM appointment_waitlist w
LEFT JOIN waitlist_preferences p ON w.waitlist_id = p.waitlist_id
WHERE w.status = 'active' 
    AND w.expires_at > TIMEZONE('UTC', NOW())
GROUP BY w.id;

-- Create function to check if an available slot matches waitlist preferences
CREATE OR REPLACE FUNCTION check_waitlist_match(
    p_date DATE,
    p_time TIME,
    p_service_id TEXT,
    p_staff_id TEXT,
    p_location TEXT,
    p_duration INTEGER
) RETURNS TABLE (
    waitlist_id TEXT,
    patient_name TEXT,
    patient_email TEXT,
    patient_phone TEXT,
    match_score INTEGER,
    preference_details JSONB
) AS $$
DECLARE
    day_of_week INTEGER;
BEGIN
    day_of_week := EXTRACT(DOW FROM p_date);
    
    RETURN QUERY
    WITH matched_entries AS (
        SELECT DISTINCT
            w.waitlist_id,
            w.patient_name,
            w.patient_email,
            w.patient_phone,
            w.priority,
            p.preference_priority,
            CASE 
                -- Perfect match on specific date and time
                WHEN p.date_preference_type = 'specific_date' 
                    AND p.specific_date = p_date 
                    AND (p.time_preference_type = 'any_time' 
                        OR (p.time_preference_type = 'time_range' 
                            AND p_time >= p.time_range_start 
                            AND p_time <= p.time_range_end))
                THEN 100
                
                -- Date range match
                WHEN p.date_preference_type = 'date_range' 
                    AND p_date >= p.date_range_start 
                    AND p_date <= p.date_range_end
                    AND day_of_week = ANY(p.preferred_days)
                THEN 80
                
                -- Any date with time preference match
                WHEN p.date_preference_type = 'any_date'
                    AND day_of_week = ANY(p.preferred_days)
                THEN 60
                
                ELSE 0
            END AS match_score,
            
            JSONB_BUILD_OBJECT(
                'matched_date', p_date,
                'matched_time', p_time,
                'preference_type', p.date_preference_type || ' / ' || p.time_preference_type
            ) AS preference_details
            
        FROM appointment_waitlist w
        INNER JOIN waitlist_preferences p ON w.waitlist_id = p.waitlist_id
        WHERE w.status = 'active'
            AND w.location = p_location
            AND w.service_id = p_service_id
            AND (w.staff_preference = 'any' OR w.staff_preference = p_staff_id)
            AND w.expires_at > NOW()
    )
    SELECT 
        waitlist_id,
        patient_name,
        patient_email,
        patient_phone,
        MAX(match_score + priority * 10) AS match_score,
        preference_details
    FROM matched_entries
    WHERE match_score > 0
    GROUP BY waitlist_id, patient_name, patient_email, patient_phone, preference_details
    ORDER BY match_score DESC;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update updated_at
CREATE OR REPLACE FUNCTION update_waitlist_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('UTC', NOW());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_waitlist_updated_at
    BEFORE UPDATE ON appointment_waitlist
    FOR EACH ROW
    EXECUTE FUNCTION update_waitlist_timestamp();

-- Row Level Security (RLS)
ALTER TABLE appointment_waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE waitlist_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE waitlist_notifications ENABLE ROW LEVEL SECURITY;

-- Policies for authenticated users (staff)
CREATE POLICY "Staff can view all waitlist entries" ON appointment_waitlist
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "Staff can create waitlist entries" ON appointment_waitlist
    FOR INSERT TO authenticated
    WITH CHECK (true);

CREATE POLICY "Staff can update waitlist entries" ON appointment_waitlist
    FOR UPDATE TO authenticated
    USING (true);

CREATE POLICY "Staff can view all preferences" ON waitlist_preferences
    FOR ALL TO authenticated
    USING (true);

CREATE POLICY "Staff can manage preferences" ON waitlist_preferences
    FOR ALL TO authenticated
    USING (true);

-- Sample data for testing
/*
INSERT INTO appointment_waitlist (patient_name, patient_email, patient_phone, service_name, staff_preference, staff_name, location)
VALUES 
    ('Scott Stegert', 'scott@example.com', '248-555-0001', 'Massage', 'any', 'Any', 'Birmingham'),
    ('Hans Pusch', 'hans@example.com', '248-555-0002', 'Massage', 'pontip', 'Pontip Randall', 'Birmingham');

INSERT INTO waitlist_preferences (waitlist_id, date_preference_type, specific_date, time_preference_type)
VALUES
    ((SELECT waitlist_id FROM appointment_waitlist WHERE patient_name = 'Scott Stegert'), 'specific_date', '2025-11-08', 'any_time'),
    ((SELECT waitlist_id FROM appointment_waitlist WHERE patient_name = 'Hans Pusch'), 'any_date', NULL, 'any_time');
*/
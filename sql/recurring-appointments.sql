-- Recurring Appointments Tables
-- Handles recurring appointment groups and tracking

-- Step 1: Create recurring appointment groups table
CREATE TABLE IF NOT EXISTS recurring_appointment_groups (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID,
    patient_name VARCHAR(255) NOT NULL,
    service_id INTEGER NOT NULL REFERENCES services(id),
    staff_member_id UUID NOT NULL REFERENCES staff_members(id),
    location VARCHAR(100) NOT NULL,
    
    -- Recurrence settings
    recurrence_pattern VARCHAR(20) NOT NULL, -- 'daily', 'weekly', 'biweekly', 'monthly'
    recurrence_interval INTEGER DEFAULT 1,
    recurrence_days INTEGER[], -- Days of week (0-6) for weekly patterns
    
    -- Tracking
    total_appointments INTEGER NOT NULL,
    successful_appointments INTEGER DEFAULT 0,
    failed_appointments INTEGER DEFAULT 0,
    appointment_ids UUID[],
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Step 2: Add recurring fields to appointments table
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS recurring_group_id UUID REFERENCES recurring_appointment_groups(id),
ADD COLUMN IF NOT EXISTS recurring_index INTEGER; -- Position in the series (1, 2, 3, etc.)

-- Step 3: Create recurring appointment templates (for quick setup)
CREATE TABLE IF NOT EXISTS recurring_templates (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    service_id INTEGER REFERENCES services(id),
    duration_minutes INTEGER NOT NULL,
    recurrence_pattern VARCHAR(20) NOT NULL,
    recurrence_interval INTEGER DEFAULT 1,
    recurrence_days INTEGER[],
    default_count INTEGER DEFAULT 10,
    notes_template TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Step 4: Create appointment series modifications table
-- Tracks changes to individual appointments in a series
CREATE TABLE IF NOT EXISTS appointment_series_modifications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    recurring_group_id UUID NOT NULL REFERENCES recurring_appointment_groups(id),
    appointment_id UUID NOT NULL REFERENCES appointments(id),
    modification_type VARCHAR(50) NOT NULL, -- 'reschedule', 'cancel', 'modify_duration', 'modify_staff'
    original_values JSONB,
    new_values JSONB,
    reason TEXT,
    modified_by VARCHAR(255),
    modified_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Step 5: Create waitlist table for appointments
CREATE TABLE IF NOT EXISTS appointment_waitlist (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID,
    patient_name VARCHAR(255) NOT NULL,
    patient_email VARCHAR(255),
    patient_phone VARCHAR(50),
    service_id INTEGER NOT NULL REFERENCES services(id),
    preferred_staff_id UUID REFERENCES staff_members(id),
    location VARCHAR(100) NOT NULL,
    
    -- Availability preferences
    preferred_days INTEGER[], -- Days of week (0-6)
    preferred_times JSONB, -- {"morning": true, "afternoon": false, "evening": true}
    earliest_date DATE,
    latest_date DATE,
    
    -- Status
    status VARCHAR(50) DEFAULT 'waiting', -- 'waiting', 'notified', 'booked', 'expired'
    priority INTEGER DEFAULT 0, -- Higher = more priority
    notes TEXT,
    
    -- Tracking
    added_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    notified_at TIMESTAMP WITH TIME ZONE,
    booked_at TIMESTAMP WITH TIME ZONE,
    booked_appointment_id UUID REFERENCES appointments(id)
);

-- Step 6: Create appointment reminders table
CREATE TABLE IF NOT EXISTS appointment_reminders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    appointment_id UUID NOT NULL REFERENCES appointments(id),
    reminder_type VARCHAR(50) NOT NULL, -- 'email', 'sms', 'both'
    reminder_time TIMESTAMP WITH TIME ZONE NOT NULL,
    
    -- Status
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'sent', 'failed', 'cancelled'
    sent_at TIMESTAMP WITH TIME ZONE,
    
    -- Response tracking
    confirmed BOOLEAN DEFAULT false,
    confirmed_at TIMESTAMP WITH TIME ZONE,
    
    -- Error handling
    send_attempts INTEGER DEFAULT 0,
    last_error TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Step 7: Create blocked time slots table
CREATE TABLE IF NOT EXISTS blocked_time_slots (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    staff_member_id UUID REFERENCES staff_members(id),
    location VARCHAR(100),
    
    -- Time block
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    
    -- Recurrence (optional)
    is_recurring BOOLEAN DEFAULT false,
    recurrence_pattern VARCHAR(20),
    recurrence_end_date DATE,
    
    -- Details
    reason VARCHAR(255),
    block_type VARCHAR(50) DEFAULT 'unavailable', -- 'unavailable', 'break', 'meeting', 'training'
    notes TEXT,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    created_by VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Step 8: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_recurring_groups_patient ON recurring_appointment_groups(patient_id);
CREATE INDEX IF NOT EXISTS idx_recurring_groups_service ON recurring_appointment_groups(service_id);
CREATE INDEX IF NOT EXISTS idx_recurring_groups_staff ON recurring_appointment_groups(staff_member_id);
CREATE INDEX IF NOT EXISTS idx_appointments_recurring ON appointments(recurring_group_id);
CREATE INDEX IF NOT EXISTS idx_waitlist_status ON appointment_waitlist(status);
CREATE INDEX IF NOT EXISTS idx_waitlist_service ON appointment_waitlist(service_id);
CREATE INDEX IF NOT EXISTS idx_reminders_status ON appointment_reminders(status);
CREATE INDEX IF NOT EXISTS idx_reminders_time ON appointment_reminders(reminder_time);
CREATE INDEX IF NOT EXISTS idx_blocked_slots_staff ON blocked_time_slots(staff_member_id);
CREATE INDEX IF NOT EXISTS idx_blocked_slots_time ON blocked_time_slots(start_time, end_time);

-- Step 9: Create function to find next available slot
CREATE OR REPLACE FUNCTION find_next_available_slot(
    p_service_id INTEGER,
    p_location VARCHAR,
    p_duration_minutes INTEGER,
    p_preferred_staff_id UUID DEFAULT NULL,
    p_after_datetime TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
)
RETURNS TABLE (
    available_time TIMESTAMP WITH TIME ZONE,
    staff_member_id UUID,
    staff_name TEXT
) AS $$
DECLARE
    v_current_time TIMESTAMP WITH TIME ZONE;
    v_end_search TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Search for next 30 days
    v_current_time := p_after_datetime;
    v_end_search := p_after_datetime + INTERVAL '30 days';
    
    -- Round to next 15-minute interval
    v_current_time := date_trunc('hour', v_current_time) + 
        INTERVAL '15 minutes' * CEIL(EXTRACT(MINUTE FROM v_current_time) / 15);
    
    WHILE v_current_time < v_end_search LOOP
        -- Check availability at this time
        FOR available_time, staff_member_id, staff_name IN
            SELECT 
                v_current_time,
                sm.id,
                sm.first_name || ' ' || sm.last_name
            FROM staff_members sm
            WHERE sm.is_active = true
                AND p_location = ANY(sm.locations)
                AND sm.services::jsonb @> to_jsonb(p_service_id)
                AND (p_preferred_staff_id IS NULL OR sm.id = p_preferred_staff_id)
                AND EXISTS (
                    -- Check staff schedule
                    SELECT 1 FROM staff_availability sa
                    WHERE sa.staff_member_id = sm.id
                        AND sa.location = p_location
                        AND sa.day_of_week = EXTRACT(DOW FROM v_current_time)
                        AND sa.is_available = true
                        AND v_current_time::TIME >= sa.start_time
                        AND (v_current_time + (p_duration_minutes || ' minutes')::INTERVAL)::TIME <= sa.end_time
                )
                AND NOT EXISTS (
                    -- Check for conflicts
                    SELECT 1 FROM appointments a
                    WHERE a.staff_member_id = sm.id
                        AND a.status NOT IN ('cancelled', 'no_show')
                        AND tstzrange(a.start_time, a.end_time) && 
                            tstzrange(v_current_time, v_current_time + (p_duration_minutes || ' minutes')::INTERVAL)
                )
                AND NOT EXISTS (
                    -- Check for blocked time
                    SELECT 1 FROM blocked_time_slots b
                    WHERE (b.staff_member_id = sm.id OR b.staff_member_id IS NULL)
                        AND (b.location = p_location OR b.location IS NULL)
                        AND b.is_active = true
                        AND tstzrange(b.start_time, b.end_time) && 
                            tstzrange(v_current_time, v_current_time + (p_duration_minutes || ' minutes')::INTERVAL)
                )
            LIMIT 1
        LOOP
            RETURN NEXT;
            RETURN;
        END LOOP;
        
        -- Move to next 15-minute slot
        v_current_time := v_current_time + INTERVAL '15 minutes';
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Step 10: Create triggers
CREATE OR REPLACE FUNCTION update_recurring_group_stats()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.recurring_group_id IS NOT NULL THEN
        UPDATE recurring_appointment_groups
        SET updated_at = CURRENT_TIMESTAMP
        WHERE id = NEW.recurring_group_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_recurring_group_on_appointment_change
    AFTER INSERT OR UPDATE OR DELETE ON appointments
    FOR EACH ROW
    EXECUTE FUNCTION update_recurring_group_stats();

-- Step 11: Grant permissions
GRANT ALL ON recurring_appointment_groups TO authenticated;
GRANT ALL ON recurring_templates TO authenticated;
GRANT ALL ON appointment_series_modifications TO authenticated;
GRANT ALL ON appointment_waitlist TO authenticated;
GRANT ALL ON appointment_reminders TO authenticated;
GRANT ALL ON blocked_time_slots TO authenticated;
GRANT EXECUTE ON FUNCTION find_next_available_slot TO authenticated;

-- Step 12: Sample recurring templates
INSERT INTO recurring_templates (name, description, service_id, duration_minutes, recurrence_pattern, recurrence_interval, recurrence_days, default_count) VALUES
('Weekly Massage Therapy', 'Standard weekly massage therapy sessions', 1, 60, 'weekly', 1, NULL, 12),
('Bi-Weekly Chiropractic', 'Chiropractic adjustments every two weeks', 5, 30, 'biweekly', 1, NULL, 10),
('Monthly Wellness Check', 'Monthly health and wellness evaluation', 10, 45, 'monthly', 1, NULL, 6),
('PT 3x Week', 'Physical therapy three times per week', 8, 45, 'weekly', 1, ARRAY[1, 3, 5], 12)
ON CONFLICT DO NOTHING;

-- Done! Recurring appointments system is ready
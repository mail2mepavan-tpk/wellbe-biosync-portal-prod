-- Total Transformation Weekly Check-ins System
-- Enables magic link forms for weekly patient updates

-- Weekly check-ins from patients
CREATE TABLE IF NOT EXISTS public.tt_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.master_patients(id) ON DELETE CASCADE,
  week_number INT NOT NULL CHECK (week_number BETWEEN 1 AND 13), -- 13 for exit survey
  answers_json JSONB NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (patient_id, week_number)
);

-- Log each form send (email/SMS/copy)
CREATE TABLE IF NOT EXISTS public.tt_forms_sent (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.master_patients(id) ON DELETE CASCADE,
  form_type TEXT NOT NULL CHECK (form_type IN ('week','exit')),
  week_number INT,
  link_id UUID,
  sent_via TEXT NOT NULL CHECK (sent_via IN ('email','sms','copy')),
  sent_to TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  opened_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_tt_checkins_patient ON tt_checkins(patient_id);
CREATE INDEX IF NOT EXISTS idx_tt_checkins_week ON tt_checkins(week_number);
CREATE INDEX IF NOT EXISTS idx_tt_forms_sent_patient ON tt_forms_sent(patient_id);
CREATE INDEX IF NOT EXISTS idx_tt_forms_sent_link ON tt_forms_sent(link_id);

-- Row Level Security
ALTER TABLE tt_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE tt_forms_sent ENABLE ROW LEVEL SECURITY;

-- Staff can read all check-ins
CREATE POLICY "Staff can view all checkins" ON tt_checkins
    FOR SELECT USING (true);

-- System can insert/update check-ins
CREATE POLICY "System can manage checkins" ON tt_checkins
    FOR ALL USING (true);

-- Staff can view all forms sent
CREATE POLICY "Staff can view forms sent" ON tt_forms_sent
    FOR SELECT USING (true);

-- System can manage forms sent
CREATE POLICY "System can manage forms sent" ON tt_forms_sent
    FOR ALL USING (true);
-- Add practitioner notes to tt_intakes table
ALTER TABLE public.tt_intakes
ADD COLUMN IF NOT EXISTS practitioner_notes TEXT,
ADD COLUMN IF NOT EXISTS notes_updated_by TEXT,
ADD COLUMN IF NOT EXISTS notes_updated_at TIMESTAMP WITH TIME ZONE;

-- Create audit table for practitioner notes
CREATE TABLE IF NOT EXISTS public.tt_notes_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    intake_id UUID NOT NULL REFERENCES public.tt_intakes(id) ON DELETE CASCADE,
    notes_before TEXT,
    notes_after TEXT,
    updated_by TEXT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_tt_notes_audit_intake_id ON public.tt_notes_audit(intake_id);

-- Create trigger function to audit notes changes
CREATE OR REPLACE FUNCTION audit_tt_practitioner_notes()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.practitioner_notes IS DISTINCT FROM NEW.practitioner_notes THEN
        INSERT INTO tt_notes_audit (
            intake_id,
            notes_before,
            notes_after,
            updated_by,
            updated_at
        ) VALUES (
            NEW.id,
            OLD.practitioner_notes,
            NEW.practitioner_notes,
            NEW.notes_updated_by,
            NOW()
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS tt_practitioner_notes_audit_trigger ON public.tt_intakes;
CREATE TRIGGER tt_practitioner_notes_audit_trigger
AFTER UPDATE ON public.tt_intakes
FOR EACH ROW
EXECUTE FUNCTION audit_tt_practitioner_notes();
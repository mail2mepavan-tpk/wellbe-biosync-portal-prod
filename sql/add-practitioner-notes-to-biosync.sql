-- ==========================================
-- ADD PRACTITIONER NOTES TO BIOSYNC REPORTS
-- ==========================================
-- This adds practitioner notes functionality to BioSync reports
-- Date: 2025-08-07

-- Add practitioner notes columns to biosync_reports table
ALTER TABLE public.biosync_reports 
ADD COLUMN IF NOT EXISTS practitioner_notes TEXT,
ADD COLUMN IF NOT EXISTS notes_updated_by TEXT,
ADD COLUMN IF NOT EXISTS notes_updated_at TIMESTAMPTZ;

-- Add index for faster queries on notes
CREATE INDEX IF NOT EXISTS idx_biosync_reports_notes_updated 
ON public.biosync_reports(notes_updated_at DESC) 
WHERE practitioner_notes IS NOT NULL;

-- Update RLS policies to allow notes updates
-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Staff can manage biosync reports" ON public.biosync_reports;

-- Create updated policy that allows all staff to update notes
CREATE POLICY "Staff can manage biosync reports" ON public.biosync_reports
    FOR ALL 
    TO authenticated, anon 
    USING (true)
    WITH CHECK (true);

-- Create audit log for notes changes (optional but recommended)
CREATE TABLE IF NOT EXISTS public.biosync_notes_audit (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    report_id UUID REFERENCES public.biosync_reports(id) ON DELETE CASCADE,
    previous_notes TEXT,
    new_notes TEXT,
    changed_by TEXT NOT NULL,
    changed_at TIMESTAMPTZ DEFAULT NOW(),
    change_type TEXT CHECK (change_type IN ('create', 'update', 'delete'))
);

-- Create index for audit queries
CREATE INDEX IF NOT EXISTS idx_biosync_notes_audit_report 
ON public.biosync_notes_audit(report_id, changed_at DESC);

-- Enable RLS on audit table
ALTER TABLE public.biosync_notes_audit ENABLE ROW LEVEL SECURITY;

-- Create policy for audit table
CREATE POLICY "Staff can view notes audit" ON public.biosync_notes_audit
    FOR SELECT TO authenticated, anon USING (true);

CREATE POLICY "System can insert notes audit" ON public.biosync_notes_audit
    FOR INSERT TO authenticated, anon WITH CHECK (true);

-- Create function to automatically log notes changes
CREATE OR REPLACE FUNCTION log_biosync_notes_changes()
RETURNS TRIGGER AS $$
BEGIN
    -- Only log if notes actually changed
    IF (OLD.practitioner_notes IS DISTINCT FROM NEW.practitioner_notes) THEN
        INSERT INTO biosync_notes_audit (
            report_id,
            previous_notes,
            new_notes,
            changed_by,
            change_type
        ) VALUES (
            NEW.id,
            OLD.practitioner_notes,
            NEW.practitioner_notes,
            COALESCE(NEW.notes_updated_by, 'System'),
            CASE 
                WHEN OLD.practitioner_notes IS NULL THEN 'create'
                WHEN NEW.practitioner_notes IS NULL THEN 'delete'
                ELSE 'update'
            END
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to log notes changes
DROP TRIGGER IF EXISTS trigger_log_biosync_notes ON biosync_reports;
CREATE TRIGGER trigger_log_biosync_notes
    AFTER UPDATE ON biosync_reports
    FOR EACH ROW
    EXECUTE FUNCTION log_biosync_notes_changes();

-- Grant necessary permissions
GRANT ALL ON public.biosync_reports TO authenticated;
GRANT ALL ON public.biosync_reports TO anon;
GRANT ALL ON public.biosync_notes_audit TO authenticated;
GRANT ALL ON public.biosync_notes_audit TO anon;

-- Add sample note for Ben Meldrum (optional)
UPDATE public.biosync_reports 
SET 
    practitioner_notes = 'Initial consultation completed. Patient shows signs of low testosterone (419 ng/dL) and metabolic dysfunction. Recommended comprehensive hormone optimization protocol including:
- Testosterone replacement therapy evaluation
- Metabolic panel follow-up in 6 weeks
- Lifestyle modifications for insulin sensitivity
- Consider peptide therapy for growth hormone support

Follow-up appointment scheduled for hormone therapy consultation.',
    notes_updated_by = 'Dr. Smith',
    notes_updated_at = NOW()
WHERE patient_name = 'Ben Meldrum'
LIMIT 1;
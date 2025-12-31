-- ======================================================================
-- ALTERNATIVE SOLUTION: Move Accounting Tables to Public Schema
-- If you cannot expose the accounting schema, this moves tables to public
-- Version: 1.0.0
-- Date: 2025-09-05
-- ======================================================================

-- IMPORTANT: This is an alternative if you cannot configure Supabase Dashboard
-- to expose the accounting schema. This moves all tables to the public schema
-- with an 'accounting_' prefix.

-- Step 1: Create all tables in public schema with accounting_ prefix
-- ======================================================================

-- 1. ACCOUNTING DAILY ENTRIES TABLE
CREATE TABLE IF NOT EXISTS public.accounting_daily_entries (
    LIKE accounting.daily_entries INCLUDING ALL
);

-- 2. ACCOUNTING PATIENT ENTRIES TABLE
CREATE TABLE IF NOT EXISTS public.accounting_patient_entries (
    LIKE accounting.patient_entries INCLUDING ALL
);

-- 3. ACCOUNTING SERVICE ENTRIES TABLE
CREATE TABLE IF NOT EXISTS public.accounting_service_entries (
    LIKE accounting.service_entries INCLUDING ALL
);

-- 4. ACCOUNTING SUMMARIES TABLE
CREATE TABLE IF NOT EXISTS public.accounting_service_summaries (
    LIKE accounting.service_summaries INCLUDING ALL
);

-- 5. ACCOUNTING PRACTITIONERS TABLE
CREATE TABLE IF NOT EXISTS public.accounting_practitioners (
    LIKE accounting.practitioners INCLUDING ALL
);

-- 6. ACCOUNTING AUDIT LOG TABLE
CREATE TABLE IF NOT EXISTS public.accounting_audit_log (
    LIKE accounting.audit_log INCLUDING ALL
);

-- 7. ACCOUNTING EXPORTS TABLE
CREATE TABLE IF NOT EXISTS public.accounting_export_history (
    LIKE accounting.export_history INCLUDING ALL
);

-- Step 2: Copy data from accounting schema to public schema
-- ======================================================================

INSERT INTO public.accounting_daily_entries 
SELECT * FROM accounting.daily_entries
ON CONFLICT DO NOTHING;

INSERT INTO public.accounting_patient_entries 
SELECT * FROM accounting.patient_entries
ON CONFLICT DO NOTHING;

INSERT INTO public.accounting_service_entries 
SELECT * FROM accounting.service_entries
ON CONFLICT DO NOTHING;

INSERT INTO public.accounting_service_summaries 
SELECT * FROM accounting.service_summaries
ON CONFLICT DO NOTHING;

INSERT INTO public.accounting_practitioners 
SELECT * FROM accounting.practitioners
ON CONFLICT DO NOTHING;

INSERT INTO public.accounting_audit_log 
SELECT * FROM accounting.audit_log
ON CONFLICT DO NOTHING;

INSERT INTO public.accounting_export_history 
SELECT * FROM accounting.export_history
ON CONFLICT DO NOTHING;

-- Step 3: Update foreign key constraints
-- ======================================================================

-- Drop existing constraints and recreate them
ALTER TABLE public.accounting_patient_entries DROP CONSTRAINT IF EXISTS patient_entries_daily_entry_id_fkey;
ALTER TABLE public.accounting_patient_entries 
    ADD CONSTRAINT patient_entries_daily_entry_id_fkey 
    FOREIGN KEY (daily_entry_id) REFERENCES public.accounting_daily_entries(id) ON DELETE CASCADE;

ALTER TABLE public.accounting_service_entries DROP CONSTRAINT IF EXISTS service_entries_patient_entry_id_fkey;
ALTER TABLE public.accounting_service_entries 
    ADD CONSTRAINT service_entries_patient_entry_id_fkey 
    FOREIGN KEY (patient_entry_id) REFERENCES public.accounting_patient_entries(id) ON DELETE CASCADE;

ALTER TABLE public.accounting_service_entries DROP CONSTRAINT IF EXISTS service_entries_daily_entry_id_fkey;
ALTER TABLE public.accounting_service_entries 
    ADD CONSTRAINT service_entries_daily_entry_id_fkey 
    FOREIGN KEY (daily_entry_id) REFERENCES public.accounting_daily_entries(id) ON DELETE CASCADE;

ALTER TABLE public.accounting_service_summaries DROP CONSTRAINT IF EXISTS service_summaries_daily_entry_id_fkey;
ALTER TABLE public.accounting_service_summaries 
    ADD CONSTRAINT service_summaries_daily_entry_id_fkey 
    FOREIGN KEY (daily_entry_id) REFERENCES public.accounting_daily_entries(id) ON DELETE CASCADE;

-- Step 4: Create indexes
-- ======================================================================

CREATE INDEX IF NOT EXISTS idx_accounting_patient_date ON public.accounting_patient_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_accounting_patient_location ON public.accounting_patient_entries(location_id);
CREATE INDEX IF NOT EXISTS idx_accounting_patient_daily_entry ON public.accounting_patient_entries(daily_entry_id);

CREATE INDEX IF NOT EXISTS idx_accounting_service_date ON public.accounting_service_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_accounting_service_practitioner ON public.accounting_service_entries(practitioner_id);
CREATE INDEX IF NOT EXISTS idx_accounting_service_category ON public.accounting_service_entries(service_category);
CREATE INDEX IF NOT EXISTS idx_accounting_service_payment ON public.accounting_service_entries(payment_method);

CREATE INDEX IF NOT EXISTS idx_accounting_summary_type ON public.accounting_service_summaries(summary_type);
CREATE INDEX IF NOT EXISTS idx_accounting_summary_date ON public.accounting_service_summaries(entry_date);
CREATE INDEX IF NOT EXISTS idx_accounting_summary_location ON public.accounting_service_summaries(location_id);

CREATE INDEX IF NOT EXISTS idx_accounting_audit_table ON public.accounting_audit_log(table_name);
CREATE INDEX IF NOT EXISTS idx_accounting_audit_record ON public.accounting_audit_log(record_id);
CREATE INDEX IF NOT EXISTS idx_accounting_audit_date ON public.accounting_audit_log(changed_at);

CREATE INDEX IF NOT EXISTS idx_accounting_export_date ON public.accounting_export_history(export_date);
CREATE INDEX IF NOT EXISTS idx_accounting_export_location ON public.accounting_export_history(location_id);

-- Step 5: Create views in public schema
-- ======================================================================

CREATE OR REPLACE VIEW public.accounting_daily_summary_view AS
SELECT 
    de.entry_date,
    de.location_name,
    de.total_patients,
    de.new_patients,
    de.returning_patients,
    de.total_services,
    de.total_service_revenue,
    de.total_tips,
    de.total_cafe_sales,
    de.total_retail_sales,
    de.grand_total,
    de.daily_notes,
    de.created_at,
    de.exported_by,
    de.export_timestamp
FROM public.accounting_daily_entries de
ORDER BY de.entry_date DESC, de.location_name;

CREATE OR REPLACE VIEW public.accounting_service_detail_view AS
SELECT 
    se.entry_date,
    pe.location_name,
    pe.check_in_time,
    pe.patient_name,
    pe.is_new_patient,
    se.service_name,
    se.practitioner_name,
    se.treatment_time_minutes,
    se.payment_method,
    se.payment_date,
    se.service_amount,
    se.tip_amount,
    se.total_amount,
    se.accounting_notes,
    pe.front_desk_comment
FROM public.accounting_service_entries se
JOIN public.accounting_patient_entries pe ON se.patient_entry_id = pe.id
ORDER BY se.entry_date DESC, pe.check_in_time;

CREATE OR REPLACE VIEW public.accounting_practitioner_summary_view AS
SELECT 
    se.entry_date,
    pe.location_name,
    se.practitioner_name,
    COUNT(DISTINCT pe.id) as patient_count,
    COUNT(se.id) as service_count,
    SUM(se.service_amount) as total_revenue,
    SUM(se.tip_amount) as total_tips,
    SUM(se.total_amount) as total_amount
FROM public.accounting_service_entries se
JOIN public.accounting_patient_entries pe ON se.patient_entry_id = pe.id
WHERE se.practitioner_name IS NOT NULL
GROUP BY se.entry_date, pe.location_name, se.practitioner_name
ORDER BY se.entry_date DESC, total_amount DESC;

-- Step 6: Grant permissions
-- ======================================================================

GRANT SELECT, INSERT, UPDATE ON public.accounting_daily_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.accounting_patient_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.accounting_service_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.accounting_service_summaries TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.accounting_practitioners TO authenticated;
GRANT SELECT, INSERT ON public.accounting_audit_log TO authenticated;
GRANT SELECT, INSERT ON public.accounting_export_history TO authenticated;

GRANT SELECT ON public.accounting_daily_summary_view TO authenticated;
GRANT SELECT ON public.accounting_service_detail_view TO authenticated;
GRANT SELECT ON public.accounting_practitioner_summary_view TO authenticated;

-- ======================================================================
-- IMPORTANT: After running this migration:
-- 1. Update all code to use 'accounting_' prefix instead of 'accounting.'
-- 2. Test all functionality
-- 3. Once verified, the original accounting schema tables can be dropped
-- ======================================================================
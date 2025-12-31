-- ======================================================================
-- CREATE REMAINING ACCOUNTING VIEWS IN PUBLIC SCHEMA
-- Completes the workaround for accounting schema access
-- Version: 1.0.0
-- Date: 2025-09-05
-- ======================================================================

-- Create remaining views that were missing
CREATE OR REPLACE VIEW public.accounting_service_summaries AS 
SELECT * FROM accounting.service_summaries;

CREATE OR REPLACE VIEW public.accounting_practitioners AS 
SELECT * FROM accounting.practitioners;

CREATE OR REPLACE VIEW public.accounting_audit_log AS 
SELECT * FROM accounting.audit_log;

CREATE OR REPLACE VIEW public.accounting_export_history AS 
SELECT * FROM accounting.export_history;

-- Create the summary views
CREATE OR REPLACE VIEW public.accounting_daily_summary_view AS
SELECT * FROM accounting.daily_summary_view;

CREATE OR REPLACE VIEW public.accounting_service_detail_view AS
SELECT * FROM accounting.service_detail_view;

CREATE OR REPLACE VIEW public.accounting_practitioner_summary_view AS
SELECT * FROM accounting.practitioner_summary_view;

-- Grant permissions on all views
GRANT ALL ON public.accounting_service_summaries TO PUBLIC;
GRANT ALL ON public.accounting_practitioners TO PUBLIC;
GRANT ALL ON public.accounting_audit_log TO PUBLIC;
GRANT ALL ON public.accounting_export_history TO PUBLIC;
GRANT ALL ON public.accounting_daily_summary_view TO PUBLIC;
GRANT ALL ON public.accounting_service_detail_view TO PUBLIC;
GRANT ALL ON public.accounting_practitioner_summary_view TO PUBLIC;

-- Verify all views exist
SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE 'accounting_%'
ORDER BY table_name;

-- Test insert through view
DO $$
BEGIN
    -- Try to insert a test practitioner
    INSERT INTO public.accounting_practitioners (id, full_name, display_name, practitioner_type)
    VALUES ('test_practitioner', 'Test Practitioner', 'Test', 'test')
    ON CONFLICT (id) DO NOTHING;
    
    RAISE NOTICE 'Successfully inserted through public view';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error inserting through view: %', SQLERRM;
END $$;

-- Clean up test data
DELETE FROM public.accounting_practitioners WHERE id = 'test_practitioner';

-- ======================================================================
-- After running this, the accounting system should work through the
-- public schema views (accounting_daily_entries, etc.)
-- ======================================================================
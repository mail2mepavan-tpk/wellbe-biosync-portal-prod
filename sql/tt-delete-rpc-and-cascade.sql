-- Total Transformation Delete RPC and Cascade Setup
-- Provides transactional delete and proper cascading

-- 1. Create RPC function for safe, transactional delete
CREATE OR REPLACE FUNCTION public.tt_delete_patient_all(pid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Delete child rows first (in dependency order)
  DELETE FROM public.tt_plan_generation_log WHERE patient_id = pid;
  DELETE FROM public.tt_structured_plans WHERE patient_id = pid;
  
  -- Delete from any other TT tables if they exist
  -- Using IF EXISTS pattern to avoid errors
  EXECUTE 'DELETE FROM public.tt_documents WHERE patient_id = $1' USING pid;
  EXECUTE 'DELETE FROM public.tt_weekly_plans WHERE patient_id = $1' USING pid;
  EXECUTE 'DELETE FROM public.tt_intakes WHERE patient_id = $1' USING pid;
  EXECUTE 'DELETE FROM public.tt_audit_log WHERE patient_id = $1' USING pid;
  EXECUTE 'DELETE FROM public.tt_ai_queue WHERE patient_id = $1' USING pid;
  
  -- Note: We don't delete from master_patients here
  -- That should be a separate business decision
  
  -- No exception = success (transaction will commit)
EXCEPTION 
  WHEN undefined_table THEN
    -- Table doesn't exist, continue
    NULL;
  WHEN OTHERS THEN
    -- Re-raise other errors
    RAISE;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.tt_delete_patient_all(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.tt_delete_patient_all(uuid) TO service_role;

-- 2. Add CASCADE constraints (optional but recommended)
-- This ensures automatic cleanup when deleting from master_patients

-- Update foreign key for tt_structured_plans
ALTER TABLE public.tt_structured_plans
  DROP CONSTRAINT IF EXISTS tt_structured_plans_patient_id_fkey,
  ADD CONSTRAINT tt_structured_plans_patient_id_fkey
  FOREIGN KEY (patient_id) REFERENCES public.master_patients(id) ON DELETE CASCADE;

-- Update foreign key for tt_plan_generation_log
ALTER TABLE public.tt_plan_generation_log
  DROP CONSTRAINT IF EXISTS tt_plan_generation_log_patient_id_fkey,
  ADD CONSTRAINT tt_plan_generation_log_patient_id_fkey
  FOREIGN KEY (patient_id) REFERENCES public.master_patients(id) ON DELETE CASCADE;

-- 3. Test the function
-- SELECT tt_delete_patient_all('your-patient-uuid');

-- 4. Alternative: Simple cascade delete (if you prefer)
-- With CASCADE constraints, you can just:
-- DELETE FROM master_patients WHERE id = 'patient-uuid';
-- And all TT data will be automatically deleted
-- ======================================================================
-- ACCOUNTING DATABASE ROLLBACK - Migration 001
-- Safely removes accounting database tables and schema
-- Version: 1.0.0
-- Date: 2025-09-04
-- ======================================================================

-- WARNING: This will remove all accounting data!
-- Make sure to export/backup any important data before running this script

-- Drop views first
DROP VIEW IF EXISTS accounting.daily_summary_view CASCADE;
DROP VIEW IF EXISTS accounting.service_detail_view CASCADE;
DROP VIEW IF EXISTS accounting.practitioner_summary_view CASCADE;

-- Drop triggers
DROP TRIGGER IF EXISTS update_daily_entries_updated_at ON accounting.daily_entries;
DROP TRIGGER IF EXISTS update_practitioners_updated_at ON accounting.practitioners;
DROP TRIGGER IF EXISTS audit_daily_entries ON accounting.daily_entries;
DROP TRIGGER IF EXISTS audit_patient_entries ON accounting.patient_entries;
DROP TRIGGER IF EXISTS audit_service_entries ON accounting.service_entries;

-- Drop functions
DROP FUNCTION IF EXISTS accounting.update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS accounting.audit_trigger_function() CASCADE;

-- Drop tables in reverse order of dependencies
DROP TABLE IF EXISTS accounting.export_history CASCADE;
DROP TABLE IF EXISTS accounting.audit_log CASCADE;
DROP TABLE IF EXISTS accounting.service_summaries CASCADE;
DROP TABLE IF EXISTS accounting.service_entries CASCADE;
DROP TABLE IF EXISTS accounting.patient_entries CASCADE;
DROP TABLE IF EXISTS accounting.daily_entries CASCADE;
DROP TABLE IF EXISTS accounting.practitioners CASCADE;

-- Drop schema if empty
DROP SCHEMA IF EXISTS accounting CASCADE;

-- ======================================================================
-- END OF ROLLBACK
-- ======================================================================
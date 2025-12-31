-- TT reports & patient linkage (additive)
create table if not exists tt_reports (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  created_at timestamptz default now(),
  created_by text default 'system',
  html text not null,
  json jsonb not null,
  week integer default 1,
  notes text
);

alter table if exists patients
  add column if not exists tt_latest_report_id uuid,
  add column if not exists tt_report_ids uuid[] default '{}',
  add column if not exists tt_first_clinical_service_completed boolean default false,
  add column if not exists tt_first_clinical_service_date date;

create index if not exists idx_tt_reports_patient_id on tt_reports(patient_id);

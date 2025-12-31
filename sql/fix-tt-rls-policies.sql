-- Fix RLS policies for TT tables to allow staff to read
-- This fixes the issue where staff portal can't see tt_intakes or tt_weekly_plans

-- Enable RLS on tt_intakes
alter table public.tt_intakes enable row level security;

-- Allow staff to read tt_intakes
create policy "staff_can_read_tt_intakes"
on public.tt_intakes
for select
to authenticated
using ( coalesce(auth.jwt() ->> 'role','') in ('admin','staff','management') );

-- Enable RLS on tt_weekly_plans
alter table public.tt_weekly_plans enable row level security;

-- Allow staff to read tt_weekly_plans
create policy "staff_can_read_tt_weekly_plans"
on public.tt_weekly_plans
for select
to authenticated
using ( coalesce(auth.jwt() ->> 'role','') in ('admin','staff','management') );

-- Also check if tt_documents exists and add policy
create policy if not exists "staff_can_read_tt_documents"
on public.tt_documents
for select
to authenticated
using ( coalesce(auth.jwt() ->> 'role','') in ('admin','staff','management') );

-- Print confirmation
select 'RLS policies updated for TT tables. Staff can now read intakes and plans.' as status;
-- Be Well Credits System - Database Schema
-- Version: 1.0.0
-- Created: November 2, 2025

-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists pgcrypto;

-- USERS PROFILE (minimal mirror of auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  created_at timestamptz default now()
);

-- CREDIT ACCOUNTS (one per user)
create table if not exists public.credit_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance_cents integer not null default 0 check (balance_cents >= 0),
  balance_promo_cents integer not null default 0 check (balance_promo_cents >= 0),
  transfers_this_month integer not null default 0,
  last_transfer_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- TRANSACTION TYPES
create type public.credit_tx_type as enum ('mint', 'mint_bonus', 'adjust', 'charge', 'refund', 'transfer_out', 'transfer_in');
create type public.credit_source_type as enum ('purchased', 'promo', 'adjustment');

-- CREDIT TRANSACTIONS (immutable ledger)
create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type public.credit_tx_type not null,
  amount_cents integer not null check (amount_cents <> 0),
  source_type public.credit_source_type not null default 'purchased',
  description text,
  idempotency_key text unique,
  related_ref text, -- e.g. stripe_pi_xxx, order_id, transfer_id
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- AUDIT LOG
create table if not exists public.audit_credits (
  id uuid primary key default gen_random_uuid(),
  event text not null,
  user_id uuid references auth.users(id) on delete set null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- ENABLE ROW LEVEL SECURITY
alter table public.profiles enable row level security;
alter table public.credit_accounts enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.audit_credits enable row level security;

-- HELPER FUNCTIONS
-- Check if current user is admin (via JWT claim)
create or replace function public.is_admin() 
returns boolean 
language sql 
stable 
security definer
as $$
  select coalesce(
    (current_setting('request.jwt.claims', true)::jsonb ->> 'role') = 'admin',
    false
  );
$$;

-- Get current user ID safely
create or replace function public.current_user_id() 
returns uuid 
language sql 
stable 
security definer
as $$
  select auth.uid();
$$;

-- RLS POLICIES

-- Profiles: users see their own, admins see all
create policy "profiles_self_read" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

create policy "profiles_self_insert" on public.profiles
  for insert with check (auth.uid() = id);

-- Credit accounts: users see their own, admins see/update all
create policy "accounts_self_read" on public.credit_accounts
  for select using (auth.uid() = user_id or public.is_admin());

create policy "accounts_admin_all" on public.credit_accounts
  for all using (public.is_admin());

-- Transactions: users see their own, admins see all
create policy "tx_self_read" on public.credit_transactions
  for select using (auth.uid() = user_id or public.is_admin());

create policy "tx_admin_insert" on public.credit_transactions
  for insert with check (public.is_admin());

-- Audit: admin only
create policy "audit_admin_read" on public.audit_credits
  for select using (public.is_admin());

create policy "audit_admin_insert" on public.audit_credits
  for insert with check (public.is_admin());

-- CORE TRANSACTION FUNCTION (service role only)
create or replace function public.apply_credit_tx(
  p_user_id uuid,
  p_type public.credit_tx_type,
  p_amount_cents integer,
  p_description text,
  p_idempotency_key text,
  p_related_ref text default null,
  p_created_by uuid default null,
  p_source_type public.credit_source_type default 'purchased'
) returns public.credit_transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.credit_transactions;
  v_account public.credit_accounts;
  v_new_balance integer;
  v_new_promo_balance integer;
  v_tx public.credit_transactions;
  v_is_promo boolean;
begin
  -- Check idempotency
  select * into v_existing 
  from public.credit_transactions 
  where idempotency_key = p_idempotency_key;
  
  if v_existing.id is not null then
    return v_existing;
  end if;

  -- Ensure profile exists
  insert into public.profiles (id, email)
  select p_user_id, au.email
  from auth.users au
  where au.id = p_user_id
  on conflict (id) do nothing;

  -- Ensure account exists
  insert into public.credit_accounts (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  -- Lock and get account
  select * into v_account 
  from public.credit_accounts 
  where user_id = p_user_id
  for update;

  -- Determine if this is a promo transaction
  v_is_promo := p_type = 'mint_bonus' or p_source_type = 'promo';
  v_new_balance := v_account.balance_cents;
  v_new_promo_balance := v_account.balance_promo_cents;

  -- Handle different transaction types
  case p_type
    when 'mint', 'transfer_in' then
      v_new_balance := v_account.balance_cents + p_amount_cents;
    
    when 'mint_bonus' then
      v_new_promo_balance := v_account.balance_promo_cents + p_amount_cents;
    
    when 'adjust' then
      if p_amount_cents > 0 then
        v_new_balance := v_account.balance_cents + p_amount_cents;
      else
        -- Negative adjustments deduct from promo first
        if abs(p_amount_cents) <= v_account.balance_promo_cents then
          v_new_promo_balance := v_account.balance_promo_cents + p_amount_cents;
        else
          declare
            remaining integer;
          end;
          v_new_promo_balance := 0;
          v_new_balance := v_account.balance_cents - remaining;
        end if;
      end if;
    
    when 'charge' then
      -- Charges deduct from promo credits first
      if abs(p_amount_cents) <= v_account.balance_promo_cents then
        v_new_promo_balance := v_account.balance_promo_cents + p_amount_cents;
      else
        declare
          remaining integer;
        begin
          remaining := abs(p_amount_cents) - v_account.balance_promo_cents;
          v_new_promo_balance := 0;
          v_new_balance := v_account.balance_cents - remaining;
        end;
      end if;
    
    when 'refund' then
      -- Refunds go to purchased balance
      v_new_balance := v_account.balance_cents + p_amount_cents;
    
    when 'transfer_out' then
      -- Can only transfer purchased credits
      v_new_balance := v_account.balance_cents + p_amount_cents; -- amount is negative
      
      -- Update transfer tracking
      update public.credit_accounts
      set transfers_this_month = 
        case 
          when date_trunc('month', last_transfer_at) = date_trunc('month', now()) 
          then transfers_this_month + 1
          else 1
        end,
        last_transfer_at = now()
      where user_id = p_user_id;
    
    else
      raise exception 'Invalid transaction type: %', p_type;
  end case;

  -- Validate balances
  if v_new_balance < 0 or v_new_promo_balance < 0 then
    raise exception 'INSUFFICIENT_FUNDS: Operation would result in negative balance';
  end if;

  -- Update balance
  update public.credit_accounts
  set balance_cents = v_new_balance,
      balance_promo_cents = v_new_promo_balance,
      updated_at = now()
  where user_id = p_user_id;

  -- Create transaction record
  insert into public.credit_transactions (
    user_id, type, amount_cents, source_type, description, 
    idempotency_key, related_ref, created_by
  )
  values (
    p_user_id, p_type, p_amount_cents, p_source_type, p_description,
    p_idempotency_key, p_related_ref, p_created_by
  )
  returning * into v_tx;

  -- Audit log
  insert into public.audit_credits (event, user_id, payload)
  values (
    'credit_transaction',
    p_user_id,
    jsonb_build_object(
      'tx_id', v_tx.id,
      'type', p_type,
      'amount_cents', p_amount_cents,
      'source_type', p_source_type,
      'new_balance', v_new_balance,
      'new_promo_balance', v_new_promo_balance,
      'description', p_description,
      'related_ref', p_related_ref,
      'created_by', p_created_by
    )
  );

  return v_tx;
exception
  when others then
    -- Log error
    insert into public.audit_credits (event, user_id, payload)
    values (
      'transaction_error',
      p_user_id,
      jsonb_build_object(
        'error', SQLERRM,
        'type', p_type,
        'amount_cents', p_amount_cents
      )
    );
    raise;
end;
$$;

-- Restrict function access
revoke all on function public.apply_credit_tx(uuid, public.credit_tx_type, integer, text, text, text, uuid, public.credit_source_type) from public;
grant execute on function public.apply_credit_tx(uuid, public.credit_tx_type, integer, text, text, text, uuid, public.credit_source_type) to service_role;

-- HELPER VIEWS
create or replace view public.credit_balances as
select 
  ca.user_id,
  p.email,
  ca.balance_cents,
  ca.updated_at,
  ca.created_at
from public.credit_accounts ca
join public.profiles p on p.id = ca.user_id;

-- Grant access to view
grant select on public.credit_balances to authenticated;

-- INDEXES for performance
create index if not exists idx_credit_tx_user on public.credit_transactions(user_id);
create index if not exists idx_credit_tx_idem on public.credit_transactions(idempotency_key);
create index if not exists idx_credit_tx_created on public.credit_transactions(created_at desc);
create index if not exists idx_audit_credits_created on public.audit_credits(created_at desc);

-- SEED DATA (development only)
-- Uncomment for testing
-- insert into public.profiles (id, email) 
-- values 
--   ('00000000-0000-0000-0000-000000000001'::uuid, 'admin@bewelllifestylecenters.com'),
--   ('00000000-0000-0000-0000-000000000002'::uuid, 'test@example.com')
-- on conflict do nothing;
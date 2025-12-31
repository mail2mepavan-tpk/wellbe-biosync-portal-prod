-- Create staging test wallets for security hardening testing
-- Run this ONLY in STAGING Supabase

-- First, ensure we have test patients (if not already existing)
INSERT INTO master_patients (id, first_name, last_name, email, phone) VALUES 
  ('11111111-1111-1111-1111-111111111111', 'Test', 'Normal A', 'test.normal.a@example.com', '555-0001'),
  ('22222222-2222-2222-2222-222222222222', 'Test', 'Normal B', 'test.normal.b@example.com', '555-0002'),
  ('33333333-3333-3333-3333-333333333333', 'Test', 'Near Lock', 'test.nearlock@example.com', '555-0003'),
  ('44444444-4444-4444-4444-444444444444', 'Test', 'Locked', 'test.locked@example.com', '555-0004'),
  ('55555555-5555-5555-5555-555555555555', 'Test', 'Zero Balance', 'test.zero@example.com', '555-0005'),
  ('66666666-6666-6666-6666-666666666666', 'Test', 'Inactive', 'test.inactive@example.com', '555-0006'),
  ('77777777-7777-7777-7777-777777777777', 'Test', 'No PIN', 'test.nopin@example.com', '555-0007')
ON CONFLICT (id) DO NOTHING;

-- Create wallet accounts with different states
-- Normal Wallet A (PIN: 1234)
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until) VALUES
  ('a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 
   '6034100000000001', 'active', 
   '$2a$10$X4kv7j5ZcG39WgogSl16yupuXn1wT5pHrX0ZZGCJ2.8.6o.3aXDu2', -- bcrypt hash of '1234'
   0, NULL)
ON CONFLICT (id) DO NOTHING;

-- Normal Wallet B (PIN: 4321) 
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until) VALUES
  ('a2222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222',
   '6034100000000002', 'active',
   '$2a$10$K1.q7xM5VNj7F8Lf.5ORF.4AiGLQ3G7rPrJHgPVKvszf.YN0gT1qu', -- bcrypt hash of '4321'
   0, NULL)
ON CONFLICT (id) DO NOTHING;

-- Near-Lockout Wallet (PIN: 5555, 4 failed attempts)
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until) VALUES
  ('a3333333-3333-3333-3333-333333333333', '33333333-3333-3333-3333-333333333333',
   '6034100000000003', 'active',
   '$2a$10$YKvW8j.FEXdH2GNfmFK0aOk0pRmJXhD3bCX9rqLH1qQrNxZEwtq0a', -- bcrypt hash of '5555'
   4, NULL)
ON CONFLICT (id) DO NOTHING;

-- Locked Wallet (PIN: 6666, locked for 1 hour)
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until) VALUES
  ('a4444444-4444-4444-4444-444444444444', '44444444-4444-4444-4444-444444444444',
   '6034100000000004', 'active',
   '$2a$10$7kz/vgV4BwDajNB8MB3s5Od6IFXHw5y6cSq9FYhXNBW6pqQm1QIHC', -- bcrypt hash of '6666'
   5, NOW() + INTERVAL '1 hour')
ON CONFLICT (id) DO NOTHING;

-- Zero Balance Wallet (PIN: 7777)
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until) VALUES
  ('a5555555-5555-5555-5555-555555555555', '55555555-5555-5555-5555-555555555555',
   '6034100000000005', 'active',
   '$2a$10$XUTP/lKDR2kb0x3V2j1xBeHKqVz6J2aDPMPvQ9MhMxOLa9fKKKvtW', -- bcrypt hash of '7777'
   0, NULL)
ON CONFLICT (id) DO NOTHING;

-- Inactive Wallet (PIN: 8888)
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until) VALUES
  ('a6666666-6666-6666-6666-666666666666', '66666666-6666-6666-6666-666666666666',
   '6034100000000006', 'inactive',
   '$2a$10$YlKgd8p9fR2HdH0.cRqKxeQmRpJ9K3XcQw4G8E6rH7y.7nkRwpFxO', -- bcrypt hash of '8888'
   0, NULL)
ON CONFLICT (id) DO NOTHING;

-- No PIN Wallet
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until) VALUES
  ('a7777777-7777-7777-7777-777777777777', '77777777-7777-7777-7777-777777777777',
   '6034100000000007', 'active',
   NULL, -- No PIN set
   0, NULL)
ON CONFLICT (id) DO NOTHING;

-- Create corresponding wallet_balances
INSERT INTO wallet_balances (wallet_id, promo_cents, purchased_cents, gift_card_shadow_cents) VALUES
  ('a1111111-1111-1111-1111-111111111111', 2000, 5000, 1000), -- $80 total
  ('a2222222-2222-2222-2222-222222222222', 1000, 3000, 500),  -- $45 total
  ('a3333333-3333-3333-3333-333333333333', 500, 1500, 0),     -- $20 total
  ('a4444444-4444-4444-4444-444444444444', 1000, 2000, 1000), -- $40 total
  ('a5555555-5555-5555-5555-555555555555', 0, 0, 0),          -- $0 total
  ('a6666666-6666-6666-6666-666666666666', 1000, 1000, 1000), -- $30 total
  ('a7777777-7777-7777-7777-777777777777', 500, 500, 500)     -- $15 total
ON CONFLICT (wallet_id) DO NOTHING;

-- Summary of test wallets:
-- 6034100000000001 - Normal A - PIN: 1234 - Active, $80 balance
-- 6034100000000002 - Normal B - PIN: 4321 - Active, $45 balance  
-- 6034100000000003 - Near Lock - PIN: 5555 - Active, 4 retries, $20 balance
-- 6034100000000004 - Locked - PIN: 6666 - Locked 1hr, $40 balance
-- 6034100000000005 - Zero - PIN: 7777 - Active, $0 balance
-- 6034100000000006 - Inactive - PIN: 8888 - Inactive status, $30 balance
-- 6034100000000007 - No PIN - No PIN - Active, $15 balance
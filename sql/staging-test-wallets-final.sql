-- ===================================================================
-- STAGING TEST WALLETS - FINAL VERSION
-- Safe prefix: 7034 (never collides with production)
-- Purpose: Test wallet security hardening features
-- Date: November 24, 2025
-- ===================================================================
-- THIS IS FOR STAGING ONLY - DO NOT RUN IN PRODUCTION
-- ===================================================================

BEGIN;

-- First, ensure we have test patients (if not already existing)
INSERT INTO master_patients (id, first_name, last_name, email, phone, created_at) VALUES 
  ('11111111-1111-1111-1111-111111111111', 'Test', 'Normal A', 'test.normal.a@example.com', '555-0001', NOW()),
  ('22222222-2222-2222-2222-222222222222', 'Test', 'Normal B', 'test.normal.b@example.com', '555-0002', NOW()),
  ('33333333-3333-3333-3333-333333333333', 'Test', 'Near Lock', 'test.nearlock@example.com', '555-0003', NOW()),
  ('44444444-4444-4444-4444-444444444444', 'Test', 'Locked', 'test.locked@example.com', '555-0004', NOW()),
  ('55555555-5555-5555-5555-555555555555', 'Test', 'No PIN', 'test.nopin@example.com', '555-0005', NOW()),
  ('66666666-6666-6666-6666-666666666666', 'Test', 'Blocked', 'test.blocked@example.com', '555-0006', NOW()),
  ('77777777-7777-7777-7777-777777777777', 'Test', 'Replaced', 'test.replaced@example.com', '555-0007', NOW())
ON CONFLICT (id) DO NOTHING;

-- Create wallet accounts with different states using 7034 prefix
-- Wallet 1: Normal active wallet (PIN: 1234)
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until, created_at) VALUES
  ('a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 
   '7034100000000001', 'active', 
   '$2a$10$X4kv7j5ZcG39WgogSl16yupuXn1wT5pHrX0ZZGCJ2.8.6o.3aXDu2', -- bcrypt hash of '1234'
   0, NULL, NOW())
ON CONFLICT (id) DO NOTHING;

-- Wallet 2: Normal active wallet (PIN: 4321) for wrong PIN test
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until, created_at) VALUES
  ('a2222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222',
   '7034100000000002', 'active',
   '$2a$10$K1.q7xM5VNj7F8Lf.5ORF.4AiGLQ3G7rPrJHgPVKvszf.YN0gT1qu', -- bcrypt hash of '4321'
   0, NULL, NOW())
ON CONFLICT (id) DO NOTHING;

-- Wallet 3: Near-lockout wallet (PIN: 5555, already has 4 failed attempts)
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until, created_at) VALUES
  ('a3333333-3333-3333-3333-333333333333', '33333333-3333-3333-3333-333333333333',
   '7034100000000003', 'active',
   '$2a$10$YKvW8j.FEXdH2GNfmFK0aOk0pRmJXhD3bCX9rqLH1qQrNxZEwtq0a', -- bcrypt hash of '5555'
   4, NULL, NOW())
ON CONFLICT (id) DO NOTHING;

-- Wallet 4: Locked wallet (PIN: 6666, locked for 1 hour from now)
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until, created_at) VALUES
  ('a4444444-4444-4444-4444-444444444444', '44444444-4444-4444-4444-444444444444',
   '7034100000000004', 'active',
   '$2a$10$7kz/vgV4BwDajNB8MB3s5Od6IFXHw5y6cSq9FYhXNBW6pqQm1QIHC', -- bcrypt hash of '6666'
   5, NOW() + INTERVAL '1 hour', NOW())
ON CONFLICT (id) DO NOTHING;

-- Wallet 5: No PIN set (active wallet without PIN)
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until, created_at) VALUES
  ('a5555555-5555-5555-5555-555555555555', '55555555-5555-5555-5555-555555555555',
   '7034100000000005', 'active',
   NULL, -- No PIN set
   0, NULL, NOW())
ON CONFLICT (id) DO NOTHING;

-- Wallet 6: Blocked wallet (no PIN)
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until, created_at) VALUES
  ('a6666666-6666-6666-6666-666666666666', '66666666-6666-6666-6666-666666666666',
   '7034100000000006', 'blocked',
   NULL, -- No PIN for blocked wallet
   0, NULL, NOW())
ON CONFLICT (id) DO NOTHING;

-- Wallet 7: Replaced wallet (no PIN)
INSERT INTO wallet_accounts (id, patient_id, wallet_number, wallet_status, wallet_pin_hash, pin_retry_count, locked_until, created_at) VALUES
  ('a7777777-7777-7777-7777-777777777777', '77777777-7777-7777-7777-777777777777',
   '7034100000000007', 'replaced',
   NULL, -- No PIN for replaced wallet
   0, NULL, NOW())
ON CONFLICT (id) DO NOTHING;

-- Create corresponding wallet_balances for testing
INSERT INTO wallet_balances (wallet_id, promo_cents, purchased_cents, gift_card_shadow_cents) VALUES
  ('a1111111-1111-1111-1111-111111111111', 2000, 5000, 1000), -- $80 total
  ('a2222222-2222-2222-2222-222222222222', 1000, 3000, 500),  -- $45 total
  ('a3333333-3333-3333-3333-333333333333', 500, 1500, 0),     -- $20 total
  ('a4444444-4444-4444-4444-444444444444', 1000, 2000, 1000), -- $40 total
  ('a5555555-5555-5555-5555-555555555555', 0, 0, 0),          -- $0 total
  ('a6666666-6666-6666-6666-666666666666', 1000, 1000, 1000), -- $30 total
  ('a7777777-7777-7777-7777-777777777777', 500, 500, 500)     -- $15 total
ON CONFLICT (wallet_id) DO NOTHING;

COMMIT;

-- ===================================================================
-- TEST WALLET SUMMARY
-- ===================================================================
-- 7034100000000001 - Normal A - PIN: 1234 - Active, $80 balance (success test)
-- 7034100000000002 - Normal B - PIN: 4321 - Active, $45 balance (wrong PIN test)
-- 7034100000000003 - Near Lock - PIN: 5555 - Active, 4 retries, $20 balance (lockout test)
-- 7034100000000004 - Locked - PIN: 6666 - Locked 1hr, $40 balance (locked test)
-- 7034100000000005 - No PIN - No PIN - Active, $0 balance (no PIN test)
-- 7034100000000006 - Blocked - No PIN - Blocked status, $30 balance (blocked test)
-- 7034100000000007 - Replaced - No PIN - Replaced status, $15 balance (replaced test)
-- ===================================================================
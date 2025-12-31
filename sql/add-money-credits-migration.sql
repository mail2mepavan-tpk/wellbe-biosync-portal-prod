-- ===================================================================
-- Be Well Money Credits Migration
-- ===================================================================
-- Purpose: Add money_cents field to wallet system
-- Date: November 2025
-- 
-- This migration:
-- 1. Adds money_cents column to wallet_balances table
-- 2. Updates patient_wallet_summary view to include money credits
-- 3. Maintains 100% backward compatibility
-- ===================================================================

-- ===================================================================
-- STEP 1: Add money_cents to wallet_balances table
-- ===================================================================
-- This is safe and instant - adds column with default 0
ALTER TABLE wallet_balances
ADD COLUMN IF NOT EXISTS money_cents INTEGER NOT NULL DEFAULT 0;

-- Add constraint to ensure non-negative money credits
ALTER TABLE wallet_balances
ADD CONSTRAINT chk_money_cents_non_negative CHECK (money_cents >= 0);

-- ===================================================================
-- STEP 2: Recreate patient_wallet_summary view with money_cents
-- ===================================================================
-- Drop the existing view
DROP VIEW IF EXISTS public.patient_wallet_summary;

-- Recreate with money credits included
CREATE OR REPLACE VIEW public.patient_wallet_summary AS
SELECT
  p.id                                     AS patient_uuid,
  p.patient_id                             AS bewell_id,
  p.first_name,
  p.last_name,
  CONCAT(p.first_name, ' ', p.last_name)  AS patient_name,
  p.email,
  p.phone,
  p.date_of_birth,
  p.address,
  p.city,
  p.state,
  p.zip_code,
  p.emergency_contact_name,
  p.emergency_contact_phone,
  p.created_at                             AS patient_created_at,
  p.updated_at                             AS patient_updated_at,
  
  -- Wallet balances (with safe defaults)
  COALESCE(wb.promo_cents, 0)             AS promo_cents,
  COALESCE(wb.purchased_cents, 0)         AS purchased_cents,
  COALESCE(wb.gift_card_shadow_cents, 0)  AS gift_card_cents,
  COALESCE(wb.money_cents, 0)              AS money_cents,  -- NEW FIELD
  
  -- Computed totals
  -- Reserve total (promotional credits only)
  (
    COALESCE(wb.promo_cents, 0)
    + COALESCE(wb.purchased_cents, 0)
    + COALESCE(wb.gift_card_shadow_cents, 0)
  )                                        AS wallet_total_cents,  -- Keep for backward compatibility
  
  -- New fields for clearer separation
  (
    COALESCE(wb.promo_cents, 0)
    + COALESCE(wb.purchased_cents, 0)
    + COALESCE(wb.gift_card_shadow_cents, 0)
  )                                        AS reserve_total_cents,
  
  -- Total available credits (Reserve + Money)
  (
    COALESCE(wb.promo_cents, 0)
    + COALESCE(wb.purchased_cents, 0)
    + COALESCE(wb.gift_card_shadow_cents, 0)
    + COALESCE(wb.money_cents, 0)
  )                                        AS total_available_cents,
  
  -- Formatted display values for UI
  CONCAT('$', ROUND(COALESCE(wb.promo_cents, 0) / 100.0, 2))              AS promo_display,
  CONCAT('$', ROUND(COALESCE(wb.purchased_cents, 0) / 100.0, 2))          AS purchased_display,
  CONCAT('$', ROUND(COALESCE(wb.gift_card_shadow_cents, 0) / 100.0, 2))   AS gift_card_display,
  CONCAT('$', ROUND(COALESCE(wb.money_cents, 0) / 100.0, 2))              AS money_display,  -- NEW FIELD
  
  -- Legacy field for backward compatibility
  CONCAT('$', ROUND((
    COALESCE(wb.promo_cents, 0)
    + COALESCE(wb.purchased_cents, 0)
    + COALESCE(wb.gift_card_shadow_cents, 0)
  ) / 100.0, 2))                           AS wallet_total_display,
  
  -- New summary displays
  CONCAT('$', ROUND((
    COALESCE(wb.promo_cents, 0)
    + COALESCE(wb.purchased_cents, 0)
    + COALESCE(wb.gift_card_shadow_cents, 0)
  ) / 100.0, 2))                           AS reserve_total_display,
  
  CONCAT('$', ROUND((
    COALESCE(wb.promo_cents, 0)
    + COALESCE(wb.purchased_cents, 0)
    + COALESCE(wb.gift_card_shadow_cents, 0)
    + COALESCE(wb.money_cents, 0)
  ) / 100.0, 2))                           AS total_available_display,
  
  -- Wallet metadata
  wb.wallet_id,
  wa.wallet_number,                        -- Include wallet card number
  wa.wallet_status,                        -- Include card status
  wa.last_used_at,                         -- Include last used timestamp
  wb.created_at                            AS wallet_created_at,
  wb.updated_at                            AS wallet_updated_at,
  
  -- Convenience flags
  CASE 
    WHEN wb.wallet_id IS NOT NULL THEN true 
    ELSE false 
  END                                      AS has_wallet,
  
  CASE 
    WHEN (
      COALESCE(wb.promo_cents, 0)
      + COALESCE(wb.purchased_cents, 0)
      + COALESCE(wb.gift_card_shadow_cents, 0)
    ) > 0 THEN true 
    ELSE false 
  END                                      AS has_wallet_balance,
  
  -- New convenience flags
  CASE 
    WHEN COALESCE(wb.money_cents, 0) > 0 THEN true 
    ELSE false 
  END                                      AS has_money_credits,
  
  CASE 
    WHEN (
      COALESCE(wb.promo_cents, 0)
      + COALESCE(wb.purchased_cents, 0)
      + COALESCE(wb.gift_card_shadow_cents, 0)
      + COALESCE(wb.money_cents, 0)
    ) > 0 THEN true 
    ELSE false 
  END                                      AS has_any_credits

FROM master_patients p
LEFT JOIN wallet_accounts wa ON wa.patient_id = p.id
LEFT JOIN wallet_balances wb ON wb.wallet_id = wa.id;

-- Grant permissions (same as before)
GRANT SELECT ON public.patient_wallet_summary TO authenticated;
GRANT SELECT ON public.patient_wallet_summary TO service_role;

-- Add helpful comment
COMMENT ON VIEW public.patient_wallet_summary IS 'Unified view of patient information with wallet/gift card balances including new money_cents field for cash-backed credits. Updated for Reserve + Money Credits spend chain.';

-- ===================================================================
-- STEP 3: Verification Queries
-- ===================================================================
-- Run these to verify the migration worked correctly

-- Check that money_cents column was added
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'wallet_balances'
AND column_name = 'money_cents';

-- Check a few wallet balances
SELECT 
    wallet_id,
    promo_cents,
    purchased_cents,
    gift_card_shadow_cents,
    money_cents,
    (promo_cents + purchased_cents + gift_card_shadow_cents) as reserve_total,
    (promo_cents + purchased_cents + gift_card_shadow_cents + money_cents) as total_with_money
FROM wallet_balances
LIMIT 10;

-- Check the view is working
SELECT 
    patient_name,
    reserve_total_display,
    money_display,
    total_available_display,
    has_money_credits
FROM patient_wallet_summary
WHERE patient_uuid IN (
    SELECT patient_id FROM wallet_accounts LIMIT 5
);

-- ===================================================================
-- ROLLBACK COMMANDS (if needed)
-- ===================================================================
-- If you need to rollback this migration, run these commands:

-- Remove money_cents from view
/*
DROP VIEW IF EXISTS public.patient_wallet_summary;
-- Then recreate original view from patient-wallet-summary-view.sql

-- Remove money_cents from table
ALTER TABLE wallet_balances DROP COLUMN IF EXISTS money_cents;
*/

-- ===================================================================
-- MIGRATION COMPLETE
-- ===================================================================
-- Next steps:
-- 1. Update spend order logic in APIs to include money_cents
-- 2. Update UI displays to show money credits
-- 3. Add admin tools to adjust money credits
-- ===================================================================
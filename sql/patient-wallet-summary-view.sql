-- Create patient_wallet_summary view for staff UI
-- This view joins master_patients to wallet_balances to provide a unified view
-- of patient info + wallet/gift card balances without modifying master_patients table

-- Drop view if it exists (for updates)
DROP VIEW IF EXISTS public.patient_wallet_summary;

-- Create the patient wallet summary view
CREATE OR REPLACE VIEW public.patient_wallet_summary AS
SELECT
  p.id                                     AS patient_uuid,
  p.patient_id                             AS bewell_id,
  p.first_name,
  p.last_name,
  CONCAT(p.first_name, ' ', p.last_name)   AS patient_name,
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
  COALESCE(wb.promo_cents, 0)              AS promo_cents,
  COALESCE(wb.purchased_cents, 0)          AS purchased_cents,
  COALESCE(wb.gift_card_shadow_cents, 0)   AS gift_card_cents,
  
  -- Computed totals
  (
    COALESCE(wb.promo_cents, 0)
    + COALESCE(wb.purchased_cents, 0)
    + COALESCE(wb.gift_card_shadow_cents, 0)
  )                                        AS wallet_total_cents,
  
  -- Formatted display values for UI
  CONCAT('$', ROUND(COALESCE(wb.promo_cents, 0) / 100.0, 2))              AS promo_display,
  CONCAT('$', ROUND(COALESCE(wb.purchased_cents, 0) / 100.0, 2))          AS purchased_display,
  CONCAT('$', ROUND(COALESCE(wb.gift_card_shadow_cents, 0) / 100.0, 2))   AS gift_card_display,
  CONCAT('$', ROUND((
    COALESCE(wb.promo_cents, 0)
    + COALESCE(wb.purchased_cents, 0)
    + COALESCE(wb.gift_card_shadow_cents, 0)
  ) / 100.0, 2))                           AS wallet_total_display,
  
  -- Wallet metadata
  wb.wallet_id,
  wa.wallet_number,
  wa.wallet_status,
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
  END                                      AS has_wallet_balance

FROM master_patients p
LEFT JOIN wallet_accounts wa ON wa.patient_id = p.id
LEFT JOIN wallet_balances wb ON wb.wallet_id = wa.wallet_id;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_patient_wallet_summary_bewell_id 
ON master_patients(patient_id);

CREATE INDEX IF NOT EXISTS idx_patient_wallet_summary_name 
ON master_patients(first_name, last_name);

-- Add helpful comment
COMMENT ON VIEW public.patient_wallet_summary IS 'Unified view of patient information with wallet/gift card balances for staff UI. Does not modify master_patients table structure.';

-- Grant permissions (adjust as needed for your setup)
GRANT SELECT ON public.patient_wallet_summary TO authenticated;
GRANT SELECT ON public.patient_wallet_summary TO service_role;
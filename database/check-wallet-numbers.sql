-- Check wallet numbers were generated successfully
SELECT 
    p.id,
    p.first_name,
    p.last_name,
    w.wallet_number,
    w.wallet_status,
    wb.promo_cents / 100.0 as promo_dollars,
    wb.purchased_cents / 100.0 as purchased_dollars,
    wb.gift_card_shadow_cents / 100.0 as gift_dollars,
    (wb.promo_cents + wb.purchased_cents + wb.gift_card_shadow_cents) / 100.0 as total_dollars
FROM wallet_accounts w
JOIN master_patients p ON w.patient_id = p.id
LEFT JOIN wallet_balances wb ON w.id = wb.wallet_id
WHERE w.wallet_number IS NOT NULL
ORDER BY w.created_at DESC
LIMIT 10;

-- Count summary
SELECT 
    COUNT(*) as total_wallets,
    COUNT(wallet_number) as wallets_with_numbers,
    COUNT(CASE WHEN wallet_number IS NULL THEN 1 END) as wallets_without_numbers
FROM wallet_accounts;
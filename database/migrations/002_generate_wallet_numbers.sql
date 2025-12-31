-- Generate wallet numbers for existing accounts
-- This script assigns 16-digit card numbers to all existing wallets

-- Create a function to generate unique wallet numbers
CREATE OR REPLACE FUNCTION generate_unique_wallet_number() 
RETURNS TEXT AS $$
DECLARE
    new_number TEXT;
    attempts INT := 0;
BEGIN
    LOOP
        -- Generate random 16-digit number starting with 6034 8
        new_number := '60348' || LPAD(FLOOR(RANDOM() * 100)::TEXT, 3, '0') || LPAD(FLOOR(RANDOM() * 100000000)::TEXT, 8, '0');
        
        -- Check if this number already exists
        IF NOT EXISTS (SELECT 1 FROM wallet_accounts WHERE wallet_number = new_number) THEN
            RETURN new_number;
        END IF;
        
        attempts := attempts + 1;
        
        -- Safety check to prevent infinite loop
        IF attempts > 100 THEN
            RAISE EXCEPTION 'Unable to generate unique wallet number after 100 attempts';
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Update all existing wallet accounts with new wallet numbers
DO $$
DECLARE
    wallet_record RECORD;
    new_wallet_number TEXT;
    updated_count INT := 0;
BEGIN
    -- Loop through all wallets without wallet numbers
    FOR wallet_record IN 
        SELECT id, patient_id 
        FROM wallet_accounts 
        WHERE wallet_number IS NULL 
        ORDER BY created_at
    LOOP
        -- Generate unique wallet number
        new_wallet_number := generate_unique_wallet_number();
        
        -- Update the wallet with the new number
        UPDATE wallet_accounts 
        SET wallet_number = new_wallet_number,
            updated_at = NOW()
        WHERE id = wallet_record.id;
        
        -- Log the card creation event
        INSERT INTO wallet_card_events (
            wallet_id,
            event_type,
            event_data,
            performed_by,
            created_at
        ) VALUES (
            wallet_record.id,
            'created',
            jsonb_build_object(
                'wallet_number_masked', SUBSTR(new_wallet_number, 1, 4) || ' **** **** ' || SUBSTR(new_wallet_number, 13, 4),
                'migration', true,
                'source', '002_generate_wallet_numbers.sql'
            ),
            NULL, -- System generated
            NOW()
        );
        
        updated_count := updated_count + 1;
        
        -- Log progress every 100 records
        IF updated_count % 100 = 0 THEN
            RAISE NOTICE 'Generated % wallet numbers...', updated_count;
        END IF;
    END LOOP;
    
    RAISE NOTICE 'Successfully generated % wallet numbers', updated_count;
END $$;

-- Show summary of wallet numbers generated
SELECT 
    COUNT(*) as total_wallets,
    COUNT(wallet_number) as wallets_with_numbers,
    COUNT(CASE WHEN wallet_number IS NULL THEN 1 END) as wallets_without_numbers
FROM wallet_accounts;

-- Show sample of generated numbers (masked for security)
SELECT 
    w.id,
    p.first_name,
    p.last_name,
    SUBSTR(w.wallet_number, 1, 4) || ' **** **** ' || SUBSTR(w.wallet_number, 13, 4) as masked_wallet_number,
    w.wallet_status,
    w.created_at
FROM wallet_accounts w
JOIN master_patients p ON w.patient_id = p.id
WHERE w.wallet_number IS NOT NULL
ORDER BY w.created_at DESC
LIMIT 10;
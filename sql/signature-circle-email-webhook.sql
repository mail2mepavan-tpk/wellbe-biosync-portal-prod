-- ==========================================
-- SIGNATURE CIRCLE EMAIL WEBHOOK
-- Calls Netlify function to send emails
-- ==========================================

-- Enable HTTP extension for webhook calls
CREATE EXTENSION IF NOT EXISTS http;

-- Function to send Signature Circle welcome email via webhook
CREATE OR REPLACE FUNCTION send_signature_circle_welcome_webhook()
RETURNS TRIGGER AS $$
DECLARE
    v_webhook_url TEXT;
    v_response http_response;
    v_balance DECIMAL;
BEGIN
    -- Only send when becoming active
    IF NEW.signature_circle_status = 'active' AND 
       (OLD.signature_circle_status IS NULL OR OLD.signature_circle_status != 'active') THEN
        
        -- Get current balance
        SELECT COALESCE(gc.balance, 0) INTO v_balance
        FROM gift_cards gc
        WHERE gc.card_number = NEW.signature_circle_id
        LIMIT 1;
        
        -- Call Netlify function
        v_webhook_url := 'https://bewelllifestylecenters.com/.netlify/functions/signature-circle-welcome-email';
        
        SELECT http_post(
            v_webhook_url,
            jsonb_build_object(
                'email', NEW.email,
                'name', COALESCE(NEW.first_name || ' ' || NEW.last_name, 'Member'),
                'signatureCircleId', NEW.signature_circle_id,
                'balance', v_balance
            )::text,
            'application/json'
        ) INTO v_response;
        
        -- Log the response
        RAISE NOTICE 'Signature Circle email webhook response: %', v_response.status;
        
        -- Also log in activity if needed
        INSERT INTO activity_logs (
            action,
            user_email,
            details,
            created_at
        ) VALUES (
            'signature_circle_email_sent',
            NEW.email,
            jsonb_build_object(
                'webhook_status', v_response.status,
                'signature_circle_id', NEW.signature_circle_id
            ),
            NOW()
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop old trigger if exists
DROP TRIGGER IF EXISTS send_sc_welcome_email ON master_patients;

-- Create new trigger
CREATE TRIGGER send_sc_welcome_email
    AFTER UPDATE ON master_patients
    FOR EACH ROW
    EXECUTE FUNCTION send_signature_circle_welcome_webhook();

-- Grant permissions
GRANT EXECUTE ON FUNCTION send_signature_circle_welcome_webhook TO authenticated;

/*
To apply this:
1. Run this SQL in Supabase
2. Ensure the Netlify function is deployed
3. Emails will automatically send when someone joins Signature Circle
*/
-- ==========================================
-- SIMPLE SIGNATURE CIRCLE EMAIL TRIGGER
-- Works with Supabase Auth Email or Webhooks
-- ==========================================

-- Enable HTTP extension for webhook calls
CREATE EXTENSION IF NOT EXISTS http;

-- Simple function to trigger email on Signature Circle join
CREATE OR REPLACE FUNCTION trigger_signature_circle_email()
RETURNS TRIGGER AS $$
DECLARE
    v_webhook_url TEXT;
    v_response http_response;
BEGIN
    -- Only send when becoming active
    IF NEW.signature_circle_status = 'active' AND 
       (OLD.signature_circle_status IS NULL OR OLD.signature_circle_status != 'active') THEN
        
        -- Option 1: Call Netlify function (recommended)
        v_webhook_url := 'https://bewelllifestylecenters.com/.netlify/functions/send-signature-circle-email';
        
        SELECT http_post(
            v_webhook_url,
            jsonb_build_object(
                'email', NEW.email,
                'name', COALESCE(NEW.first_name || ' ' || NEW.last_name, 'Member'),
                'signatureCircleId', NEW.signature_circle_id,
                'balance', (
                    SELECT COALESCE(gc.balance, 0)
                    FROM gift_cards gc
                    WHERE gc.card_number = NEW.signature_circle_id
                    LIMIT 1
                )
            )::text,
            'application/json'
        ) INTO v_response;
        
        -- Log the response
        RAISE NOTICE 'Email webhook response: %', v_response.status;
        
        -- Option 2: Insert into Supabase auth.email_queue (if available)
        -- INSERT INTO auth.email (
        --     user_id,
        --     email,
        --     subject,
        --     template_id,
        --     vars
        -- ) VALUES (
        --     NEW.id,
        --     NEW.email,
        --     'Welcome to Signature Circle',
        --     'signature-circle-welcome',
        --     jsonb_build_object(
        --         'name', NEW.first_name,
        --         'signature_circle_id', NEW.signature_circle_id
        --     )
        -- );
        
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
DROP TRIGGER IF EXISTS send_sc_email_trigger ON master_patients;
CREATE TRIGGER send_sc_email_trigger
    AFTER UPDATE ON master_patients
    FOR EACH ROW
    EXECUTE FUNCTION trigger_signature_circle_email();

-- Test function to manually send email
CREATE OR REPLACE FUNCTION send_signature_circle_email_manual(p_patient_id UUID)
RETURNS TEXT AS $$
DECLARE
    v_patient RECORD;
    v_response http_response;
BEGIN
    -- Get patient info
    SELECT * INTO v_patient
    FROM master_patients
    WHERE id = p_patient_id
    AND signature_circle_status = 'active';
    
    IF NOT FOUND THEN
        RETURN 'Patient not found or not active in Signature Circle';
    END IF;
    
    -- Call webhook
    SELECT http_post(
        'https://bewelllifestylecenters.com/.netlify/functions/send-signature-circle-email',
        jsonb_build_object(
            'email', v_patient.email,
            'name', COALESCE(v_patient.first_name || ' ' || v_patient.last_name, 'Member'),
            'signatureCircleId', v_patient.signature_circle_id,
            'balance', (
                SELECT COALESCE(gc.balance, 0)
                FROM gift_cards gc
                WHERE gc.card_number = v_patient.signature_circle_id
                LIMIT 1
            )
        )::text,
        'application/json'
    ) INTO v_response;
    
    RETURN 'Email sent. Status: ' || v_response.status;
END;
$$ LANGUAGE plpgsql;

-- Grant permissions
GRANT EXECUTE ON FUNCTION send_signature_circle_email_manual TO authenticated;

/*
To test:
1. First make sure the Netlify function is deployed
2. Then test with:
   SELECT send_signature_circle_email_manual('your-patient-uuid'::UUID);
*/
-- ==========================================
-- SIGNATURE CIRCLE EMAIL - USE EXISTING SYSTEM
-- Integrates with your current email setup
-- ==========================================

-- Simple function to send email using your existing system
CREATE OR REPLACE FUNCTION send_signature_circle_welcome_existing()
RETURNS TRIGGER AS $$
DECLARE
    v_subject TEXT;
    v_body TEXT;
    v_qr_url TEXT;
BEGIN
    -- Only send when becoming active
    IF NEW.signature_circle_status = 'active' AND 
       (OLD.signature_circle_status IS NULL OR OLD.signature_circle_status != 'active') THEN
        
        -- Generate QR code URL
        v_qr_url := 'https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=' || 
                    urlencode('https://bewelllifestylecenters.com/join-signature-circle?ref=' || NEW.signature_circle_id);
        
        v_subject := 'Welcome to Be Well Signature Circle - Your QR Code is Ready!';
        
        v_body := 'Dear ' || COALESCE(NEW.first_name, 'Valued Member') || ',' || E'\n\n' ||
                  'Welcome to the Be Well Signature Circle!' || E'\n\n' ||
                  'Your Signature Circle ID: ' || NEW.signature_circle_id || E'\n\n' ||
                  'SAVE YOUR QR CODE:' || E'\n' ||
                  v_qr_url || E'\n\n' ||
                  'HOW TO USE YOUR CARD:' || E'\n' ||
                  '• Show QR code at checkout for 10% discount' || E'\n' ||
                  '• Share your link to earn $10 per referral' || E'\n' ||
                  '• Auto-reload keeps your balance above $25' || E'\n\n' ||
                  'YOUR REFERRAL LINK:' || E'\n' ||
                  'https://bewelllifestylecenters.com/join-signature-circle?ref=' || NEW.signature_circle_id || E'\n\n' ||
                  'Share this link - You get $10, they get $10!' || E'\n\n' ||
                  'Access your dashboard:' || E'\n' ||
                  'https://bewelllifestylecenters.com/signature-circle-dashboard.html' || E'\n\n' ||
                  'Questions? Call (248) 792-6570' || E'\n\n' ||
                  'Welcome to the Be Well family!' || E'\n' ||
                  'The Be Well Team';
        
        -- If you have an existing email function, use it here
        -- Example: PERFORM send_email(NEW.email, v_subject, v_body, 'info@bewelllifestylecenters.com');
        
        -- Or insert into your existing email queue table
        -- INSERT INTO email_queue (to_email, subject, body, from_email) 
        -- VALUES (NEW.email, v_subject, v_body, 'info@bewelllifestylecenters.com');
        
        -- For now, just log it
        RAISE NOTICE 'Signature Circle email queued for %', NEW.email;
        
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS send_sc_welcome_email ON master_patients;
CREATE TRIGGER send_sc_welcome_email
    AFTER UPDATE ON master_patients
    FOR EACH ROW
    EXECUTE FUNCTION send_signature_circle_welcome_existing();

/*
TO CONNECT TO YOUR EXISTING EMAIL SYSTEM:

Look for one of these in your database:
1. A function like: send_email() or queue_email()
2. A table like: email_queue, pending_emails, or mail_queue
3. A webhook that sends emails

Then update the function above to use your system.

Example if you have send_email function:
PERFORM send_email(NEW.email, v_subject, v_body, 'info@bewelllifestylecenters.com');

Example if you have email_queue table:
INSERT INTO email_queue (recipient, subject, body, sender) 
VALUES (NEW.email, v_subject, v_body, 'info@bewelllifestylecenters.com');
*/
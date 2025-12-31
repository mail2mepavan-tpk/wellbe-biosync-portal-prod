-- ==========================================
-- SIGNATURE CIRCLE EMAIL QUEUE SYSTEM
-- Simple email queue that can be processed by any method
-- ==========================================

-- Create email queue table
CREATE TABLE IF NOT EXISTS signature_circle_emails (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id),
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    signature_circle_id TEXT NOT NULL,
    balance DECIMAL(10,2),
    qr_code_url TEXT,
    referral_url TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
    created_at TIMESTAMP DEFAULT NOW(),
    sent_at TIMESTAMP,
    error_message TEXT
);

-- Create index for pending emails
CREATE INDEX IF NOT EXISTS idx_sc_emails_pending ON signature_circle_emails(status) WHERE status = 'pending';

-- Function to queue email when someone joins
CREATE OR REPLACE FUNCTION queue_signature_circle_email()
RETURNS TRIGGER AS $$
BEGIN
    -- Only queue when becoming active
    IF NEW.signature_circle_status = 'active' AND 
       (OLD.signature_circle_status IS NULL OR OLD.signature_circle_status != 'active') THEN
        
        INSERT INTO signature_circle_emails (
            patient_id,
            email,
            name,
            signature_circle_id,
            balance,
            qr_code_url,
            referral_url
        ) VALUES (
            NEW.id,
            NEW.email,
            COALESCE(NEW.first_name || ' ' || NEW.last_name, 'Valued Member'),
            NEW.signature_circle_id,
            (SELECT balance FROM gift_cards WHERE card_number = NEW.signature_circle_id LIMIT 1),
            'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=' || 
                urlencode('https://bewelllifestylecenters.com/join-signature-circle?ref=' || NEW.signature_circle_id),
            'https://bewelllifestylecenters.com/join-signature-circle?ref=' || NEW.signature_circle_id
        );
        
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS queue_sc_email_trigger ON master_patients;
CREATE TRIGGER queue_sc_email_trigger
    AFTER UPDATE ON master_patients
    FOR EACH ROW
    EXECUTE FUNCTION queue_signature_circle_email();

-- View to see pending emails
CREATE OR REPLACE VIEW pending_signature_circle_emails AS
SELECT 
    id,
    email,
    name,
    signature_circle_id,
    balance,
    qr_code_url,
    referral_url,
    created_at
FROM signature_circle_emails
WHERE status = 'pending'
ORDER BY created_at ASC;

-- Function to mark email as sent
CREATE OR REPLACE FUNCTION mark_signature_circle_email_sent(p_email_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE signature_circle_emails
    SET status = 'sent',
        sent_at = NOW()
    WHERE id = p_email_id
    AND status = 'pending';
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Grant permissions
GRANT SELECT ON pending_signature_circle_emails TO authenticated;
GRANT EXECUTE ON FUNCTION mark_signature_circle_email_sent TO authenticated;

/*
To use this system:

1. Emails are automatically queued when someone joins
2. Check pending emails: SELECT * FROM pending_signature_circle_emails;
3. Process emails with any method:
   - Copy/paste info to send manually
   - Use Zapier/Make to automate
   - Export to CSV
   - Use your existing email system
4. Mark as sent: SELECT mark_signature_circle_email_sent('email-id-here'::UUID);
*/
-- ==========================================
-- SIGNATURE CIRCLE EMAIL NOTIFICATION SYSTEM
-- Sends welcome email with QR code when someone joins
-- ==========================================

-- First, create an email queue table if it doesn't exist
CREATE TABLE IF NOT EXISTS email_queue (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    to_email TEXT NOT NULL,
    from_email TEXT DEFAULT 'info@bewelllifestylecenters.com',
    subject TEXT NOT NULL,
    html_body TEXT NOT NULL,
    text_body TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
    created_at TIMESTAMP DEFAULT NOW(),
    sent_at TIMESTAMP,
    error_message TEXT,
    metadata JSONB
);

-- Create index for processing
CREATE INDEX IF NOT EXISTS idx_email_queue_status ON email_queue(status, created_at);

-- Function to generate QR code SVG
CREATE OR REPLACE FUNCTION generate_qr_code_svg(p_data TEXT)
RETURNS TEXT AS $$
DECLARE
    v_svg TEXT;
BEGIN
    -- This generates a simple placeholder SVG
    -- In production, you'd integrate with a QR code service or library
    v_svg := format('
<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
    <rect width="200" height="200" fill="white"/>
    <text x="100" y="100" text-anchor="middle" font-family="Arial" font-size="14" fill="#3e5b3d">
        QR Code for: %s
    </text>
    <text x="100" y="120" text-anchor="middle" font-family="Arial" font-size="10" fill="#666">
        (QR generation pending)
    </text>
</svg>', p_data);
    
    RETURN v_svg;
END;
$$ LANGUAGE plpgsql;

-- Function to send Signature Circle welcome email
CREATE OR REPLACE FUNCTION send_signature_circle_welcome_email()
RETURNS TRIGGER AS $$
DECLARE
    v_qr_svg TEXT;
    v_html_body TEXT;
    v_text_body TEXT;
BEGIN
    -- Only send email when status changes to 'active'
    IF NEW.signature_circle_status = 'active' AND 
       (OLD.signature_circle_status IS NULL OR OLD.signature_circle_status != 'active') THEN
        
        -- Generate QR code SVG (placeholder for now)
        v_qr_svg := generate_qr_code_svg(NEW.signature_circle_id);
        
        -- Create HTML email body
        v_html_body := format('
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #3e5b3d; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background-color: #f9f9f9; }
        .qr-section { text-align: center; margin: 30px 0; padding: 20px; background: white; border-radius: 10px; }
        .button { display: inline-block; padding: 12px 30px; background-color: #3e5b3d; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
        .benefits { background: white; padding: 20px; margin: 20px 0; border-radius: 10px; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Welcome to the Signature Circle!</h1>
        </div>
        
        <div class="content">
            <p>Dear %s,</p>
            
            <p>Congratulations! You are now a member of the Be Well Signature Circle, our exclusive wellness rewards program.</p>
            
            <div class="qr-section">
                <h2>Your Unique QR Code</h2>
                <p>Your Signature Circle ID: <strong>%s</strong></p>
                
                <!-- QR Code would be embedded here -->
                <div style="margin: 20px auto; width: 200px; height: 200px; border: 1px solid #ddd;">
                    %s
                </div>
                
                <p><small>Save this QR code to your phone for easy access</small></p>
            </div>
            
            <div class="benefits">
                <h3>Your Member Benefits:</h3>
                <ul>
                    <li><strong>10%% Instant Savings</strong> - On every service, every visit</li>
                    <li><strong>$%s Current Balance</strong> - Ready to use immediately</li>
                    <li><strong>Auto-Reload Enabled</strong> - Never run out of credit</li>
                    <li><strong>Earn $10 Per Referral</strong> - Share your code with friends</li>
                </ul>
            </div>
            
            <h3>How to Use Your QR Code:</h3>
            <ol>
                <li>Show your QR code at checkout in any Be Well location</li>
                <li>Your 10%% discount will be applied automatically</li>
                <li>Payment will be deducted from your Signature Circle balance</li>
            </ol>
            
            <h3>Share & Earn:</h3>
            <p>Your referral link: <strong>https://bewelllifestylecenters.com/join-signature-circle?ref=%s</strong></p>
            <p>When friends use your link to join, you both receive $10!</p>
            
            <div style="text-align: center; margin: 30px 0;">
                <a href="https://bewelllifestylecenters.com/signature-circle-dashboard.html" class="button">
                    Access Your Dashboard
                </a>
            </div>
            
            <p>If you have any questions, please don''t hesitate to contact us or visit any Be Well location.</p>
            
            <p>Welcome to the circle!</p>
            
            <p>Best regards,<br>
            The Be Well Team</p>
        </div>
        
        <div class="footer">
            <p>Be Well LifeStyle Centers<br>
            Birmingham • Berkley • UWM<br>
            bewelllifestylecenters.com</p>
        </div>
    </div>
</body>
</html>',
            COALESCE(NEW.first_name, 'Valued Member'),
            NEW.signature_circle_id,
            v_qr_svg,
            COALESCE((SELECT balance FROM gift_cards gc 
                     JOIN patient_gift_cards pgc ON gc.id = pgc.card_id 
                     WHERE pgc.patient_id = NEW.id 
                     AND gc.card_type = 'signature_circle' 
                     LIMIT 1)::TEXT, '0'),
            NEW.signature_circle_id
        );
        
        -- Create text version
        v_text_body := format('
Welcome to the Signature Circle!

Dear %s,

Congratulations! You are now a member of the Be Well Signature Circle.

Your Signature Circle ID: %s

Member Benefits:
- 10%% Instant Savings on every service
- Current Balance: $%s
- Auto-Reload Enabled
- Earn $10 Per Referral

How to Use:
1. Show your QR code at checkout
2. 10%% discount applied automatically
3. Payment deducted from balance

Share Your Referral Link:
https://bewelllifestylecenters.com/join-signature-circle?ref=%s

Access Your Dashboard:
https://bewelllifestylecenters.com/signature-circle-dashboard.html

Welcome to the circle!

The Be Well Team
',
            COALESCE(NEW.first_name, 'Valued Member'),
            NEW.signature_circle_id,
            COALESCE((SELECT balance FROM gift_cards gc 
                     JOIN patient_gift_cards pgc ON gc.id = pgc.card_id 
                     WHERE pgc.patient_id = NEW.id 
                     AND gc.card_type = 'signature_circle' 
                     LIMIT 1)::TEXT, '0'),
            NEW.signature_circle_id
        );
        
        -- Insert into email queue
        INSERT INTO email_queue (
            to_email,
            subject,
            html_body,
            text_body,
            metadata
        ) VALUES (
            NEW.email,
            'Welcome to Be Well Signature Circle - Your QR Code Inside!',
            v_html_body,
            v_text_body,
            jsonb_build_object(
                'type', 'signature_circle_welcome',
                'patient_id', NEW.id,
                'signature_circle_id', NEW.signature_circle_id
            )
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for welcome emails
DROP TRIGGER IF EXISTS signature_circle_welcome_email ON master_patients;
CREATE TRIGGER signature_circle_welcome_email
AFTER INSERT OR UPDATE ON master_patients
FOR EACH ROW
WHEN (NEW.signature_circle_status = 'active')
EXECUTE FUNCTION send_signature_circle_welcome_email();

-- Function to process email queue (to be called by a scheduled job or edge function)
CREATE OR REPLACE FUNCTION process_email_queue()
RETURNS TABLE (
    processed INT,
    failed INT
) AS $$
DECLARE
    v_processed INT := 0;
    v_failed INT := 0;
    v_email RECORD;
BEGIN
    -- Process pending emails
    FOR v_email IN 
        SELECT * FROM email_queue 
        WHERE status = 'pending' 
        ORDER BY created_at 
        LIMIT 10
    LOOP
        BEGIN
            -- Here you would integrate with your email service
            -- For now, we'll just mark as sent
            -- In production, this would call Supabase Edge Function or external email API
            
            UPDATE email_queue 
            SET status = 'sent',
                sent_at = NOW()
            WHERE id = v_email.id;
            
            v_processed := v_processed + 1;
            
        EXCEPTION WHEN OTHERS THEN
            UPDATE email_queue 
            SET status = 'failed',
                error_message = SQLERRM
            WHERE id = v_email.id;
            
            v_failed := v_failed + 1;
        END;
    END LOOP;
    
    RETURN QUERY SELECT v_processed, v_failed;
END;
$$ LANGUAGE plpgsql;

-- Grant permissions
GRANT SELECT, INSERT ON email_queue TO authenticated;
GRANT EXECUTE ON FUNCTION process_email_queue TO authenticated;

-- Sample query to test email generation
/*
-- View pending emails
SELECT 
    to_email,
    subject,
    created_at,
    status,
    metadata->>'signature_circle_id' as sc_id
FROM email_queue 
ORDER BY created_at DESC;

-- Process email queue manually
SELECT * FROM process_email_queue();
*/
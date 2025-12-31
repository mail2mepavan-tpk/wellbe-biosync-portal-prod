-- Email Marketing System Database Schema for Be Well LifeStyle Centers
-- Created: 2025-08-28
-- This creates the complete infrastructure for email campaigns, tracking, and automation

-- 1. Email Campaigns Table
CREATE TABLE IF NOT EXISTS email_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    subject TEXT NOT NULL,
    html_content TEXT NOT NULL,
    text_content TEXT,
    campaign_type TEXT NOT NULL CHECK (campaign_type IN ('monthly_special', 'weekly_special', 'daily_special', 'new_patient', 'returning_patient', 'win_back', 'custom')),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'sent', 'cancelled')),
    scheduled_at TIMESTAMP WITH TIME ZONE,
    sent_at TIMESTAMP WITH TIME ZONE,
    created_by TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Email Recipients Table (tracks who gets what email)
CREATE TABLE IF NOT EXISTS email_recipients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID REFERENCES email_campaigns(id) ON DELETE CASCADE,
    patient_id UUID, -- References master_patients.id
    email TEXT NOT NULL,
    first_name TEXT,
    last_name TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'opened', 'clicked', 'bounced', 'unsubscribed', 'complained')),
    sent_at TIMESTAMP WITH TIME ZONE,
    opened_at TIMESTAMP WITH TIME ZONE,
    clicked_at TIMESTAMP WITH TIME ZONE,
    unsubscribed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Email Lists (for grouping patients)
CREATE TABLE IF NOT EXISTS email_lists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    list_type TEXT NOT NULL CHECK (list_type IN ('all_patients', 'date_range', 'location', 'service', 'custom')),
    criteria JSONB, -- Stores filtering criteria
    patient_count INTEGER DEFAULT 0,
    created_by TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Email List Members
CREATE TABLE IF NOT EXISTS email_list_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    list_id UUID REFERENCES email_lists(id) ON DELETE CASCADE,
    patient_id UUID, -- References master_patients.id
    email TEXT NOT NULL,
    first_name TEXT,
    last_name TEXT,
    first_visit_date DATE,
    last_visit_date DATE,
    added_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(list_id, email)
);

-- 5. Email Templates
CREATE TABLE IF NOT EXISTS email_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    template_type TEXT NOT NULL CHECK (template_type IN ('monthly_special', 'weekly_special', 'daily_special', 'new_patient', 'returning_patient', 'win_back', 'custom')),
    subject TEXT NOT NULL,
    html_content TEXT NOT NULL,
    text_content TEXT,
    thumbnail_url TEXT,
    is_active BOOLEAN DEFAULT true,
    created_by TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Email Tracking Events
CREATE TABLE IF NOT EXISTS email_tracking_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id UUID REFERENCES email_recipients(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (event_type IN ('sent', 'delivered', 'opened', 'clicked', 'bounced', 'unsubscribed', 'complained')),
    event_data JSONB,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Email Unsubscribes (global unsubscribe list)
CREATE TABLE IF NOT EXISTS email_unsubscribes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    patient_id UUID,
    reason TEXT,
    unsubscribed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Email Campaign Analytics (aggregated stats)
CREATE TABLE IF NOT EXISTS email_campaign_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID REFERENCES email_campaigns(id) ON DELETE CASCADE,
    total_recipients INTEGER DEFAULT 0,
    total_sent INTEGER DEFAULT 0,
    total_delivered INTEGER DEFAULT 0,
    total_opened INTEGER DEFAULT 0,
    total_clicked INTEGER DEFAULT 0,
    total_bounced INTEGER DEFAULT 0,
    total_unsubscribed INTEGER DEFAULT 0,
    open_rate DECIMAL(5,2),
    click_rate DECIMAL(5,2),
    bounce_rate DECIMAL(5,2),
    unsubscribe_rate DECIMAL(5,2),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_email_recipients_campaign ON email_recipients(campaign_id);
CREATE INDEX idx_email_recipients_email ON email_recipients(email);
CREATE INDEX idx_email_recipients_status ON email_recipients(status);
CREATE INDEX idx_email_list_members_list ON email_list_members(list_id);
CREATE INDEX idx_email_list_members_email ON email_list_members(email);
CREATE INDEX idx_email_tracking_events_recipient ON email_tracking_events(recipient_id);
CREATE INDEX idx_email_tracking_events_type ON email_tracking_events(event_type);
CREATE INDEX idx_email_unsubscribes_email ON email_unsubscribes(email);

-- Add RLS policies (disabled by default for admin access)
ALTER TABLE email_campaigns DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_recipients DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_lists DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_list_members DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_templates DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_tracking_events DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_unsubscribes DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_campaign_analytics DISABLE ROW LEVEL SECURITY;

-- Create trigger to update campaign analytics
CREATE OR REPLACE FUNCTION update_campaign_analytics()
RETURNS TRIGGER AS $$
BEGIN
    -- Update analytics when recipient status changes
    UPDATE email_campaign_analytics
    SET 
        total_sent = (SELECT COUNT(*) FROM email_recipients WHERE campaign_id = NEW.campaign_id AND status != 'pending'),
        total_opened = (SELECT COUNT(*) FROM email_recipients WHERE campaign_id = NEW.campaign_id AND status IN ('opened', 'clicked')),
        total_clicked = (SELECT COUNT(*) FROM email_recipients WHERE campaign_id = NEW.campaign_id AND status = 'clicked'),
        total_bounced = (SELECT COUNT(*) FROM email_recipients WHERE campaign_id = NEW.campaign_id AND status = 'bounced'),
        total_unsubscribed = (SELECT COUNT(*) FROM email_recipients WHERE campaign_id = NEW.campaign_id AND status = 'unsubscribed'),
        updated_at = NOW()
    WHERE campaign_id = NEW.campaign_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_analytics_on_recipient_change
    AFTER UPDATE OF status ON email_recipients
    FOR EACH ROW
    EXECUTE FUNCTION update_campaign_analytics();

-- Sample email templates
INSERT INTO email_templates (name, description, template_type, subject, html_content, text_content, created_by)
VALUES 
    ('Monthly Special Template', 'Template for monthly promotional offers', 'monthly_special', 
     'This Month''s Special at Be Well - {{special_name}}', 
     '<html><body><h1>{{special_name}}</h1><p>{{special_description}}</p><a href="{{booking_link}}">Book Now</a></body></html>',
     '{{special_name}}\n\n{{special_description}}\n\nBook Now: {{booking_link}}',
     'admin'),
     
    ('New Patient Welcome', 'Welcome email for new patients', 'new_patient',
     'Welcome to Be Well LifeStyle Centers, {{first_name}}!',
     '<html><body><h1>Welcome {{first_name}}!</h1><p>Thank you for choosing Be Well. We look forward to helping you on your wellness journey.</p></body></html>',
     'Welcome {{first_name}}! Thank you for choosing Be Well. We look forward to helping you on your wellness journey.',
     'admin'),
     
    ('Win Back Campaign', 'Re-engage patients who haven''t visited recently', 'win_back',
     'We Miss You, {{first_name}}! Come Back for 20% Off',
     '<html><body><h1>We Miss You!</h1><p>It''s been a while since your last visit. Come back and receive 20% off your next service.</p></body></html>',
     'We Miss You! It''s been a while since your last visit. Come back and receive 20% off your next service.',
     'admin');
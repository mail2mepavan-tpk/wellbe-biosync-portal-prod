-- BeWell Marketing R&D System Database Schema
-- Version: 1.0.0
-- Created: August 2025
-- IMPORTANT: This is for review only. Do not execute in production.

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- MARKETING EVENTS TABLE
-- =====================================================
CREATE TABLE marketing_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    event_type VARCHAR(50) NOT NULL CHECK (event_type IN ('campaign', 'special', 'holiday', 'promotion', 'internal')),
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    all_day BOOLEAN DEFAULT false,
    location VARCHAR(100) CHECK (location IN ('all', 'birmingham', 'berkley', 'uwm')),
    recurring_pattern VARCHAR(50) CHECK (recurring_pattern IN ('none', 'daily', 'weekly', 'monthly', 'yearly')),
    recurring_end_date DATE,
    status VARCHAR(50) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'active', 'completed', 'cancelled')),
    created_by VARCHAR(255) NOT NULL,
    assigned_to VARCHAR(255)[],
    tags TEXT[],
    budget DECIMAL(10,2),
    actual_spend DECIMAL(10,2),
    roi_percentage DECIMAL(5,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT valid_event_dates CHECK (end_date >= start_date)
);

-- Indexes for events
CREATE INDEX idx_events_date ON marketing_events(start_date, end_date);
CREATE INDEX idx_events_type ON marketing_events(event_type);
CREATE INDEX idx_events_location ON marketing_events(location);
CREATE INDEX idx_events_created_by ON marketing_events(created_by);
CREATE INDEX idx_events_status ON marketing_events(status);
CREATE INDEX idx_events_deleted ON marketing_events(deleted_at);

-- =====================================================
-- MARKETING IDEAS TABLE
-- =====================================================
CREATE TABLE marketing_ideas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('service', 'campaign', 'social', 'partnership', 'tech', 'other')),
    status VARCHAR(50) DEFAULT 'new' CHECK (status IN ('new', 'review', 'approved', 'testing', 'implemented', 'rejected')),
    priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    impact_score INTEGER DEFAULT 0 CHECK (impact_score >= 0 AND impact_score <= 10),
    effort_score INTEGER DEFAULT 0 CHECK (effort_score >= 0 AND effort_score <= 10),
    votes INTEGER DEFAULT 0,
    voted_by TEXT[], -- Array of user emails who voted
    submitted_by VARCHAR(255) NOT NULL,
    assigned_to VARCHAR(255),
    implementation_date DATE,
    tags TEXT[],
    attachments JSONB DEFAULT '[]'::jsonb, -- [{filename, url, uploaded_at}]
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for ideas
CREATE INDEX idx_ideas_status ON marketing_ideas(status);
CREATE INDEX idx_ideas_category ON marketing_ideas(category);
CREATE INDEX idx_ideas_submitted_by ON marketing_ideas(submitted_by);
CREATE INDEX idx_ideas_priority ON marketing_ideas(priority);
CREATE INDEX idx_ideas_deleted ON marketing_ideas(deleted_at);

-- =====================================================
-- MARKETING SOPS TABLE
-- =====================================================
CREATE TABLE marketing_sops (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('process', 'template', 'guide', 'policy')),
    category VARCHAR(100) NOT NULL CHECK (category IN ('social-media', 'email', 'events', 'content', 'analytics', 'general')),
    content TEXT NOT NULL, -- Rich text/markdown content
    version VARCHAR(20) DEFAULT '1.0',
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('draft', 'active', 'archived', 'deprecated')),
    last_reviewed DATE DEFAULT CURRENT_DATE,
    review_cycle_days INTEGER DEFAULT 90,
    created_by VARCHAR(255) NOT NULL,
    approved_by VARCHAR(255),
    tags TEXT[],
    attachments JSONB DEFAULT '[]'::jsonb, -- [{filename, url, file_type}]
    access_level VARCHAR(50) DEFAULT 'all' CHECK (access_level IN ('all', 'management', 'admin')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT unique_sop_title_version UNIQUE(title, version)
);

-- Indexes for SOPs
CREATE INDEX idx_sops_type ON marketing_sops(type);
CREATE INDEX idx_sops_category ON marketing_sops(category);
CREATE INDEX idx_sops_status ON marketing_sops(status);
CREATE INDEX idx_sops_access_level ON marketing_sops(access_level);
CREATE INDEX idx_sops_deleted ON marketing_sops(deleted_at);

-- =====================================================
-- MARKETING NOTES TABLE
-- =====================================================
CREATE TABLE marketing_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type VARCHAR(50) NOT NULL CHECK (entity_type IN ('event', 'idea', 'sop', 'general')),
    entity_id UUID, -- References the specific event/idea/sop
    content TEXT NOT NULL,
    author VARCHAR(255) NOT NULL,
    visibility VARCHAR(50) DEFAULT 'all' CHECK (visibility IN ('all', 'management', 'private')),
    mentioned_users TEXT[], -- @mentions
    attachments JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for notes
CREATE INDEX idx_notes_entity ON marketing_notes(entity_type, entity_id);
CREATE INDEX idx_notes_author ON marketing_notes(author);
CREATE INDEX idx_notes_visibility ON marketing_notes(visibility);
CREATE INDEX idx_notes_deleted ON marketing_notes(deleted_at);

-- =====================================================
-- MARKETING ANALYTICS TABLE
-- =====================================================
CREATE TABLE marketing_analytics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    metric_date DATE NOT NULL,
    location VARCHAR(100) CHECK (location IN ('all', 'birmingham', 'berkley', 'uwm')),
    metric_type VARCHAR(100) NOT NULL CHECK (metric_type IN ('traffic', 'conversion', 'engagement', 'revenue', 'cost')),
    metric_name VARCHAR(255) NOT NULL,
    metric_value DECIMAL(15,2) NOT NULL,
    comparison_value DECIMAL(15,2), -- Previous period value
    unit VARCHAR(50) CHECK (unit IN ('count', 'percentage', 'currency', 'time')),
    source VARCHAR(100), -- 'google_analytics', 'facebook', 'instagram', 'manual', 'system'
    campaign_id UUID REFERENCES marketing_events(id),
    tags TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_daily_metric UNIQUE(metric_date, location, metric_type, metric_name)
);

-- Indexes for analytics
CREATE INDEX idx_analytics_date ON marketing_analytics(metric_date);
CREATE INDEX idx_analytics_type ON marketing_analytics(metric_type);
CREATE INDEX idx_analytics_location ON marketing_analytics(location);
CREATE INDEX idx_analytics_campaign ON marketing_analytics(campaign_id);

-- =====================================================
-- MARKETING NOTIFICATIONS TABLE (Email-only for MVP)
-- =====================================================
CREATE TABLE marketing_notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recipient_email VARCHAR(255) NOT NULL,
    notification_type VARCHAR(100) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    entity_type VARCHAR(50),
    entity_id UUID,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
    sent_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for notifications
CREATE INDEX idx_notifications_recipient ON marketing_notifications(recipient_email);
CREATE INDEX idx_notifications_status ON marketing_notifications(status);
CREATE INDEX idx_notifications_type ON marketing_notifications(notification_type);

-- =====================================================
-- AUDIT LOG TABLE
-- =====================================================
CREATE TABLE marketing_audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_email VARCHAR(255) NOT NULL,
    action VARCHAR(50) NOT NULL CHECK (action IN ('create', 'update', 'delete', 'view', 'export')),
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for audit log
CREATE INDEX idx_audit_user ON marketing_audit_log(user_email);
CREATE INDEX idx_audit_entity ON marketing_audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_created ON marketing_audit_log(created_at);

-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE marketing_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_sops ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_audit_log ENABLE ROW LEVEL SECURITY;

-- Events policies
CREATE POLICY "Users can view all non-deleted events" ON marketing_events
    FOR SELECT USING (deleted_at IS NULL);

CREATE POLICY "Users can create events" ON marketing_events
    FOR INSERT WITH CHECK (auth.email() = created_by);

CREATE POLICY "Users can update their own events" ON marketing_events
    FOR UPDATE USING (auth.email() = created_by OR auth.jwt() ->> 'role' IN ('management', 'admin'));

CREATE POLICY "Only management can delete events" ON marketing_events
    FOR UPDATE USING (auth.jwt() ->> 'role' IN ('management', 'admin'));

-- Ideas policies
CREATE POLICY "Users can view all non-deleted ideas" ON marketing_ideas
    FOR SELECT USING (deleted_at IS NULL);

CREATE POLICY "Users can create ideas" ON marketing_ideas
    FOR INSERT WITH CHECK (auth.email() = submitted_by);

CREATE POLICY "Users can update their own ideas" ON marketing_ideas
    FOR UPDATE USING (auth.email() = submitted_by OR auth.jwt() ->> 'role' IN ('management', 'admin'));

-- SOPs policies
CREATE POLICY "Users can view active SOPs" ON marketing_sops
    FOR SELECT USING (
        status = 'active' AND 
        deleted_at IS NULL AND
        (access_level = 'all' OR auth.jwt() ->> 'role' IN ('management', 'admin'))
    );

CREATE POLICY "Only management can manage SOPs" ON marketing_sops
    FOR ALL USING (auth.jwt() ->> 'role' IN ('management', 'admin'));

-- Notes policies
CREATE POLICY "Users can view appropriate notes" ON marketing_notes
    FOR SELECT USING (
        deleted_at IS NULL AND
        (visibility = 'all' OR 
         (visibility = 'management' AND auth.jwt() ->> 'role' IN ('management', 'admin')) OR
         (visibility = 'private' AND author = auth.email()))
    );

CREATE POLICY "Users can create notes" ON marketing_notes
    FOR INSERT WITH CHECK (auth.email() = author);

CREATE POLICY "Users can update their own notes" ON marketing_notes
    FOR UPDATE USING (auth.email() = author);

-- Analytics policies
CREATE POLICY "All users can view analytics" ON marketing_analytics
    FOR SELECT USING (true);

CREATE POLICY "Only management can manage analytics" ON marketing_analytics
    FOR ALL USING (auth.jwt() ->> 'role' IN ('management', 'admin'));

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers
CREATE TRIGGER update_marketing_events_updated_at BEFORE UPDATE ON marketing_events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_marketing_ideas_updated_at BEFORE UPDATE ON marketing_ideas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_marketing_sops_updated_at BEFORE UPDATE ON marketing_sops
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_marketing_notes_updated_at BEFORE UPDATE ON marketing_notes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- SANDBOX MODE TABLES (For Testing)
-- =====================================================
-- Note: In sandbox mode, we'll create identical tables with 'test_' prefix
-- This allows safe testing without affecting production data

-- Example for events table (repeat for all tables):
-- CREATE TABLE test_marketing_events (LIKE marketing_events INCLUDING ALL);
-- CREATE TABLE test_marketing_ideas (LIKE marketing_ideas INCLUDING ALL);
-- etc...

-- =====================================================
-- SAMPLE DATA FOR TESTING (DO NOT RUN IN PRODUCTION)
-- =====================================================
-- Sample data will be provided separately for sandbox mode testing
-- Marketing R&D Database Schema for BeWell LifeStyle Centers
-- Version: 1.0.0
-- Date: 2025-01-20

-- ============================================
-- MARKETING CAMPAIGNS TABLE (Calendar Events)
-- ============================================
CREATE TABLE IF NOT EXISTS marketing_campaigns (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    event_type TEXT NOT NULL CHECK (event_type IN ('campaign', 'special', 'holiday', 'promotion', 'internal')),
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ NOT NULL,
    all_day BOOLEAN DEFAULT false,
    location TEXT NOT NULL DEFAULT 'all',
    recurring_pattern TEXT DEFAULT 'none',
    status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'active', 'completed', 'cancelled')),
    budget DECIMAL(10, 2) DEFAULT 0,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_marketing_campaigns_dates ON marketing_campaigns(start_date, end_date);
CREATE INDEX idx_marketing_campaigns_location ON marketing_campaigns(location);
CREATE INDEX idx_marketing_campaigns_status ON marketing_campaigns(status);

-- ============================================
-- MARKETING IDEAS TABLE (Innovation Board)
-- ============================================
CREATE TABLE IF NOT EXISTS marketing_ideas (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('campaign', 'social', 'event', 'product', 'process', 'partnership', 'other')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'review', 'approved', 'testing', 'implemented', 'rejected')),
    impact_score INTEGER DEFAULT 0 CHECK (impact_score >= 0 AND impact_score <= 10),
    effort_score INTEGER DEFAULT 0 CHECK (effort_score >= 0 AND effort_score <= 10),
    tags TEXT[],
    submitted_by TEXT NOT NULL,
    votes INTEGER DEFAULT 0,
    voted_by TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_marketing_ideas_status ON marketing_ideas(status);
CREATE INDEX idx_marketing_ideas_category ON marketing_ideas(category);
CREATE INDEX idx_marketing_ideas_submitted_by ON marketing_ideas(submitted_by);

-- ============================================
-- MARKETING SOPS TABLE (Standard Operating Procedures)
-- ============================================
CREATE TABLE IF NOT EXISTS marketing_sops (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('social_media', 'email_marketing', 'events', 'partnerships', 'analytics', 'general')),
    content TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT '1.0',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'archived')),
    created_by TEXT NOT NULL,
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_marketing_sops_category ON marketing_sops(category);
CREATE INDEX idx_marketing_sops_status ON marketing_sops(status);

-- ============================================
-- MARKETING NOTES TABLE (Comments/Notes)
-- ============================================
CREATE TABLE IF NOT EXISTS marketing_notes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('campaign', 'idea', 'sop')),
    entity_id UUID NOT NULL,
    content TEXT NOT NULL,
    author TEXT NOT NULL,
    visibility TEXT NOT NULL DEFAULT 'all' CHECK (visibility IN ('all', 'management', 'private')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Create indexes
CREATE INDEX idx_marketing_notes_entity ON marketing_notes(entity_type, entity_id);
CREATE INDEX idx_marketing_notes_author ON marketing_notes(author);

-- ============================================
-- MARKETING ANALYTICS TABLE (Performance Metrics)
-- ============================================
CREATE TABLE IF NOT EXISTS marketing_analytics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    metric_date DATE NOT NULL,
    location TEXT NOT NULL DEFAULT 'all',
    metric_type TEXT NOT NULL,
    metric_value DECIMAL(10, 2) NOT NULL,
    metric_data JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_marketing_analytics_date ON marketing_analytics(metric_date);
CREATE INDEX idx_marketing_analytics_location ON marketing_analytics(location);
CREATE INDEX idx_marketing_analytics_type ON marketing_analytics(metric_type);

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE marketing_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_sops ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_analytics ENABLE ROW LEVEL SECURITY;

-- Marketing Campaigns Policies
CREATE POLICY "Users can view all campaigns" ON marketing_campaigns
    FOR SELECT USING (true);

CREATE POLICY "Users can create campaigns" ON marketing_campaigns
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their own campaigns" ON marketing_campaigns
    FOR UPDATE USING (created_by = auth.jwt() ->> 'email');

CREATE POLICY "Managers can update any campaign" ON marketing_campaigns
    FOR UPDATE USING (auth.jwt() ->> 'role' IN ('management', 'admin'));

CREATE POLICY "Managers can delete campaigns" ON marketing_campaigns
    FOR DELETE USING (auth.jwt() ->> 'role' IN ('management', 'admin'));

-- Marketing Ideas Policies
CREATE POLICY "Users can view all ideas" ON marketing_ideas
    FOR SELECT USING (true);

CREATE POLICY "Users can create ideas" ON marketing_ideas
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their own ideas" ON marketing_ideas
    FOR UPDATE USING (submitted_by = auth.jwt() ->> 'email');

CREATE POLICY "Managers can update any idea" ON marketing_ideas
    FOR UPDATE USING (auth.jwt() ->> 'role' IN ('management', 'admin'));

CREATE POLICY "Managers can delete ideas" ON marketing_ideas
    FOR DELETE USING (auth.jwt() ->> 'role' IN ('management', 'admin'));

-- Marketing SOPs Policies
CREATE POLICY "Users can view active SOPs" ON marketing_sops
    FOR SELECT USING (status = 'active' OR auth.jwt() ->> 'role' IN ('management', 'admin'));

CREATE POLICY "Managers can create SOPs" ON marketing_sops
    FOR INSERT WITH CHECK (auth.jwt() ->> 'role' IN ('management', 'admin'));

CREATE POLICY "Managers can update SOPs" ON marketing_sops
    FOR UPDATE USING (auth.jwt() ->> 'role' IN ('management', 'admin'));

CREATE POLICY "Admins can delete SOPs" ON marketing_sops
    FOR DELETE USING (auth.jwt() ->> 'role' = 'admin');

-- Marketing Notes Policies
CREATE POLICY "Users can view public notes" ON marketing_notes
    FOR SELECT USING (
        visibility = 'all' OR 
        author = auth.jwt() ->> 'email' OR
        (visibility = 'management' AND auth.jwt() ->> 'role' IN ('management', 'admin'))
    );

CREATE POLICY "Users can create notes" ON marketing_notes
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their own notes" ON marketing_notes
    FOR UPDATE USING (author = auth.jwt() ->> 'email');

CREATE POLICY "Users can soft delete their own notes" ON marketing_notes
    FOR UPDATE USING (author = auth.jwt() ->> 'email');

-- Marketing Analytics Policies
CREATE POLICY "Staff can view analytics" ON marketing_analytics
    FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Managers can create analytics" ON marketing_analytics
    FOR INSERT WITH CHECK (auth.jwt() ->> 'role' IN ('management', 'admin'));

CREATE POLICY "Managers can update analytics" ON marketing_analytics
    FOR UPDATE USING (auth.jwt() ->> 'role' IN ('management', 'admin'));

-- ============================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_marketing_campaigns_updated_at BEFORE UPDATE ON marketing_campaigns
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_marketing_ideas_updated_at BEFORE UPDATE ON marketing_ideas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_marketing_sops_updated_at BEFORE UPDATE ON marketing_sops
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_marketing_notes_updated_at BEFORE UPDATE ON marketing_notes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-- Expense Tracking System Schema
-- For credit card statement scanning and categorization
-- Created: November 3, 2025

-- Create schema if not exists
CREATE SCHEMA IF NOT EXISTS expense_tracking;

-- 1. Credit card accounts (for multiple cards)
CREATE TABLE IF NOT EXISTS expense_tracking.credit_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    last_four TEXT NOT NULL,
    card_name TEXT, -- "Chase Business", "Amex Personal", etc.
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. Uploaded statements
CREATE TABLE IF NOT EXISTS expense_tracking.statements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    card_id UUID REFERENCES expense_tracking.credit_cards(id),
    statement_date DATE NOT NULL,
    file_url TEXT,
    file_name TEXT,
    ocr_status TEXT DEFAULT 'pending' CHECK (ocr_status IN ('pending', 'processing', 'completed', 'error')),
    ocr_result JSONB, -- Raw OCR output
    processed_at TIMESTAMPTZ,
    uploaded_by TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. Expense transactions
CREATE TABLE IF NOT EXISTS expense_tracking.transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    statement_id UUID REFERENCES expense_tracking.statements(id) ON DELETE CASCADE,
    transaction_date DATE,
    posted_date DATE,
    vendor_raw TEXT NOT NULL, -- Exactly as shown on statement
    vendor_clean TEXT, -- Standardized name
    amount DECIMAL(10,2) NOT NULL,
    
    -- Core classification
    classification TEXT CHECK (classification IN ('business', 'personal', 'split')),
    description TEXT, -- What was this for?
    
    -- For split transactions
    business_amount DECIMAL(10,2),
    personal_amount DECIMAL(10,2),
    business_percentage INTEGER,
    
    -- Restaurant specific fields
    is_restaurant BOOLEAN DEFAULT false,
    attendees TEXT,
    meeting_purpose TEXT,
    
    -- Tracking fields
    is_duplicate BOOLEAN DEFAULT false,
    duplicate_of UUID REFERENCES expense_tracking.transactions(id),
    confidence_score DECIMAL(3,2), -- OCR confidence
    
    -- Review status
    review_status TEXT DEFAULT 'pending' CHECK (review_status IN ('pending', 'reviewed', 'approved')),
    reviewed_by TEXT,
    reviewed_at TIMESTAMPTZ,
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. Recurring vendors (for auto-classification)
CREATE TABLE IF NOT EXISTS expense_tracking.recurring_vendors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_pattern TEXT UNIQUE NOT NULL, -- Pattern to match
    vendor_clean_name TEXT NOT NULL,
    default_classification TEXT CHECK (default_classification IN ('business', 'personal')),
    default_description TEXT,
    auto_approve BOOLEAN DEFAULT false,
    match_count INTEGER DEFAULT 0, -- How many times matched
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 5. Export history
CREATE TABLE IF NOT EXISTS expense_tracking.exports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    export_type TEXT NOT NULL, -- 'csv', 'quickbooks', 'pdf'
    date_range_start DATE,
    date_range_end DATE,
    file_url TEXT,
    transaction_count INTEGER,
    business_total DECIMAL(10,2),
    personal_total DECIMAL(10,2),
    exported_by TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX idx_transactions_statement ON expense_tracking.transactions(statement_id);
CREATE INDEX idx_transactions_date ON expense_tracking.transactions(transaction_date);
CREATE INDEX idx_transactions_vendor ON expense_tracking.transactions(vendor_raw);
CREATE INDEX idx_transactions_classification ON expense_tracking.transactions(classification);
CREATE INDEX idx_transactions_review_status ON expense_tracking.transactions(review_status);
CREATE INDEX idx_recurring_vendors_pattern ON expense_tracking.recurring_vendors(vendor_pattern);

-- Insert some common recurring vendors
INSERT INTO expense_tracking.recurring_vendors (vendor_pattern, vendor_clean_name, default_classification, default_description) VALUES
('ZOOM.US', 'Zoom', 'business', 'Video conferencing software'),
('GOOGLE *GSUITE', 'Google Workspace', 'business', 'Email and office suite'),
('GOOGLE *STORAGE', 'Google Storage', 'business', 'Cloud storage'),
('MICROSOFT*', 'Microsoft', 'business', 'Office software'),
('ADOBE', 'Adobe', 'business', 'Creative software'),
('DROPBOX', 'Dropbox', 'business', 'Cloud storage'),
('AWS', 'Amazon Web Services', 'business', 'Cloud hosting'),
('GITHUB', 'GitHub', 'business', 'Code repository'),
('VERIZON', 'Verizon', 'business', 'Phone service'),
('AT&T', 'AT&T', 'business', 'Phone service'),
('COMCAST', 'Comcast', 'business', 'Internet service'),
('OFFICE DEPOT', 'Office Depot', 'business', 'Office supplies'),
('STAPLES', 'Staples', 'business', 'Office supplies'),
('AMAZON', 'Amazon', 'business', 'Various supplies'),
('UBER', 'Uber', 'business', 'Transportation'),
('LYFT', 'Lyft', 'business', 'Transportation')
ON CONFLICT (vendor_pattern) DO NOTHING;

-- Function to update timestamps
CREATE OR REPLACE FUNCTION expense_tracking.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_credit_cards_updated_at 
    BEFORE UPDATE ON expense_tracking.credit_cards
    FOR EACH ROW EXECUTE FUNCTION expense_tracking.update_updated_at();

CREATE TRIGGER update_transactions_updated_at 
    BEFORE UPDATE ON expense_tracking.transactions
    FOR EACH ROW EXECUTE FUNCTION expense_tracking.update_updated_at();

CREATE TRIGGER update_recurring_vendors_updated_at 
    BEFORE UPDATE ON expense_tracking.recurring_vendors
    FOR EACH ROW EXECUTE FUNCTION expense_tracking.update_updated_at();

-- Grant permissions
GRANT ALL ON SCHEMA expense_tracking TO postgres;
GRANT ALL ON ALL TABLES IN SCHEMA expense_tracking TO postgres;
GRANT ALL ON ALL SEQUENCES IN SCHEMA expense_tracking TO postgres;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA expense_tracking TO postgres;

-- Comments for documentation
COMMENT ON SCHEMA expense_tracking IS 'Credit card expense tracking and categorization system';
COMMENT ON TABLE expense_tracking.transactions IS 'Individual credit card transactions for expense categorization';
COMMENT ON TABLE expense_tracking.recurring_vendors IS 'Patterns for auto-classifying known vendors';
COMMENT ON COLUMN expense_tracking.transactions.classification IS 'Business, Personal, or Split designation';
COMMENT ON COLUMN expense_tracking.transactions.description IS 'What was this expense for?';
-- Be Well Wallet Orchestrator System
-- Version: 1.0.0
-- Created: November 3, 2025
-- Purpose: Isolated orchestration layer for unified wallet view

-- IMPORTANT: This schema is completely isolated from existing systems
-- No foreign keys to existing tables, only stores IDs for reference

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Orchestrator cache table for balance aggregation
CREATE TABLE IF NOT EXISTS public.wallet_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL, -- Reference to auth.users, but no FK
  cache_key TEXT NOT NULL,
  cache_data JSONB NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, cache_key)
);

-- Orchestrator transaction log (audit trail)
CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  transaction_type TEXT NOT NULL, -- 'payment', 'balance_check', 'conversion'
  request_data JSONB NOT NULL,
  response_data JSONB NOT NULL,
  subsystems_called JSONB NOT NULL, -- Array of systems involved
  status TEXT NOT NULL CHECK (status IN ('success', 'partial', 'failed')),
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Orchestrator feature flags
CREATE TABLE IF NOT EXISTS public.wallet_features (
  feature_name TEXT PRIMARY KEY,
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  config JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID
);

-- Spend order configuration
CREATE TABLE IF NOT EXISTS public.wallet_spend_order (
  id SERIAL PRIMARY KEY,
  position INTEGER NOT NULL UNIQUE,
  source_type TEXT NOT NULL UNIQUE CHECK (source_type IN ('promo_credits', 'purchased_credits', 'gift_card', 'external')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- User wallet preferences (opt-in)
CREATE TABLE IF NOT EXISTS public.wallet_preferences (
  user_id UUID PRIMARY KEY,
  unified_wallet_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  show_in_pos BOOLEAN NOT NULL DEFAULT FALSE,
  allow_qr_payments BOOLEAN NOT NULL DEFAULT FALSE,
  family_sharing_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  notification_preferences JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- QR token management
CREATE TABLE IF NOT EXISTS public.wallet_qr_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  token_hash TEXT NOT NULL UNIQUE, -- SHA256 of JWT
  intent TEXT NOT NULL CHECK (intent IN ('balance', 'pay', 'transfer')),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Orchestrator API keys (for internal service auth)
CREATE TABLE IF NOT EXISTS public.wallet_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key_name TEXT NOT NULL UNIQUE,
  key_hash TEXT NOT NULL UNIQUE, -- bcrypt hash
  permissions JSONB NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Monitoring and metrics
CREATE TABLE IF NOT EXISTS public.wallet_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_type TEXT NOT NULL,
  metric_value NUMERIC NOT NULL,
  dimensions JSONB,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.wallet_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_spend_order ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_qr_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_metrics ENABLE ROW LEVEL SECURITY;

-- Helper function for checking orchestrator admin
CREATE OR REPLACE FUNCTION public.is_orchestrator_admin() 
RETURNS BOOLEAN 
LANGUAGE sql 
STABLE 
SECURITY DEFINER
AS $$
  SELECT COALESCE(
    (current_setting('request.jwt.claims', true)::jsonb ->> 'orchestrator_admin') = 'true' OR
    (current_setting('request.jwt.claims', true)::jsonb ->> 'role') = 'admin',
    FALSE
  );
$$;

-- RLS Policies

-- Wallet cache: users see their own, admins see all
CREATE POLICY "wallet_cache_self_read" ON public.wallet_cache
  FOR SELECT USING (auth.uid() = user_id OR public.is_orchestrator_admin());

CREATE POLICY "wallet_cache_service_write" ON public.wallet_cache
  FOR ALL USING (public.is_orchestrator_admin());

-- Transaction log: users see their own, admins see all
CREATE POLICY "wallet_transactions_self_read" ON public.wallet_transactions
  FOR SELECT USING (auth.uid() = user_id OR public.is_orchestrator_admin());

CREATE POLICY "wallet_transactions_service_write" ON public.wallet_transactions
  FOR INSERT WITH CHECK (public.is_orchestrator_admin());

-- Features: read all, write admin only
CREATE POLICY "wallet_features_read_all" ON public.wallet_features
  FOR SELECT USING (TRUE);

CREATE POLICY "wallet_features_admin_write" ON public.wallet_features
  FOR ALL USING (public.is_orchestrator_admin());

-- Spend order: read all, write admin only
CREATE POLICY "wallet_spend_order_read_all" ON public.wallet_spend_order
  FOR SELECT USING (TRUE);

CREATE POLICY "wallet_spend_order_admin_write" ON public.wallet_spend_order
  FOR ALL USING (public.is_orchestrator_admin());

-- Preferences: users manage their own
CREATE POLICY "wallet_preferences_self_manage" ON public.wallet_preferences
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "wallet_preferences_admin_read" ON public.wallet_preferences
  FOR SELECT USING (public.is_orchestrator_admin());

-- QR tokens: users see their own, service manages all
CREATE POLICY "wallet_qr_self_read" ON public.wallet_qr_tokens
  FOR SELECT USING (auth.uid() = user_id OR public.is_orchestrator_admin());

CREATE POLICY "wallet_qr_service_manage" ON public.wallet_qr_tokens
  FOR ALL USING (public.is_orchestrator_admin());

-- API keys: admin only
CREATE POLICY "wallet_api_admin_only" ON public.wallet_api_keys
  FOR ALL USING (public.is_orchestrator_admin());

-- Metrics: write service, read admin
CREATE POLICY "wallet_metrics_service_write" ON public.wallet_metrics
  FOR INSERT WITH CHECK (public.is_orchestrator_admin());

CREATE POLICY "wallet_metrics_admin_read" ON public.wallet_metrics
  FOR SELECT USING (public.is_orchestrator_admin());

-- Indexes for performance
CREATE INDEX idx_wallet_cache_user ON public.wallet_cache(user_id);
CREATE INDEX idx_wallet_cache_expires ON public.wallet_cache(expires_at);
CREATE INDEX idx_wallet_transactions_user ON public.wallet_transactions(user_id);
CREATE INDEX idx_wallet_transactions_created ON public.wallet_transactions(created_at DESC);
CREATE INDEX idx_wallet_qr_tokens_user ON public.wallet_qr_tokens(user_id);
CREATE INDEX idx_wallet_qr_tokens_expires ON public.wallet_qr_tokens(expires_at);
CREATE INDEX idx_wallet_metrics_type_time ON public.wallet_metrics(metric_type, recorded_at DESC);

-- Default spend order
INSERT INTO public.wallet_spend_order (position, source_type, is_active) VALUES
  (1, 'promo_credits', TRUE),
  (2, 'purchased_credits', TRUE),
  (3, 'gift_card', TRUE),
  (4, 'external', TRUE)
ON CONFLICT DO NOTHING;

-- Default feature flags (all disabled)
INSERT INTO public.wallet_features (feature_name, is_enabled, config) VALUES
  ('SHOW_UNIFIED_BALANCE', FALSE, '{"description": "Show unified wallet balance in POS"}'),
  ('ALLOW_UNIFIED_PAYMENT', FALSE, '{"description": "Allow payments using unified wallet"}'),
  ('ENABLE_QR_WALLET', FALSE, '{"description": "Enable QR code wallet features"}'),
  ('ENABLE_CONVERSIONS', FALSE, '{"description": "Allow gift card to credits conversion"}'),
  ('ENABLE_FAMILY_SHARING', FALSE, '{"description": "Allow family wallet sharing"}')
ON CONFLICT DO NOTHING;

-- Function to clean expired cache
CREATE OR REPLACE FUNCTION public.clean_wallet_cache()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM public.wallet_cache WHERE expires_at < NOW();
  DELETE FROM public.wallet_qr_tokens WHERE expires_at < NOW() AND used_at IS NULL;
END;
$$;

-- Note: This orchestrator system is completely isolated
-- It only stores user IDs for reference but has no foreign keys
-- All integrations are done via API calls, not database joins
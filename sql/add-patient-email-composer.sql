-- Patient Email Composer System - Database Migration
-- This is a NON-DESTRUCTIVE, additive-only migration
-- No existing tables are modified

-- 1. Feature flag table (if not exists)
CREATE TABLE IF NOT EXISTS features (
    name TEXT PRIMARY KEY,
    enabled BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert feature flag (default OFF for safety)
INSERT INTO features (name, enabled) 
VALUES ('email_from_report', false)
ON CONFLICT (name) DO NOTHING;

-- 2. Email templates table (versioned)
CREATE TABLE IF NOT EXISTS email_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    version INT NOT NULL,
    subject_template TEXT NOT NULL,
    body_template TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    UNIQUE(name, version)
);

-- 3. Patient communications table
CREATE TABLE IF NOT EXISTS patient_communications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL,
    template_name TEXT NOT NULL,
    template_version INT NOT NULL,
    subject TEXT NOT NULL,
    body_html TEXT NOT NULL,
    body_text TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'printed', 'archived')),
    generated_from_report_id UUID,
    generated_from_dr_bio_id UUID,
    merge_payload JSONB NOT NULL,
    created_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    sent_at TIMESTAMPTZ,
    sent_by TEXT,
    printed_at TIMESTAMPTZ,
    printed_by TEXT,
    last_edited_at TIMESTAMPTZ,
    last_edited_by TEXT
);

-- 4. Communication audit trail
CREATE TABLE IF NOT EXISTS comm_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    communication_id UUID REFERENCES patient_communications(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('generated', 'edited', 'sent', 'printed', 'archived')),
    actor TEXT NOT NULL,
    at TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT,
    changes_made JSONB
);

-- 5. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_patient_communications_patient_id ON patient_communications(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_communications_status ON patient_communications(status);
CREATE INDEX IF NOT EXISTS idx_patient_communications_created_at ON patient_communications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comm_audit_communication_id ON comm_audit(communication_id);
CREATE INDEX IF NOT EXISTS idx_comm_audit_at ON comm_audit(at DESC);

-- 6. Default email templates
INSERT INTO email_templates (name, version, subject_template, body_template, description, created_by)
VALUES (
    'BeWell_Lab_Summary',
    1,
    '{{patient.first_name}} — Your Lab Results Summary ({{lab.date}})',
    $$<style>
  @media print {
    .no-print { display: none !important; }
    body { font-size: 12pt; color: #000; }
    a { color: #000; text-decoration: underline; }
  }
  .email-wrap { 
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; 
    line-height: 1.6; 
    color: #333; 
    max-width: 600px;
    margin: 0 auto;
  }
  .email-header {
    background: #6B46C1;
    color: white;
    padding: 20px;
    text-align: center;
    margin-bottom: 20px;
  }
  h1 { font-size: 24px; margin: 0 0 10px; }
  h2 { font-size: 18px; margin: 20px 0 10px; color: #6B46C1; }
  h3 { font-size: 16px; margin: 15px 0 8px; }
  ul { margin: 10px 0 15px 20px; }
  li { margin-bottom: 5px; }
  .highlight-box { 
    background: #f8f9fa; 
    border-left: 4px solid #6B46C1; 
    padding: 15px; 
    margin: 20px 0; 
  }
  .good { color: #22c55e; }
  .attention { color: #f59e0b; }
  .footer { 
    font-size: 12px; 
    color: #666; 
    margin-top: 30px; 
    padding-top: 20px; 
    border-top: 1px solid #e5e7eb; 
  }
</style>

<div class="email-wrap">
  <div class="email-header">
    <h1>Be Well LifeStyle Centers</h1>
    <p style="margin: 0;">Your Personal Lab Results Summary</p>
  </div>
  
  <div style="padding: 20px;">
    <h2>Hi {{patient.first_name}},</h2>
    <p>We've reviewed your recent lab results from {{lab.date}}. Here's a summary of your results in easy-to-understand terms.</p>

    {{#if summary.good_markers}}
    <div class="highlight-box">
      <h3 class="good">✓ What's Looking Good</h3>
      <ul>
        {{#each summary.good_markers}}
          <li>{{this}}</li>
        {{/each}}
      </ul>
    </div>
    {{/if}}

    {{#if summary.attention_markers}}
    <div class="highlight-box">
      <h3 class="attention">⚡ Areas for Attention</h3>
      <ul>
        {{#each summary.attention_markers}}
          <li><strong>{{label}}:</strong> {{value}} — {{note}}</li>
        {{/each}}
      </ul>
    </div>
    {{/if}}

    <h2>Your Personalized Action Plan</h2>
    
    {{#if plan.nutrition}}
    <h3>🥗 Nutrition</h3>
    <ul>
      {{#each plan.nutrition}}<li>{{this}}</li>{{/each}}
    </ul>
    {{/if}}

    {{#if plan.movement}}
    <h3>🏃 Movement</h3>
    <ul>
      {{#each plan.movement}}<li>{{this}}</li>{{/each}}
    </ul>
    {{/if}}

    {{#if plan.supplements}}
    <h3>💊 Supplements</h3>
    <ul>
      {{#each plan.supplements}}<li>{{this}}</li>{{/each}}
    </ul>
    {{/if}}

    {{#if recheck}}
    <h3>📅 Follow-Up Testing</h3>
    <p>We recommend rechecking these markers in {{recheck.timeline}}:</p>
    <ul>
      {{#each recheck.tests}}<li>{{this}}</li>{{/each}}
    </ul>
    {{/if}}

    {{#if services}}
    <div class="highlight-box">
      <h3>Be Well Services That Can Help</h3>
      <ul>
        {{#each services}}
          <li><strong>{{name}}:</strong> {{description}}</li>
        {{/each}}
      </ul>
      <p style="margin-top: 10px;">Call us at <strong>248-792-6570</strong> to schedule.</p>
    </div>
    {{/if}}

    <div class="footer">
      <p><strong>Important:</strong> This summary is for educational purposes only and should not replace medical advice. Please discuss these results with your healthcare provider.</p>
      <p>This email contains confidential health information intended only for {{patient.first_name}} {{patient.last_name}}.</p>
      <p>© {{currentYear}} Be Well LifeStyle Centers. All rights reserved.</p>
    </div>
  </div>
</div>$$,
    'Default template for lab result summaries',
    'system'
)
ON CONFLICT (name, version) DO NOTHING;

-- Dr. Bio specific template
INSERT INTO email_templates (name, version, subject_template, body_template, description, created_by)
VALUES (
    'DrBio_Analysis',
    1,
    '{{patient.first_name}} — Your Lab Analysis from Dr. Bio',
    $$<style>
  @media print {
    .no-print { display: none !important; }
    body { font-size: 12pt; color: #000; }
  }
  .email-wrap { 
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; 
    line-height: 1.6; 
    color: #333; 
    max-width: 700px;
    margin: 0 auto;
  }
  .header-banner {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 30px;
    text-align: center;
  }
  .dr-bio-icon { font-size: 48px; margin-bottom: 10px; }
  h1 { font-size: 28px; margin: 0; }
  .subtitle { opacity: 0.9; margin-top: 5px; }
  .content { padding: 30px; }
  .section { margin-bottom: 30px; }
  .metric-card {
    background: #f8f9fa;
    border-radius: 8px;
    padding: 15px;
    margin-bottom: 10px;
    border-left: 4px solid #667eea;
  }
  .metric-value { font-size: 20px; font-weight: bold; color: #667eea; }
  .metric-label { color: #666; font-size: 14px; }
  .recommendation {
    background: #e8f5e9;
    border-radius: 8px;
    padding: 15px;
    margin: 10px 0;
  }
  .warning {
    background: #fff3cd;
    border-left: 4px solid #ffc107;
    padding: 10px 15px;
    margin: 15px 0;
  }
</style>

<div class="email-wrap">
  <div class="header-banner">
    <div class="dr-bio-icon">🔬</div>
    <h1>Dr. Bio Lab Analysis</h1>
    <p class="subtitle">Personalized insights from your recent lab work</p>
  </div>
  
  <div class="content">
    <h2>Hello {{patient.first_name}},</h2>
    <p>Dr. Bio has analyzed your lab results from {{lab.date}}. Here are your personalized insights and recommendations.</p>

    {{#if analysis.key_findings}}
    <div class="section">
      <h3>📊 Key Findings</h3>
      {{#each analysis.key_findings}}
        <div class="metric-card">
          <div class="metric-value">{{value}}</div>
          <div class="metric-label">{{label}}</div>
          <p>{{interpretation}}</p>
        </div>
      {{/each}}
    </div>
    {{/if}}

    {{#if analysis.clinical_significance}}
    <div class="section">
      <h3>🔍 Clinical Significance</h3>
      {{#each analysis.clinical_significance}}
        <div class="recommendation">
          <strong>{{title}}</strong>
          <p>{{description}}</p>
        </div>
      {{/each}}
    </div>
    {{/if}}

    {{#if analysis.warnings}}
    <div class="section">
      {{#each analysis.warnings}}
        <div class="warning">
          <strong>⚠️ {{title}}</strong>
          <p>{{message}}</p>
        </div>
      {{/each}}
    </div>
    {{/if}}

    {{#if recommendations}}
    <div class="section">
      <h3>💡 Dr. Bio's Recommendations</h3>
      {{#each recommendations.immediate}}
        <div class="recommendation">
          <h4>Immediate Actions:</h4>
          <ul>
            {{#each actions}}<li>{{this}}</li>{{/each}}
          </ul>
        </div>
      {{/each}}
      
      {{#if recommendations.lifestyle}}
        <h4>Lifestyle Modifications:</h4>
        <ul>
          {{#each recommendations.lifestyle}}<li>{{this}}</li>{{/each}}
        </ul>
      {{/if}}
      
      {{#if recommendations.supplements}}
        <h4>Supplement Protocol:</h4>
        <ul>
          {{#each recommendations.supplements}}<li>{{this}}</li>{{/each}}
        </ul>
      {{/if}}
    </div>
    {{/if}}

    {{#if bewellServices}}
    <div class="section" style="background: #f3f4f6; padding: 20px; border-radius: 8px;">
      <h3>🏥 Recommended Be Well Services</h3>
      {{#each bewellServices}}
        <p><strong>{{service}}:</strong> {{reason}}</p>
      {{/each}}
      <p style="margin-top: 15px;">📞 Schedule your appointment: <strong>248-792-6570</strong></p>
    </div>
    {{/if}}

    <div style="margin-top: 40px; padding-top: 20px; border-top: 2px solid #e5e7eb;">
      <p style="font-size: 12px; color: #666;">
        This analysis was generated by Dr. Bio AI on {{generatedDate}}. 
        Always consult with your healthcare provider before making any changes to your health regimen.
      </p>
    </div>
  </div>
</div>$$,
    'Template for Dr. Bio AI lab analysis reports',
    'system'
)
ON CONFLICT (name, version) DO NOTHING;

-- Grant appropriate permissions (adjust based on your RLS setup)
-- These are commented out as they depend on your specific role setup
-- GRANT SELECT ON features TO authenticated;
-- GRANT ALL ON email_templates TO authenticated;
-- GRANT ALL ON patient_communications TO authenticated;
-- GRANT ALL ON comm_audit TO authenticated;

-- Add RLS policies if needed (customize based on your auth system)
-- ALTER TABLE patient_communications ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE comm_audit ENABLE ROW LEVEL SECURITY;

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Patient Email Composer tables created successfully. Feature is OFF by default.';
    RAISE NOTICE 'To enable: UPDATE features SET enabled = true WHERE name = ''email_from_report'';';
END $$;
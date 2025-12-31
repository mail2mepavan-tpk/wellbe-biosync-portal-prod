/**
 * Email Template System for Dr. Bio Reports
 * Handles both HTML and plain text generation from normalized payload
 */

import { HOUSE_STYLE } from './email-parser.js';

/**
 * Generate HTML email from payload
 */
export function generateHTMLEmail(payload) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="x-apple-disable-message-reformatting">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Patient Lab Summary</title>
<style>
  /* Basic resets for email clients */
  body,table,td,div,p,a { font-family: Arial, Helvetica, sans-serif; line-height: 1.5; color:#111; }
  a { color:#0b6efd; text-decoration:none; }
  .wrapper { width:100% !important; background:#f8fafc; padding:24px 0; }
  .container { width:100%; max-width:640px; margin:0 auto; background:#ffffff; border:1px solid #e5e7eb; border-radius:8px; }
  .section { padding:20px 24px; }
  .muted { color:#555; }
  h1 { font-size:20px; margin:0 0 6px; }
  h2 { font-size:16px; margin:18px 0 8px; }
  ul { margin:8px 0 0 18px; padding:0; }
  .callout { border:1px solid #e5e7eb; border-radius:8px; padding:14px; background:#fafafa; }
  .divider { height:1px; background:#e5e7eb; border:0; margin:0; }
  .footer { font-size:12px; color:#555; }
  @media print {
    .no-print { display:none !important; }
    a { color:#000; text-decoration:underline; }
    body { background:#fff; }
  }
</style>
</head>
<body style="margin:0; padding:0; background:#f8fafc;">
  <table role="presentation" class="wrapper" cellpadding="0" cellspacing="0" width="100%">
    <tr>
      <td align="center">
        <table role="presentation" class="container" cellpadding="0" cellspacing="0">
          <!-- Header -->
          <tr>
            <td class="section" style="border-bottom:1px solid #e5e7eb;">
              <h1 style="margin:0;">Dr. Bio Lab Analysis</h1>
              <p class="muted" style="margin:6px 0 0;">Personalized insights from your recent lab work</p>
            </td>
          </tr>

          <!-- Greeting -->
          <tr>
            <td class="section">
              <p style="margin:0 0 6px;">Hello ${payload.patient.first_name},</p>
              <p style="margin:0;">
                Dr. Bio has analyzed your lab results from <strong>${payload.lab.collected_at_pretty}</strong>.
                Here are your personalized insights and recommendations.
              </p>
            </td>
          </tr>

          <!-- Key Findings -->
          <tr>
            <td class="section">
              <h2>Key Findings</h2>
              <ul>
                ${payload.summary.attention_markers.map(marker => `
                <li><strong>${marker.label}</strong>${marker.value ? ` — ${marker.value}` : ''}${marker.note ? ` — ${marker.note}` : ''}</li>
                `).join('')}
              </ul>

              ${payload.summary.good_markers.length > 0 ? `
              <div class="callout" style="margin-top:12px;">
                <strong>Also looking good:</strong>
                <ul style="margin-top:8px;">
                  ${payload.summary.good_markers.map(marker => `<li>${marker}</li>`).join('')}
                </ul>
              </div>
              ` : ''}
            </td>
          </tr>

          <tr><td><hr class="divider"></td></tr>

          <!-- Recommendations -->
          <tr>
            <td class="section">
              <h2>Dr. Bio's Recommendations</h2>
              
              ${payload.plan.immediate.length > 0 ? `
              <p style="margin:0 0 6px;"><strong>Immediate Actions:</strong></p>
              <ul>
                ${payload.plan.immediate.map(action => `<li>${action}</li>`).join('')}
              </ul>
              ` : ''}

              ${(payload.plan.movement.length > 0 || payload.plan.nutrition.length > 0 || payload.plan.sleep) ? `
              <p style="margin:10px 0 6px;"><strong>Lifestyle Modifications:</strong></p>
              <ul>
                ${payload.plan.movement.map(item => `<li>${item}</li>`).join('')}
                ${payload.plan.nutrition.map(item => `<li>${item}</li>`).join('')}
                ${payload.plan.sleep ? `<li>${payload.plan.sleep}</li>` : ''}
              </ul>
              ` : ''}

              ${payload.plan.supplements.length > 0 ? `
              <p style="margin:10px 0 6px;"><strong>Supplement Protocol (discuss with your clinician):</strong></p>
              <ul>
                ${payload.plan.supplements.map(supp => `<li>${supp}</li>`).join('')}
              </ul>
              ` : ''}
            </td>
          </tr>

          <!-- Services -->
          ${payload.services.length > 0 ? `
          <tr>
            <td class="section">
              <h2>Recommended Be Well Services</h2>
              <ul>
                ${payload.services.map(service => 
                  `<li><strong>${service.name}:</strong> ${service.desc}</li>`
                ).join('')}
              </ul>
              <p style="margin-top:8px;"><strong>Schedule:</strong> <a href="${payload.meta.phoneLink}">${payload.meta.phone}</a></p>
            </td>
          </tr>
          ` : ''}

          <!-- Recheck -->
          ${payload.recheck.length > 0 ? `
          <tr>
            <td class="section">
              <h2>Recheck</h2>
              <ul>
                ${payload.recheck.map(item => `<li>${item}</li>`).join('')}
              </ul>
            </td>
          </tr>
          ` : ''}

          <!-- Footer -->
          <tr>
            <td class="section">
              <p class="muted" style="margin:0 0 8px;">
                Generated by Dr. Bio AI on ${payload.generated_at}.
              </p>
              <div class="footer">
                <p style="margin:0 0 8px;"><strong>Disclaimer</strong> — The information above is for educational purposes and is not medical advice. Please discuss these results and any new supplements, peptides, or medications with your primary care physician.</p>
                <p class="muted" style="margin:0;">This message may contain confidential health information intended only for the recipient. If you are not the intended recipient, please delete and notify the sender.</p>
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Generate email subject from payload
 */
export function generateSubject(payload) {
    return `${payload.patient.first_name} — Your Lab Analysis from Dr. Bio`;
}

/**
 * Compile template with Handlebars-style syntax
 * This maintains compatibility with existing template system
 */
export function compileTemplate(template, payload) {
    let result = template;
    
    // Handle each blocks
    result = result.replace(/\{\{#each\s+([^}]+)\}\}([\s\S]*?)\{\{\/each\}\}/g, (match, arrayPath, content) => {
        const array = getNestedValue(payload, arrayPath);
        if (!Array.isArray(array)) return '';
        
        return array.map(item => {
            let itemContent = content;
            // Replace {{this}} with the item value
            itemContent = itemContent.replace(/\{\{this\}\}/g, item);
            // Replace property references
            itemContent = itemContent.replace(/\{\{([^}]+)\}\}/g, (m, prop) => {
                return typeof item === 'object' ? (item[prop] || '') : '';
            });
            return itemContent;
        }).join('');
    });
    
    // Handle if blocks
    result = result.replace(/\{\{#if\s+([^}]+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (match, condition, content) => {
        const value = getNestedValue(payload, condition);
        return value ? content : '';
    });
    
    // Handle simple replacements
    result = result.replace(/\{\{([^}]+)\}\}/g, (match, path) => {
        return getNestedValue(payload, path.trim()) || '';
    });
    
    return result;
}

/**
 * Get nested value from object using dot notation
 */
function getNestedValue(obj, path) {
    const keys = path.trim().split('.');
    let value = obj;
    
    for (const key of keys) {
        if (value == null) return '';
        
        // Handle array length checks
        if (key === 'length' && Array.isArray(value)) {
            return value.length;
        }
        
        value = value[key];
    }
    
    return value;
}
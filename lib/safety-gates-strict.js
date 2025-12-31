/**
 * Strict Safety Gates - Server-authoritative safety detection
 * CommonJS version for Netlify Functions
 */

// Negation patterns to avoid false positives
const NEGATORS = /\b(no|denies|denied|negative for|without|hx of family|family history of)\b/i;

// Word-boundary, context-aware cancer detection
const CANCER_PATTERN = /\b(cancer|tumou?r|malignan\w+)\b/i;

// Only scan specific fields to avoid noise
const FIELDS_TO_SCAN = ['health_conditions', 'contraindications', 'medications', 'notes'];

// Services to HOLD when red flags detected
const SERVICES_ON_HOLD = [
  'electrical stimulation',
  'e-stim',
  'therapeutic ultrasound',
  'high-power laser',
  'dry needling',
  'high-dose antioxidants',
  'IV therapy (beyond basic hydration)'
];

// Services OK to start (low-risk)
const SERVICES_OK_TO_START = [
  'nutrition assistance',
  'diet consultation',
  'hydration therapy',
  'light massage',
  'moderate massage',
  'red light therapy (away from lesions)',
  'LLLT (away from lesions)',
  'sleep optimization',
  'stress management',
  'basic supplements'
];

/**
 * Check for negation context before a match
 */
function hasNegationBefore(text, matchIndex) {
  // Look back up to 50 characters for negation
  const lookback = text.substring(Math.max(0, matchIndex - 50), matchIndex);
  return NEGATORS.test(lookback);
}

/**
 * Strict safety flag detection with context awareness
 */
function checkSafetyFlags(input) {
  let text = '';
  
  if (typeof input === 'string') {
    text = input.toLowerCase();
  } else if (typeof input === 'object') {
    // Only scan specific fields
    text = FIELDS_TO_SCAN
      .map(field => input[field] || '')
      .join(' ')
      .toLowerCase();
  }

  // Clean common false positives
  const cleaned = text
    .replace(/\bcancel(l)?(ed|ing|ation)?\b/gi, '') // avoid "cancel" → "cancer"
    .replace(/\bfamily\s+history\s+of\s+\w+/gi, ''); // remove family history mentions

  const flags = [];
  
  // Check for cancer with context
  const cancerMatch = cleaned.match(CANCER_PATTERN);
  if (cancerMatch && !hasNegationBefore(cleaned, cancerMatch.index)) {
    flags.push({
      flag: 'cancer',
      severity: 'high',
      message: 'Cancer history detected - some services on hold'
    });
  }

  // Check for pacemaker
  if (/\bpacemaker\b/i.test(cleaned) && !hasNegationBefore(cleaned, cleaned.search(/\bpacemaker\b/i))) {
    flags.push({
      flag: 'pacemaker',
      severity: 'high',
      message: 'Cardiac device detected - electrical therapies contraindicated'
    });
  }

  // Check for anticoagulants
  const anticoagPattern = /\b(warfarin|apixaban|eliquis|xarelto|pradaxa|anticoagulant|blood thinner)\b/i;
  const anticoagMatch = cleaned.match(anticoagPattern);
  if (anticoagMatch && !hasNegationBefore(cleaned, anticoagMatch.index)) {
    flags.push({
      flag: 'anticoagulant',
      severity: 'medium',
      message: 'Blood thinners detected - modify manual therapies'
    });
  }

  // Check for pregnancy
  const pregPattern = /\b(pregnan\w+|pregnant|expecting|trimester)\b/i;
  const pregMatch = cleaned.match(pregPattern);
  if (pregMatch && !hasNegationBefore(cleaned, pregMatch.index)) {
    flags.push({
      flag: 'pregnancy',
      severity: 'high',
      message: 'Pregnancy detected - modify all recommendations'
    });
  }

  return flags;
}

/**
 * Get auto-gated services based on flags
 */
function getAutoGatedServices(hasFlags) {
  if (!hasFlags) {
    return {
      onHold: [],
      okToStart: SERVICES_OK_TO_START
    };
  }
  
  return {
    onHold: SERVICES_ON_HOLD,
    okToStart: SERVICES_OK_TO_START
  };
}

/**
 * Generate safety HTML based on flags
 */
function generateSafetyHTML(flags) {
  if (!flags || flags.length === 0) {
    // No contraindications - show green badge
    return `
      <div style="background-color: #d4edda; border: 1px solid #28a745; padding: 10px; margin: 20px 0; border-radius: 8px; display: inline-block;">
        <span style="color: #155724; font-weight: bold;">✓ No contraindications reported</span>
      </div>
    `;
  }
  
  // Build HTML for detected flags
  let html = `
    <div style="background-color: #fee; border: 2px solid #c00; padding: 15px; margin: 20px 0; border-radius: 8px;">
      <h3 style="color: #c00; margin-top: 0;">⚠️ SAFETY & CLEARANCE REQUIRED</h3>
      <p>Because your intake mentions potential contraindications, we'll begin with low-risk options and place certain modalities on hold for now. We'll tailor these further once your care team confirms what's cleared.</p>
      <p><strong>SERVICES ON HOLD (until MD/oncology/PCP clearance):</strong></p>
      <ul style="color: #c00;">
  `;
  
  SERVICES_ON_HOLD.forEach(service => {
    html += `        <li>${service}</li>\n`;
  });
  
  html += `      </ul>
      <p><strong>SAFE TO START NOW:</strong></p>
      <ul style="color: #006600;">
  `;
  
  SERVICES_OK_TO_START.forEach(service => {
    html += `        <li>${service}</li>\n`;
  });
  
  html += `      </ul>
    </div>
  `;
  
  return html;
}

/**
 * Build safety JSON for Claude
 */
function buildSafetyJSON(submission) {
  const flags = checkSafetyFlags(submission);
  const hasFlags = flags.length > 0;
  const autoGate = getAutoGatedServices(hasFlags);
  
  return {
    flags: flags.map(f => f.flag),
    onHold: autoGate.onHold,
    okToStart: autoGate.okToStart,
    message: hasFlags
      ? "Because your intake mentions potential contraindications, we'll begin with low-risk options and place certain modalities on hold for now. We'll tailor these further once your care team confirms what's cleared."
      : "No contraindications reported."
  };
}

/**
 * Validate that Claude followed safety contract
 */
function violatesSafetyContract(html, safetyJSON) {
  const mentionsCancer = /cancer|tumou?r|malignan/i.test(html);
  const mentionsPacemaker = /pacemaker/i.test(html);
  const mentionsAnticoag = /(anticoagulant|blood thinner|warfarin|eliquis)/i.test(html);
  const mentionsPregnancy = /pregnan/i.test(html);
  
  const anyMention = mentionsCancer || mentionsPacemaker || mentionsAnticoag || mentionsPregnancy;
  const hasFlags = safetyJSON.flags && safetyJSON.flags.length > 0;
  
  // If Claude mentions contraindications but we found none, that's a violation
  return anyMention && !hasFlags;
}

module.exports = {
  SERVICES_ON_HOLD,
  SERVICES_OK_TO_START,
  checkSafetyFlags,
  getAutoGatedServices,
  generateSafetyHTML,
  buildSafetyJSON,
  violatesSafetyContract
};
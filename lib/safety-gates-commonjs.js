/**
 * Safety gates for contraindications - Always Generate, Auto-Gate
 * CommonJS version for Netlify Functions
 */

// Comprehensive red-flag detection regex
const RED_FLAG_REGEX = /(cancer|tumou?r|malignan\w+|oncolog\w+|chemo\w*|radiation|radiother\w+|immunotherap\w+|pacemaker|anticoagulant|blood thinner|warfarin|apixaban|pregnan\w+)/i;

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

const SAFETY_FLAGS = {
  cancer: {
    keywords: ['cancer', 'tumor', 'tumour', 'malignancy', 'malignant', 'oncology', 'oncologist', 'chemotherapy', 'chemo', 'radiation', 'radiotherapy', 'immunotherapy'],
    message: 'Cancer history detected - some services on hold',
    severity: 'high',
    html: `
      <div style="background-color: #fee; border: 2px solid #c00; padding: 15px; margin: 20px 0; border-radius: 8px;">
        <h3 style="color: #c00; margin-top: 0;">⚠️ SAFETY & CLEARANCE REQUIRED</h3>
        <p>Because your intake mentions potential contraindications, we'll begin with low-risk options and place certain modalities on hold for now. We'll tailor these further once your care team confirms what's cleared.</p>
        <p><strong>SERVICES ON HOLD (until MD/oncology/PCP clearance):</strong></p>
        <ul style="color: #c00;">
          <li>Electrical stimulation therapies</li>
          <li>Therapeutic ultrasound</li>
          <li>High-power laser treatments</li>
          <li>Dry needling near affected regions</li>
          <li>High-dose antioxidants (if during active treatment)</li>
          <li>IV formulas beyond basic hydration</li>
        </ul>
        <p><strong>SAFE TO START NOW:</strong></p>
        <ul style="color: #006600;">
          <li>Nutrition assistance & hydration support</li>
          <li>Light to moderate massage (avoiding treatment areas)</li>
          <li>Red light/LLLT therapy (away from any lesions)</li>
          <li>Sleep & stress management strategies</li>
          <li>Basic nutritional supplements</li>
        </ul>
      </div>
    `
  },
  
  pacemaker: {
    keywords: ['pacemaker', 'defibrillator', 'icd', 'cardiac device', 'heart device'],
    message: 'Cardiac device detected - electrical therapies contraindicated',
    severity: 'high',
    html: `
      <div style="background-color: #fee; border: 2px solid #c00; padding: 15px; margin: 20px 0; border-radius: 8px;">
        <h3 style="color: #c00; margin-top: 0;">⚠️ CARDIAC DEVICE DETECTED</h3>
        <p>Patient has pacemaker/defibrillator. Electrical therapies are contraindicated.</p>
        <p><strong>Avoid:</strong> E-stim, PEMF, certain diagnostic equipment</p>
      </div>
    `
  },
  
  anticoagulants: {
    keywords: ['warfarin', 'coumadin', 'eliquis', 'xarelto', 'pradaxa', 'blood thinner', 'anticoagulant'],
    message: 'Blood thinners detected - modify manual therapies',
    severity: 'medium',
    html: `
      <div style="background-color: #fff3cd; border: 2px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 8px;">
        <h3 style="color: #856404; margin-top: 0;">⚠️ ANTICOAGULANT THERAPY</h3>
        <p>Patient is on blood thinners. Modify manual therapy intensity.</p>
        <p><strong>Precautions:</strong> Gentle techniques only, avoid deep tissue work, monitor for bruising</p>
      </div>
    `
  },
  
  pregnancy: {
    keywords: ['pregnant', 'pregnancy', 'expecting', 'trimester', 'prenatal'],
    message: 'Pregnancy detected - modify all recommendations',
    severity: 'high',
    html: `
      <div style="background-color: #e7f3ff; border: 2px solid #0066cc; padding: 15px; margin: 20px 0; border-radius: 8px;">
        <h3 style="color: #0066cc; margin-top: 0;">👶 PREGNANCY CONSIDERATIONS</h3>
        <p>Patient is pregnant. All recommendations must be pregnancy-safe.</p>
        <p><strong>Modifications:</strong> No X-rays, limited supplements, modified positioning, gentle techniques only</p>
      </div>
    `
  },
  
  autoimmune: {
    keywords: ['lupus', 'rheumatoid', 'ms', 'multiple sclerosis', 'crohn', 'psoriasis', 'autoimmune'],
    message: 'Autoimmune condition - requires careful monitoring',
    severity: 'medium',
    html: `
      <div style="background-color: #f0f8ff; border: 2px solid #4169e1; padding: 15px; margin: 20px 0; border-radius: 8px;">
        <h3 style="color: #4169e1; margin-top: 0;">🔍 AUTOIMMUNE CONDITION</h3>
        <p>Patient has autoimmune condition. Monitor response to treatments carefully.</p>
        <p><strong>Consider:</strong> Anti-inflammatory protocols, gentle immune support, avoid overstimulation</p>
      </div>
    `
  }
};

/**
 * Check intake for safety flags using comprehensive regex
 */
function checkSafetyFlags(contraindications_raw) {
  const detected = [];
  const text = (contraindications_raw || '').toLowerCase();
  
  // First check with comprehensive regex
  const hasRedFlags = RED_FLAG_REGEX.test(text);
  
  // Then check individual flags for specific handling
  for (const [flag, config] of Object.entries(SAFETY_FLAGS)) {
    const hasKeyword = config.keywords.some(keyword => text.includes(keyword));
    if (hasKeyword) {
      detected.push({
        flag,
        ...config,
        hasRedFlags // Include overall red flag status
      });
    }
  }
  
  return detected;
}

/**
 * Generate safety HTML blocks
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
  
  // Sort by severity
  const sorted = flags.sort((a, b) => {
    const severityOrder = { high: 0, medium: 1, low: 2 };
    return severityOrder[a.severity] - severityOrder[b.severity];
  });
  
  return sorted.map(flag => flag.html).join('\n');
}

/**
 * Check if specific text contains red flags
 */
function hasRedFlags(text) {
  return RED_FLAG_REGEX.test(text || '');
}

/**
 * Get auto-gated services based on red flags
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

module.exports = {
  RED_FLAG_REGEX,
  SERVICES_ON_HOLD,
  SERVICES_OK_TO_START,
  SAFETY_FLAGS,
  checkSafetyFlags,
  generateSafetyHTML,
  hasRedFlags,
  getAutoGatedServices
};
/**
 * Total Transformation Plan Linter
 * Enforces Be Well business rules on generated plans
 */

const BANNED_SUBSTANCES = ['melatonin'];
const IN_OFFICE_SERVICES = ['injection', 'iv', 'chiro', 'chiropractic', 'massage', 'colon', 'cupping', 'dry needling', 'b12 shot', 'peptide injection'];
const ACCESS_MEDICAL_LABS = [
  'Wellness Male Panel',
  'Wellness Female Panel', 
  'Comprehensive Metabolic Panel',
  'Complete Blood Count',
  'Lipid Panel',
  'Thyroid Panel',
  'Hormone Panel'
];

function lintPlan(planJson, weekNumber) {
  const errors = [];
  
  // Get plan content as string for searching
  const planString = JSON.stringify(planJson).toLowerCase();
  const htmlContent = planJson.plan_html || '';
  const jsonContent = JSON.stringify(planJson.plan_json || planJson);
  
  // 1. Check for banned substances
  BANNED_SUBSTANCES.forEach(substance => {
    const regex = new RegExp(`\\b${substance}\\b`, 'i');
    if (regex.test(planString)) {
      errors.push(`Plan contains banned substance: ${substance}. Melatonin is not allowed in any TT plan.`);
    }
  });
  
  // 2. Check mg-first dosing and unit normalization
  // Look for patterns like "0.5mL (5mg)" which is wrong - should be "5mg (0.5mL)"
  const wrongDosePattern = /(\d+(?:\.\d+)?)\s*(?:ml|cc)\s*\((\d+(?:\.\d+)?)\s*(?:mg|mcg)\)/gi;
  const wrongDoseMatches = jsonContent.match(wrongDosePattern);
  if (wrongDoseMatches) {
    errors.push(`Dosing must be mg-first. Found incorrect format: ${wrongDoseMatches[0]}. Use format like "5mg (0.5mL)" instead.`);
  }
  
  // Also check for ml/cc without mg/mcg at all
  const mlOnlyPattern = /(\d+(?:\.\d+)?)\s*(?:ml|cc)(?!\s*\()/gi;
  const mlOnlyMatches = jsonContent.match(mlOnlyPattern);
  if (mlOnlyMatches && mlOnlyMatches.some(match => !match.includes('draw'))) {
    errors.push(`Doses must specify mg/mcg amount first. Found mL/cc without mg/mcg: ${mlOnlyMatches[0]}`);
  }
  
  // Check for mcg usage and suggest conversion where appropriate
  const mcgPattern = /(\d+(?:\.\d+)?)\s*mcg/gi;
  const mcgMatches = jsonContent.match(mcgPattern);
  if (mcgMatches) {
    mcgMatches.forEach(match => {
      const value = parseFloat(match);
      if (value >= 1000) {
        const mgValue = value / 1000;
        errors.push(`Consider converting ${match} to ${mgValue}mg for clarity (1000mcg = 1mg)`);
      }
    });
  }
  
  // Check for inconsistent unit usage (mixing mcg and mg for same compound)
  const compoundDosePattern = /(\w+(?:\s+\w+)*)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(mg|mcg)/gi;
  const compoundDoses = {};
  let doseMatch;
  while ((doseMatch = compoundDosePattern.exec(jsonContent)) !== null) {
    const compound = doseMatch[1].toLowerCase().trim();
    const unit = doseMatch[3].toLowerCase();
    if (!compoundDoses[compound]) {
      compoundDoses[compound] = new Set();
    }
    compoundDoses[compound].add(unit);
  }
  
  // Check for compounds with mixed units
  Object.entries(compoundDoses).forEach(([compound, units]) => {
    if (units.size > 1) {
      errors.push(`Compound "${compound}" uses mixed units (${Array.from(units).join(' and ')}). Use consistent units for the same compound.`);
    }
  });
  
  // 3. Check in-office services have proper notice
  let hasInOfficeService = false;
  IN_OFFICE_SERVICES.forEach(service => {
    if (planString.includes(service)) {
      hasInOfficeService = true;
    }
  });
  
  if (hasInOfficeService) {
    const hasProperNotice = planString.includes('to be administered in-office') && 
                           planString.includes('see the front desk');
    if (!hasProperNotice) {
      errors.push('In-office services detected but missing required notice. Must include: "To be administered in-office. Please see the Front Desk to schedule your appointment."');
    }
  }
  
  // 4. Check Access Medical Labs usage
  if (weekNumber === 1) {
    // Week 1 must use Access Medical Labs names
    let hasLabSuggestions = false;
    let hasAccessLabNames = false;
    
    if (planString.includes('lab') && (planString.includes('recommend') || planString.includes('suggest'))) {
      hasLabSuggestions = true;
      
      ACCESS_MEDICAL_LABS.forEach(labName => {
        if (planString.includes(labName.toLowerCase())) {
          hasAccessLabNames = true;
        }
      });
      
      if (!hasAccessLabNames) {
        errors.push(`Week 1 must use Access Medical Labs panel names. Valid panels: ${ACCESS_MEDICAL_LABS.join(', ')}`);
      }
    }
  } else {
    // Week 2+ should not have new lab suggestions
    const labSuggestionPattern = /(recommend|suggest|order).*?(lab|panel|blood\s*work)/i;
    if (labSuggestionPattern.test(jsonContent)) {
      // Check if this is a new suggestion (not just mentioning previous labs)
      const contextPattern = /(new|additional|further|next).*?(lab|panel|blood\s*work)/i;
      if (contextPattern.test(jsonContent)) {
        errors.push(`Week ${weekNumber} should not include new lab suggestions unless specifically requested by patient. Labs are only suggested in Week 1.`);
      }
    }
  }
  
  // 5. Check for required sections
  const requiredSections = ['daily_schedule', 'meds_supps_peptides'];
  requiredSections.forEach(section => {
    if (!planJson[section] && !planJson.plan_json?.[section]) {
      errors.push(`Missing required section: ${section}`);
    }
  });
  
  // 6. Validate injectable rotation if present
  const injectables = planJson.meds_supps_peptides?.injectable_rotation || 
                     planJson.plan_json?.meds_supps_peptides?.injectable_rotation;
  if (injectables && Array.isArray(injectables)) {
    injectables.forEach((item, index) => {
      if (!item.compound || !item.site) {
        errors.push(`Injectable rotation item ${index + 1} missing required fields (compound, site)`);
      }
      // Check for mg-first in injectables
      if (item.dose && wrongDosePattern.test(item.dose)) {
        errors.push(`Injectable ${item.compound || index}: Use mg/mcg-first dosing`);
      }
    });
  }
  
  return errors;
}

// Export for use in other functions
module.exports = { lintPlan, BANNED_SUBSTANCES, IN_OFFICE_SERVICES, ACCESS_MEDICAL_LABS };